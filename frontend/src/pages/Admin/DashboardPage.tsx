import { useState, useEffect } from 'react';
import { Card, Row, Col, Statistic, Typography, Spin, Table, Tag, Image } from 'antd';
import {
  TeamOutlined,
  ThunderboltOutlined,
  CreditCardOutlined,
  AppstoreOutlined,
  PictureOutlined,
  VideoCameraOutlined,
} from '@ant-design/icons';
import type { DashboardStats } from '@/types';
import { getDashboardStats } from '@/api/admin';

const { Title, Paragraph, Text } = Typography;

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
        <Tag color={type === 'image' ? '#4F46E5' : '#7C3AED'}>
          {type === 'image' ? '图片' : '视频'}
        </Tag>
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
            <video src={urls[0]} style={{ width: 60, height: 34, borderRadius: 4, objectFit: 'cover' }} />
          );
        }
        return (
          <Image src={urls[0]} width={48} height={48} style={{ borderRadius: 4, objectFit: 'cover' }} />
        );
      },
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      width: 120,
      render: (status: string, record: DashboardStats['recent_tasks'][0]) => {
        const config: Record<string, { color: string; text: string }> = {
          pending: { color: 'default', text: '排队中' },
          processing: { color: 'processing', text: '生成中' },
          completed: { color: 'success', text: '已完成' },
          failed: { color: 'error', text: '失败' },
        };
        const c = config[status] || { color: 'default', text: status };
        return (
          <div>
            <Tag color={c.color}>{c.text}</Tag>
            {status === 'failed' && record.error_message && (
              <div style={{ fontSize: 11, color: '#EF4444', marginTop: 2 }} title={record.error_message}>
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
        <Title level={3} style={{ marginBottom: 4 }}>仪表盘</Title>
        <Paragraph style={{ color: '#6B7280' }}>平台运营数据概览</Paragraph>
      </div>

      <Spin spinning={loading}>
        {/* 统计卡片 */}
        <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
          <Col xs={24} sm={12} lg={6}>
            <Card style={{ borderRadius: 12 }} styles={{ body: { padding: 24 } }}>
              <Statistic
                title="总用户数"
                value={stats?.total_users || 0}
                prefix={<TeamOutlined style={{ color: '#4F46E5' }} />}
                valueStyle={{ color: '#4F46E5' }}
              />
              <div style={{ marginTop: 8 }}>
                <Text type="secondary" style={{ fontSize: 12 }}>
                  今日新增: <Text strong>{stats?.today_users || 0}</Text>
                </Text>
              </div>
            </Card>
          </Col>
          <Col xs={24} sm={12} lg={6}>
            <Card style={{ borderRadius: 12 }} styles={{ body: { padding: 24 } }}>
              <Statistic
                title="总生成次数"
                value={stats?.total_generations || 0}
                prefix={<ThunderboltOutlined style={{ color: '#7C3AED' }} />}
                valueStyle={{ color: '#7C3AED' }}
              />
              <div style={{ marginTop: 8 }}>
                <Text type="secondary" style={{ fontSize: 12 }}>
                  今日生成: <Text strong>{stats?.today_generations || 0}</Text>
                </Text>
              </div>
            </Card>
          </Col>
          <Col xs={24} sm={12} lg={6}>
            <Card style={{ borderRadius: 12 }} styles={{ body: { padding: 24 } }}>
              <Statistic
                title="总消耗积分"
                value={stats?.total_credits_used || 0}
                prefix={<CreditCardOutlined style={{ color: '#F59E0B' }} />}
                valueStyle={{ color: '#F59E0B' }}
              />
            </Card>
          </Col>
          <Col xs={24} sm={12} lg={6}>
            <Card style={{ borderRadius: 12 }} styles={{ body: { padding: 24 } }}>
              <Statistic
                title="活跃模型"
                value={stats?.active_models || 0}
                prefix={<AppstoreOutlined style={{ color: '#10B981' }} />}
                valueStyle={{ color: '#10B981' }}
              />
            </Card>
          </Col>
        </Row>

        {/* 最近任务 */}
        <Card title="最近生成任务" style={{ borderRadius: 12 }}>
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
