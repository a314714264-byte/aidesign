import { useState, useEffect, useRef } from 'react';
import {
  Card,
  Form,
  Select,
  Input,
  Button,
  Row,
  Col,
  App,
  Tag,
  InputNumber,
  Spin,
  Upload,
  Image,
} from 'antd';
import {
  PictureOutlined,
  ThunderboltOutlined,
  UploadOutlined,
  PlusOutlined,
  DeleteOutlined,
} from '@ant-design/icons';
import { useAuthStore } from '@/store/authStore';
import { generateImage, getTaskStatus, getHistory } from '@/api/generate';
import { getModelList, getModelParams } from '@/api/models';
import { getPromptSuggestions } from '@/api/promptSuggestion';
import { uploadImage } from '@/api/upload';
import TaskCard from '@/components/TaskCard';
import type { GenerationTask, Model, ModelDetail, ModelParamConfig } from '@/types';

const { TextArea } = Input;

const appleFont = `-apple-system, BlinkMacSystemFont, 'Inter', 'Noto Sans SC', sans-serif`;

function ImageGeneratePage() {
  const { user, refreshCredits } = useAuthStore();
  const [form] = Form.useForm();
  const { message } = App.useApp();
  const [loading, setLoading] = useState(false);
  const [models, setModels] = useState<Model[]>([]);
  const [tasks, setTasks] = useState<GenerationTask[]>([]);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [selectedModelId, setSelectedModelId] = useState<string>('');
  const [modelDetail, setModelDetail] = useState<ModelDetail | null>(null);
  const [loadingParams, setLoadingParams] = useState(false);
  const [referenceImages, setReferenceImages] = useState<string[]>([]);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [historyLoading, setHistoryLoading] = useState(true);
  const intervalsRef = useRef<ReturnType<typeof setInterval>[]>([]);

  useEffect(() => {
    loadModels();
    loadSuggestions();
    loadHistory();
    return () => {
      intervalsRef.current.forEach((id) => clearInterval(id));
    };
  }, []);

  const loadHistory = async () => {
    try {
      const data = await getHistory({ type: 'image', page: 1, page_size: 100 });
      setTasks((prev) => {
        const historyIds = new Set(data.items.map((t) => t.id));
        const localOnly = prev.filter((t) => !historyIds.has(t.id));
        return [...localOnly, ...data.items];
      });
      data.items.forEach((task) => {
        if (task.status === 'pending' || task.status === 'processing') {
          pollTaskStatus(task.id);
        }
      });
    } catch {
    } finally {
      setHistoryLoading(false);
    }
  };

  const loadModels = async () => {
    try {
      const data = await getModelList('image');
      setModels(data);
      if (data.length > 0) {
        setSelectedModelId(data[0].id);
        form.setFieldsValue({ model_id: data[0].id });
        loadModelParams(data[0].id);
      }
    } catch {
      message.error('加载模型列表失败');
    }
  };

  const loadSuggestions = async () => {
    try {
      const data = await getPromptSuggestions('image');
      setSuggestions(data.map((s: { prompt: string }) => s.prompt));
    } catch {}
  };

  const loadModelParams = async (modelId: string) => {
    setLoadingParams(true);
    try {
      const detail = await getModelParams(modelId);
      setModelDetail(detail);
      const defaults: Record<string, any> = {};
      if (detail.config?.supported_params) {
        for (const [key, param] of Object.entries(detail.config.supported_params)) {
          const p = param as ModelParamConfig;
          if (p.default !== undefined) {
            defaults[key] = p.default;
          }
        }
      }
      form.setFieldsValue(defaults);
    } catch {
      setModelDetail(null);
    } finally {
      setLoadingParams(false);
    }
  };

  const handleModelChange = (modelId: string) => {
    setSelectedModelId(modelId);
    setModelDetail(null);
    setReferenceImages([]);
    loadModelParams(modelId);
  };

  const handleGenerate = async (values: any) => {
    if (!user) return;
    const requiredCredits = modelDetail?.base_cost ?? 1;
    if (user.credits < requiredCredits) {
      message.warning(`积分不足，需要 ${requiredCredits} 积分，当前余额 ${user.credits}`);
      return;
    }
    setLoading(true);
    try {
      const { model_id, prompt, negative_prompt, ...restParams } = values;
      const params: Record<string, unknown> = {};
      if (modelDetail?.config?.supported_params) {
        for (const key of Object.keys(modelDetail.config.supported_params)) {
          if (restParams[key] !== undefined && restParams[key] !== null) {
            params[key] = restParams[key];
          }
        }
      }
      const task = await generateImage({
        model_id,
        prompt,
        negative_prompt,
        images: referenceImages.length > 0 ? referenceImages : undefined,
        params,
      });
      setTasks((prev) => [task, ...prev]);
      message.success('任务已提交，正在生成中...');
      refreshCredits();
      pollTaskStatus(task.id);
    } catch (error: any) {
      message.error(error?.response?.data?.detail || '生成失败');
    } finally {
      setLoading(false);
    }
  };

  const handleSuggestionClick = (prompt: string) => {
    form.setFieldsValue({ prompt });
  };

  const pollTaskStatus = (taskId: string) => {
    const interval = setInterval(async () => {
      try {
        const updated = await getTaskStatus(taskId);
        setTasks((prev) =>
          prev.map((t) => (t.id === taskId ? { ...t, ...updated } : t))
        );
        if (updated.status === 'completed' || updated.status === 'failed') {
          clearInterval(interval);
          intervalsRef.current = intervalsRef.current.filter((id) => id !== interval);
          refreshCredits();
        }
      } catch {
        clearInterval(interval);
        intervalsRef.current = intervalsRef.current.filter((id) => id !== interval);
      }
    }, 5000);
    intervalsRef.current.push(interval);
  };

  const renderParamField = (key: string, param: ModelParamConfig) => {
    const labelStyle = { fontWeight: 600 as const, fontSize: 13, fontFamily: appleFont, color: '#1D1D1F' };

    if (param.type === 'select' && param.options) {
      return (
        <Form.Item
          name={key}
          label={<span style={labelStyle}>{param.label}</span>}
          tooltip={param.description}
        >
          <Select placeholder={`选择${param.label}`}>
            {param.options.map((opt) => (
              <Select.Option key={String(opt.value)} value={opt.value}>
                {opt.label}{opt.cost !== undefined ? ` (${opt.cost}积分)` : ''}
              </Select.Option>
            ))}
          </Select>
        </Form.Item>
      );
    }

    if (param.type === 'number') {
      return (
        <Form.Item
          name={key}
          label={<span style={labelStyle}>{param.label}</span>}
          tooltip={param.description}
        >
          <InputNumber
            min={param.min}
            max={param.max}
            step={param.step || 1}
            placeholder={`输入${param.label}`}
            style={{ width: '100%' }}
          />
        </Form.Item>
      );
    }

    if (param.type === 'slider') {
      return (
        <Form.Item
          name={key}
          label={<span style={labelStyle}>{param.label}</span>}
          tooltip={param.description}
        >
          <InputNumber
            min={param.min}
            max={param.max}
            step={param.step || 1}
            placeholder={`输入${param.label}`}
            style={{ width: '100%' }}
          />
        </Form.Item>
      );
    }

    return (
      <Form.Item
        name={key}
        label={<span style={labelStyle}>{param.label}</span>}
        tooltip={param.description}
      >
        <Input placeholder={`输入${param.label}`} />
      </Form.Item>
    );
  };

  const renderDynamicParams = () => {
    if (!modelDetail?.config?.supported_params) return null;

    const entries = Object.entries(modelDetail.config.supported_params);
    if (entries.length === 0) return null;

    return (
      <>
        {entries.map(([key, param]) => (
          <div key={key}>
            {renderParamField(key, param as ModelParamConfig)}
          </div>
        ))}
      </>
    );
  };

  const currentModel = models.find((m) => m.id === selectedModelId);

  return (
    <div style={{ padding: '24px', background: '#F5F5F7', minHeight: '100%' }}>
      <div style={{ marginBottom: 24 }}>
        <h1 style={{ fontFamily: appleFont, fontSize: 28, fontWeight: 700, color: '#1D1D1F', margin: 0 }}>
          图片生成
        </h1>
        <p style={{ fontFamily: appleFont, fontSize: 15, color: '#86868B', marginTop: 4 }}>
          输入文字描述，AI 为你创造精美图片
        </p>
      </div>

      <Row gutter={[24, 24]}>
        <Col xs={24} lg={10}>
          <Card
            style={{
              borderRadius: 16,
              border: 'none',
              boxShadow: '0 2px 8px rgba(0,0,0,0.04), 0 4px 16px rgba(0,0,0,0.06)',
            }}
            styles={{ body: { padding: 24 } }}
          >
            <Form
              form={form}
              onFinish={handleGenerate}
              layout="vertical"
            >
              <Form.Item
                name="model_id"
                label={
                  <span style={{ fontWeight: 600, fontSize: 13, fontFamily: appleFont, color: '#1D1D1F' }}>
                    模型
                  </span>
                }
                rules={[{ required: true, message: '请选择模型' }]}
              >
                <Select
                  placeholder="选择生成模型"
                  onChange={handleModelChange}
                >
                  {models.map((model) => (
                    <Select.Option key={model.id} value={model.id}>
                      {model.name} ({model.base_cost}积分起)
                    </Select.Option>
                  ))}
                </Select>
              </Form.Item>

              {currentModel?.description && (
                <p style={{ color: '#86868B', fontSize: 13, fontFamily: appleFont, marginTop: -8, marginBottom: 16 }}>
                  {currentModel.description}
                </p>
              )}

              <Form.Item
                name="prompt"
                label={
                  <span style={{ fontWeight: 600, fontSize: 13, fontFamily: appleFont, color: '#1D1D1F' }}>
                    提示词
                  </span>
                }
                rules={[{ required: true, message: '请输入提示词' }]}
              >
                <TextArea
                  rows={4}
                  placeholder="描述你想要生成的图片..."
                  maxLength={modelDetail?.config?.max_prompt_length || 6000}
                  showCount
                  style={{ borderRadius: 8, fontFamily: appleFont }}
                />
              </Form.Item>

              {suggestions.length > 0 && (
                <div style={{ marginBottom: 16 }}>
                  <p style={{ fontSize: 13, color: '#86868B', fontFamily: appleFont, marginBottom: 8 }}>
                    推荐提示词
                  </p>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                    {suggestions.slice(0, 6).map((s, i) => (
                      <Tag
                        key={i}
                        style={{
                          cursor: 'pointer',
                          borderRadius: 20,
                          margin: 0,
                          padding: '2px 12px',
                          fontSize: 12,
                          fontFamily: appleFont,
                          background: 'rgba(0,122,255,0.08)',
                          color: '#007AFF',
                          border: 'none',
                        }}
                        onClick={() => handleSuggestionClick(s)}
                      >
                        {s.length > 20 ? s.substring(0, 20) + '...' : s}
                      </Tag>
                    ))}
                  </div>
                </div>
              )}

              {modelDetail?.config?.max_negative_prompt_length !== undefined && (
                <Form.Item
                  name="negative_prompt"
                  label={
                    <span style={{ fontWeight: 600, fontSize: 13, fontFamily: appleFont, color: '#1D1D1F' }}>
                      反向提示词
                    </span>
                  }
                >
                  <TextArea
                    rows={2}
                    placeholder="描述你不想出现的内容..."
                    maxLength={modelDetail.config.max_negative_prompt_length}
                    showCount
                    style={{ borderRadius: 8, fontFamily: appleFont }}
                  />
                </Form.Item>
              )}

              {/* 参考图上传（模型支持 img2img 时显示） */}
              {modelDetail?.config?.supported_modes?.includes('img2img') && (
                <div style={{ marginBottom: 16 }}>
                  <p style={{ fontWeight: 600, fontSize: 13, fontFamily: appleFont, color: '#1D1D1F', marginBottom: 8 }}>
                    参考图
                  </p>
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'flex-start' }}>
                    {referenceImages.map((url, idx) => (
                      <div
                        key={idx}
                        style={{
                          position: 'relative', width: 64, height: 64,
                          borderRadius: 8, overflow: 'hidden', border: '1px solid rgba(0,0,0,0.06)',
                        }}
                      >
                        <Image
                          src={url.startsWith('/') ? url : url}
                          alt={`参考图${idx + 1}`}
                          style={{ width: 64, height: 64, objectFit: 'cover' }}
                          preview={{ mask: '查看' }}
                        />
                        <Button
                          type="text" size="small" danger
                          icon={<DeleteOutlined />}
                          style={{ position: 'absolute', top: 0, right: 0, background: 'rgba(0,0,0,0.4)', color: '#fff', borderRadius: '0 0 0 8px' }}
                          onClick={() => setReferenceImages(prev => prev.filter((_, i) => i !== idx))}
                        />
                      </div>
                    ))}
                    {referenceImages.length < (modelDetail?.config?.max_images || 4) && (
                      <Upload
                        accept="image/*"
                        showUploadList={false}
                        beforeUpload={async (file) => {
                          if (file.size > 30 * 1024 * 1024) {
                            message.error('图片不能超过30MB');
                            return false;
                          }
                          setUploadingImage(true);
                          try {
                            const res = await uploadImage(file);
                            setReferenceImages(prev => [...prev, res.url]);
                          } catch {
                            message.error('上传失败');
                          } finally {
                            setUploadingImage(false);
                          }
                          return false;
                        }}
                      >
                        <div
                          style={{
                            width: 64, height: 64, border: '1px dashed #D1D1D6', borderRadius: 8,
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                            cursor: uploadingImage ? 'wait' : 'pointer',
                            color: '#86868B', background: '#F5F5F7',
                          }}
                        >
                          {uploadingImage ? <Spin size="small" /> : <PlusOutlined style={{ fontSize: 20 }} />}
                        </div>
                      </Upload>
                    )}
                  </div>
                  <p style={{ color: '#86868B', fontSize: 12, fontFamily: appleFont, marginTop: 4 }}>
                    上传参考图进行图生图，最多 {modelDetail?.config?.max_images || 4} 张
                  </p>
                </div>
              )}

              <Spin spinning={loadingParams} tip="加载模型参数...">
                {renderDynamicParams()}
              </Spin>

              <Form.Item>
                <Button
                  type="primary"
                  htmlType="submit"
                  loading={loading}
                  icon={<ThunderboltOutlined />}
                  block
                  style={{
                    height: 44,
                    fontWeight: 600,
                    fontSize: 15,
                    fontFamily: appleFont,
                    borderRadius: 12,
                    background: 'linear-gradient(135deg, #007AFF, #5856D6)',
                    border: 'none',
                    boxShadow: '0 2px 8px rgba(0,122,255,0.3)',
                  }}
                >
                  生成图片
                </Button>
              </Form.Item>

              {user && (
                <p style={{ textAlign: 'center', color: '#86868B', fontSize: 13, fontFamily: appleFont }}>
                  当前积分：<span style={{ color: '#007AFF', fontWeight: 600 }}>{user.credits}</span>
                </p>
              )}
            </Form>
          </Card>
        </Col>

        <Col xs={24} lg={14}>
          <div style={{ marginBottom: 16 }}>
            <h2
              style={{
                fontFamily: appleFont,
                fontSize: 20,
                fontWeight: 700,
                color: '#1D1D1F',
              }}
            >
              生成结果
            </h2>
          </div>

          {historyLoading ? (
            <div
              style={{
                background: '#ffffff',
                borderRadius: 16,
                boxShadow: '0 2px 8px rgba(0,0,0,0.04), 0 4px 16px rgba(0,0,0,0.06)',
                padding: '48px 20px',
                textAlign: 'center',
              }}
            >
              <Spin size="large" />
              <p style={{ color: '#86868B', fontSize: 14, fontFamily: appleFont, marginTop: 16 }}>
                加载生成记录...
              </p>
            </div>
          ) : tasks.length === 0 ? (
            <div
              style={{
                background: '#ffffff',
                borderRadius: 16,
                boxShadow: '0 2px 8px rgba(0,0,0,0.04), 0 4px 16px rgba(0,0,0,0.06)',
                padding: '48px 20px',
                textAlign: 'center',
              }}
            >
              <PictureOutlined style={{ fontSize: 36, color: '#C7C7CC', marginBottom: 16 }} />
              <p style={{ color: '#86868B', fontSize: 15, fontFamily: appleFont }}>
                还没有生成任务，开始创作吧
              </p>
            </div>
          ) : (
            <Row gutter={[16, 16]}>
              {tasks.map((task) => (
                <Col xs={24} sm={12} key={task.id}>
                  <TaskCard task={task} />
                </Col>
              ))}
            </Row>
          )}
        </Col>
      </Row>
    </div>
  );
}

export default ImageGeneratePage;
