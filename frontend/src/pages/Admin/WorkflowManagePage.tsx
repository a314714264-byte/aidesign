import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Table, Tag, Button, Space, Modal, Input, InputNumber, App, Popconfirm, Typography } from 'antd';
import { CheckCircleOutlined, CloseCircleOutlined, DeleteOutlined, CreditCardOutlined, UserOutlined, PlusOutlined } from '@ant-design/icons';
import { workflowAdminApi } from '@/api/workflowAdmin';
import type { PaginatedResponse, WorkflowTemplate } from '@/types';

const { Text } = Typography;

const appleCardStyle: React.CSSProperties = {
  background: '#fff',
  borderRadius: 16,
  boxShadow: '0 2px 8px rgba(0,0,0,0.04), 0 4px 16px rgba(0,0,0,0.06)',
  padding: 24,
};

const appleTagStyle: React.CSSProperties = {
  borderRadius: 20,
  padding: '2px 12px',
  fontSize: 13,
  fontWeight: 500,
  border: 'none',
};

const statusColorMap: Record<string, { bg: string; color: string; text: string }> = {
  draft: { bg: '#E8E8ED', color: '#6E6E73', text: '草稿' },
  pending: { bg: '#FFF3CD', color: '#864E00', text: '待审核' },
  approved: { bg: '#D1FADF', color: '#054F31', text: '已上架' },
  rejected: { bg: '#FFE2DD', color: '#A61C00', text: '已拒绝' },
};

function WorkflowManagePage() {
  const navigate = useNavigate();
  const [workflows, setWorkflows] = useState<(WorkflowTemplate & { creator_name?: string })[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [pricingModal, setPricingModal] = useState<{ visible: boolean; workflowId: string; credits: number }>({
    visible: false, workflowId: '', credits: 1,
  });
  const [usersModal, setUsersModal] = useState<{ visible: boolean; workflowId: string; workflowName: string }>({
    visible: false, workflowId: '', workflowName: '',
  });
  const [grantedUsers, setGrantedUsers] = useState<Array<{ permission_id: string; user_id: string; email: string; nickname: string; granted_at: string }>>([]);
  const [grantUserId, setGrantUserId] = useState('');
  const { message } = App.useApp();

  useEffect(() => {
    loadWorkflows();
  }, [page, pageSize]);

  const loadWorkflows = async () => {
    setLoading(true);
    try {
      const data = await workflowAdminApi.listWorkflows(page, pageSize) as PaginatedResponse<WorkflowTemplate & { creator_name?: string }>;
      setWorkflows(data.items || []);
      setTotal(data.total || 0);
    } catch {
      message.error('加载工作流列表失败');
    } finally {
      setLoading(false);
    }
  };

  const handleStatusUpdate = async (id: string, status: string) => {
    try {
      await workflowAdminApi.updateWorkflowStatus(id, status);
      message.success('状态更新成功');
      loadWorkflows();
    } catch {
      message.error('状态更新失败');
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await workflowAdminApi.deleteWorkflow(id);
      message.success('删除成功');
      loadWorkflows();
    } catch {
      message.error('删除失败');
    }
  };

  const handlePricingUpdate = async () => {
    try {
      await workflowAdminApi.updateWorkflowPricing(pricingModal.workflowId, pricingModal.credits);
      message.success('定价更新成功');
      setPricingModal({ visible: false, workflowId: '', credits: 1 });
      loadWorkflows();
    } catch {
      message.error('定价更新失败');
    }
  };

  const loadGrantedUsers = async (workflowId: string) => {
    try {
      const data = await workflowAdminApi.getWorkflowUsers(workflowId);
      setGrantedUsers(data.items || []);
    } catch {
      message.error('加载用户列表失败');
    }
  };

  const handleGrant = async () => {
    if (!grantUserId.trim()) {
      message.warning('请输入用户ID');
      return;
    }
    try {
      await workflowAdminApi.grantWorkflow(usersModal.workflowId, grantUserId.trim());
      message.success('授权成功');
      setGrantUserId('');
      loadGrantedUsers(usersModal.workflowId);
    } catch (err: unknown) {
      const errorMsg = (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail || '授权失败';
      message.error(errorMsg);
    }
  };

  const handleRevoke = async (userId: string) => {
    try {
      await workflowAdminApi.revokeWorkflow(usersModal.workflowId, userId);
      message.success('撤销成功');
      loadGrantedUsers(usersModal.workflowId);
    } catch {
      message.error('撤销失败');
    }
  };

  const columns = [
    { title: '名称', dataIndex: 'name', key: 'name', ellipsis: true, width: 160 },
    { title: '创建者', dataIndex: 'creator_name', key: 'creator_name', width: 120 },
    {
      title: '状态', dataIndex: 'status', key: 'status', width: 100,
      render: (status: string) => {
        const info = statusColorMap[status] || { bg: '#E8E8ED', color: '#6E6E73', text: status };
        return (
          <span style={{
            ...appleTagStyle,
            background: info.bg,
            color: info.color,
          }}>
            {info.text}
          </span>
        );
      },
    },
    {
      title: '运行次数', dataIndex: 'run_count', key: 'run_count', width: 90,
    },
    {
      title: '积分/次', dataIndex: 'credits_per_run', key: 'credits_per_run', width: 90,
      render: (v: number) => <span style={{ color: '#007AFF', fontWeight: 600 }}>{v}</span>,
    },
    {
      title: '创建时间', dataIndex: 'created_at', key: 'created_at', width: 170,
      render: (v: string) => <span style={{ color: '#86868B' }}>{v ? new Date(v).toLocaleString('zh-CN') : '-'}</span>,
    },
    {
      title: '操作', key: 'action', width: 280,
      render: (_: unknown, record: WorkflowTemplate & { creator_name?: string }) => (
        <Space size={4} wrap>
          {record.status !== 'approved' && (
            <Button
              size="small"
              type="primary"
              icon={<CheckCircleOutlined />}
              onClick={() => handleStatusUpdate(record.id, 'approved')}
              style={{ borderRadius: 8 }}
            >
              上架
            </Button>
          )}
          {record.status === 'approved' && (
            <Button
              size="small"
              icon={<CloseCircleOutlined />}
              onClick={() => handleStatusUpdate(record.id, 'rejected')}
              style={{ borderRadius: 8 }}
            >
              下架
            </Button>
          )}
          <Button
            size="small" icon={<CreditCardOutlined />}
            onClick={() => setPricingModal({ visible: true, workflowId: record.id, credits: record.credits_per_run })}
            style={{ borderRadius: 8 }}
          >
            定价
          </Button>
          <Button
            size="small" icon={<UserOutlined />}
            onClick={() => {
              setUsersModal({ visible: true, workflowId: record.id, workflowName: record.name });
              loadGrantedUsers(record.id);
            }}
            style={{ borderRadius: 8 }}
          >
            权限
          </Button>
          <Popconfirm title="确定删除此工作流？" onConfirm={() => handleDelete(record.id)}>
            <Button size="small" danger icon={<DeleteOutlined />} style={{ borderRadius: 8 }}>删除</Button>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <div style={{ fontFamily: "-apple-system, BlinkMacSystemFont, 'Inter', 'Noto Sans SC', sans-serif" }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
        <h2 style={{ fontSize: 28, fontWeight: 700, margin: 0, color: '#1D1D1F', letterSpacing: -0.5 }}>
          工作流管理
        </h2>
        <Button
          type="primary"
          icon={<PlusOutlined />}
          onClick={() => navigate('/workflows/create')}
          style={{
            background: '#007AFF',
            borderColor: '#007AFF',
            borderRadius: 8,
            height: 40,
            paddingInline: 20,
            fontWeight: 500,
            fontSize: 14,
            boxShadow: '0 1px 3px rgba(0,122,255,0.3)',
          }}
        >
          创建工作流
        </Button>
      </div>
      <div style={appleCardStyle}>
        <Table
          columns={columns}
          dataSource={workflows}
          rowKey="id"
          loading={loading}
          pagination={{
            current: page, pageSize, total,
            showSizeChanger: true, showTotal: (t) => `共 ${t} 条`,
            onChange: (p, ps) => { setPage(p); setPageSize(ps); },
          }}
        />
      </div>

      <Modal
        title={<span style={{ fontWeight: 600, color: '#1D1D1F' }}>设置积分定价</span>}
        open={pricingModal.visible}
        onOk={handlePricingUpdate}
        onCancel={() => setPricingModal({ visible: false, workflowId: '', credits: 1 })}
        styles={{ content: { borderRadius: 20, padding: 24 }, mask: { borderRadius: 0 } }}
        okButtonProps={{ style: { background: '#007AFF', borderColor: '#007AFF', borderRadius: 8 } }}
      >
        <div style={{ marginBottom: 16, marginTop: 8 }}>
          <Text style={{ color: '#1D1D1F' }}>每次运行消耗积分：</Text>
          <InputNumber
            min={0}
            value={pricingModal.credits}
            onChange={(v) => setPricingModal((prev) => ({ ...prev, credits: v || 0 }))}
            style={{ width: 200, marginLeft: 8, borderRadius: 8 }}
          />
        </div>
      </Modal>

      <Modal
        title={<span style={{ fontWeight: 600, color: '#1D1D1F' }}>权限管理 - {usersModal.workflowName}</span>}
        open={usersModal.visible}
        onCancel={() => { setUsersModal({ visible: false, workflowId: '', workflowName: '' }); setGrantUserId(''); }}
        footer={null}
        width={600}
        styles={{ content: { borderRadius: 20, padding: 24 } }}
      >
        <div style={{ marginBottom: 16, marginTop: 8 }}>
          <Space>
            <Input
              placeholder="输入用户ID (UUID)"
              value={grantUserId}
              onChange={(e) => setGrantUserId(e.target.value)}
              style={{ width: 260, borderRadius: 8 }}
            />
            <Button
              type="primary"
              onClick={handleGrant}
              style={{ background: '#007AFF', borderColor: '#007AFF', borderRadius: 8 }}
            >
              授权
            </Button>
          </Space>
        </div>
        <Table
          dataSource={grantedUsers}
          rowKey="permission_id"
          size="small"
          pagination={false}
          columns={[
            { title: '用户ID', dataIndex: 'user_id', key: 'user_id', ellipsis: true, width: 120 },
            { title: '邮箱', dataIndex: 'email', key: 'email', width: 160 },
            { title: '昵称', dataIndex: 'nickname', key: 'nickname', width: 100 },
            {
              title: '操作', key: 'action', width: 80,
              render: (_: unknown, record: typeof grantedUsers[0]) => (
                <Popconfirm title="确定撤销权限？" onConfirm={() => handleRevoke(record.user_id)}>
                  <Button size="small" danger style={{ borderRadius: 8 }}>撤销</Button>
                </Popconfirm>
              ),
            },
          ]}
        />
      </Modal>
    </div>
  );
}

export default WorkflowManagePage;
