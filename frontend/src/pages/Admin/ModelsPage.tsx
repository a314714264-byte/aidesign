import { useState, useEffect } from 'react';
import { Card, Table, Tag, Typography, App, Button, Popconfirm, Space } from 'antd';
import { ReloadOutlined, PictureOutlined, VideoCameraOutlined, MessageOutlined, DeleteOutlined, ClearOutlined } from '@ant-design/icons';
import type { AdminModel } from '@/types';
import { getAdminModels, updateModelStatus } from '@/api/admin';
import client from '@/api/client';

const { Title, Paragraph } = Typography;

function ModelsPage() {
  const [models, setModels] = useState<AdminModel[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [pageSize] = useState(10);
  const [typeFilter, setTypeFilter] = useState<string>('');
  const { message } = App.useApp();

  useEffect(() => {
    fetchModels();
  }, [typeFilter]);

  const fetchModels = async () => {
    setLoading(true);
    try {
      const result = await getAdminModels({
        type: typeFilter || undefined,
      });
      const list = Array.isArray(result) ? result : (result as any).items || [];
      setModels(list);
      setPage(1);
    } catch {
      message.error('获取模型列表失败');
    } finally {
      setLoading(false);
    }
  };

  const handleToggleStatus = async (modelId: string, isActive: boolean) => {
    try {
      await updateModelStatus(modelId, { is_active: !isActive });
      message.success('状态更新成功');
      fetchModels();
    } catch {
      message.error('更新失败');
    }
  };

  const handleDeleteModel = async (modelId: string) => {
    try {
      await client.delete(`/admin/models/${modelId}`);
      message.success('模型已删除');
      fetchModels();
    } catch {
      message.error('删除失败');
    }
  };

  const handleCleanupChatModels = async () => {
    const chatModels = models.filter(m => m.type === 'chat');
    if (chatModels.length === 0) {
      message.info('没有需要清理的对话模型');
      return;
    }
    try {
      for (const m of chatModels) {
        await client.delete(`/admin/models/${m.id}`);
      }
      message.success(`已清理 ${chatModels.length} 个对话模型`);
      fetchModels();
    } catch {
      message.error('清理失败');
      fetchModels();
    }
  };

  const chatModelCount = models.filter(m => m.type === 'chat').length;

  const columns = [
    {
      title: 'ID',
      dataIndex: 'id',
      key: 'id',
      width: 70,
      ellipsis: true,
    },
    {
      title: '模型名称',
      dataIndex: 'name',
      key: 'name',
      width: 200,
      render: (name: string, record: AdminModel) => (
        <Space>
          {record.type === 'image' ? (
            <PictureOutlined style={{ color: '#4F46E5' }} />
          ) : record.type === 'video' ? (
            <VideoCameraOutlined style={{ color: '#7C3AED' }} />
          ) : (
            <MessageOutlined style={{ color: '#9CA3AF' }} />
          )}
          <span style={{ fontWeight: 500 }}>{name}</span>
        </Space>
      ),
    },
    {
      title: '类型',
      dataIndex: 'type',
      key: 'type',
      width: 80,
      render: (type: string) => (
        <Tag color={type === 'image' ? '#4F46E5' : type === 'video' ? '#7C3AED' : '#9CA3AF'}>
          {type === 'image' ? '图片' : type === 'video' ? '视频' : '对话(已废弃)'}
        </Tag>
      ),
    },
    {
      title: '供应商',
      dataIndex: 'provider',
      key: 'provider',
      width: 100,
      render: (provider: string) => {
        const map: Record<string, string> = {
          openai: 'OpenAI', anthropic: 'Anthropic', google: 'Google',
          deepseek: 'DeepSeek', volcengine: '字节跳动', other: '其他',
        };
        return map[provider] || provider;
      },
    },
    {
      title: '描述',
      dataIndex: 'description',
      key: 'description',
      ellipsis: true,
    },
    {
      title: '单次消耗',
      dataIndex: 'base_cost',
      key: 'base_cost',
      width: 100,
      render: (val: number) => <span style={{ fontWeight: 600 }}>{val} 积分</span>,
    },
    {
      title: '状态',
      dataIndex: 'is_active',
      key: 'is_active',
      width: 80,
      render: (isActive: boolean) => (
        <Tag color={isActive ? '#10B981' : '#EF4444'}>
          {isActive ? '启用' : '停用'}
        </Tag>
      ),
    },
    {
      title: '操作',
      key: 'action',
      width: 180,
      render: (_: unknown, record: AdminModel) => (
        <Space size={4}>
          {record.type !== 'chat' ? (
            <Popconfirm
              title={`确定要${record.is_active ? '停用' : '启用'}该模型吗？`}
              onConfirm={() => handleToggleStatus(record.id, record.is_active)}
            >
              <Button type="link" size="small" danger={record.is_active}>
                {record.is_active ? '停用' : '启用'}
              </Button>
            </Popconfirm>
          ) : (
            <Popconfirm
              title="确定要删除该废弃的对话模型吗？"
              onConfirm={() => handleDeleteModel(record.id)}
            >
              <Button type="link" size="small" danger icon={<DeleteOutlined />}>
                删除
              </Button>
            </Popconfirm>
          )}
        </Space>
      ),
    },
  ];

  return (
    <div>
      <div style={{ marginBottom: 24 }}>
        <Title level={3} style={{ marginBottom: 4 }}>模型管理</Title>
        <Paragraph style={{ color: '#6B7280' }}>管理平台可用的 AI 模型。图片/视频模型由系统预设，对话模型已废弃可删除。</Paragraph>
      </div>

      {chatModelCount > 0 && (
        <Card style={{ borderRadius: 12, marginBottom: 16, borderColor: '#F59E0B', background: '#FFFBEB' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <Space>
              <ClearOutlined style={{ color: '#D97706' }} />
              <span style={{ color: '#92400E', fontWeight: 500 }}>
                检测到 {chatModelCount} 个已废弃的对话模型，建议清理
              </span>
            </Space>
            <Popconfirm
              title={`确定要一键清理全部 ${chatModelCount} 个对话模型吗？此操作不可恢复。`}
              onConfirm={handleCleanupChatModels}
            >
              <Button danger size="small" icon={<DeleteOutlined />}>
                一键清理对话模型
              </Button>
            </Popconfirm>
          </div>
        </Card>
      )}

      <Card style={{ borderRadius: 12 }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: 16,
          }}
        >
          <Space>
            <Button
              type={typeFilter === '' ? 'primary' : 'default'}
              onClick={() => setTypeFilter('')}
            >
              全部
            </Button>
            <Button
              type={typeFilter === 'image' ? 'primary' : 'default'}
              onClick={() => setTypeFilter('image')}
            >
              图片模型
            </Button>
            <Button
              type={typeFilter === 'video' ? 'primary' : 'default'}
              onClick={() => setTypeFilter('video')}
            >
              视频模型
            </Button>
          </Space>
          <Button icon={<ReloadOutlined />} onClick={fetchModels}>
            刷新
          </Button>
        </div>

        <Table
          columns={columns}
          dataSource={models}
          rowKey="id"
          loading={loading}
          pagination={{
            current: page,
            pageSize,
            total: models.length,
            onChange: setPage,
            showTotal: (t) => `共 ${t} 个模型`,
          }}
          locale={{ emptyText: '暂无模型数据' }}
          scroll={{ x: 1200 }}
        />
      </Card>
    </div>
  );
}

export default ModelsPage;
