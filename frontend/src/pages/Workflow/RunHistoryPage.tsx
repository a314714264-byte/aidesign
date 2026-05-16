import { useState, useEffect } from 'react';
import { Table, Tag, Image, Button, Space, App, Modal, Typography } from 'antd';
import { CheckCircleOutlined, CloseCircleOutlined, ClockCircleOutlined, LoadingOutlined, DownloadOutlined, EyeOutlined } from '@ant-design/icons';
import { workflowRunApi } from '@/api/workflow';
import type { WorkflowRun, PaginatedResponse } from '@/types';

const { Text } = Typography;

const statusMap: Record<string, { color: string; icon: React.ReactNode; text: string }> = {
  pending: { color: 'default', icon: <ClockCircleOutlined />, text: '等待中' },
  running: { color: 'processing', icon: <LoadingOutlined />, text: '运行中' },
  success: { color: 'success', icon: <CheckCircleOutlined />, text: '成功' },
  failed: { color: 'error', icon: <CloseCircleOutlined />, text: '失败' },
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
    Modal.info({
      title: `${run.template_name || '工作流'} - 运行详情`,
      width: 640,
      content: (
        <div>
          <p><Text strong>状态：</Text>{statusMap[run.status]?.text || run.status}</p>
          <p><Text strong>消耗积分：</Text>{run.credits_consumed}</p>
          {run.error_message && <p><Text strong>错误信息：</Text><Text type="danger">{run.error_message}</Text></p>}
          <p><Text strong>创建时间：</Text>{run.created_at}</p>
          {run.completed_at && <p><Text strong>完成时间：</Text>{run.completed_at}</p>}
          {images.length > 0 && (
            <div style={{ marginTop: 12 }}>
              <Text strong>生成结果：</Text>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 8 }}>
                {images.map((img, idx) => (
                  <Image
                    key={idx}
                    src={img.url}
                    alt={img.filename}
                    width={120}
                    height={120}
                    style={{ borderRadius: 8, objectFit: 'cover' }}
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
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      width: 120,
      render: (status: string) => {
        const info = statusMap[status] || { color: 'default', icon: null, text: status };
        return <Tag icon={info.icon} color={info.color}>{info.text}</Tag>;
      },
    },
    {
      title: '消耗积分',
      dataIndex: 'credits_consumed',
      key: 'credits_consumed',
      width: 100,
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
              width={48}
              height={48}
              style={{ borderRadius: 6, objectFit: 'cover' }}
              preview={{ mask: <EyeOutlined /> }}
            />
          );
        }
        return <Text type="secondary">-</Text>;
      },
    },
    {
      title: '创建时间',
      dataIndex: 'created_at',
      key: 'created_at',
      width: 180,
      render: (v: string) => v ? new Date(v).toLocaleString('zh-CN') : '-',
    },
    {
      title: '操作',
      key: 'action',
      width: 120,
      render: (_: unknown, record: WorkflowRun) => (
        <Space>
          <Button size="small" icon={<EyeOutlined />} onClick={() => showDetail(record)}>详情</Button>
          {record.result_data?.images?.[0] && (
            <Button size="small" icon={<DownloadOutlined />} href={record.result_data.images[0].url} target="_blank" download>下载</Button>
          )}
        </Space>
      ),
    },
  ];

  return (
    <div style={{ padding: 24 }}>
      <h2 style={{ fontSize: 20, fontWeight: 600, marginBottom: 8 }}>运行历史</h2>
      <p style={{ color: '#86868b', marginBottom: 24 }}>查看工作流运行记录和生成结果</p>
      <Table
        columns={columns}
        dataSource={runs}
        rowKey="id"
        loading={loading}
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
  );
}

export default RunHistoryPage;
