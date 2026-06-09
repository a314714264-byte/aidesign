import { useState, useEffect } from 'react';
import { Table, Image, Button, Space, App, Modal, Typography } from 'antd';
import { CheckCircleOutlined, CloseCircleOutlined, ClockCircleOutlined, LoadingOutlined, DownloadOutlined, EyeOutlined } from '@ant-design/icons';
import { workflowRunApi } from '@/api/workflow';
import type { WorkflowRun, PaginatedResponse } from '@/types';

const { Text } = Typography;
const appleFont = "-apple-system, BlinkMacSystemFont, 'Inter', 'Noto Sans SC', sans-serif";

const statusConfig: Record<string, { bg: string; color: string; icon: React.ReactNode; text: string }> = {
  pending: { bg: 'rgba(142,142,147,0.1)', color: '#8E8E93', icon: <ClockCircleOutlined />, text: '等待中' },
  running: { bg: 'rgba(0,122,255,0.1)', color: '#007AFF', icon: <LoadingOutlined />, text: '运行中' },
  success: { bg: 'rgba(52,199,89,0.1)', color: '#34C759', icon: <CheckCircleOutlined />, text: '成功' },
  failed: { bg: 'rgba(255,59,48,0.1)', color: '#FF3B30', icon: <CloseCircleOutlined />, text: '失败' },
};

function RunHistoryPage() {
  const { message } = App.useApp();
  const [runs, setRuns] = useState<WorkflowRun[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);

  useEffect(() => {
    loadRuns();
  }, [page, pageSize]);

  const loadRuns = async () => {
    setLoading(true);
    try {
      const data = await workflowRunApi.list(page, pageSize) as PaginatedResponse<WorkflowRun>;
      setRuns(data.items || []);
      setTotal(data.total || 0);
    } catch {
      message.error('加载运行历史失败');
    } finally {
      setLoading(false);
    }
  };

  const showDetail = (run: WorkflowRun) => {
    const images = run.result_data?.images || [];
    const info = statusConfig[run.status];
    Modal.info({
      title: (
        <span style={{ fontFamily: appleFont, fontWeight: 600, color: '#1D1D1F', fontSize: 17 }}>
          {run.template_name || '工作流'} - 运行详情
        </span>
      ),
      width: 560,
      icon: null,
      content: (
        <div style={{ fontFamily: appleFont, marginTop: 12 }}>
          <p style={{ marginBottom: 8 }}><Text strong>状态：</Text>
            <span style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 4,
              background: info?.bg || 'rgba(142,142,147,0.1)',
              color: info?.color || '#8E8E93',
              padding: '2px 10px',
              borderRadius: 20,
              fontSize: 12,
              fontWeight: 500,
            }}>
              {info?.icon}{info?.text || run.status}
            </span>
          </p>
          <p style={{ marginBottom: 8 }}><Text strong>消耗积分：</Text>{run.credits_consumed}</p>
          {run.error_message && <p style={{ marginBottom: 8 }}><Text strong>错误信息：</Text><Text type="danger">{run.error_message}</Text></p>}
          <p style={{ marginBottom: 8 }}><Text strong>创建时间：</Text>{run.created_at}</p>
          {run.completed_at && <p style={{ marginBottom: 8 }}><Text strong>完成时间：</Text>{run.completed_at}</p>}
          {images.length > 0 && (
            <div style={{ marginTop: 12 }}>
              <Text strong>生成结果：</Text>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 8 }}>
                {images.map((img, idx) => (
                  <Image
                    key={idx}
                    src={img.url}
                    alt={img.filename}
                    width={96}
                    height={96}
                    style={{ borderRadius: 12, objectFit: 'cover' }}
                  />
                ))}
              </div>
            </div>
          )}
        </div>
      ),
    });
  };

  const columns = [
    {
      title: '应用名称',
      dataIndex: 'template_name',
      key: 'template_name',
      ellipsis: true,
      render: (v: string) => <span style={{ fontWeight: 500, color: '#1D1D1F' }}>{v}</span>,
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      width: 120,
      render: (status: string) => {
        const cfg = statusConfig[status] || { bg: 'rgba(142,142,147,0.1)', color: '#8E8E93', icon: null, text: status };
        return (
          <span style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 4,
            background: cfg.bg,
            color: cfg.color,
            padding: '3px 12px',
            borderRadius: 20,
            fontSize: 12,
            fontWeight: 500,
          }}>
            {cfg.icon} {cfg.text}
          </span>
        );
      },
    },
    {
      title: '消耗积分',
      dataIndex: 'credits_consumed',
      key: 'credits_consumed',
      width: 100,
      render: (v: number) => <span style={{ color: '#FF9500', fontWeight: 600 }}>{v}</span>,
    },
    {
      title: '结果',
      key: 'result',
      width: 100,
      render: (_: unknown, record: WorkflowRun) => {
        const images = record.result_data?.images || [];
        if (images.length > 0) {
          return (
            <Image
              src={images[0].url}
              alt="result"
              width={40}
              height={40}
              style={{ borderRadius: 10, objectFit: 'cover' }}
              preview={{ mask: <EyeOutlined /> }}
            />
          );
        }
        return <Text style={{ color: '#86868B' }}>-</Text>;
      },
    },
    {
      title: '创建时间',
      dataIndex: 'created_at',
      key: 'created_at',
      width: 180,
      render: (v: string) => v ? <span style={{ color: '#86868B', fontSize: 13 }}>{new Date(v).toLocaleString('zh-CN')}</span> : '-',
    },
    {
      title: '操作',
      key: 'action',
      width: 140,
      render: (_: unknown, record: WorkflowRun) => (
        <Space>
          <Button
            size="small"
            icon={<EyeOutlined />}
            onClick={() => showDetail(record)}
            style={{ borderRadius: 8, fontWeight: 500 }}
          >
            详情
          </Button>
          {record.result_data?.images?.[0] && (
            <Button
              size="small"
              icon={<DownloadOutlined />}
              href={record.result_data.images[0].url}
              target="_blank"
              download
              style={{ borderRadius: 8, fontWeight: 500 }}
            >
              下载
            </Button>
          )}
        </Space>
      ),
    },
  ];

  return (
    <div style={{ padding: 24, fontFamily: appleFont }}>
      <h2 style={{ fontSize: 22, fontWeight: 700, marginBottom: 4, color: '#1D1D1F', letterSpacing: -0.5 }}>运行历史</h2>
      <p style={{ color: '#86868B', marginBottom: 24, fontSize: 14 }}>查看工作流运行记录和生成结果</p>
      <div style={{
        background: '#FFFFFF',
        borderRadius: 16,
        boxShadow: '0 2px 8px rgba(0,0,0,0.04), 0 4px 16px rgba(0,0,0,0.06)',
        overflow: 'hidden',
      }}>
        <Table
          columns={columns}
          dataSource={runs}
          rowKey="id"
          loading={loading}
          style={{ fontFamily: appleFont }}
          pagination={{
            current: page,
            pageSize,
            total,
            showSizeChanger: true,
            showTotal: (t) => `共 ${t} 条`,
            onChange: (p, ps) => { setPage(p); setPageSize(ps); },
          }}
        />
      </div>
    </div>
  );
}

export default RunHistoryPage;
