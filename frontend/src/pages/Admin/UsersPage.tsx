import { useState, useEffect } from 'react';
import { Card, Table, Input, Button, Tag, Space, Typography, Pagination, App, Popconfirm, Modal, Form, Select } from 'antd';
import { SearchOutlined, UserOutlined, ReloadOutlined, EditOutlined, KeyOutlined, DeleteOutlined } from '@ant-design/icons';
import type { AdminUser } from '@/types';
import { getAdminUsers, updateUserStatus, resetUserPassword, deleteUser } from '@/api/admin';

const { Title, Paragraph } = Typography;

const APPLE_FONT = "-apple-system, BlinkMacSystemFont, 'Inter', 'Noto Sans SC', sans-serif";
const CARD_SHADOW = '0 2px 8px rgba(0,0,0,0.04), 0 4px 16px rgba(0,0,0,0.06)';

function UsersPage() {
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize] = useState(10);
  const [search, setSearch] = useState('');
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [passwordModalOpen, setPasswordModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<AdminUser | null>(null);
  const [editSubmitting, setEditSubmitting] = useState(false);
  const [passwordSubmitting, setPasswordSubmitting] = useState(false);
  const [editForm] = Form.useForm();
  const [passwordForm] = Form.useForm();
  const { message, modal } = App.useApp();

  useEffect(() => {
    if (search !== '' && page !== 1) {
      setPage(1);
      return;
    }
    fetchUsers();
  }, [search, page]);

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const result = await getAdminUsers({ page, page_size: pageSize, search: search || undefined });
      setUsers(result.items);
      setTotal(result.total);
    } catch {
      message.error('获取用户列表失败');
    } finally {
      setLoading(false);
    }
  };

  const handleToggleStatus = async (userId: string, currentStatus: string) => {
    const newStatus = currentStatus === 'active' ? 'disabled' : 'active';
    try {
      await updateUserStatus(userId, { status: newStatus });
      message.success('状态更新成功');
      fetchUsers();
    } catch {
      message.error('更新失败');
    }
  };

  const openEditModal = (user: AdminUser) => {
    setEditingUser(user);
    editForm.setFieldsValue({
      username: user.username,
      email: user.email,
      role: user.role,
      status: user.status,
    });
    setEditModalOpen(true);
  };

  const handleEditSubmit = async (values: { username: string; email: string; role: string; status: string }) => {
    if (!editingUser) return;
    setEditSubmitting(true);
    try {
      const payload: Record<string, string> = {};
      if (values.username && values.username !== editingUser.username) {
        payload.username = values.username;
      }
      if (values.email && values.email !== editingUser.email) {
        payload.email = values.email;
      }
      if (values.role && values.role !== editingUser.role) {
        payload.role = values.role;
      }
      if (values.status && values.status !== editingUser.status) {
        payload.status = values.status;
      }
      if (Object.keys(payload).length === 0) {
        message.info('没有修改');
        setEditModalOpen(false);
        return;
      }
      await updateUserStatus(editingUser.id, payload);
      message.success('用户信息已更新');
      setEditModalOpen(false);
      fetchUsers();
    } catch (error: unknown) {
      const err = error as { response?: { data?: { detail?: string | Array<{ msg: string }> } } };
      const detail = err.response?.data?.detail;
      let errMsg = '更新失败';
      if (typeof detail === 'string') {
        errMsg = detail;
      } else if (Array.isArray(detail)) {
        errMsg = detail.map((e) => e.msg).join('; ');
      }
      message.error(errMsg);
    } finally {
      setEditSubmitting(false);
    }
  };

  const openPasswordModal = (user: AdminUser) => {
    setEditingUser(user);
    passwordForm.resetFields();
    setPasswordModalOpen(true);
  };

  const handlePasswordSubmit = async (values: { newPassword: string; confirmPassword: string }) => {
    if (!editingUser) return;
    if (values.newPassword !== values.confirmPassword) {
      message.error('两次输入的密码不一致');
      return;
    }
    setPasswordSubmitting(true);
    try {
      await resetUserPassword(editingUser.id, values.newPassword);
      message.success('密码已重置');
      setPasswordModalOpen(false);
    } catch (error: unknown) {
      const err = error as { response?: { data?: { detail?: string } } };
      message.error(err.response?.data?.detail || '重置密码失败');
    } finally {
      setPasswordSubmitting(false);
    }
  };

  const handleDeleteUser = async (user: AdminUser) => {
    modal.confirm({
      title: '确认删除用户',
      content: `确定要删除用户「${user.username}」吗？该操作将删除该用户的所有数据（生成记录、积分日志、工作流等），且不可恢复。`,
      okText: '确认删除',
      okType: 'danger',
      cancelText: '取消',
      onOk: async () => {
        try {
          await deleteUser(user.id);
          message.success('用户已删除');
          fetchUsers();
        } catch (error: unknown) {
          const err = error as { response?: { data?: { detail?: string } } };
          message.error(err.response?.data?.detail || '删除失败');
        }
      },
    });
  };

  const columns = [
    {
      title: 'ID',
      dataIndex: 'id',
      key: 'id',
      width: 70,
      render: (id: string) => <span style={{ fontSize: 12, color: '#86868B' }}>{id.slice(0, 8)}</span>,
    },
    {
      title: '用户名',
      dataIndex: 'username',
      key: 'username',
      width: 140,
      render: (name: string) => (
        <Space>
          <div style={{
            width: 28, height: 28, borderRadius: '50%',
            background: 'rgba(0,122,255,0.1)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <UserOutlined style={{ color: '#007AFF', fontSize: 13 }} />
          </div>
          <span style={{ fontWeight: 500, color: '#1D1D1F' }}>{name}</span>
        </Space>
      ),
    },
    {
      title: '邮箱',
      dataIndex: 'email',
      key: 'email',
      width: 200,
      ellipsis: true,
    },
    {
      title: '角色',
      dataIndex: 'role',
      key: 'role',
      width: 80,
      render: (role: string) => (
        <span style={{
          display: 'inline-block',
          padding: '2px 10px',
          borderRadius: 20,
          fontSize: 12,
          fontWeight: 500,
          background: role === 'admin' ? 'rgba(88,86,214,0.1)' : 'rgba(0,122,255,0.1)',
          color: role === 'admin' ? '#5856D6' : '#007AFF',
        }}>
          {role === 'admin' ? '管理员' : '用户'}
        </span>
      ),
    },
    {
      title: '积分',
      dataIndex: 'credits',
      key: 'credits',
      width: 100,
      render: (val: number) => <span style={{ fontWeight: 600, color: '#1D1D1F' }}>{val}</span>,
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      width: 80,
      render: (status: string) => (
        <span style={{
          display: 'inline-block',
          padding: '2px 10px',
          borderRadius: 20,
          fontSize: 12,
          fontWeight: 500,
          background: status === 'active' ? 'rgba(52,199,89,0.1)' : 'rgba(255,59,48,0.1)',
          color: status === 'active' ? '#34C759' : '#FF3B30',
        }}>
          {status === 'active' ? '正常' : '禁用'}
        </span>
      ),
    },
    {
      title: '注册时间',
      dataIndex: 'created_at',
      key: 'created_at',
      width: 180,
      render: (val: string) => new Date(val).toLocaleString('zh-CN'),
    },
    {
      title: '操作',
      key: 'action',
      width: 200,
      render: (_: unknown, record: AdminUser) => (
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
          <Button
            type="link"
            size="small"
            icon={<KeyOutlined />}
            onClick={() => openPasswordModal(record)}
            style={{ color: '#007AFF' }}
          >
            改密
          </Button>
          <Popconfirm
            title={`确定要${record.status === 'active' ? '禁用' : '启用'}该用户吗？`}
            onConfirm={() => handleToggleStatus(record.id, record.status)}
          >
            <Button
              type="link"
              size="small"
              danger={record.status === 'active'}
            >
              {record.status === 'active' ? '禁用' : '启用'}
            </Button>
          </Popconfirm>
          <Button
            type="link"
            size="small"
            danger
            icon={<DeleteOutlined />}
            onClick={() => handleDeleteUser(record)}
          >
            删除
          </Button>
        </Space>
      ),
    },
  ];

  return (
    <div>
      <div style={{ marginBottom: 24 }}>
        <Title level={3} style={{ marginBottom: 4, fontFamily: APPLE_FONT, color: '#1D1D1F' }}>用户管理</Title>
        <Paragraph style={{ color: '#86868B', fontFamily: APPLE_FONT }}>管理平台注册用户</Paragraph>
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
          <Input
            placeholder="搜索用户名或邮箱"
            prefix={<SearchOutlined style={{ color: '#86868B' }} />}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ width: 300, borderRadius: 8, background: '#F5F5F7', border: '1px solid #E5E5EA' }}
            allowClear
          />
          <Button
            icon={<ReloadOutlined />}
            onClick={fetchUsers}
            style={{ borderRadius: 8 }}
          >
            刷新
          </Button>
        </div>

        <Table
          columns={columns}
          dataSource={users}
          rowKey="id"
          loading={loading}
          pagination={false}
          locale={{ emptyText: '暂无用户数据' }}
          scroll={{ x: 1200 }}
        />

        <div style={{ textAlign: 'center', marginTop: 16 }}>
          <Pagination
            current={page}
            pageSize={pageSize}
            total={total}
            onChange={setPage}
            showTotal={(t) => `共 ${t} 个用户`}
          />
        </div>
      </Card>

      <Modal
        title={<span style={{ fontFamily: APPLE_FONT, fontWeight: 600 }}>编辑用户 - {editingUser?.username || ''}</span>}
        open={editModalOpen}
        onCancel={() => { setEditModalOpen(false); setEditingUser(null); }}
        onOk={() => editForm.submit()}
        okText="保存"
        cancelText="取消"
        confirmLoading={editSubmitting}
        styles={{ content: { borderRadius: 20 } }}
      >
        <Form form={editForm} onFinish={handleEditSubmit} layout="vertical" style={{ marginTop: 16 }}>
          <Form.Item
            name="username"
            label="用户名"
            rules={[{ required: true, message: '请输入用户名' }]}
          >
            <Input placeholder="请输入用户名" style={{ borderRadius: 8 }} />
          </Form.Item>
          <Form.Item
            name="email"
            label="邮箱"
            rules={[
              { required: true, message: '请输入邮箱' },
              { type: 'email', message: '请输入有效的邮箱地址' },
            ]}
          >
            <Input placeholder="请输入邮箱" style={{ borderRadius: 8 }} />
          </Form.Item>
          <Form.Item
            name="role"
            label="角色"
            rules={[{ required: true, message: '请选择角色' }]}
          >
            <Select
              options={[
                { label: '用户', value: 'user' },
                { label: '管理员', value: 'admin' },
              ]}
            />
          </Form.Item>
          <Form.Item
            name="status"
            label="状态"
            rules={[{ required: true, message: '请选择状态' }]}
          >
            <Select
              options={[
                { label: '正常', value: 'active' },
                { label: '禁用', value: 'disabled' },
              ]}
            />
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        title={<span style={{ fontFamily: APPLE_FONT, fontWeight: 600 }}>重置密码 - {editingUser?.username || ''}</span>}
        open={passwordModalOpen}
        onCancel={() => { setPasswordModalOpen(false); setEditingUser(null); }}
        onOk={() => passwordForm.submit()}
        okText="确认重置"
        cancelText="取消"
        confirmLoading={passwordSubmitting}
        okButtonProps={{ danger: true }}
        styles={{ content: { borderRadius: 20 } }}
      >
        <Form form={passwordForm} onFinish={handlePasswordSubmit} layout="vertical" style={{ marginTop: 16 }}>
          <Form.Item
            name="newPassword"
            label="新密码"
            rules={[
              { required: true, message: '请输入新密码' },
              { min: 8, message: '密码至少8个字符' },
              { max: 128, message: '密码最多128个字符' },
              {
                validator: (_, value) => {
                  if (!value) return Promise.resolve();
                  if (!/[a-zA-Z]/.test(value)) return Promise.reject(new Error('密码需包含字母'));
                  if (!/\d/.test(value)) return Promise.reject(new Error('密码需包含数字'));
                  return Promise.resolve();
                },
              },
            ]}
          >
            <Input.Password placeholder="请输入新密码" style={{ borderRadius: 8 }} />
          </Form.Item>
          <Form.Item
            name="confirmPassword"
            label="确认密码"
            dependencies={['newPassword']}
            rules={[
              { required: true, message: '请确认新密码' },
              ({ getFieldValue }) => ({
                validator(_, value) {
                  if (!value || getFieldValue('newPassword') === value) {
                    return Promise.resolve();
                  }
                  return Promise.reject(new Error('两次输入的密码不一致'));
                },
              }),
            ]}
          >
            <Input.Password placeholder="请再次输入新密码" style={{ borderRadius: 8 }} />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}

export default UsersPage;
