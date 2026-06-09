import { useState, useEffect } from 'react';
import { Card, Table, Button, Space, Select, Input, Tag, message, Popconfirm, Typography, Row, Col } from 'antd';
import { UserOutlined, PartitionOutlined, PlusOutlined, DeleteOutlined } from '@ant-design/icons';
import { workflowAdminApi } from '@/api/workflowAdmin';
import { getAdminUsers } from '@/api/admin';

const { Text } = Typography;

interface UserItem {
  id: string;
  email: string;
  username: string;
  credits: number;
}

interface WorkflowItem {
  permission_id: string;
  workflow_id: string;
  name: string;
  description: string;
  status: string;
  granted_at: string;
}

const appleCardStyle: React.CSSProperties = {
  background: '#fff',
  borderRadius: 16,
  boxShadow: '0 2px 8px rgba(0,0,0,0.04), 0 4px 16px rgba(0,0,0,0.06)',
  border: 'none',
};

function WorkflowPermissionsPage() {
  const [mode, setMode] = useState<'byUser' | 'byWorkflow'>('byUser');
  const [users, setUsers] = useState<UserItem[]>([]);
  const [selectedUserId, setSelectedUserId] = useState('');
  const [userWorkflows, setUserWorkflows] = useState<WorkflowItem[]>([]);
  const [allWorkflows, setAllWorkflows] = useState<Array<{ id: string; name: string }>>([]);
  const [selectedWorkflowId, setSelectedWorkflowId] = useState('');
  const [grantedUsers, setGrantedUsers] = useState<Array<{ permission_id: string; user_id: string; email: string; nickname: string; granted_at: string }>>([]);
  const [loading, setLoading] = useState(false);
  const [grantTargetId, setGrantTargetId] = useState('');

  useEffect(() => {
    loadUsers();
    loadAllWorkflows();
  }, []);

  const loadUsers = async () => {
    try {
      const data = await getAdminUsers({ page: 1, page_size: 200 });
      setUsers((data as { items?: UserItem[] }).items || []);
    } catch {
      // ignore
    }
  };

  const loadAllWorkflows = async () => {
    try {
      const data = await workflowAdminApi.listWorkflows(1, 200);
      const items = (data as { items?: Array<{ id: string; name: string }> }).items || [];
      setAllWorkflows(items.map((w) => ({ id: w.id, name: w.name })));
    } catch {
      // ignore
    }
  };

  const loadUserWorkflows = async (userId: string) => {
    if (!userId) return;
    setLoading(true);
    try {
      const data = await workflowAdminApi.getUserWorkflows(userId);
      setUserWorkflows(data.items || []);
    } catch {
      message.error('加载用户工作流失败');
    } finally {
      setLoading(false);
    }
  };

  const loadWorkflowUsers = async (workflowId: string) => {
    if (!workflowId) return;
    setLoading(true);
    try {
      const data = await workflowAdminApi.getWorkflowUsers(workflowId);
      setGrantedUsers(data.items || []);
    } catch {
      message.error('加载工作流用户失败');
    } finally {
      setLoading(false);
    }
  };

  const handleGrantWorkflowToUser = async () => {
    if (!selectedUserId || !grantTargetId) {
      message.warning('请选择工作流');
      return;
    }
    try {
      await workflowAdminApi.grantWorkflow(grantTargetId, selectedUserId);
      message.success('授权成功');
      setGrantTargetId('');
      loadUserWorkflows(selectedUserId);
    } catch (err: unknown) {
      const errorMsg = (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail || '授权失败';
      message.error(errorMsg);
    }
  };

  const handleGrantUserToWorkflow = async () => {
    if (!selectedWorkflowId || !grantTargetId) {
      message.warning('请输入用户ID');
      return;
    }
    try {
      await workflowAdminApi.grantWorkflow(selectedWorkflowId, grantTargetId);
      message.success('授权成功');
      setGrantTargetId('');
      loadWorkflowUsers(selectedWorkflowId);
    } catch (err: unknown) {
      const errorMsg = (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail || '授权失败';
      message.error(errorMsg);
    }
  };

  const handleRevokeFromUser = async (workflowId: string) => {
    try {
      await workflowAdminApi.revokeWorkflow(workflowId, selectedUserId);
      message.success('撤销成功');
      loadUserWorkflows(selectedUserId);
    } catch {
      message.error('撤销失败');
    }
  };

  const handleRevokeFromWorkflow = async (userId: string) => {
    try {
      await workflowAdminApi.revokeWorkflow(selectedWorkflowId, userId);
      message.success('撤销成功');
      loadWorkflowUsers(selectedWorkflowId);
    } catch {
      message.error('撤销失败');
    }
  };

  const modeButtonStyle = (active: boolean): React.CSSProperties => ({
    borderRadius: 8,
    fontWeight: active ? 600 : 400,
    ...(active
      ? { background: '#007AFF', borderColor: '#007AFF' }
      : { background: '#fff', borderColor: '#D1D1D6', color: '#1D1D1F' }),
  });

  return (
    <div style={{ fontFamily: "-apple-system, BlinkMacSystemFont, 'Inter', 'Noto Sans SC', sans-serif" }}>
      <h2 style={{ fontSize: 28, fontWeight: 700, marginBottom: 24, color: '#1D1D1F', letterSpacing: -0.5 }}>
        权限分配
      </h2>

      <Space style={{ marginBottom: 20 }}>
        <Button
          type={mode === 'byUser' ? 'primary' : 'default'}
          icon={<UserOutlined />}
          onClick={() => setMode('byUser')}
          style={modeButtonStyle(mode === 'byUser')}
        >
          按用户分配
        </Button>
        <Button
          type={mode === 'byWorkflow' ? 'primary' : 'default'}
          icon={<PartitionOutlined />}
          onClick={() => setMode('byWorkflow')}
          style={modeButtonStyle(mode === 'byWorkflow')}
        >
          按工作流分配
        </Button>
      </Space>

      {mode === 'byUser' && (
        <Row gutter={16}>
          <Col span={8}>
            <Card
              title={<span style={{ fontWeight: 600, color: '#1D1D1F' }}>选择用户</span>}
              size="small"
              style={appleCardStyle}
            >
              <Select
                showSearch
                style={{ width: '100%', marginBottom: 12 }}
                placeholder="搜索用户（邮箱/用户名）"
                value={selectedUserId || undefined}
                onChange={(v) => { setSelectedUserId(v); loadUserWorkflows(v); }}
                filterOption={(input, option) => (option?.label ?? '').toLowerCase().includes(input.toLowerCase())}
                options={users.map((u) => ({ label: `${u.email} (${u.username})`, value: u.id }))}
              />
              {selectedUserId && (
                <div>
                  <Text strong style={{ display: 'block', marginBottom: 8, color: '#1D1D1F' }}>添加工作流权限：</Text>
                  <Space.Compact style={{ width: '100%' }}>
                    <Select
                      style={{ flex: 1 }}
                      placeholder="选择工作流"
                      value={grantTargetId || undefined}
                      onChange={setGrantTargetId}
                      options={allWorkflows.map((w) => ({ label: w.name, value: w.id }))}
                    />
                    <Button
                      type="primary"
                      icon={<PlusOutlined />}
                      onClick={handleGrantWorkflowToUser}
                      style={{ background: '#007AFF', borderColor: '#007AFF', borderRadius: 8 }}
                    >
                      授权
                    </Button>
                  </Space.Compact>
                </div>
              )}
            </Card>
          </Col>
          <Col span={16}>
            <Card
              title={<span style={{ fontWeight: 600, color: '#1D1D1F' }}>已授权工作流</span>}
              size="small"
              style={appleCardStyle}
            >
              <Table
                dataSource={userWorkflows}
                rowKey="permission_id"
                loading={loading}
                size="small"
                pagination={false}
                columns={[
                  { title: '工作流名称', dataIndex: 'name', key: 'name' },
                  {
                    title: '状态', dataIndex: 'status', key: 'status', width: 100,
                    render: (s: string) => (
                      <span style={{
                        display: 'inline-block',
                        borderRadius: 20,
                        padding: '2px 12px',
                        fontSize: 13,
                        fontWeight: 500,
                        background: s === 'approved' ? '#D1FADF' : '#E8E8ED',
                        color: s === 'approved' ? '#054F31' : '#6E6E73',
                      }}>
                        {s}
                      </span>
                    ),
                  },
                  {
                    title: '授权时间', dataIndex: 'granted_at', key: 'granted_at', width: 170,
                    render: (v: string) => <span style={{ color: '#86868B' }}>{v ? new Date(v).toLocaleString('zh-CN') : '-'}</span>,
                  },
                  {
                    title: '操作', key: 'action', width: 80,
                    render: (_: unknown, record: WorkflowItem) => (
                      <Popconfirm title="确定撤销权限？" onConfirm={() => handleRevokeFromUser(record.workflow_id)}>
                        <Button size="small" danger icon={<DeleteOutlined />} style={{ borderRadius: 8 }}>撤销</Button>
                      </Popconfirm>
                    ),
                  },
                ]}
              />
            </Card>
          </Col>
        </Row>
      )}

      {mode === 'byWorkflow' && (
        <Row gutter={16}>
          <Col span={8}>
            <Card
              title={<span style={{ fontWeight: 600, color: '#1D1D1F' }}>选择工作流</span>}
              size="small"
              style={appleCardStyle}
            >
              <Select
                showSearch
                style={{ width: '100%', marginBottom: 12 }}
                placeholder="选择工作流"
                value={selectedWorkflowId || undefined}
                onChange={(v) => { setSelectedWorkflowId(v); loadWorkflowUsers(v); }}
                filterOption={(input, option) => (option?.label ?? '').toLowerCase().includes(input.toLowerCase())}
                options={allWorkflows.map((w) => ({ label: w.name, value: w.id }))}
              />
              {selectedWorkflowId && (
                <div>
                  <Text strong style={{ display: 'block', marginBottom: 8, color: '#1D1D1F' }}>添加用户权限：</Text>
                  <Space.Compact style={{ width: '100%' }}>
                    <Input
                      placeholder="输入用户ID"
                      value={grantTargetId}
                      onChange={(e) => setGrantTargetId(e.target.value)}
                      style={{ borderRadius: 8 }}
                    />
                    <Button
                      type="primary"
                      icon={<PlusOutlined />}
                      onClick={handleGrantUserToWorkflow}
                      style={{ background: '#007AFF', borderColor: '#007AFF', borderRadius: 8 }}
                    >
                      授权
                    </Button>
                  </Space.Compact>
                </div>
              )}
            </Card>
          </Col>
          <Col span={16}>
            <Card
              title={<span style={{ fontWeight: 600, color: '#1D1D1F' }}>已授权用户</span>}
              size="small"
              style={appleCardStyle}
            >
              <Table
                dataSource={grantedUsers}
                rowKey="permission_id"
                loading={loading}
                size="small"
                pagination={false}
                columns={[
                  { title: '用户ID', dataIndex: 'user_id', key: 'user_id', ellipsis: true },
                  { title: '邮箱', dataIndex: 'email', key: 'email' },
                  { title: '昵称', dataIndex: 'nickname', key: 'nickname' },
                  {
                    title: '授权时间', dataIndex: 'granted_at', key: 'granted_at', width: 170,
                    render: (v: string) => <span style={{ color: '#86868B' }}>{v ? new Date(v).toLocaleString('zh-CN') : '-'}</span>,
                  },
                  {
                    title: '操作', key: 'action', width: 80,
                    render: (_: unknown, record: typeof grantedUsers[0]) => (
                      <Popconfirm title="确定撤销权限？" onConfirm={() => handleRevokeFromWorkflow(record.user_id)}>
                        <Button size="small" danger icon={<DeleteOutlined />} style={{ borderRadius: 8 }}>撤销</Button>
                      </Popconfirm>
                    ),
                  },
                ]}
              />
            </Card>
          </Col>
        </Row>
      )}
    </div>
  );
}

export default WorkflowPermissionsPage;
