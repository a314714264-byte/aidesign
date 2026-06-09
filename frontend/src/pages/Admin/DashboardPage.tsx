import { useState, useEffect } from 'react';
import { Card, Row, Col, Typography, Spin, Table, Image } from 'antd';
import {
  TeamOutlined,
  ThunderboltOutlined,
  CreditCardOutlined,
  AppstoreOutlined,
} from '@ant-design/icons';
import type { DashboardStats } from '@/types';
import { getDashboardStats } from '@/api/admin';

const { Title, Paragraph, Text } = Typography;

const APPLE_FONT = "-apple-system, BlinkMacSystemFont, 'Inter', 'Noto Sans SC', sans-serif";
const CARD_SHADOW = '0 2px 8px rgba(0,0,0,0.04), 0 4px 16px rgba(0,0,0,0.06)';

function DashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    setLoading(true);
    try {
      const data = await getDashboardStats();
      setStats(data);
    } catch {
      // 静默处理
    } finally {
      setLoading(false);
    }
  };

  const recentColumns = [
    {
      title: '用户',
      dataIndex: 'username',
      key: 'username',
      width: 80,
      render: (name: string) => <Text strong>{name || '-'}</Text>,
    },
    {
      title: '类型',
      dataIndex: 'type',
      key: 'type',
      width: 70,
      render: (type: string) => (
        <span style={{
          display: 'inline-block',
          padding: '2px 10px',
          borderRadius: 20,
          fontSize: 12,
          fontWeight: 500,
          background: type === 'image' ? 'rgba(0,122,255,0.1)' : 'rgba(88,86,214,0.1)',
          color: type === 'image' ? '#007AFF' : '#5856D6',
        }}>
          {type === 'image' ? '图片' : '视频'}
        </span>
      ),
    },
    {
      title: '模型',
      dataIndex: 'model_name',
      key: 'model_name',
      width: 140,
      render: (name: string) => name || '-',
    },
    {
      title: '提示词',
      dataIndex: 'prompt',
      key: 'prompt',
      ellipsis: true,
    },
    {
      title: '结果',
      key: 'result',
      width: 80,
      render: (_: unknown, record: DashboardStats['recent_tasks'][0]) => {
        if (record.status !== 'completed') return <span>-</span>;
        const urls = record.result_urls && record.result_urls.length > 0
          ? record.result_urls
          : record.result_url ? [record.result_url] : [];
        if (urls.length === 0) return <span>-</span>;
        if (record.type === 'video') {
          return (
            <video src={urls[0]} style={{ width: 60, height: 34, borderRadius: 8, objectFit: 'cover' }} />
          );
        }
        return (
          <Image src={urls[0]} width={48} height={48} style={{ borderRadius: 8, objectFit: 'cover' }} />
        );
      },
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      width: 120,
      render: (status: string, record: DashboardStats['recent_tasks'][0]) => {
        const pillConfig: Record<string, { bg: string; color: string; text: string }> = {
          pending: { bg: 'rgba(134,134,139,0.1)', color: '#86868B', text: '准备中' },
          queued: { bg: 'rgba(0,122,255,0.1)', color: '#007AFF', text: '排队中' },
          processing: { bg: 'rgba(0,122,255,0.1)', color: '#007AFF', text: '生成中' },
          completed: { bg: 'rgba(52,199,89,0.1)', color: '#34C759', text: '已完成' },
          failed: { bg: 'rgba(255,59,48,0.1)', color: '#FF3B30', text: '失败' },
        };
        const c = pillConfig[status] || { bg: 'rgba(134,134,139,0.1)', color: '#86868B', text: status };
        return (
          <div>
            <span style={{
              display: 'inline-block',
              padding: '2px 10px',
              borderRadius: 20,
              fontSize: 12,
              fontWeight: 500,
              background: c.bg,
              color: c.color,
            }}>
              {c.text}
            </span>
            {status === 'failed' && record.error_message && (
              <div style={{ fontSize: 11, color: '#FF3B30', marginTop: 2 }} title={record.error_message}>
                {record.error_message.length > 20 ? record.error_message.slice(0, 20) + '...' : record.error_message}
              </div>
            )}
          </div>
        );
      },
    },
    {
      title: '时间',
      dataIndex: 'created_at',
      key: 'created_at',
      width: 160,
      render: (val: string) => val ? new Date(val).toLocaleString('zh-CN') : '-',
    },
  ];

  return (
    <div>
      <div style={{ marginBottom: 24 }}>
        <Title level={3} style={{ marginBottom: 4, fontFamily: APPLE_FONT, color: '#1D1D1F' }}>仪表盘</Title>
        <Paragraph style={{ color: '#86868B', fontFamily: APPLE_FONT }}>平台运营数据概览</Paragraph>
      </div>

      <Spin spinning={loading}>
        {/* 统计卡片 */}
        <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
          <Col xs={24} sm={12} lg={6}>
            <Card style={{ borderRadius: 16, boxShadow: CARD_SHADOW, border: 'none' }} styles={{ body: { padding: 24 } }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                <div style={{
                  width: 48, height: 48, borderRadius: 12,
                  background: 'rgba(0,122,255,0.1)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                }}>
                  <TeamOutlined style={{ color: '#007AFF', fontSize: 22 }} />
                </div>
                <div>
                  <div style={{ fontSize: 13, color: '#86868B', fontFamily: APPLE_FONT }}>总用户数</div>
                  <div style={{ fontSize: 28, fontWeight: 700, color: '#007AFF', fontFamily: APPLE_FONT }}>
                    {stats?.total_users || 0}
                  </div>
                </div>
              </div>
              <div style={{ marginTop: 12 }}>
                <Text style={{ fontSize: 12, color: '#86868B', fontFamily: APPLE_FONT }}>
                  今日新增: <Text strong style={{ color: '#1D1D1F' }}>{stats?.today_users || 0}</Text>
                </Text>
              </div>
            </Card>
          </Col>
          <Col xs={24} sm={12} lg={6}>
            <Card style={{ borderRadius: 16, boxShadow: CARD_SHADOW, border: 'none' }} styles={{ body: { padding: 24 } }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                <div style={{
                  width: 48, height: 48, borderRadius: 12,
                  background: 'rgba(88,86,214,0.1)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                }}>
                  <ThunderboltOutlined style={{ color: '#5856D6', fontSize: 22 }} />
                </div>
                <div>
                  <div style={{ fontSize: 13, color: '#86868B', fontFamily: APPLE_FONT }}>总生成次数</div>
                  <div style={{ fontSize: 28, fontWeight: 700, color: '#5856D6', fontFamily: APPLE_FONT }}>
                    {stats?.total_generations || 0}
                  </div>
                </div>
              </div>
              <div style={{ marginTop: 12 }}>
                <Text style={{ fontSize: 12, color: '#86868B', fontFamily: APPLE_FONT }}>
                  今日生成: <Text strong style={{ color: '#1D1D1F' }}>{stats?.today_generations || 0}</Text>
                </Text>
              </div>
            </Card>
          </Col>
          <Col xs={24} sm={12} lg={6}>
            <Card style={{ borderRadius: 16, boxShadow: CARD_SHADOW, border: 'none' }} styles={{ body: { padding: 24 } }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                <div style={{
                  width: 48, height: 48, borderRadius: 12,
                  background: 'rgba(255,159,10,0.1)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                }}>
                  <CreditCardOutlined style={{ color: '#FF9F0A', fontSize: 22 }} />
                </div>
                <div>
                  <div style={{ fontSize: 13, color: '#86868B', fontFamily: APPLE_FONT }}>总消耗积分</div>
                  <div style={{ fontSize: 28, fontWeight: 700, color: '#FF9F0A', fontFamily: APPLE_FONT }}>
                    {stats?.total_credits_used || 0}
                  </div>
                </div>
              </div>
            </Card>
          </Col>
          <Col xs={24} sm={12} lg={6}>
            <Card style={{ borderRadius: 16, boxShadow: CARD_SHADOW, border: 'none' }} styles={{ body: { padding: 24 } }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                <div style={{
                  width: 48, height: 48, borderRadius: 12,
                  background: 'rgba(52,199,89,0.1)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                }}>
                  <AppstoreOutlined style={{ color: '#34C759', fontSize: 22 }} />
                </div>
                <div>
                  <div style={{ fontSize: 13, color: '#86868B', fontFamily: APPLE_FONT }}>活跃模型</div>
                  <div style={{ fontSize: 28, fontWeight: 700, color: '#34C759', fontFamily: APPLE_FONT }}>
                    {stats?.active_models || 0}
                  </div>
                </div>
              </div>
            </Card>
          </Col>
        </Row>

        {/* 最近任务 */}
        <Card
          title={<span style={{ fontFamily: APPLE_FONT, fontWeight: 600, color: '#1D1D1F' }}>最近生成任务</span>}
          style={{ borderRadius: 16, boxShadow: CARD_SHADOW, border: 'none' }}
          styles={{ body: { padding: '0 24px 24px' }, header: { borderBottom: '1px solid #F0F0F0' } }}
        >
          <Table
            columns={recentColumns}
            dataSource={stats?.recent_tasks || []}
            rowKey="id"
            pagination={false}
            size="middle"
            locale={{ emptyText: '暂无数据' }}
          />
        </Card>
      </Spin>
    </div>
  );
}


export default DashboardPage;
