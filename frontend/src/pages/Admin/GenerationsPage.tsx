import { useState, useEffect } from 'react';
import {
  Card, Table, Typography, Tag, Input, Select, Space, App, Image, Pagination, Tooltip, Modal, Descriptions, Button,
} from 'antd';
import { SearchOutlined, PictureOutlined, VideoCameraOutlined, ExpandOutlined } from '@ant-design/icons';
import { getAdminGenerations, type AdminGeneration } from '@/api/admin';

const { Title, Paragraph, Text } = Typography;

const statusConfig: Record<string, { color: string; text: string }> = {
  pending: { color: 'default', text: '排队中' },
  processing: { color: 'processing', text: '生成中' },
  completed: { color: 'success', text: '已完成' },
  failed: { color: 'error', text: '失败' },
};

function GenerationsPage() {
  const [data, setData] = useState<AdminGeneration[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize] = useState(20);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<string | undefined>(undefined);
  const [statusFilter, setStatusFilter] = useState<string | undefined>(undefined);
  const [detailRecord, setDetailRecord] = useState<AdminGeneration | null>(null);
  const { message } = App.useApp();

  useEffect(() => {
    fetchData();
  }, [page, typeFilter, statusFilter]);

  const fetchData = async (searchVal?: string) => {
    setLoading(true);
    try {
      const result = await getAdminGenerations({
        page,
        page_size: pageSize,
        search: searchVal !== undefined ? searchVal : search,
        type: typeFilter,
        status: statusFilter,
      });
      setData(result.items || []);
      setTotal(result.total);
    } catch {
      message.error('获取生成任务列表失败');
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (val: string) => {
    setSearch(val);
    setPage(1);
    fetchData(val);
  };

  const renderParams = (params: Record<string, unknown>) => {
    if (!params || Object.keys(params).length === 0) return <Text type="secondary">无</Text>;
    const entries = Object.entries(params);
    return (
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
        {entries.slice(0, 4).map(([key, val]) => (
          <Tag key={key} style={{ fontSize: 11, margin: 0 }}>
            {key}: {String(val)}
          </Tag>
        ))}
        {entries.length > 4 && (
          <Tooltip title={entries.slice(4).map(([k, v]) => `${k}: ${String(v)}`).join(', ')}>
            <Tag style={{ fontSize: 11, margin: 0 }}>+{entries.length - 4}</Tag>
          </Tooltip>
        )}
      </div>
    );
  };

  const columns = [
    {
      title: '用户',
      dataIndex: 'username',
      key: 'username',
      width: 100,
      render: (name: string) => <Text strong>{name}</Text>,
    },
    {
      title: '类型',
      dataIndex: 'type',
      key: 'type',
      width: 70,
      render: (type: string) => (
        <Tag color={type === 'image' ? '#4F46E5' : '#7C3AED'} icon={type === 'image' ? <PictureOutlined /> : <VideoCameraOutlined />}>
          {type === 'image' ? '图片' : '视频'}
        </Tag>
      ),
    },
    {
      title: '模型',
      dataIndex: 'model_name',
      key: 'model_name',
      width: 160,
      ellipsis: true,
      render: (name: string, record: AdminGeneration) => (
        <Tooltip title={`模型ID: ${record.model_id}`}>
          <Text>{name}</Text>
        </Tooltip>
      ),
    },
    {
      title: '提示词',
      dataIndex: 'prompt',
      key: 'prompt',
      ellipsis: true,
      width: 180,
      render: (prompt: string) => (
        <Tooltip title={prompt}>
          <span>{prompt}</span>
        </Tooltip>
      ),
    },
    {
      title: '负面提示词',
      dataIndex: 'negative_prompt',
      key: 'negative_prompt',
      width: 140,
      ellipsis: true,
      render: (val: string | undefined) => val ? (
        <Tooltip title={val}>
          <Text type="secondary" style={{ fontSize: 12 }}>{val}</Text>
        </Tooltip>
      ) : <Text type="secondary" style={{ fontSize: 12 }}>-</Text>,
    },
    {
      title: '参数',
      dataIndex: 'params',
      key: 'params',
      width: 160,
      render: (params: Record<string, unknown>) => renderParams(params),
    },
    {
      title: '结果',
      key: 'result',
      width: 140,
      render: (_: unknown, record: AdminGeneration) => {
        if (record.status !== 'completed') return <Text type="secondary">-</Text>;
        const urls = record.result_urls && record.result_urls.length > 0
          ? record.result_urls
          : record.result_url ? [record.result_url] : [];

        if (urls.length === 0) return <Text type="secondary">-</Text>;

        if (record.type === 'video') {
          return (
            <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
              {urls.slice(0, 2).map((url, i) => (
                <video
                  key={i}
                  src={url}
                  controls
                  style={{ width: 100, height: 56, borderRadius: 6, objectFit: 'cover' }}
                />
              ))}
            </div>
          );
        }

        return (
          <Image.PreviewGroup>
            <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
              {urls.slice(0, 3).map((url, i) => (
                <Image
                  key={i}
                  src={url}
                  width={48}
                  height={48}
                  style={{ borderRadius: 6, objectFit: 'cover' }}
                  preview={{ src: url }}
                />
              ))}
            </div>
          </Image.PreviewGroup>
        );
      },
    },
    {
      title: '积分',
      dataIndex: 'cost_credits',
      key: 'cost_credits',
      width: 60,
      render: (val: number) => <span>{val}</span>,
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      width: 90,
      render: (status: string, record: AdminGeneration) => {
        const c = statusConfig[status] || { color: 'default', text: status };
        return (
          <div>
            <Tag color={c.color}>{c.text}</Tag>
            {status === 'failed' && record.error_message && (
              <div style={{ marginTop: 4, fontSize: 11, color: '#EF4444', maxWidth: 150 }} title={record.error_message}>
                {record.error_message.length > 30 ? record.error_message.slice(0, 30) + '...' : record.error_message}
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
      width: 150,
      render: (val: string) => val ? new Date(val).toLocaleString('zh-CN') : '-',
    },
    {
      title: '详情',
      key: 'detail',
      width: 60,
      render: (_: unknown, record: AdminGeneration) => (
        <Button
          type="link"
          size="small"
          icon={<ExpandOutlined />}
          onClick={() => setDetailRecord(record)}
        />
      ),
    },
  ];

  return (
    <div>
      <div style={{ marginBottom: 24 }}>
        <Title level={3} style={{ marginBottom: 4 }}>生成任务</Title>
        <Paragraph style={{ color: '#6B7280' }}>查看所有用户的图片和视频生成记录</Paragraph>
      </div>

      <Card style={{ borderRadius: 12 }}>
        <div style={{ marginBottom: 16, display: 'flex', gap: 12, flexWrap: 'wrap' }}>
          <Input.Search
            placeholder="搜索用户名"
            allowClear
            onSearch={handleSearch}
            style={{ width: 240 }}
            prefix={<SearchOutlined />}
          />
          <Select
            placeholder="类型筛选"
            allowClear
            style={{ width: 120 }}
            value={typeFilter}
            onChange={(val) => { setTypeFilter(val); setPage(1); }}
            options={[
              { label: '图片', value: 'image' },
              { label: '视频', value: 'video' },
            ]}
          />
          <Select
            placeholder="状态筛选"
            allowClear
            style={{ width: 120 }}
            value={statusFilter}
            onChange={(val) => { setStatusFilter(val); setPage(1); }}
            options={[
              { label: '排队中', value: 'pending' },
              { label: '生成中', value: 'processing' },
              { label: '已完成', value: 'completed' },
              { label: '失败', value: 'failed' },
            ]}
          />
        </div>

        <Table
          columns={columns}
          dataSource={data}
          rowKey="id"
          loading={loading}
          pagination={false}
          size="middle"
          locale={{ emptyText: '暂无数据' }}
          scroll={{ x: 1300 }}
        />

        <div style={{ marginTop: 16, textAlign: 'right' }}>
          <Pagination
            current={page}
            total={total}
            pageSize={pageSize}
            onChange={(p) => setPage(p)}
            showTotal={(t) => `共 ${t} 条`}
            showSizeChanger={false}
          />
        </div>
      </Card>

      <Modal
        title="生成记录详情"
        open={!!detailRecord}
        onCancel={() => setDetailRecord(null)}
        footer={null}
        width={680}
      >
        {detailRecord && (
          <Descriptions column={1} bordered size="small" style={{ marginTop: 8 }}>
            <Descriptions.Item label="用户">{detailRecord.username}</Descriptions.Item>
            <Descriptions.Item label="类型">
              <Tag color={detailRecord.type === 'image' ? '#4F46E5' : '#7C3AED'}>
                {detailRecord.type === 'image' ? '图片' : '视频'}
              </Tag>
            </Descriptions.Item>
            <Descriptions.Item label="模型">
              <Text strong>{detailRecord.model_name}</Text>
              <Text type="secondary" style={{ marginLeft: 8, fontSize: 12 }}>ID: {detailRecord.model_id}</Text>
            </Descriptions.Item>
            <Descriptions.Item label="提示词">
              <div style={{ whiteSpace: 'pre-wrap', wordBreak: 'break-all' }}>{detailRecord.prompt}</div>
            </Descriptions.Item>
            <Descriptions.Item label="负面提示词">
              {detailRecord.negative_prompt ? (
                <div style={{ whiteSpace: 'pre-wrap', wordBreak: 'break-all', color: '#EF4444' }}>{detailRecord.negative_prompt}</div>
              ) : <Text type="secondary">无</Text>}
            </Descriptions.Item>
            <Descriptions.Item label="生成参数">
              {detailRecord.params && Object.keys(detailRecord.params).length > 0 ? (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                  {Object.entries(detailRecord.params).map(([key, val]) => (
                    <Tag key={key} style={{ margin: 0 }}>
                      {key}: {String(val)}
                    </Tag>
                  ))}
                </div>
              ) : <Text type="secondary">无</Text>}
            </Descriptions.Item>
            <Descriptions.Item label="消耗积分">{detailRecord.cost_credits}</Descriptions.Item>
            <Descriptions.Item label="状态">
              <Tag color={statusConfig[detailRecord.status]?.color || 'default'}>
                {statusConfig[detailRecord.status]?.text || detailRecord.status}
              </Tag>
              {detailRecord.status === 'failed' && detailRecord.error_message && (
                <div style={{ marginTop: 4, fontSize: 12, color: '#EF4444' }}>{detailRecord.error_message}</div>
              )}
            </Descriptions.Item>
            <Descriptions.Item label="创建时间">
              {detailRecord.created_at ? new Date(detailRecord.created_at).toLocaleString('zh-CN') : '-'}
            </Descriptions.Item>
            {detailRecord.completed_at && (
              <Descriptions.Item label="完成时间">
                {new Date(detailRecord.completed_at).toLocaleString('zh-CN')}
              </Descriptions.Item>
            )}
            {detailRecord.status === 'completed' && (() => {
              const urls = detailRecord.result_urls && detailRecord.result_urls.length > 0
                ? detailRecord.result_urls
                : detailRecord.result_url ? [detailRecord.result_url] : [];
              if (urls.length === 0) return null;
              return (
                <Descriptions.Item label="生成结果">
                  {detailRecord.type === 'video' ? (
                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                      {urls.map((url, i) => (
                        <video key={i} src={url} controls style={{ width: 240, borderRadius: 8 }} />
                      ))}
                    </div>
                  ) : (
                    <Image.PreviewGroup>
                      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                        {urls.map((url, i) => (
                          <Image key={i} src={url} width={120} height={120} style={{ borderRadius: 8, objectFit: 'cover' }} preview={{ src: url }} />
                        ))}
                      </div>
                    </Image.PreviewGroup>
                  )}
                </Descriptions.Item>
              );
            })()}
          </Descriptions>
        )}
      </Modal>
    </div>
  );
}

export default GenerationsPage;
