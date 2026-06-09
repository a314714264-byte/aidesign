import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button, Upload, Input, Form, App, Steps, Typography, Switch, Space, List, Tag } from 'antd';
import { UploadOutlined, CloudUploadOutlined, ArrowLeftOutlined, CheckCircleOutlined } from '@ant-design/icons';
import { workflowApi } from '@/api/workflow';
import type { FormFieldSchema } from '@/types';

const { Dragger } = Upload;
const { TextArea } = Input;
const { Text } = Typography;
const appleFont = "-apple-system, BlinkMacSystemFont, 'Inter', 'Noto Sans SC', sans-serif";

const appleCard: React.CSSProperties = {
  background: '#FFFFFF',
  borderRadius: 16,
  boxShadow: '0 2px 8px rgba(0,0,0,0.04), 0 4px 16px rgba(0,0,0,0.06)',
  border: 'none',
};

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
    <div style={{ padding: 24, maxWidth: 900, margin: '0 auto', fontFamily: appleFont }}>
      <h2 style={{ fontSize: 22, fontWeight: 700, marginBottom: 4, color: '#1D1D1F', letterSpacing: -0.5 }}>创建 AI 应用</h2>
      <p style={{ color: '#86868B', marginBottom: 24, fontSize: 14 }}>从 ComfyUI 工作流 JSON 创建可交互的 AI 应用</p>

      <Steps
        current={currentStep}
        items={steps}
        style={{ marginBottom: 28 }}
      />

      {currentStep === 0 && (
        <div style={{ ...appleCard, padding: 32 }}>
          <Dragger
            accept=".json"
            beforeUpload={handleFileUpload}
            showUploadList={false}
            multiple={false}
            style={{
              padding: '40px 0',
              borderRadius: 12,
              background: '#F5F5F7',
              border: '2px dashed #D2D2D7',
            }}
          >
            <p className="ant-upload-drag-icon">
              <CloudUploadOutlined style={{ fontSize: 48, color: '#007AFF' }} />
            </p>
            <p className="ant-upload-text" style={{ color: '#1D1D1F', fontWeight: 500, fontSize: 15 }}>
              点击或拖拽 ComfyUI JSON 文件到此处
            </p>
            <p className="ant-upload-hint" style={{ color: '#86868B' }}>
              支持 API 格式和前端格式的 ComfyUI 工作流 JSON
            </p>
          </Dragger>

          <div style={{ textAlign: 'center', margin: '20px 0', color: '#86868B', fontSize: 13, fontWeight: 500 }}>
            或者直接粘贴 JSON
          </div>

          <TextArea
            rows={8}
            value={jsonText}
            onChange={(e) => setJsonText(e.target.value)}
            placeholder='粘贴 ComfyUI 工作流 JSON 内容...'
            style={{
              fontFamily: "SF Mono, 'Menlo', 'Consolas', monospace",
              fontSize: 12,
              borderRadius: 12,
            }}
          />

          <div style={{ textAlign: 'center', marginTop: 20 }}>
            <Button
              type="primary"
              onClick={handleJsonTextSubmit}
              disabled={!jsonText.trim()}
              style={{
                borderRadius: 12,
                height: 44,
                paddingInline: 32,
                fontWeight: 600,
                background: jsonText.trim() ? 'linear-gradient(135deg, #007AFF, #5856D6)' : undefined,
                border: 'none',
                boxShadow: jsonText.trim() ? '0 4px 12px rgba(0,122,255,0.3)' : undefined,
              }}
            >
              解析工作流
            </Button>
          </div>
        </div>
      )}

      {currentStep === 1 && (
        <div style={{ ...appleCard, padding: 24, marginBottom: 16 }}>
          <h3 style={{ fontSize: 17, fontWeight: 600, color: '#1D1D1F', marginBottom: 20 }}>应用信息</h3>
          <Form layout="vertical">
            <Form.Item label={<span style={{ fontWeight: 500, color: '#1D1D1F' }}>应用名称</span>} required>
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="输入应用名称"
                maxLength={100}
                style={{ borderRadius: 8, height: 40 }}
              />
            </Form.Item>
            <Form.Item label={<span style={{ fontWeight: 500, color: '#1D1D1F' }}>应用描述</span>}>
              <TextArea
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="描述应用的功能和用途"
                style={{ borderRadius: 8 }}
              />
            </Form.Item>
          </Form>
        </div>
      )}

      {currentStep === 1 && formSchema.length > 0 && (
        <div style={{ ...appleCard, padding: 24 }}>
          <h3 style={{ fontSize: 17, fontWeight: 600, color: '#1D1D1F', marginBottom: 20 }}>表单字段配置</h3>
          <List
            dataSource={formSchema}
            renderItem={(field) => {
              const key = `${field.node_id}.${field.field}`;
              return (
                <List.Item
                  style={{ borderBottom: '1px solid #F0F0F0', padding: '12px 0' }}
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
                          style={{ width: 240, borderRadius: 8 }}
                          size="small"
                        />
                        <Tag style={{
                          margin: 0,
                          borderRadius: 20,
                          background: 'rgba(0,122,255,0.08)',
                          color: '#007AFF',
                          border: 'none',
                          fontSize: 11,
                        }}>
                          {field.type}
                        </Tag>
                        <Tag style={{
                          margin: 0,
                          borderRadius: 20,
                          background: field.group === 'basic' ? 'rgba(0,122,255,0.08)' : 'rgba(142,142,147,0.1)',
                          color: field.group === 'basic' ? '#007AFF' : '#8E8E93',
                          border: 'none',
                          fontSize: 11,
                        }}>
                          {field.group === 'basic' ? '基本' : '高级'}
                        </Tag>
                      </Space>
                    }
                    description={<span style={{ color: '#86868B', fontSize: 12 }}>节点: {field.node_id} | 字段: {field.field}</span>}
                  />
                </List.Item>
              );
            }}
          />
        </div>
      )}

      {currentStep === 1 && (
        <div style={{ textAlign: 'center', marginTop: 28 }}>
          <Space size={12}>
            <Button
              icon={<ArrowLeftOutlined />}
              onClick={() => setCurrentStep(0)}
              style={{ borderRadius: 12, height: 44, paddingInline: 24, fontWeight: 500 }}
            >
              上一步
            </Button>
            <Button
              type="primary"
              icon={<CheckCircleOutlined />}
              onClick={handleCreate}
              loading={creating}
              style={{
                borderRadius: 12,
                height: 44,
                paddingInline: 32,
                fontWeight: 600,
                background: 'linear-gradient(135deg, #007AFF, #5856D6)',
                border: 'none',
                boxShadow: '0 4px 12px rgba(0,122,255,0.3)',
              }}
            >
              创建应用
            </Button>
          </Space>
        </div>
      )}
    </div>
  );
}

export default CreateAppPage;
