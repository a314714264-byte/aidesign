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

  const columns = [
    {
      title: '标题',
      dataIndex: 'title',
      key: 'title',
      width: 160,
      render: (title: string) => <span style={{ fontWeight: 500 }}>{title}</span>,
    },
    {
      title: '提示词',
      dataIndex: 'prompt',
      key: 'prompt',
      ellipsis: true,
      render: (prompt: string) => (
        <span style={{ color: '#4B5563', fontSize: 13 }}>{prompt}</span>
      ),
    },
    {
      title: '适用类型',
      dataIndex: 'type',
      key: 'type',
      width: 100,
      render: (type: string) => {
        const map: Record<string, { color: string; label: string }> = {
          image: { color: '#4F46E5', label: '图片' },
          video: { color: '#7C3AED', label: '视频' },
          all: { color: '#0891B2', label: '通用' },
        };
        const info = map[type] || { color: '#6B7280', label: type };
        return <Tag color={info.color}>{info.label}</Tag>;
      },
    },
    {
      title: '排序',
      dataIndex: 'sort_order',
      key: 'sort_order',
      width: 70,
    },
    {
      title: '状态',
      dataIndex: 'is_active',
      key: 'is_active',
      width: 70,
      render: (isActive: boolean) => (
        <Tag color={isActive ? '#10B981' : '#EF4444'}>{isActive ? '启用' : '禁用'}</Tag>
      ),
    },
    {
      title: '操作',
      key: 'action',
      width: 150,
      render: (_: unknown, record: PromptSuggestion) => (
        <Space size={4}>
          <Button type="link" size="small" icon={<EditOutlined />} onClick={() => openEditModal(record)}>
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
    <div>
      <div style={{ marginBottom: 24 }}>
        <Title level={3} style={{ marginBottom: 4 }}>
          <BulbOutlined style={{ color: '#F59E0B', marginRight: 8 }} />
          提示词推荐管理
        </Title>
        <Paragraph style={{ color: '#6B7280' }}>
          管理用户端的提示词推荐，用户点击即可快速填入提示词
        </Paragraph>
      </div>

      <Card style={{ borderRadius: 12 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <Space>
            <Button type={typeFilter === '' ? 'primary' : 'default'} onClick={() => setTypeFilter('')}>全部</Button>
            <Button type={typeFilter === 'image' ? 'primary' : 'default'} onClick={() => setTypeFilter('image')}>图片</Button>
            <Button type={typeFilter === 'video' ? 'primary' : 'default'} onClick={() => setTypeFilter('video')}>视频</Button>
            <Button type={typeFilter === 'all' ? 'primary' : 'default'} onClick={() => setTypeFilter('all')}>通用</Button>
          </Space>
          <Space>
            <Button icon={<ReloadOutlined />} onClick={fetchItems}>刷新</Button>
            <Button type="primary" icon={<PlusOutlined />} onClick={openCreateModal} style={{ background: '#F59E0B', borderColor: '#F59E0B' }}>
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
      </Card>

      <Modal
        title={editingItem ? '编辑提示词推荐' : '新增提示词推荐'}
        open={modalOpen}
        onCancel={() => { setModalOpen(false); setEditingItem(null); form.resetFields(); }}
        onOk={() => form.submit()}
        confirmLoading={submitLoading}
        okText={editingItem ? '保存' : '创建'}
        cancelText="取消"
        okButtonProps={{ style: { background: '#F59E0B', borderColor: '#F59E0B' } }}
        width={600}
      >
        <Form form={form} onFinish={handleSubmit} layout="vertical" style={{ marginTop: 16 }}>
          <Form.Item name="title" label="标题" rules={[{ required: true, message: '请输入标题' }]}>
            <Input placeholder="如：赛博朋克城市" maxLength={100} />
          </Form.Item>
          <Form.Item name="prompt" label="提示词内容" rules={[{ required: true, message: '请输入提示词' }]}>
            <TextArea placeholder="如：A futuristic cyberpunk cityscape at night, neon lights reflecting on wet streets..." rows={4} />
          </Form.Item>
          <Space style={{ width: '100%' }} size="large">
            <Form.Item name="type" label="适用类型" rules={[{ required: true }]} style={{ width: 200 }}>
              <Select style={{ width: '100%' }}>
                <Select.Option value="image">图片生成</Select.Option>
                <Select.Option value="video">视频生成</Select.Option>
                <Select.Option value="all">通用</Select.Option>
              </Select>
            </Form.Item>
            <Form.Item name="sort_order" label="排序（越小越靠前）" style={{ width: 200 }}>
              <InputNumber min={0} style={{ width: '100%' }} />
            </Form.Item>
            <Form.Item name="is_active" label="启用" valuePropName="checked" style={{ width: 100 }}>
              <Switch />
            </Form.Item>
          </Space>
        </Form>
      </Modal>
    </div>
  );
}

export default PromptSuggestionsPage;
