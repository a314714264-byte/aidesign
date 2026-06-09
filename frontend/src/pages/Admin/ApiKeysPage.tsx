import { useState, useEffect } from 'react';
import {
  Card,
  Table,
  Typography,
  Pagination,
  App,
  Button,
  Popconfirm,
  Space,
  Modal,
  Form,
  Input,
  Select,
  Tag,
} from 'antd';
import { ReloadOutlined, PlusOutlined, KeyOutlined, EditOutlined, DeleteOutlined } from '@ant-design/icons';
import type { ApiKey, Model } from '@/types';
import { getApiKeys, createApiKey, updateApiKey, deleteApiKey, updateApiKeyStatus } from '@/api/admin';
import { getModelList } from '@/api/models';

const { Title, Paragraph, Text } = Typography;

const APPLE_FONT = "-apple-system, BlinkMacSystemFont, 'Inter', 'Noto Sans SC', sans-serif";
const CARD_SHADOW = '0 2px 8px rgba(0,0,0,0.04), 0 4px 16px rgba(0,0,0,0.06)';

function ApiKeysPage() {
  const [apiKeys, setApiKeys] = useState<ApiKey[]>([]);
  const [models, setModels] = useState<Model[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize] = useState(10);
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editingKey, setEditingKey] = useState<ApiKey | null>(null);
  const [addForm] = Form.useForm();
  const [editForm] = Form.useForm();
  const [submitLoading, setSubmitLoading] = useState(false);
  const { message } = App.useApp();

  useEffect(() => {
    fetchApiKeys();
    fetchModels();
  }, [page]);

  const fetchApiKeys = async () => {
    setLoading(true);
    try {
      const result = await getApiKeys({ page, page_size: pageSize });
      if (Array.isArray(result)) {
        setApiKeys(result);
        setTotal(result.length);
      } else {
        setApiKeys((result as any).items || []);
        setTotal((result as any).total || 0);
      }
    } catch {
      message.error('获取 API Key 列表失败');
    } finally {
      setLoading(false);
    }
  };

  const fetchModels = async () => {
    try {
      const data = await getModelList();
      setModels(data);
    } catch {
    }
  };

  const handleCreate = async (values: { model_id: string; api_key: string }) => {
    try {
      setSubmitLoading(true);
      await createApiKey(values.model_id, values.api_key);
      message.success('API Key 创建成功');
      setAddModalOpen(false);
      addForm.resetFields();
      fetchApiKeys();
    } catch (error: unknown) {
      const err = error as { response?: { data?: { detail?: string; message?: string } } };
      message.error(err.response?.data?.detail || err.response?.data?.message || '创建失败');
    } finally {
      setSubmitLoading(false);
    }
  };

  const handleEdit = async (values: { model_id: string; api_key: string }) => {
    if (!editingKey) return;
    try {
      setSubmitLoading(true);
      await updateApiKey(editingKey.id, values.model_id, values.api_key);
      message.success('API Key 更新成功');
      setEditModalOpen(false);
      setEditingKey(null);
      editForm.resetFields();
      fetchApiKeys();
    } catch (error: unknown) {
      const err = error as { response?: { data?: { detail?: string; message?: string } } };
      message.error(err.response?.data?.detail || err.response?.data?.message || '更新失败');
    } finally {
      setSubmitLoading(false);
    }
  };

  const handleDelete = async (keyId: string) => {
    try {
      await deleteApiKey(keyId);
      message.success('API Key 已删除');
      fetchApiKeys();
    } catch {
      message.error('删除失败');
    }
  };

  const handleToggleStatus = async (keyId: string, isActive: boolean) => {
    try {
      await updateApiKeyStatus(keyId, !isActive);
      message.success('状态更新成功');
      fetchApiKeys();
    } catch {
      message.error('更新失败');
    }
  };

  const openEditModal = (record: ApiKey) => {
    setEditingKey(record);
    editForm.setFieldsValue({
      model_id: record.model_id,
      api_key: '',
    });
    setEditModalOpen(true);
  };

  const columns = [
    {
      title: 'ID',
      dataIndex: 'id',
      key: 'id',
      width: 70,
      ellipsis: true,
    },
    {
      title: '关联模型',
      dataIndex: 'model_name',
      key: 'model_name',
      width: 160,
      render: (name: string) => <span style={{ fontWeight: 500, color: '#1D1D1F' }}>{name || '-'}</span>,
    },
    {
      title: 'API Key',
      dataIndex: 'masked_key',
      key: 'masked_key',
      width: 200,
      render: (key: string) => (
        <span style={{
          display: 'inline-block',
          padding: '2px 12px',
          borderRadius: 20,
          fontSize: 12,
          fontWeight: 500,
          background: '#F5F5F7',
          color: '#1D1D1F',
          fontFamily: APPLE_FONT,
          letterSpacing: 0.5,
        }}>
          {key}
        </span>
      ),
    },
    {
      title: '状态',
      dataIndex: 'is_active',
      key: 'is_active',
      width: 80,
      render: (isActive: boolean) => (
        <span style={{
          display: 'inline-block',
          padding: '2px 10px',
          borderRadius: 20,
          fontSize: 12,
          fontWeight: 500,
          background: isActive ? 'rgba(52,199,89,0.1)' : 'rgba(255,59,48,0.1)',
          color: isActive ? '#34C759' : '#FF3B30',
        }}>
          {isActive ? '启用' : '禁用'}
        </span>
      ),
    },
    {
      title: '创建时间',
      dataIndex: 'created_at',
      key: 'created_at',
      width: 180,
      render: (val: string) => new Date(val).toLocaleString('zh-CN'),
    },
    {
      title: '操作',
      key: 'action',
      width: 220,
      render: (_: unknown, record: ApiKey) => (
        <Space size={4}>
          <Button
            type="link"
            size="small"
            icon={<EditOutlined />}
            onClick={() => openEditModal(record)}
            style={{ color: '#007AFF' }}
          >
            编辑
          </Button>
          <Popconfirm
            title={`确定要${record.is_active ? '禁用' : '启用'}该 Key 吗？`}
            onConfirm={() => handleToggleStatus(record.id, record.is_active)}
          >
            <Button type="link" size="small" danger={record.is_active}>
              {record.is_active ? '禁用' : '启用'}
            </Button>
          </Popconfirm>
          <Popconfirm
            title="确定要删除该 API Key 吗？删除后不可恢复。"
            onConfirm={() => handleDelete(record.id)}
          >
            <Button type="link" size="small" danger icon={<DeleteOutlined />}>
              删除
            </Button>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <div>
      <div style={{ marginBottom: 24 }}>
        <Title level={3} style={{ marginBottom: 4, fontFamily: APPLE_FONT, color: '#1D1D1F' }}>
          <KeyOutlined style={{ color: '#007AFF', marginRight: 8 }} />
          API Key 管理
        </Title>
        <Paragraph style={{ color: '#86868B', fontFamily: APPLE_FONT }}>管理各模型的 API 访问密钥，支持创建、编辑、替换和删除</Paragraph>
      </div>

      <Card style={{ borderRadius: 16, boxShadow: CARD_SHADOW, border: 'none' }} styles={{ body: { padding: 24 } }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: 16,
          }}
        >
          <Text type="secondary" style={{ fontFamily: APPLE_FONT }}>共 {total} 个 API Key</Text>
          <Space>
            <Button icon={<ReloadOutlined />} onClick={fetchApiKeys} style={{ borderRadius: 8 }}>
              刷新
            </Button>
            <Button
              type="primary"
              icon={<PlusOutlined />}
              onClick={() => setAddModalOpen(true)}
              style={{ borderRadius: 8 }}
            >
              创建 API Key
            </Button>
          </Space>
        </div>

        <Table
          columns={columns}
          dataSource={apiKeys}
          rowKey="id"
          loading={loading}
          pagination={false}
          locale={{ emptyText: '暂无 API Key 数据' }}
          scroll={{ x: 1200 }}
        />

        <div style={{ textAlign: 'center', marginTop: 16 }}>
          <Pagination
            current={page}
            pageSize={pageSize}
            total={total}
            onChange={setPage}
            showTotal={(t) => `共 ${t} 条记录`}
          />
        </div>
      </Card>

      <Modal
        title={<span style={{ fontFamily: APPLE_FONT, fontWeight: 600 }}>创建 API Key</span>}
        open={addModalOpen}
        onCancel={() => {
          setAddModalOpen(false);
          addForm.resetFields();
        }}
        onOk={() => addForm.submit()}
        confirmLoading={submitLoading}
        okText="创建"
        cancelText="取消"
        styles={{ content: { borderRadius: 20 } }}
      >
        <Form form={addForm} onFinish={handleCreate} layout="vertical">
          <Form.Item
            name="model_id"
            label="关联模型"
            rules={[{ required: true, message: '请选择模型' }]}
          >
            <Select
              placeholder="请选择关联的模型"
              style={{ width: '100%' }}
              size="large"
            >
              {models.map((model) => (
                <Select.Option key={model.id} value={model.id}>
                  <Space>
                    <span style={{
                      display: 'inline-block',
                      padding: '1px 8px',
                      borderRadius: 20,
                      fontSize: 11,
                      fontWeight: 500,
                      background: model.type === 'image' ? 'rgba(0,122,255,0.1)' : 'rgba(88,86,214,0.1)',
                      color: model.type === 'image' ? '#007AFF' : '#5856D6',
                    }}>
                      {model.type === 'image' ? '图片' : '视频'}
                    </span>
                    <span>{model.name}</span>
                  </Space>
                </Select.Option>
              ))}
            </Select>
          </Form.Item>
          <Form.Item
            name="api_key"
            label="API Key"
            rules={[{ required: true, message: '请输入 API Key' }, { min: 10, message: 'API Key 长度至少 10 位' }]}
          >
            <Input.Password placeholder="请输入 API Key" style={{ borderRadius: 8 }} />
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        title={<span style={{ fontFamily: APPLE_FONT, fontWeight: 600 }}>编辑 API Key</span>}
        open={editModalOpen}
        onCancel={() => {
          setEditModalOpen(false);
          setEditingKey(null);
          editForm.resetFields();
        }}
        onOk={() => editForm.submit()}
        confirmLoading={submitLoading}
        okText="保存"
        cancelText="取消"
        styles={{ content: { borderRadius: 20 } }}
      >
        <div style={{ marginBottom: 16, padding: '10px 14px', background: 'rgba(0,122,255,0.06)', borderRadius: 12, fontSize: 13, color: '#007AFF', fontFamily: APPLE_FONT }}>
          当前 Key：{editingKey?.masked_key}
        </div>
        <Form form={editForm} onFinish={handleEdit} layout="vertical">
          <Form.Item
            name="model_id"
            label="关联模型"
            rules={[{ required: true, message: '请选择模型' }]}
          >
            <Select
              placeholder="请选择关联的模型"
              style={{ width: '100%' }}
              size="large"
            >
              {models.map((model) => (
                <Select.Option key={model.id} value={model.id}>
                  <Space>
                    <span style={{
                      display: 'inline-block',
                      padding: '1px 8px',
                      borderRadius: 20,
                      fontSize: 11,
                      fontWeight: 500,
                      background: model.type === 'image' ? 'rgba(0,122,255,0.1)' : 'rgba(88,86,214,0.1)',
                      color: model.type === 'image' ? '#007AFF' : '#5856D6',
                    }}>
                      {model.type === 'image' ? '图片' : '视频'}
                    </span>
                    <span>{model.name}</span>
                  </Space>
                </Select.Option>
              ))}
            </Select>
          </Form.Item>
          <Form.Item
            name="api_key"
            label="新 API Key"
            rules={[{ required: true, message: '请输入新的 API Key' }, { min: 10, message: 'API Key 长度至少 10 位' }]}
          >
            <Input.Password placeholder="请输入新的 API Key 以替换现有 Key" style={{ borderRadius: 8 }} />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}

export default ApiKeysPage;
