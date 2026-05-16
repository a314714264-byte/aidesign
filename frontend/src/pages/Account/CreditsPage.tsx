import { useState, useEffect } from 'react';
import { Card, Table, App, Tag, Pagination, Empty } from 'antd';
import { CreditCardOutlined } from '@ant-design/icons';
import { getCreditLogs } from '@/api/user';
import { useAuthStore } from '@/store/authStore';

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
          register: { color: '#34c759', label: '注册赠送' },
          admin_recharge: { color: '#0066cc', label: '管理员充值' },
          generate: { color: '#ff3b30', label: '生成消费' },
          generate_refund: { color: '#5856d6', label: '生成退款' },
          daily_sign: { color: '#0066cc', label: '每日签到' },
          workflow_generate: { color: '#ff3b30', label: '工作流消费' },
          workflow_generate_refund: { color: '#5856d6', label: '工作流退款' },
        };
        const item = config[reason] || { color: '#7a7a7a', label: reason };
        return (
          <Tag
            style={{
              borderRadius: 9999,
              margin: 0,
              border: 'none',
              background: `${item.color}15`,
              color: item.color,
              fontSize: 13,
              letterSpacing: '-0.12px',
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
            color: amount > 0 ? '#34c759' : '#ff3b30',
            letterSpacing: '-0.224px',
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
        <span style={{ color: '#7a7a7a', fontSize: 14, letterSpacing: '-0.224px' }}>
          {new Date(date).toLocaleString('zh-CN')}
        </span>
      ),
    },
  ];

  return (
    <div className="page-container">
      <div style={{ marginBottom: 32 }}>
        <h1 className="section-title">积分明细</h1>
        <p className="section-subtitle">查看你的积分变动记录</p>
      </div>

      <Card
        style={{
          borderRadius: 18,
          border: '1px solid #e0e0e0',
          boxShadow: 'none',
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
              background: '#0066cc15',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <CreditCardOutlined style={{ fontSize: 24, color: '#0066cc' }} />
          </div>
          <div>
            <p style={{ color: '#7a7a7a', fontSize: 14, letterSpacing: '-0.224px', marginBottom: 2 }}>
              当前积分
            </p>
            <p style={{ fontSize: 34, fontWeight: 600, color: '#0066cc', letterSpacing: '-0.374px', lineHeight: 1 }}>
              {user?.credits || 0}
            </p>
          </div>
        </div>
      </Card>

      <Card
        style={{
          borderRadius: 18,
          border: '1px solid #e0e0e0',
          boxShadow: 'none',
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
          style={{ borderRadius: 18, overflow: 'hidden' }}
        />
      </Card>
    </div>
  );
}

export default CreditsPage;
