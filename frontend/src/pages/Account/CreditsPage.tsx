import { useState, useEffect } from 'react';
import { Card, Table, App, Tag, Pagination, Empty } from 'antd';
import { CreditCardOutlined } from '@ant-design/icons';
import { getCreditLogs } from '@/api/user';
import { useAuthStore } from '@/store/authStore';

const appleFont = `-apple-system, BlinkMacSystemFont, 'Inter', 'Noto Sans SC', sans-serif`;

function CreditsPage() {
  const { user } = useAuthStore();
  const { message } = App.useApp();
  const [records, setRecords] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);

  useEffect(() => {
    loadRecords();
  }, [page]);

  const loadRecords = async () => {
    setLoading(true);
    try {
      const data = await getCreditLogs({ page, page_size: 20 });
      setRecords(data.items || []);
      setTotal(data.total || 0);
    } catch {
      message.error('加载积分记录失败');
    } finally {
      setLoading(false);
    }
  };

  const columns = [
    {
      title: '类型',
      dataIndex: 'reason',
      key: 'reason',
      render: (reason: string) => {
        const config: Record<string, { color: string; label: string }> = {
          register: { color: '#34C759', label: '注册赠送' },
          admin_recharge: { color: '#007AFF', label: '管理员充值' },
          generate: { color: '#FF3B30', label: '生成消费' },
          generate_refund: { color: '#5856D6', label: '生成退款' },
          daily_sign: { color: '#FF9500', label: '每日签到' },
          workflow_generate: { color: '#FF3B30', label: '工作流消费' },
          workflow_generate_refund: { color: '#5856D6', label: '工作流退款' },
        };
        const item = config[reason] || { color: '#86868B', label: reason };
        return (
          <Tag
            style={{
              borderRadius: 20,
              margin: 0,
              border: 'none',
              background: `${item.color}15`,
              color: item.color,
              fontSize: 13,
              fontFamily: appleFont,
              padding: '2px 12px',
            }}
          >
            {item.label}
          </Tag>
        );
      },
    },
    {
      title: '积分变动',
      dataIndex: 'change_amount',
      key: 'change_amount',
      render: (amount: number) => (
        <span
          style={{
            fontWeight: 600,
            color: amount > 0 ? '#34C759' : '#FF3B30',
            fontFamily: appleFont,
            fontSize: 15,
          }}
        >
          {amount > 0 ? '+' : ''}{amount}
        </span>
      ),
    },
    {
      title: '描述',
      dataIndex: 'reason',
      key: 'reason',
      ellipsis: true,
    },
    {
      title: '时间',
      dataIndex: 'created_at',
      key: 'created_at',
      render: (date: string) => (
        <span style={{ color: '#86868B', fontSize: 14, fontFamily: appleFont }}>
          {new Date(date).toLocaleString('zh-CN')}
        </span>
      ),
    },
  ];

  return (
    <div style={{ padding: '24px', background: '#F5F5F7', minHeight: '100%' }}>
      <div style={{ marginBottom: 32 }}>
        <h1 style={{ fontFamily: appleFont, fontSize: 28, fontWeight: 700, color: '#1D1D1F', margin: 0 }}>
          积分明细
        </h1>
        <p style={{ fontFamily: appleFont, fontSize: 15, color: '#86868B', marginTop: 4 }}>
          查看你的积分变动记录
        </p>
      </div>

      <Card
        style={{
          borderRadius: 16,
          border: 'none',
          boxShadow: '0 2px 8px rgba(0,0,0,0.04), 0 4px 16px rgba(0,0,0,0.06)',
          marginBottom: 24,
        }}
        styles={{ body: { padding: 24 } }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <div
            style={{
              width: 48,
              height: 48,
              borderRadius: 12,
              background: 'rgba(0,122,255,0.08)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <CreditCardOutlined style={{ fontSize: 24, color: '#007AFF' }} />
          </div>
          <div>
            <p style={{ color: '#86868B', fontSize: 14, fontFamily: appleFont, marginBottom: 2 }}>
              当前积分
            </p>
            <p style={{ fontSize: 36, fontWeight: 700, color: '#007AFF', fontFamily: appleFont, lineHeight: 1 }}>
              {user?.credits || 0}
            </p>
          </div>
        </div>
      </Card>

      <Card
        style={{
          borderRadius: 16,
          border: 'none',
          boxShadow: '0 2px 8px rgba(0,0,0,0.04), 0 4px 16px rgba(0,0,0,0.06)',
          overflow: 'hidden',
        }}
        styles={{ body: { padding: 0 } }}
      >
        <Table
          columns={columns}
          dataSource={records}
          rowKey="id"
          loading={loading}
          pagination={{
            current: page,
            total,
            pageSize: 20,
            onChange: setPage,
            showSizeChanger: false,
          }}
        />
      </Card>
    </div>
  );
}

export default CreditsPage;
