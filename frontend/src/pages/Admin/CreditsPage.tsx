import { useState, useEffect } from 'react';
import {
  Card,
  Table,
  Typography,
  Pagination,
  App,
  Button,
  Modal,
  Form,
  Input,
  InputNumber,
  Tag,
  Space,
} from 'antd';
import { ReloadOutlined, PlusOutlined, CreditCardOutlined, SearchOutlined } from '@ant-design/icons';
import type { CreditLog } from '@/types';
import { getAdminCreditLogs, rechargeCredits, getAdminUsers } from '@/api/admin';

const { Title, Paragraph, Text } = Typography;

const reasonConfig: Record<string, { color: string; text: string }> = {
  register: { color: '#10B981', text: '注册赠送' },
  admin_recharge: { color: '#10B981', text: '充值' },
  generate: { color: '#EF4444', text: '消费' },
  generate_refund: { color: '#3B82F6', text: '退款' },
  daily_sign: { color: '#F59E0B', text: '每日签到' },
};

function AdminCreditsPage() {
  const [logs, setLogs] = useState<CreditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize] = useState(10);
  const [modalOpen, setModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form] = Form.useForm();
  const { message } = App.useApp();

  useEffect(() => {
    fetchLogs();
  }, [page]);

  const fetchLogs = async () => {
    setLoading(true);
    try {
      const result = await getAdminCreditLogs({ page, page_size: pageSize });
      setLogs(result.items);
      setTotal(result.total);
    } catch {
      message.error('获取积分日志失败');
    } finally {
      setLoading(false);
    }
  };

  const handleRecharge = async (values: { identifier: string; amount: number; remark: string }) => {
    setSubmitting(true);
    try {
      const isUUID = values.identifier.includes('-');
      const payload = isUUID
        ? { user_id: values.identifier, amount: values.amount, remark: values.remark }
        : { username: values.identifier, amount: values.amount, remark: values.remark };
      const res = await rechargeCredits(payload);
      message.success(res.message || `成功充值 ${values.amount} 积分`);
      setModalOpen(false);
      form.resetFields();
      fetchLogs();
    } catch (error: unknown) {
      const err = error as { response?: { data?: { detail?: string } } };
      message.error(err.response?.data?.detail || '充值失败');
    } finally {
      setSubmitting(false);
    }
  };

  const columns = [
    {
      title: '用户',
      key: 'user',
      width: 120,
      render: (_: unknown, record: CreditLog) => (
        <div>
          <Text strong>{record.username || '-'}</Text>
          <div style={{ fontSize: 11, color: '#9CA3AF' }}>{record.user_id ? record.user_id.slice(0, 8) + '...' : '-'}</div>
        </div>
      ),
    },
    {
      title: '类型',
      dataIndex: 'reason',
      key: 'reason',
      width: 120,
      render: (reason: string) => {
        const config = reasonConfig[reason] || { color: '#6B7280', text: reason };
        return <Tag color={config.color}>{config.text}</Tag>;
      },
    },
    {
      title: '积分变动',
      dataIndex: 'change_amount',
      key: 'change_amount',
      width: 120,
      render: (amount: number) => (
        <span style={{ color: amount > 0 ? '#10B981' : '#EF4444', fontWeight: 600 }}>
          {amount > 0 ? '+' : ''}{amount}
        </span>
      ),
    },
    {
      title: '变动后余额',
      dataIndex: 'balance_after',
      key: 'balance_after',
      width: 120,
      render: (val: number) => <span style={{ fontWeight: 500 }}>{val}</span>,
    },
    {
      title: '描述',
      dataIndex: 'remark',
      key: 'remark',
      ellipsis: true,
    },
    {
      title: '时间',
      dataIndex: 'created_at',
      key: 'created_at',
      width: 180,
      render: (val: string) => new Date(val).toLocaleString('zh-CN'),
    },
  ];

  return (
    <div>
      <div style={{ marginBottom: 24 }}>
        <Title level={3} style={{ marginBottom: 4 }}>
          <CreditCardOutlined style={{ color: '#4F46E5', marginRight: 8 }} />
          积分管理
        </Title>
        <Paragraph style={{ color: '#6B7280' }}>查看积分变动记录，为用户手动充值积分</Paragraph>
      </div>

      <Card style={{ borderRadius: 12 }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: 16,
          }}
        >
          <Text type="secondary">共 {total} 条记录</Text>
          <Space>
            <Button icon={<ReloadOutlined />} onClick={fetchLogs}>
              刷新
            </Button>
            <Button
              type="primary"
              icon={<PlusOutlined />}
              onClick={() => setModalOpen(true)}
              style={{ background: '#4F46E5', borderColor: '#4F46E5' }}
            >
              手动充值
            </Button>
          </Space>
        </div>

        <Table
          columns={columns}
          dataSource={logs}
          rowKey="id"
          loading={loading}
          pagination={false}
          locale={{ emptyText: '暂无积分记录' }}
          scroll={{ x: 900 }}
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
        title="手动充值积分"
        open={modalOpen}
        onCancel={() => {
          setModalOpen(false);
          form.resetFields();
        }}
        onOk={() => form.submit()}
        okText="确认充值"
        cancelText="取消"
        confirmLoading={submitting}
        okButtonProps={{ style: { background: '#4F46E5', borderColor: '#4F46E5' } }}
      >
        <Form form={form} onFinish={handleRecharge} layout="vertical">
          <Form.Item
            name="identifier"
            label="用户名 / 用户 ID"
            rules={[{ required: true, message: '请输入用户名或用户ID' }]}
          >
            <Input
              placeholder="输入用户名或用户ID（UUID格式）"
              style={{ borderRadius: 8 }}
              prefix={<SearchOutlined style={{ color: '#9CA3AF' }} />}
            />
          </Form.Item>
          <Form.Item
            name="amount"
            label="充值积分数量"
            rules={[
              { required: true, message: '请输入充值数量' },
              { type: 'number', min: 1, message: '充值数量至少为 1' },
            ]}
          >
            <InputNumber
              min={1}
              placeholder="请输入要充值的积分数量"
              style={{ width: '100%', borderRadius: 8 }}
              prefix={<CreditCardOutlined style={{ color: '#4F46E5' }} />}
            />
          </Form.Item>
          <Form.Item
            name="remark"
            label="充值说明"
          >
            <Input.TextArea
              rows={3}
              placeholder="请输入充值原因或说明"
              style={{ borderRadius: 8 }}
            />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}

export default AdminCreditsPage;
