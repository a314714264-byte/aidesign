import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Typography, Button, Input, Card, Tabs, Switch, Tag, Divider, Space, message, Row, Col } from 'antd';
import { SaveOutlined, ArrowLeftOutlined, FileTextOutlined, EyeOutlined, EditOutlined } from '@ant-design/icons';
import WorkflowUploader from '@/components/Workflow/WorkflowUploader';
import WorkflowVisualizer from '@/components/Workflow/WorkflowVisualizer';
import WorkflowForm from '@/components/Workflow/WorkflowForm';
import { workflowApi } from '@/api/workflow';
import type { FormFieldSchema } from '@/types';

const { TextArea } = Input;

function WorkflowEditorPage() {
  const navigate = useNavigate();
  const [workflowJson, setWorkflowJson] = useState<Record<string, unknown> | null>(null);
  const [filename, setFilename] = useState('');
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [formSchema, setFormSchema] = useState<FormFieldSchema[]>([]);
  const [formValues, setFormValues] = useState<Record<string, unknown>>({});
  const [loading, setLoading] = useState(false);

  const handleUpload = async (json: Record<string, unknown>, file: string) => {
    setFilename(file);
    try {
      const data = await workflowApi.parse(json) as { form_schema: FormFieldSchema[]; workflow_json: Record<string, unknown> };
      setWorkflowJson(data.workflow_json);
      setFormSchema(data.form_schema);
      const defaults: Record<string, unknown> = {};
      data.form_schema.forEach((field) => {
        defaults[`${field.node_id}.${field.field}`] = field.default;
      });
      setFormValues(defaults);
      if (!name) {
        setName(file.replace(/\.json$/i, ''));
      }
      message.success('工作流解析成功');
    } catch (err: unknown) {
      const detail = (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail || '解析失败';
      message.error(detail);
    }
  };

  const handleToggleVisible = (nodeId: string, field: string) => {
    setFormSchema((prev) =>
      prev.map((f) =>
        f.node_id === nodeId && f.field === field
          ? { ...f, visible: f.visible !== false ? false : true }
          : f
      )
    );
  };

  const handleLabelChange = (nodeId: string, field: string, newLabel: string) => {
    setFormSchema((prev) =>
      prev.map((f) =>
        f.node_id === nodeId && f.field === field
          ? { ...f, label: newLabel }
          : f
      )
    );
  };

  const handleSave = async () => {
    if (!workflowJson || !name.trim()) {
      message.warning('请先上传工作流并填写名称');
      return;
    }
    setLoading(true);
    try {
      await workflowApi.create({
        name: name.trim(),
        description,
        workflow_json: workflowJson,
        form_schema: formSchema,
      });
      message.success('工作流创建成功，已自动审核通过');
      navigate('/workflows');
    } catch (err: unknown) {
      const detail = (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail || '创建失败';
      message.error(detail);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <Button
            type="text"
            icon={<ArrowLeftOutlined />}
            onClick={() => navigate('/workflows')}
          />
          <div>
            <Typography.Title level={4} style={{ margin: 0 }}>
              创建工作流应用
            </Typography.Title>
            <Typography.Text type="secondary">
              上传 ComfyUI 工作流 JSON，配置参数并创建 AI 应用
            </Typography.Text>
          </div>
        </div>
        {workflowJson && (
          <Button
            type="primary"
            icon={<SaveOutlined />}
            onClick={handleSave}
            loading={loading}
            size="large"
          >
            保存并发布
          </Button>
        )}
      </div>

      {!workflowJson ? (
        <Card style={{ borderRadius: 12 }}>
          <WorkflowUploader onUpload={handleUpload} />
        </Card>
      ) : (
        <Row gutter={[20, 20]}>
          <Col xs={24} lg={14}>
            <Card title="应用信息" size="small" style={{ borderRadius: 12, marginBottom: 20 }}>
              <div style={{ marginBottom: 12 }}>
                <Typography.Text strong style={{ display: 'block', marginBottom: 4 }}>
                  应用名称
                </Typography.Text>
                <Input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="给应用起个名字"
                />
              </div>
              <div style={{ marginBottom: 12 }}>
                <Typography.Text strong style={{ display: 'block', marginBottom: 4 }}>
                  描述
                </Typography.Text>
                <TextArea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="描述应用的功能"
                  rows={3}
                />
              </div>
              <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                文件: {filename}
              </Typography.Text>
              <br />
              <Typography.Text style={{ color: '#10b981', fontSize: 12 }}>
                管理员创建的工作流将自动审核通过
              </Typography.Text>
            </Card>

            <Tabs
              defaultActiveKey="form"
              items={[
                {
                  key: 'form',
                  label: (
                    <span>
                      <FileTextOutlined /> 表单预览
                    </span>
                  ),
                  children: (
                    <WorkflowForm
                      formSchema={formSchema}
                      values={formValues}
                      onChange={setFormValues}
                    />
                  ),
                },
                {
                  key: 'fields',
                  label: (
                    <span>
                      <EditOutlined /> 字段配置
                    </span>
                  ),
                  children: (
                    <Card size="small" style={{ borderRadius: 12 }}>
                      <Typography.Text type="secondary" style={{ display: 'block', marginBottom: 12 }}>
                        自定义字段的显示标题和可见性
                      </Typography.Text>
                      {formSchema.length === 0 && (
                        <div style={{ textAlign: 'center', padding: 24, color: '#9ca3af' }}>
                          暂无可配置字段
                        </div>
                      )}
                      {formSchema.map((field, index) => {
                        const isVisible = field.visible !== false;
                        return (
                          <div key={`${field.node_id}.${field.field}`}>
                            {index > 0 && <Divider style={{ margin: '8px 0' }} />}
                            <div style={{ padding: '8px 0' }}>
                              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                                <Space size={4} wrap>
                                  <Tag color={field.group === 'advanced' ? 'blue' : 'green'} style={{ fontSize: 11 }}>
                                    {field.group === 'advanced' ? '高级' : '基本'}
                                  </Tag>
                                  <Tag style={{ fontSize: 11 }}>{field.type}</Tag>
                                  <Typography.Text type="secondary" style={{ fontSize: 11 }}>
                                    节点 {field.node_id} · {field.field}
                                  </Typography.Text>
                                </Space>
                                <Space size={4}>
                                  <Typography.Text type="secondary" style={{ fontSize: 11 }}>
                                    {isVisible ? '显示' : '隐藏'}
                                  </Typography.Text>
                                  <Switch
                                    size="small"
                                    checked={isVisible}
                                    onChange={() => handleToggleVisible(field.node_id, field.field)}
                                  />
                                </Space>
                              </div>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                <Typography.Text type="secondary" style={{ fontSize: 12, whiteSpace: 'nowrap' }}>
                                  显示标题
                                </Typography.Text>
                                <Input
                                  size="small"
                                  value={field.label}
                                  onChange={(e) => handleLabelChange(field.node_id, field.field, e.target.value)}
                                  style={{ flex: 1 }}
                                />
                              </div>
                              <Typography.Text type="secondary" style={{ fontSize: 11, display: 'block', marginTop: 4 }}>
                                默认值: {String(field.default ?? '(空)')}
                              </Typography.Text>
                            </div>
                          </div>
                        );
                      })}
                    </Card>
                  ),
                },
                {
                  key: 'visual',
                  label: (
                    <span>
                      <EyeOutlined /> 工作流可视化
                    </span>
                  ),
                  children: <WorkflowVisualizer workflowJson={workflowJson} />,
                },
              ]}
            />
          </Col>
        </Row>
      )}
    </div>
  );
}

export default WorkflowEditorPage;
