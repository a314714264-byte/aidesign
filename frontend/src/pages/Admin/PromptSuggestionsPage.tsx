import { useState, useEffect } from 'react';
import {
  Card, Table, Tag, Typography, App, Button, Popconfirm, Space, Modal, Form, Input, Select, InputNumber, Switch,
} from 'antd';
import {
  ReloadOutlined, PlusOutlined, EditOutlined, DeleteOutlined, BulbOutlined,
} from '@ant-design/icons';
import {
  getPromptSuggestions, createPromptSuggestion, updatePromptSuggestion, deletePromptSuggestion,
  type PromptSuggestion,
} from '@/api/admin';

const { Title, Paragraph } = Typography;
const { TextArea } = Input;

const appleCardStyle: React.CSSProperties = {
  background: '#fff',
  borderRadius: 16,
  boxShadow: '0 2px 8px rgba(0,0,0,0.04), 0 4px 16px rgba(0,0,0,0.06)',
  border: 'none',
  padding: 24,
};

const typeColorMap: Record<string, { bg: string; color: string; label: string }> = {
  image: { bg: '#D1E8FF', color: '#003C78', label: '图片' },
  video: { bg: '#E8DEFF', color: '#3B1F7E', label: '视频' },
  all: { bg: '#BCE4F6', color: '#003E5D', label: '通用' },
};

function PromptSuggestionsPage() {
  const [items, setItems] = useState<PromptSuggestion[]>([]);
  const [loading, setLoading] = useState(true);
  const [typeFilter, setTypeFilter] = useState<string>('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<PromptSuggestion | null>(null);
  const [form] = Form.useForm();
  const [submitLoading, setSubmitLoading] = useState(false);
  const { message } = App.useApp();

  useEffect(() => {
    fetchItems();
  }, [typeFilter]);

  const fetchItems = async () => {
    setLoading(true);
    try {
      const data = await getPromptSuggestions(typeFilter || undefined);
      setItems(data);
    } catch {
      message.error('获取提示词推荐失败');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (values: { title: string; prompt: string; type: string; sort_order: number; is_active: boolean }) => {
    try {
      setSubmitLoading(true);
      if (editingItem) {
        await updatePromptSuggestion(editingItem.id, values);
        message.success('更新成功');
      } else {
        await createPromptSuggestion(values);
        message.success('创建成功');
      }
      setModalOpen(false);
      setEditingItem(null);
      form.resetFields();
      fetchItems();
    } catch {
      message.error(editingItem ? '更新失败' : '创建失败');
    } finally {
      setSubmitLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deletePromptSuggestion(id);
      message.success('删除成功');
      fetchItems();
    } catch {
      message.error('删除失败');
    }
  };

  const openEditModal = (record: PromptSuggestion) => {
    setEditingItem(record);
    form.setFieldsValue(record);
    setModalOpen(true);
  };

  const openCreateModal = () => {
    setEditingItem(null);
    form.resetFields();
    form.setFieldsValue({ type: 'image', sort_order: 0, is_active: true });
    setModalOpen(true);
  };

  const filterButtonStyle = (active: boolean): React.CSSProperties => ({
    borderRadius: 20,
    fontWeight: active ? 600 : 400,
    fontSize: 13,
    ...(active
      ? { background: '#007AFF', borderColor: '#007AFF', color: '#fff' }
      : { background: '#F5F5F7', borderColor: 'transparent', color: '#1D1D1F' }),
  });

  const columns = [
    {
      title: '标题',
      dataIndex: 'title',
      key: 'title',
      width: 160,
      render: (title: string) => <span style={{ fontWeight: 600, color: '#1D1D1F' }}>{title}</span>,
    },
    {
      title: '提示词',
      dataIndex: 'prompt',
      key: 'prompt',
      ellipsis: true,
      render: (prompt: string) => (
        <span style={{ color: '#6E6E73', fontSize: 13 }}>{prompt}</span>
      ),
    },
    {
      title: '适用类型',
      dataIndex: 'type',
      key: 'type',
      width: 100,
      render: (type: string) => {
        const info = typeColorMap[type] || { bg: '#E8E8ED', color: '#6E6E73', label: type };
        return (
          <span style={{
            display: 'inline-block',
            borderRadius: 20,
            padding: '2px 12px',
            fontSize: 13,
            fontWeight: 500,
            background: info.bg,
            color: info.color,
          }}>
            {info.label}
          </span>
        );
      },
    },
    {
      title: '排序',
      dataIndex: 'sort_order',
      key: 'sort_order',
      width: 70,
      render: (v: number) => <span style={{ color: '#86868B' }}>{v}</span>,
    },
    {
      title: '状态',
      dataIndex: 'is_active',
      key: 'is_active',
      width: 70,
      render: (isActive: boolean) => (
        <span style={{
          display: 'inline-block',
          borderRadius: 20,
          padding: '2px 12px',
          fontSize: 13,
          fontWeight: 500,
          background: isActive ? '#D1FADF' : '#E8E8ED',
          color: isActive ? '#054F31' : '#6E6E73',
        }}>
          {isActive ? '启用' : '禁用'}
        </span>
      ),
    },
    {
      title: '操作',
      key: 'action',
      width: 150,
      render: (_: unknown, record: PromptSuggestion) => (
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
          <Popconfirm title="确定删除该提示词推荐吗？" onConfirm={() => handleDelete(record.id)}>
            <Button type="link" size="small" danger icon={<DeleteOutlined />}>
              删除
            </Button>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <div style={{ fontFamily: "-apple-system, BlinkMacSystemFont, 'Inter', 'Noto Sans SC', sans-serif" }}>
      <div style={{ marginBottom: 24 }}>
        <Title level={3} style={{ marginBottom: 4, color: '#1D1D1F', fontWeight: 700 }}>
          <BulbOutlined style={{ color: '#FF9500', marginRight: 8 }} />
          提示词推荐管理
        </Title>
        <Paragraph style={{ color: '#86868B', fontSize: 15 }}>
          管理用户端的提示词推荐，用户点击即可快速填入提示词
        </Paragraph>
      </div>

      <div style={appleCardStyle}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <Space>
            <Button style={filterButtonStyle(typeFilter === '')} onClick={() => setTypeFilter('')}>全部</Button>
            <Button style={filterButtonStyle(typeFilter === 'image')} onClick={() => setTypeFilter('image')}>图片</Button>
            <Button style={filterButtonStyle(typeFilter === 'video')} onClick={() => setTypeFilter('video')}>视频</Button>
            <Button style={filterButtonStyle(typeFilter === 'all')} onClick={() => setTypeFilter('all')}>通用</Button>
          </Space>
          <Space>
            <Button
              icon={<ReloadOutlined />}
              onClick={fetchItems}
              style={{ borderRadius: 8, borderColor: '#D1D1D6' }}
            >
              刷新
            </Button>
            <Button
              type="primary"
              icon={<PlusOutlined />}
              onClick={openCreateModal}
              style={{
                background: '#007AFF',
                borderColor: '#007AFF',
                borderRadius: 8,
                boxShadow: '0 1px 3px rgba(0,122,255,0.3)',
              }}
            >
              新增推荐
            </Button>
          </Space>
        </div>

        <Table
          columns={columns}
          dataSource={items}
          rowKey="id"
          loading={loading}
          pagination={{ pageSize: 20, showTotal: (t) => `共 ${t} 条` }}
          locale={{ emptyText: '暂无提示词推荐，点击「新增推荐」添加' }}
          scroll={{ x: 1000 }}
        />
      </div>

      <Modal
        title={<span style={{ fontWeight: 600, color: '#1D1D1F', fontSize: 17 }}>{editingItem ? '编辑提示词推荐' : '新增提示词推荐'}</span>}
        open={modalOpen}
        onCancel={() => { setModalOpen(false); setEditingItem(null); form.resetFields(); }}
        onOk={() => form.submit()}
        confirmLoading={submitLoading}
        okText={editingItem ? '保存' : '创建'}
        cancelText="取消"
        width={600}
        styles={{ content: { borderRadius: 20, padding: 24 } }}
        okButtonProps={{
          style: {
            background: '#007AFF',
            borderColor: '#007AFF',
            borderRadius: 8,
            height: 40,
            paddingInline: 24,
            fontWeight: 600,
          },
        }}
        cancelButtonProps={{ style: { borderRadius: 8, height: 40 } }}
      >
        <Form form={form} onFinish={handleSubmit} layout="vertical" style={{ marginTop: 16 }}>
          <Form.Item
            name="title"
            label={<span style={{ color: '#1D1D1F', fontWeight: 500 }}>标题</span>}
            rules={[{ required: true, message: '请输入标题' }]}
          >
            <Input placeholder="如：赛博朋克城市" maxLength={100} style={{ borderRadius: 8 }} />
          </Form.Item>
          <Form.Item
            name="prompt"
            label={<span style={{ color: '#1D1D1F', fontWeight: 500 }}>提示词内容</span>}
            rules={[{ required: true, message: '请输入提示词' }]}
          >
            <TextArea placeholder="如：A futuristic cyberpunk cityscape at night, neon lights reflecting on wet streets..." rows={4} style={{ borderRadius: 8 }} />
          </Form.Item>
          <Space style={{ width: '100%' }} size="large">
            <Form.Item name="type" label={<span style={{ color: '#1D1D1F', fontWeight: 500 }}>适用类型</span>} rules={[{ required: true }]} style={{ width: 200 }}>
              <Select style={{ width: '100%', borderRadius: 8 }}>
                <Select.Option value="image">图片生成</Select.Option>
                <Select.Option value="video">视频生成</Select.Option>
                <Select.Option value="all">通用</Select.Option>
              </Select>
            </Form.Item>
            <Form.Item name="sort_order" label={<span style={{ color: '#1D1D1F', fontWeight: 500 }}>排序（越小越靠前）</span>} style={{ width: 200 }}>
              <InputNumber min={0} style={{ width: '100%', borderRadius: 8 }} />
            </Form.Item>
            <Form.Item name="is_active" label={<span style={{ color: '#1D1D1F', fontWeight: 500 }}>启用</span>} valuePropName="checked" style={{ width: 100 }}>
              <Switch />
            </Form.Item>
          </Space>
        </Form>
      </Modal>
    </div>
  );
}

export default PromptSuggestionsPage;
