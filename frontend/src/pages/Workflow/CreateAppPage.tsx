import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, Button, Upload, Input, Form, App, Steps, Typography, Switch, Space, List, Tag } from 'antd';
import { UploadOutlined, CloudUploadOutlined, ArrowLeftOutlined, CheckCircleOutlined } from '@ant-design/icons';
import { workflowApi } from '@/api/workflow';
import type { FormFieldSchema } from '@/types';

const { Dragger } = Upload;
const { TextArea } = Input;
const { Text } = Typography;

function CreateAppPage() {
  const navigate = useNavigate();
  const { message } = App.useApp();
  const [currentStep, setCurrentStep] = useState(0);
  const [workflowJson, setWorkflowJson] = useState<Record<string, unknown> | null>(null);
  const [formSchema, setFormSchema] = useState<FormFieldSchema[]>([]);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [fieldVisibility, setFieldVisibility] = useState<Record<string, boolean>>({});
  const [fieldLabels, setFieldLabels] = useState<Record<string, string>>({});
  const [creating, setCreating] = useState(false);
  const [jsonText, setJsonText] = useState('');

  const handleFileUpload = (file: File) => {
    if (file.size > 5 * 1024 * 1024) {
      message.error('JSON 文件大小不能超过 5MB');
      return false;
    }
    const reader = new FileReader();
    reader.onload = async (e) => {
      try {
        const content = JSON.parse(e.target?.result as string);
        setJsonText(JSON.stringify(content, null, 2));
        await parseWorkflow(content);
      } catch {
        message.error('JSON 文件解析失败，请检查格式');
      }
    };
    reader.readAsText(file);
    return false;
  };

  const handleJsonTextSubmit = async () => {
    try {
      const content = JSON.parse(jsonText);
      await parseWorkflow(content);
    } catch {
      message.error('JSON 格式错误，请检查');
    }
  };

  const parseWorkflow = async (content: Record<string, unknown>) => {
    try {
      const data = await workflowApi.parse(content) as { form_schema: FormFieldSchema[]; workflow_json: Record<string, unknown> };
      setWorkflowJson(data.workflow_json);
      setFormSchema(data.form_schema || []);

      const visibility: Record<string, boolean> = {};
      const labels: Record<string, string> = {};
      (data.form_schema || []).forEach((field: FormFieldSchema) => {
        const key = `${field.node_id}.${field.field}`;
        visibility[key] = field.visible !== false;
        labels[key] = field.label;
      });
      setFieldVisibility(visibility);
      setFieldLabels(labels);

      setCurrentStep(1);
      message.success('工作流解析成功');
    } catch {
      message.error('工作流解析失败');
    }
  };

  const handleCreate = async () => {
    if (!name.trim()) {
      message.warning('请输入应用名称');
      return;
    }
    if (!workflowJson) return;

    setCreating(true);
    try {
      const updatedSchema = formSchema.map((field) => {
        const key = `${field.node_id}.${field.field}`;
        return {
          ...field,
          visible: fieldVisibility[key] ?? field.visible,
          label: fieldLabels[key] || field.label,
        };
      });

      await workflowApi.create({
        name: name.trim(),
        description: description.trim() || undefined,
        workflow_json: workflowJson,
        form_schema: updatedSchema,
      });

      message.success('应用创建成功');
      navigate('/workflow/apps');
    } catch {
      message.error('创建失败');
    } finally {
      setCreating(false);
    }
  };

  const steps = [
    { title: '上传工作流', description: '上传 ComfyUI JSON 文件' },
    { title: '配置字段', description: '设置表单字段' },
    { title: '完成创建', description: '保存应用' },
  ];

  return (
    <div style={{ padding: 24, maxWidth: 900, margin: '0 auto' }}>
      <h2 style={{ fontSize: 20, fontWeight: 600, marginBottom: 8 }}>创建 AI 应用</h2>
      <p style={{ color: '#86868b', marginBottom: 24 }}>从 ComfyUI 工作流 JSON 创建可交互的 AI 应用</p>

      <Steps current={currentStep} items={steps} style={{ marginBottom: 32 }} />

      {currentStep === 0 && (
        <Card style={{ borderRadius: 12 }}>
          <Dragger
            accept=".json"
            beforeUpload={handleFileUpload}
            showUploadList={false}
            multiple={false}
            style={{ padding: '40px 0' }}
          >
            <p className="ant-upload-drag-icon"><CloudUploadOutlined style={{ fontSize: 48, color: '#1677ff' }} /></p>
            <p className="ant-upload-text">点击或拖拽 ComfyUI JSON 文件到此处</p>
            <p className="ant-upload-hint">支持 API 格式和前端格式的 ComfyUI 工作流 JSON</p>
          </Dragger>

          <div style={{ textAlign: 'center', margin: '16px 0', color: '#86868b' }}>或者直接粘贴 JSON</div>

          <TextArea
            rows={8}
            value={jsonText}
            onChange={(e) => setJsonText(e.target.value)}
            placeholder='粘贴 ComfyUI 工作流 JSON 内容...'
            style={{ fontFamily: 'monospace', fontSize: 12 }}
          />

          <div style={{ textAlign: 'center', marginTop: 16 }}>
            <Button
              type="primary"
              onClick={handleJsonTextSubmit}
              disabled={!jsonText.trim()}
            >
              解析工作流
            </Button>
          </div>
        </Card>
      )}

      {currentStep === 1 && (
        <Card title="应用信息" style={{ borderRadius: 12, marginBottom: 16 }}>
          <Form layout="vertical">
            <Form.Item label="应用名称" required>
              <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="输入应用名称" maxLength={100} />
            </Form.Item>
            <Form.Item label="应用描述">
              <TextArea rows={3} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="描述应用的功能和用途" />
            </Form.Item>
          </Form>
        </Card>
      )}

      {currentStep === 1 && formSchema.length > 0 && (
        <Card title="表单字段配置" style={{ borderRadius: 12 }}>
          <List
            dataSource={formSchema}
            renderItem={(field) => {
              const key = `${field.node_id}.${field.field}`;
              return (
                <List.Item
                  actions={[
                    <Switch
                      key="vis"
                      checked={fieldVisibility[key] ?? true}
                      onChange={(v) => setFieldVisibility((prev) => ({ ...prev, [key]: v }))}
                      checkedChildren="显示"
                      unCheckedChildren="隐藏"
                    />,
                  ]}
                >
                  <List.Item.Meta
                    title={
                      <Space>
                        <Input
                          value={fieldLabels[key] || field.label}
                          onChange={(e) => setFieldLabels((prev) => ({ ...prev, [key]: e.target.value }))}
                          style={{ width: 240 }}
                          size="small"
                        />
                        <Tag>{field.type}</Tag>
                        <Tag color={field.group === 'basic' ? 'blue' : 'default'}>{field.group === 'basic' ? '基本' : '高级'}</Tag>
                      </Space>
                    }
                    description={`节点: ${field.node_id} | 字段: ${field.field}`}
                  />
                </List.Item>
              );
            }}
          />
        </Card>
      )}

      {currentStep === 1 && (
        <div style={{ textAlign: 'center', marginTop: 24 }}>
          <Space>
            <Button icon={<ArrowLeftOutlined />} onClick={() => setCurrentStep(0)}>上一步</Button>
            <Button type="primary" icon={<CheckCircleOutlined />} onClick={handleCreate} loading={creating}>
              创建应用
            </Button>
          </Space>
        </div>
      )}
    </div>
  );
}

export default CreateAppPage;
