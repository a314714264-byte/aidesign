import { useState, useEffect } from 'react';
import { Card, Table, Tag, Typography, App, Button, Popconfirm, Space, Modal, InputNumber, Form, Divider } from 'antd';
import { ReloadOutlined, PictureOutlined, VideoCameraOutlined, MessageOutlined, DeleteOutlined, ClearOutlined, EditOutlined } from '@ant-design/icons';
import type { AdminModel, ModelParamConfig } from '@/types';
import { getAdminModels, updateModelStatus } from '@/api/admin';
import client from '@/api/client';

const { Title, Paragraph } = Typography;

const APPLE_FONT = "-apple-system, BlinkMacSystemFont, 'Inter', 'Noto Sans SC', sans-serif";
const CARD_SHADOW = '0 2px 8px rgba(0,0,0,0.04), 0 4px 16px rgba(0,0,0,0.06)';

function ModelsPage() {
  const [models, setModels] = useState<AdminModel[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [pageSize] = useState(10);
  const [typeFilter, setTypeFilter] = useState<string>('');
  const { message } = App.useApp();

  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editingModel, setEditingModel] = useState<AdminModel | null>(null);
  const [editBaseCost, setEditBaseCost] = useState(0);
  const [editParams, setEditParams] = useState<Record<string, ModelParamConfig>>({});
  const [saving, setSaving] = useState(false);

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

  const openEditModal = (model: AdminModel) => {
    setEditingModel(model);
    setEditBaseCost(model.base_cost);
    const supportedParams = model.config?.supported_params || {};
    setEditParams(JSON.parse(JSON.stringify(supportedParams)));
    setEditModalOpen(true);
  };

  const handleSaveEdit = async () => {
    if (!editingModel) return;
    setSaving(true);
    try {
      const newConfig = {
        ...editingModel.config,
        supported_params: editParams,
      };
      await client.put(`/admin/models/${editingModel.id}`, {
        base_cost: editBaseCost,
        config: newConfig,
      });
      message.success('模型积分配置已更新');
      setEditModalOpen(false);
      fetchModels();
    } catch {
      message.error('更新失败');
    } finally {
      setSaving(false);
    }
  };

  const updateOptionCost = (paramKey: string, optionIndex: number, newCost: number | undefined) => {
    setEditParams(prev => {
      const updated = JSON.parse(JSON.stringify(prev));
      const param = updated[paramKey];
      if (param && param.options && param.options[optionIndex] !== undefined) {
        if (newCost === undefined) {
          delete param.options[optionIndex].cost;
        } else {
          param.options[optionIndex].cost = newCost;
        }
      }
      return updated;
    });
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
            <div style={{
              width: 28, height: 28, borderRadius: '50%',
              background: 'rgba(0,122,255,0.1)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>
              <PictureOutlined style={{ color: '#007AFF', fontSize: 13 }} />
            </div>
          ) : record.type === 'video' ? (
            <div style={{
              width: 28, height: 28, borderRadius: '50%',
              background: 'rgba(88,86,214,0.1)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>
              <VideoCameraOutlined style={{ color: '#5856D6', fontSize: 13 }} />
            </div>
          ) : (
            <div style={{
              width: 28, height: 28, borderRadius: '50%',
              background: 'rgba(134,134,139,0.1)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>
              <MessageOutlined style={{ color: '#86868B', fontSize: 13 }} />
            </div>
          )}
          <span style={{ fontWeight: 500, color: '#1D1D1F' }}>{name}</span>
        </Space>
      ),
    },
    {
      title: '类型',
      dataIndex: 'type',
      key: 'type',
      width: 80,
      render: (type: string) => (
        <span style={{
          display: 'inline-block',
          padding: '2px 10px',
          borderRadius: 20,
          fontSize: 12,
          fontWeight: 500,
          background: type === 'image' ? 'rgba(0,122,255,0.1)' : type === 'video' ? 'rgba(88,86,214,0.1)' : 'rgba(134,134,139,0.1)',
          color: type === 'image' ? '#007AFF' : type === 'video' ? '#5856D6' : '#86868B',
        }}>
          {type === 'image' ? '图片' : type === 'video' ? '视频' : '对话(已废弃)'}
        </span>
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
          deepseek: 'DeepSeek', volcengine: '字节跳动', doubao: '豆包', other: '其他',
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
      title: '基础积分',
      dataIndex: 'base_cost',
      key: 'base_cost',
      width: 100,
      render: (val: number) => <span style={{ fontWeight: 600, color: '#1D1D1F' }}>{val} 积分</span>,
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
          {isActive ? '启用' : '停用'}
        </span>
      ),
    },
    {
      title: '操作',
      key: 'action',
      width: 200,
      render: (_: unknown, record: AdminModel) => (
        <Space size={4}>
          {record.type !== 'chat' && (
            <Button
              type="link"
              size="small"
              icon={<EditOutlined />}
              onClick={() => openEditModal(record)}
              style={{ color: '#007AFF' }}
            >
              积分
            </Button>
          )}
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

  const paramEntries = Object.entries(editParams).filter(
    ([, param]) => param.type === 'select' && param.options && param.options.length > 0
  );

  return (
    <div>
      <div style={{ marginBottom: 24 }}>
        <Title level={3} style={{ marginBottom: 4, fontFamily: APPLE_FONT, color: '#1D1D1F' }}>模型管理</Title>
        <Paragraph style={{ color: '#86868B', fontFamily: APPLE_FONT }}>管理平台可用的 AI 模型，配置各模型的积分消耗。点击"积分"按钮可设置基础积分和各选项的积分价格。</Paragraph>
      </div>

      {chatModelCount > 0 && (
        <Card style={{ borderRadius: 16, marginBottom: 16, borderColor: 'rgba(255,159,10,0.3)', background: 'rgba(255,159,10,0.06)', boxShadow: CARD_SHADOW }} styles={{ body: { padding: 16 } }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <Space>
              <ClearOutlined style={{ color: '#FF9F0A' }} />
              <span style={{ color: '#1D1D1F', fontWeight: 500, fontFamily: APPLE_FONT }}>
                检测到 {chatModelCount} 个已废弃的对话模型，建议清理
              </span>
            </Space>
            <Popconfirm
              title={`确定要一键清理全部 ${chatModelCount} 个对话模型吗？此操作不可恢复。`}
              onConfirm={handleCleanupChatModels}
            >
              <Button danger size="small" icon={<DeleteOutlined />} style={{ borderRadius: 8 }}>
                一键清理对话模型
              </Button>
            </Popconfirm>
          </div>
        </Card>
      )}

      <Card style={{ borderRadius: 16, boxShadow: CARD_SHADOW, border: 'none' }} styles={{ body: { padding: 24 } }}>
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
              style={{ borderRadius: 8 }}
            >
              全部
            </Button>
            <Button
              type={typeFilter === 'image' ? 'primary' : 'default'}
              onClick={() => setTypeFilter('image')}
              style={{ borderRadius: 8 }}
            >
              图片模型
            </Button>
            <Button
              type={typeFilter === 'video' ? 'primary' : 'default'}
              onClick={() => setTypeFilter('video')}
              style={{ borderRadius: 8 }}
            >
              视频模型
            </Button>
          </Space>
          <Button icon={<ReloadOutlined />} onClick={fetchModels} style={{ borderRadius: 8 }}>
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

      <Modal
        title={<span style={{ fontFamily: APPLE_FONT, fontWeight: 600 }}>积分配置 - {editingModel?.name || ''}</span>}
        open={editModalOpen}
        onCancel={() => setEditModalOpen(false)}
        onOk={handleSaveEdit}
        confirmLoading={saving}
        okText="保存"
        cancelText="取消"
        width={600}
        destroyOnClose
        styles={{ content: { borderRadius: 20 } }}
      >
        {editingModel && (
          <div>
            <Form layout="vertical">
              <Form.Item label="基础积分（起步价）" style={{ marginBottom: 16 }}>
                <InputNumber
                  value={editBaseCost}
                  onChange={(val) => setEditBaseCost(val ?? 0)}
                  min={0}
                  max={10000}
                  style={{ width: '100%', borderRadius: 8 }}
                  addonAfter="积分"
                />
                <div style={{ fontSize: 12, color: '#86868B', marginTop: 4, fontFamily: APPLE_FONT }}>
                  最终积分 = max(基础积分, 所有已选参数选项中最大的积分)
                </div>
              </Form.Item>
            </Form>

            {paramEntries.length > 0 ? (
              <>
                <Divider style={{ margin: '8px 0 16px' }}>参数选项积分</Divider>
                {paramEntries.map(([paramKey, param]) => (
                  <div key={paramKey} style={{ marginBottom: 20 }}>
                    <div style={{ fontWeight: 600, marginBottom: 8, color: '#1D1D1F', fontFamily: APPLE_FONT }}>
                      {param.label || paramKey}
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                      {param.options!.map((opt, idx) => (
                        <div
                          key={String(opt.value)}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 12,
                            padding: '8px 12px',
                            background: '#F5F5F7',
                            borderRadius: 10,
                          }}
                        >
                          <span style={{ flex: 1, color: '#1D1D1F', fontFamily: APPLE_FONT }}>{opt.label}</span>
                          <span style={{ color: '#86868B', fontSize: 12, fontFamily: APPLE_FONT }}>
                            ({String(opt.value)})
                          </span>
                          <InputNumber
                            value={opt.cost}
                            onChange={(val) => updateOptionCost(paramKey, idx, val ?? undefined)}
                            min={0}
                            max={10000}
                            style={{ width: 130, borderRadius: 8 }}
                            addonAfter="积分"
                            placeholder="不设"
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </>
            ) : (
              <div style={{ color: '#86868B', textAlign: 'center', padding: '20px 0', fontFamily: APPLE_FONT }}>
                该模型无可配置的参数选项，积分消耗固定为基础积分
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}

export default ModelsPage;