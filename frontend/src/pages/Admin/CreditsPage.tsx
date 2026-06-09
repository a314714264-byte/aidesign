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

const appleCardStyle: React.CSSProperties = {
  background: '#fff',
  borderRadius: 16,
  boxShadow: '0 2px 8px rgba(0,0,0,0.04), 0 4px 16px rgba(0,0,0,0.06)',
  border: 'none',
};

const reasonConfig: Record<string, { bg: string; color: string; text: string }> = {
  register: { bg: '#D1FADF', color: '#054F31', text: '注册赠送' },
  admin_recharge: { bg: '#D1FADF', color: '#054F31', text: '充值' },
  generate: { bg: '#FFE2DD', color: '#A61C00', text: '消费' },
  generate_refund: { bg: '#D1E8FF', color: '#003C78', text: '退款' },
  daily_sign: { bg: '#FFF3CD', color: '#864E00', text: '每日签到' },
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
          <Text strong style={{ color: '#1D1D1F' }}>{record.username || '-'}</Text>
          <div style={{ fontSize: 12, color: '#86868B' }}>{record.user_id ? record.user_id.slice(0, 8) + '...' : '-'}</div>
        </div>
      ),
    },
    {
      title: '类型',
      dataIndex: 'reason',
      key: 'reason',
      width: 120,
      render: (reason: string) => {
        const config = reasonConfig[reason] || { bg: '#E8E8ED', color: '#6E6E73', text: reason };
        return (
          <span style={{
            display: 'inline-block',
            borderRadius: 20,
            padding: '2px 12px',
            fontSize: 13,
            fontWeight: 500,
            background: config.bg,
            color: config.color,
          }}>
            {config.text}
          </span>
        );
      },
    },
    {
      title: '积分变动',
      dataIndex: 'change_amount',
      key: 'change_amount',
      width: 120,
      render: (amount: number) => (
        <span style={{ color: amount > 0 ? '#34C759' : '#FF3B30', fontWeight: 600, fontSize: 14 }}>
          {amount > 0 ? '+' : ''}{amount}
        </span>
      ),
    },
    {
      title: '变动后余额',
      dataIndex: 'balance_after',
      key: 'balance_after',
      width: 120,
      render: (val: number) => <span style={{ fontWeight: 600, color: '#007AFF' }}>{val}</span>,
    },
    {
      title: '描述',
      dataIndex: 'remark',
      key: 'remark',
      ellipsis: true,
      render: (v: string) => <span style={{ color: '#6E6E73' }}>{v}</span>,
    },
    {
      title: '时间',
      dataIndex: 'created_at',
      key: 'created_at',
      width: 180,
      render: (val: string) => <span style={{ color: '#86868B' }}>{new Date(val).toLocaleString('zh-CN')}</span>,
    },
  ];

  return (
    <div style={{ fontFamily: "-apple-system, BlinkMacSystemFont, 'Inter', 'Noto Sans SC', sans-serif" }}>
      <div style={{ marginBottom: 24 }}>
        <Title level={3} style={{ marginBottom: 4, color: '#1D1D1F', fontWeight: 700 }}>
          <CreditCardOutlined style={{ color: '#007AFF', marginRight: 8 }} />
          积分管理
        </Title>
        <Paragraph style={{ color: '#86868B', fontSize: 15 }}>查看积分变动记录，为用户手动充值积分</Paragraph>
      </div>

      <div style={appleCardStyle}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: 16,
            padding: '4px 0',
          }}
        >
          <Text style={{ color: '#86868B', fontSize: 14 }}>共 {total} 条记录</Text>
          <Space>
            <Button
              icon={<ReloadOutlined />}
              onClick={fetchLogs}
              style={{ borderRadius: 8, borderColor: '#D1D1D6' }}
            >
              刷新
            </Button>
            <Button
              type="primary"
              icon={<PlusOutlined />}
              onClick={() => setModalOpen(true)}
              style={{
                background: '#007AFF',
                borderColor: '#007AFF',
                borderRadius: 8,
                boxShadow: '0 1px 3px rgba(0,122,255,0.3)',
              }}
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
      </div>

      <Modal
        title={<span style={{ fontWeight: 600, color: '#1D1D1F', fontSize: 17 }}>手动充值积分</span>}
        open={modalOpen}
        onCancel={() => {
          setModalOpen(false);
          form.resetFields();
        }}
        onOk={() => form.submit()}
        okText="确认充值"
        cancelText="取消"
        confirmLoading={submitting}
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
        <Form form={form} onFinish={handleRecharge} layout="vertical" style={{ marginTop: 16 }}>
          <Form.Item
            name="identifier"
            label={<span style={{ color: '#1D1D1F', fontWeight: 500 }}>用户名 / 用户 ID</span>}
            rules={[{ required: true, message: '请输入用户名或用户ID' }]}
          >
            <Input
              placeholder="输入用户名或用户ID（UUID格式）"
              style={{ borderRadius: 8, height: 40 }}
              prefix={<SearchOutlined style={{ color: '#86868B' }} />}
            />
          </Form.Item>
          <Form.Item
            name="amount"
            label={<span style={{ color: '#1D1D1F', fontWeight: 500 }}>充值积分数量</span>}
            rules={[
              { required: true, message: '请输入充值数量' },
              { type: 'number', min: 1, message: '充值数量至少为 1' },
            ]}
          >
            <InputNumber
              min={1}
              placeholder="请输入要充值的积分数量"
              style={{ width: '100%', borderRadius: 8 }}
              prefix={<CreditCardOutlined style={{ color: '#007AFF' }} />}
            />
          </Form.Item>
          <Form.Item
            name="remark"
            label={<span style={{ color: '#1D1D1F', fontWeight: 500 }}>充值说明</span>}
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
