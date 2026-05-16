import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Table, Tag, Button, Space, Modal, Input, InputNumber, App, Popconfirm, Typography } from 'antd';
import { CheckCircleOutlined, CloseCircleOutlined, DeleteOutlined, CreditCardOutlined, UserOutlined, PlusOutlined } from '@ant-design/icons';
import { workflowAdminApi } from '@/api/workflowAdmin';
import type { PaginatedResponse, WorkflowTemplate } from '@/types';

const { Text } = Typography;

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

  const statusMap: Record<string, { color: string; text: string }> = {
    draft: { color: 'default', text: '草稿' },
    pending: { color: 'processing', text: '待审核' },
    approved: { color: 'success', text: '已上架' },
    rejected: { color: 'error', text: '已拒绝' },
  };

  const columns = [
    { title: '名称', dataIndex: 'name', key: 'name', ellipsis: true, width: 160 },
    { title: '创建者', dataIndex: 'creator_name', key: 'creator_name', width: 120 },
    {
      title: '状态', dataIndex: 'status', key: 'status', width: 100,
      render: (status: string) => {
        const info = statusMap[status] || { color: 'default', text: status };
        return <Tag color={info.color}>{info.text}</Tag>;
      },
    },
    {
      title: '运行次数', dataIndex: 'run_count', key: 'run_count', width: 90,
    },
    {
      title: '积分/次', dataIndex: 'credits_per_run', key: 'credits_per_run', width: 90,
    },
    {
      title: '创建时间', dataIndex: 'created_at', key: 'created_at', width: 170,
      render: (v: string) => v ? new Date(v).toLocaleString('zh-CN') : '-',
    },
    {
      title: '操作', key: 'action', width: 280,
      render: (_: unknown, record: WorkflowTemplate & { creator_name?: string }) => (
        <Space size={4} wrap>
          {record.status !== 'approved' && (
            <Button size="small" type="primary" icon={<CheckCircleOutlined />} onClick={() => handleStatusUpdate(record.id, 'approved')}>上架</Button>
          )}
          {record.status === 'approved' && (
            <Button size="small" icon={<CloseCircleOutlined />} onClick={() => handleStatusUpdate(record.id, 'rejected')}>下架</Button>
          )}
          <Button
            size="small" icon={<CreditCardOutlined />}
            onClick={() => setPricingModal({ visible: true, workflowId: record.id, credits: record.credits_per_run })}
          >
            定价
          </Button>
          <Button
            size="small" icon={<UserOutlined />}
            onClick={() => {
              setUsersModal({ visible: true, workflowId: record.id, workflowName: record.name });
              loadGrantedUsers(record.id);
            }}
          >
            权限
          </Button>
          <Popconfirm title="确定删除此工作流？" onConfirm={() => handleDelete(record.id)}>
            <Button size="small" danger icon={<DeleteOutlined />}>删除</Button>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <h2 style={{ fontSize: 20, fontWeight: 600, margin: 0 }}>工作流管理</h2>
        <Button type="primary" icon={<PlusOutlined />} onClick={() => navigate('/workflows/create')}>
          创建工作流
        </Button>
      </div>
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

      <Modal
        title="设置积分定价"
        open={pricingModal.visible}
        onOk={handlePricingUpdate}
        onCancel={() => setPricingModal({ visible: false, workflowId: '', credits: 1 })}
      >
        <div style={{ marginBottom: 16 }}>
          <Text>每次运行消耗积分：</Text>
          <InputNumber
            min={0}
            value={pricingModal.credits}
            onChange={(v) => setPricingModal((prev) => ({ ...prev, credits: v || 0 }))}
            style={{ width: 200, marginLeft: 8 }}
          />
        </div>
      </Modal>

      <Modal
        title={`权限管理 - ${usersModal.workflowName}`}
        open={usersModal.visible}
        onCancel={() => { setUsersModal({ visible: false, workflowId: '', workflowName: '' }); setGrantUserId(''); }}
        footer={null}
        width={600}
      >
        <div style={{ marginBottom: 16 }}>
          <Space>
            <Input
              placeholder="输入用户ID (UUID)"
              value={grantUserId}
              onChange={(e) => setGrantUserId(e.target.value)}
              style={{ width: 260 }}
            />
            <Button type="primary" onClick={handleGrant}>授权</Button>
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
                  <Button size="small" danger>撤销</Button>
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
