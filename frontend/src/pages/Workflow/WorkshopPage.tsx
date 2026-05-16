import { useState, useEffect, useRef } from 'react';
import { useParams } from 'react-router-dom';
import {
  Button, Card, Form, Input, Slider, Select, InputNumber, Upload,
  Progress, Row, Col, Image, Spin, Tag, Space, Typography, Result, App,
} from 'antd';
import {
  PlayCircleOutlined, ReloadOutlined, DownloadOutlined,
  CloudServerOutlined, UploadOutlined, SettingOutlined,
} from '@ant-design/icons';
import { workflowApi, workflowRunApi } from '@/api/workflow';
import client from '@/api/client';
import { useWorkflowRunStore } from '@/store/workflowStore';
import { useAuthStore } from '@/store/authStore';
import type { WorkflowTemplate, FormFieldSchema, ComfyUIStatus } from '@/types';

const { TextArea } = Input;
const { Text } = Typography;

function WorkshopPage() {
  const { id } = useParams<{ id: string }>();
  const [workflow, setWorkflow] = useState<WorkflowTemplate | null>(null);
  const [comfyuiStatus, setComfyuiStatus] = useState<ComfyUIStatus | null>(null);
  const [formValues, setFormValues] = useState<Record<string, unknown>>({});
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState<Record<string, boolean>>({});
  const eventSourceRef = useRef<EventSource | null>(null);
  const runStore = useWorkflowRunStore();
  const { user, refreshCredits } = useAuthStore();
  const { message } = App.useApp();

  useEffect(() => {
    if (id) {
      loadWorkflow(id);
      loadComfyUIStatus();
    }
  }, [id]);

  const loadWorkflow = async (workflowId: string) => {
    try {
      const data = await workflowApi.get(workflowId);
      setWorkflow(data);
      const defaults: Record<string, unknown> = {};
      (data.form_schema || []).forEach((field: FormFieldSchema) => {
        const key = `${field.node_id}.${field.field}`;
        defaults[key] = field.default;
      });
      setFormValues(defaults);
    } catch {
      message.error('加载应用失败');
    } finally {
      setLoading(false);
    }
  };

  const loadComfyUIStatus = async () => {
    try {
      const data = await workflowApi.getComfyUIStatus();
      setComfyuiStatus(data);
    } catch {
      setComfyuiStatus({ connected: false });
    }
  };

  const handleFieldChange = (key: string, value: unknown) => {
    setFormValues((prev) => ({ ...prev, [key]: value }));
  };

  const handleImageUpload = async (key: string, file: File) => {
    const allowedTypes = ['image/png', 'image/jpeg', 'image/webp', 'image/gif'];
    if (!allowedTypes.includes(file.type)) {
      message.error('仅支持 PNG、JPEG、WebP、GIF 格式的图片');
      return false;
    }
    if (file.size > 30 * 1024 * 1024) {
      message.error('图片大小不能超过 30MB');
      return false;
    }

    setUploading((prev) => ({ ...prev, [key]: true }));
    try {
      const formData = new FormData();
      formData.append('file', file);
      const uploadRes = await client.post('/upload/image', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      handleFieldChange(key, uploadRes.data.filename || uploadRes.data.url);
      message.success('图片上传成功');
    } catch {
      message.error('图片上传失败');
    } finally {
      setUploading((prev) => ({ ...prev, [key]: false }));
    }
    return false;
  };

  const handleRun = async () => {
    if (!workflow) return;
    runStore.startRun();
    try {
      const runData = await workflowApi.run(workflow.id, formValues);
      const runId = runData.id;
      refreshCredits();  // 提交后刷新积分
      startSSE(runId);
    } catch (err: unknown) {
      const errorMsg = (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail || '运行失败';
      runStore.setFailed(errorMsg);
      message.error(errorMsg);
    }
  };

  useEffect(() => {
    return () => {
      if (eventSourceRef.current) {
        eventSourceRef.current.close();
        eventSourceRef.current = null;
      }
    };
  }, []);

  const startSSE = async (runId: string) => {
    if (eventSourceRef.current) {
      eventSourceRef.current.close();
      eventSourceRef.current = null;
    }

    try {
      const ticket = await workflowRunApi.getStreamTicket(runId);
      const streamUrl = workflowRunApi.getStreamUrl(runId, ticket);
      const eventSource = new EventSource(streamUrl);
      eventSourceRef.current = eventSource;

      eventSource.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          switch (data.type) {
            case 'progress':
              runStore.setProgress(data.data?.value || 0, data.data?.max || 100);
              break;
            case 'executing':
              runStore.setExecutingNode(data.data?.node || null);
              break;
            case 'execution_success':
              runStore.setSuccess(data.data || {});
              eventSource.close();
              eventSourceRef.current = null;
              refreshCredits();  // 完成后刷新积分
              message.success('执行完成');
              break;
            case 'execution_error':
              runStore.setFailed(data.data?.message || '执行失败');
              eventSource.close();
              eventSourceRef.current = null;
              refreshCredits();  // 失败后刷新积分（可能退款）
              message.error(data.data?.message || '执行失败');
              break;
          }
        } catch {
        }
      };

      eventSource.onerror = () => {
        eventSource.close();
        eventSourceRef.current = null;
        if (useWorkflowRunStore.getState().status === 'running') {
          runStore.setFailed('连接中断');
        }
      };
    } catch {
      message.error('无法建立实时连接');
    }
  };

  const handleRandomSeed = (key: string) => {
    handleFieldChange(key, Math.floor(Math.random() * 2147483647));
  };

  const renderFormField = (field: FormFieldSchema) => {
    const key = `${field.node_id}.${field.field}`;
    const value = formValues[key];

    switch (field.type) {
      case 'textarea':
        return (
          <Form.Item key={key} label={field.label} required={field.required}>
            <TextArea
              rows={4}
              value={value as string || ''}
              onChange={(e) => handleFieldChange(key, e.target.value)}
              placeholder={`请输入${field.label}`}
            />
          </Form.Item>
        );
      case 'text':
        return (
          <Form.Item key={key} label={field.label} required={field.required}>
            <Input
              value={value as string || ''}
              onChange={(e) => handleFieldChange(key, e.target.value)}
              placeholder={`请输入${field.label}`}
            />
          </Form.Item>
        );
      case 'slider':
        return (
          <Form.Item key={key} label={field.label}>
            <Slider
              min={field.min ?? 0}
              max={field.max ?? 100}
              step={field.step ?? 1}
              value={Number(value) || field.min || 0}
              onChange={(v) => handleFieldChange(key, v)}
            />
          </Form.Item>
        );
      case 'select':
        return (
          <Form.Item key={key} label={field.label}>
            <Select
              value={value as string || undefined}
              onChange={(v) => handleFieldChange(key, v)}
              options={(field.options || []).map((o: unknown) =>
                typeof o === 'object' && o !== null ? { label: String((o as Record<string, unknown>).label || (o as Record<string, unknown>).value), value: (o as Record<string, unknown>).value } : { label: String(o), value: o }
              )}
              allowClear
              placeholder={`请选择${field.label}`}
            />
          </Form.Item>
        );
      case 'seed':
        return (
          <Form.Item key={key} label={field.label}>
            <InputNumber
              value={Number(value) || 0}
              onChange={(v) => handleFieldChange(key, v)}
              style={{ width: '100%' }}
              addonAfter={
                <Button size="small" type="link" onClick={() => handleRandomSeed(key)} style={{ padding: 0 }}>
                  <ReloadOutlined />
                </Button>
              }
            />
          </Form.Item>
        );
      case 'image_upload':
        return (
          <Form.Item key={key} label={field.label} required={field.required}>
            <Upload
              beforeUpload={(file) => { handleImageUpload(key, file); return false; }}
              showUploadList={false}
              accept="image/*"
            >
              <Button icon={<UploadOutlined />} loading={uploading[key]}>
                上传图片
              </Button>
            </Upload>
            {typeof value === 'string' && value && (
              <Text type="secondary" style={{ marginLeft: 8, fontSize: 12 }}>
                已上传: {String(value)}
              </Text>
            )}
          </Form.Item>
        );
      case 'number':
        return (
          <Form.Item key={key} label={field.label}>
            <InputNumber
              value={Number(value) || 0}
              onChange={(v) => handleFieldChange(key, v)}
              min={field.min}
              max={field.max}
              step={field.step ?? 1}
              style={{ width: '100%' }}
            />
          </Form.Item>
        );
      default:
        return (
          <Form.Item key={key} label={field.label}>
            <Input
              value={value as string || ''}
              onChange={(e) => handleFieldChange(key, e.target.value)}
            />
          </Form.Item>
        );
    }
  };

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: 400 }}>
        <Spin size="large" />
      </div>
    );
  }

  if (!workflow) {
    return <div style={{ padding: 24 }}><Text>应用不存在</Text></div>;
  }

  const basicFields = (workflow.form_schema || []).filter((f) => (f.group === 'basic' || !f.group) && f.visible !== false);
  const advancedFields = (workflow.form_schema || []).filter((f) => f.group === 'advanced' && f.visible !== false);
  const images = (runStore.resultData as { images?: { url: string; filename: string }[] })?.images || [];

  return (
    <div style={{ padding: 24, height: '100%', display: 'flex', flexDirection: 'column' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <div>
          <h2 style={{ fontSize: 20, fontWeight: 600, margin: 0 }}>{workflow.name}</h2>
          {workflow.description && <Text type="secondary">{workflow.description}</Text>}
        </div>
        <Space>
          <Tag icon={<CloudServerOutlined />} color={comfyuiStatus?.connected ? 'success' : 'error'}>
            ComfyUI {comfyuiStatus?.connected ? '已连接' : '未连接'}
          </Tag>
          <Tag color="blue">{user?.credits ?? 0} 积分</Tag>
          <Tag color="orange">{workflow.credits_per_run} 积分/次</Tag>
          <Button
            type="primary"
            icon={<PlayCircleOutlined />}
            onClick={handleRun}
            loading={runStore.status === 'running'}
            disabled={runStore.status === 'running' || !comfyuiStatus?.connected}
            size="large"
          >
            {runStore.status === 'running' ? '执行中...' : '运行'}
          </Button>
        </Space>
      </div>

      <div style={{ flex: 1, display: 'flex', gap: 16, overflow: 'hidden' }}>
        <div style={{ width: 380, overflowY: 'auto', paddingRight: 8 }}>
          <Card title="基本参数" size="small" style={{ marginBottom: 12, borderRadius: 8 }}>
            {basicFields.map(renderFormField)}
            {basicFields.length === 0 && <Text type="secondary">无基本参数</Text>}
          </Card>
          {advancedFields.length > 0 && (
            <Card title={<><SettingOutlined /> 高级参数</>} size="small" style={{ borderRadius: 8 }}>
              {advancedFields.map(renderFormField)}
            </Card>
          )}
        </div>

        <div style={{ flex: 1, overflowY: 'auto' }}>
          {runStore.status === 'running' && (
            <Card style={{ borderRadius: 8, marginBottom: 12 }}>
              <div style={{ textAlign: 'center', padding: '20px 0' }}>
                <Spin size="large" />
                <div style={{ marginTop: 12 }}>
                  <Progress
                    percent={runStore.progressMax > 0 ? Math.round((runStore.progressValue / runStore.progressMax) * 100) : 0}
                    status="active"
                  />
                </div>
                {runStore.executingNode && (
                  <Text type="secondary" style={{ marginTop: 8, display: 'block' }}>
                    正在执行: {runStore.executingNode}
                  </Text>
                )}
              </div>
            </Card>
          )}

          {runStore.status === 'failed' && (
            <Card style={{ borderRadius: 8, marginBottom: 12 }}>
              <Result
                status="error"
                title="执行失败"
                subTitle={runStore.errorMessage}
                extra={<Button onClick={() => runStore.reset()}>重试</Button>}
              />
            </Card>
          )}

          {images.length > 0 && (
            <Card title="生成结果" size="small" style={{ borderRadius: 8 }}>
              <Row gutter={[12, 12]}>
                {images.map((img, idx) => (
                  <Col xs={12} sm={8} md={6} key={idx}>
                    <Image
                      src={img.url}
                      alt={img.filename}
                      style={{ borderRadius: 8, width: '100%' }}
                      preview={{ mask: '查看大图' }}
                    />
                    <Button
                      size="small"
                      icon={<DownloadOutlined />}
                      href={img.url}
                      target="_blank"
                      download
                      style={{ marginTop: 4, width: '100%' }}
                    >
                      下载
                    </Button>
                  </Col>
                ))}
              </Row>
            </Card>
          )}

          {runStore.status === 'idle' && images.length === 0 && (
            <Card style={{ borderRadius: 8, height: 300, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <div style={{ textAlign: 'center', color: '#86868b' }}>
                <PlayCircleOutlined style={{ fontSize: 48, marginBottom: 12 }} />
                <div>配置参数后点击"运行"开始生成</div>
              </div>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}

export default WorkshopPage;
