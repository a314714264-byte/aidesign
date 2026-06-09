import { useState, useEffect } from 'react';
import {
  Card, Table, Typography, Tag, Input, Select, Space, App, Image, Pagination, Tooltip, Modal, Descriptions, Button, Dropdown,
} from 'antd';
import { SearchOutlined, PictureOutlined, VideoCameraOutlined, ExpandOutlined, StarOutlined } from '@ant-design/icons';
import { getAdminGenerations, setGalleryStatus, batchSetGalleryStatus, type AdminGeneration } from '@/api/admin';
import client from '@/api/client';

const { Title, Paragraph, Text } = Typography;

const APPLE_FONT = "-apple-system, BlinkMacSystemFont, 'Inter', 'Noto Sans SC', sans-serif";
const CARD_SHADOW = '0 2px 8px rgba(0,0,0,0.04), 0 4px 16px rgba(0,0,0,0.06)';

const statusPillConfig: Record<string, { bg: string; color: string; text: string }> = {
  pending: { bg: 'rgba(134,134,139,0.1)', color: '#86868B', text: '准备中' },
  queued: { bg: 'rgba(0,122,255,0.1)', color: '#007AFF', text: '排队中' },
  processing: { bg: 'rgba(0,122,255,0.1)', color: '#007AFF', text: '生成中' },
  completed: { bg: 'rgba(52,199,89,0.1)', color: '#34C759', text: '已完成' },
  failed: { bg: 'rgba(255,59,48,0.1)', color: '#FF3B30', text: '失败' },
};

const galleryConfig: Record<string, { bg: string; color: string; text: string }> = {
  featured: { bg: 'rgba(255,149,0,0.1)', color: '#FF9F0A', text: '精选' },
  excellent: { bg: 'rgba(88,86,214,0.1)', color: '#5856D6', text: '优秀' },
  good: { bg: 'rgba(0,122,255,0.1)', color: '#007AFF', text: '良好' },
};

const IMAGE_PARAM_KEYS = new Set(['images', 'image', 'reference_image', 'reference_images']);

function looksLikeImageUrl(val: string): boolean {
  if (val.startsWith('/api/v1/upload/files/')) return true;
  if (val.startsWith('data:image/')) return true;
  try {
    const url = new URL(val);
    return url.pathname.startsWith('/api/v1/upload/files/');
  } catch {
    return false;
  }
}

function isImageUrl(val: unknown): val is string {
  if (typeof val !== 'string') return false;
  return looksLikeImageUrl(val);
}

function isImageUrlArray(val: unknown): val is string[] {
  if (!Array.isArray(val)) return false;
  return val.length > 0 && val.every(v => typeof v === 'string' && looksLikeImageUrl(v));
}

function shouldRenderAsImage(key: string, val: unknown): boolean {
  if (IMAGE_PARAM_KEYS.has(key) && (isImageUrl(val) || isImageUrlArray(val))) return true;
  return isImageUrlArray(val);
}

function toRelativeUrl(url: string): string {
  if (url.startsWith('/api/v1/upload/files/')) return url;
  if (url.startsWith('data:')) return url;
  try {
    const parsed = new URL(url);
    return parsed.pathname;
  } catch {
    return url;
  }
}

function StatusPill({ status }: { status: string }) {
  const c = statusPillConfig[status] || { bg: 'rgba(134,134,139,0.1)', color: '#86868B', text: status };
  return (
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
  );
}

function TypePill({ type }: { type: string }) {
  return (
    <span style={{
      display: 'inline-flex',
      alignItems: 'center',
      gap: 4,
      padding: '2px 10px',
      borderRadius: 20,
      fontSize: 12,
      fontWeight: 500,
      background: type === 'image' ? 'rgba(0,122,255,0.1)' : 'rgba(88,86,214,0.1)',
      color: type === 'image' ? '#007AFF' : '#5856D6',
    }}>
      {type === 'image' ? <PictureOutlined style={{ fontSize: 11 }} /> : <VideoCameraOutlined style={{ fontSize: 11 }} />}
      {type === 'image' ? '图片' : '视频'}
    </span>
  );
}

function ParamValue({ val }: { val: unknown }) {
  if (isImageUrlArray(val)) {
    return (
      <Image.PreviewGroup>
        <div style={{ display: 'inline-flex', gap: 4 }}>
          {val.map((url, i) => (
            <Image key={i} src={toRelativeUrl(url)} width={32} height={32} style={{ borderRadius: 8, objectFit: 'cover' }} preview={{ src: toRelativeUrl(url) }} />
          ))}
        </div>
      </Image.PreviewGroup>
    );
  }
  if (isImageUrl(val)) {
    return <Image src={toRelativeUrl(val)} width={32} height={32} style={{ borderRadius: 8, objectFit: 'cover' }} preview={{ src: toRelativeUrl(val) }} />;
  }
  return <span>{String(val)}</span>;
}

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
  const [selectedRowKeys, setSelectedRowKeys] = useState<React.Key[]>([]);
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

  const handleBatchGallery = async (level: string) => {
    if (selectedRowKeys.length === 0) {
      message.warning('请先勾选记录');
      return;
    }
    try {
      const res = await batchSetGalleryStatus(selectedRowKeys as string[], level);
      message.success(res.message);
      setSelectedRowKeys([]);
      fetchData();
    } catch {
      message.error('操作失败');
    }
  };

  const handleSingleGallery = async (id: string, level: string | null) => {
    try {
      const res = await setGalleryStatus(id, level);
      message.success(res.message);
      fetchData();
    } catch {
      message.error('操作失败');
    }
  };

  const renderParams = (params: Record<string, unknown>) => {
    if (!params || Object.keys(params).length === 0) return <Text type="secondary">无</Text>;
    const entries = Object.entries(params);
    const displayEntries = entries.filter(([, val]) => !shouldRenderAsImage('', val));
    const imageEntries = entries.filter(([key, val]) => shouldRenderAsImage(key, val));

    return (
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, alignItems: 'center' }}>
        {displayEntries.slice(0, 4).map(([key, val]) => (
          <Tag key={key} style={{ fontSize: 11, margin: 0, borderRadius: 12, background: '#F5F5F7', border: 'none', color: '#1D1D1F' }}>
            {key}: {String(val)}
          </Tag>
        ))}
        {displayEntries.length > 4 && (
          <Tooltip title={displayEntries.slice(4).map(([k, v]) => `${k}: ${String(v)}`).join(', ')}>
            <Tag style={{ fontSize: 11, margin: 0, borderRadius: 12, background: '#F5F5F7', border: 'none' }}>+{displayEntries.length - 4}</Tag>
          </Tooltip>
        )}
        {imageEntries.map(([key, val]) => (
          <Tooltip key={key} title={key}>
            <ParamValue val={val} />
          </Tooltip>
        ))}
      </div>
    );
  };

  const renderDetailParams = (params: Record<string, unknown>) => {
    if (!params || Object.keys(params).length === 0) return <Text type="secondary">无</Text>;
    const entries = Object.entries(params);
    return (
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'flex-start' }}>
        {entries.map(([key, val]) => {
          if (shouldRenderAsImage(key, val) && isImageUrlArray(val)) {
            return (
              <div key={key} style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                <Text type="secondary" style={{ fontSize: 12 }}>{key}:</Text>
                <Image.PreviewGroup>
                  <div style={{ display: 'inline-flex', gap: 4 }}>
                    {val.map((url, i) => (
                      <Image key={i} src={toRelativeUrl(url)} width={48} height={48} style={{ borderRadius: 8, objectFit: 'cover' }} preview={{ src: toRelativeUrl(url) }} />
                    ))}
                  </div>
                </Image.PreviewGroup>
              </div>
            );
          }
          if (shouldRenderAsImage(key, val) && isImageUrl(val)) {
            return (
              <div key={key} style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                <Text type="secondary" style={{ fontSize: 12 }}>{key}:</Text>
                <Image src={toRelativeUrl(val)} width={48} height={48} style={{ borderRadius: 8, objectFit: 'cover' }} preview={{ src: toRelativeUrl(val) }} />
              </div>
            );
          }
          return (
            <Tag key={key} style={{ margin: 0, borderRadius: 12, background: '#F5F5F7', border: 'none', color: '#1D1D1F' }}>
              {key}: {String(val)}
            </Tag>
          );
        })}
      </div>
    );
  };

  const columns = [
    {
      title: '用户',
      dataIndex: 'username',
      key: 'username',
      width: 100,
      render: (name: string) => <Text strong style={{ color: '#1D1D1F' }}>{name}</Text>,
    },
    {
      title: '类型',
      dataIndex: 'type',
      key: 'type',
      width: 70,
      render: (type: string) => <TypePill type={type} />,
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
      width: 200,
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
                  src={toRelativeUrl(url)}
                  controls
                  style={{ width: 100, height: 56, borderRadius: 8, objectFit: 'cover' }}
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
                  src={toRelativeUrl(url)}
                  width={48}
                  height={48}
                  style={{ borderRadius: 8, objectFit: 'cover' }}
                  preview={{ src: toRelativeUrl(url) }}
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
      render: (val: number) => <span style={{ color: '#1D1D1F' }}>{val}</span>,
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      width: 90,
      render: (status: string, record: AdminGeneration) => {
        return (
          <div>
            <StatusPill status={status} />
            {status === 'failed' && record.error_message && (
              <Tooltip title={
                <div style={{ maxWidth: 400, whiteSpace: 'pre-wrap', wordBreak: 'break-all' }}>
                  {record.error_message}
                </div>
              } placement="topLeft">
                <div style={{
                  marginTop: 4,
                  fontSize: 11,
                  color: '#FF3B30',
                  maxWidth: 200,
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                  cursor: 'pointer',
                  lineHeight: 1.4,
                }}>
                  {record.error_message}
                </div>
              </Tooltip>
            )}
          </div>
        );
      },
    },
    {
      title: '推荐',
      dataIndex: 'gallery_status',
      key: 'gallery_status',
      width: 100,
      render: (status: string | undefined, record: AdminGeneration) => {
        if (record.status !== 'completed') return <Text type="secondary">-</Text>;
        const tag = status ? galleryConfig[status] : null;
        return (
          <Dropdown
            menu={{
              items: [
                { key: 'featured', label: '精选', icon: <StarOutlined style={{ color: '#FF9F0A' }} /> },
                { key: 'excellent', label: '优秀', icon: <StarOutlined style={{ color: '#5856D6' }} /> },
                { key: 'good', label: '良好', icon: <StarOutlined style={{ color: '#007AFF' }} /> },
                { type: 'divider' },
                { key: 'clear', label: '取消推荐', danger: true },
              ],
              onClick: ({ key }) => handleSingleGallery(record.id, key === 'clear' ? null : key),
            }}
            trigger={['click']}
          >
            {tag ? (
              <span style={{
                display: 'inline-block',
                padding: '2px 10px',
                borderRadius: 20,
                fontSize: 12,
                fontWeight: 500,
                background: tag.bg,
                color: tag.color,
                cursor: 'pointer',
              }}>{tag.text}</span>
            ) : (
              <Button type="text" size="small" icon={<StarOutlined />} style={{ color: '#C7C7CC' }} />
            )}
          </Dropdown>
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
          style={{ color: '#007AFF' }}
        />
      ),
    },
  ];

  return (
    <div>
      <div style={{ marginBottom: 24 }}>
        <Title level={3} style={{ marginBottom: 4, fontFamily: APPLE_FONT, color: '#1D1D1F' }}>生成任务</Title>
        <Paragraph style={{ color: '#86868B', fontFamily: APPLE_FONT }}>查看所有用户的图片和视频生成记录</Paragraph>
      </div>

      <Card style={{ borderRadius: 16, boxShadow: CARD_SHADOW, border: 'none' }} styles={{ body: { padding: 24 } }}>
        <div style={{ marginBottom: 16, display: 'flex', gap: 12, flexWrap: 'wrap' }}>
          <Input.Search
            placeholder="搜索用户…"
            allowClear
            onSearch={handleSearch}
            style={{ width: 240 }}
            prefix={<SearchOutlined style={{ color: '#86868B' }} />}
          />
          <Select
            placeholder="类型筛选"
            allowClear
            style={{ width: 120, borderRadius: 8 }}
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
            style={{ width: 120, borderRadius: 8 }}
            value={statusFilter}
            onChange={(val) => { setStatusFilter(val); setPage(1); }}
            options={[
              { label: '排队中', value: 'queued' },
              { label: '生成中', value: 'processing' },
              { label: '已完成', value: 'completed' },
              { label: '失败', value: 'failed' },
            ]}
          />
          {selectedRowKeys.length > 0 && (
            <Dropdown
              menu={{
                items: [
                  { key: 'featured', label: '精选', icon: <StarOutlined style={{ color: '#FF9F0A' }} /> },
                  { key: 'excellent', label: '优秀', icon: <StarOutlined style={{ color: '#5856D6' }} /> },
                  { key: 'good', label: '良好', icon: <StarOutlined style={{ color: '#007AFF' }} /> },
                ],
                onClick: ({ key }) => handleBatchGallery(key),
              }}
            >
              <Button type="primary" icon={<StarOutlined />} style={{ borderRadius: 8 }}>
                批量推荐 ({selectedRowKeys.length})
              </Button>
            </Dropdown>
          )}
        </div>

        <Table
          columns={columns}
          dataSource={data}
          rowKey="id"
          loading={loading}
          pagination={false}
          size="middle"
          locale={{ emptyText: '暂无数据' }}
          scroll={{ x: 1400 }}
          rowSelection={{
            selectedRowKeys,
            onChange: setSelectedRowKeys,
            getCheckboxProps: (record) => ({ disabled: record.status !== 'completed' }),
          }}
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
        title={<span style={{ fontFamily: APPLE_FONT, fontWeight: 600 }}>生成记录详情</span>}
        open={!!detailRecord}
        onCancel={() => setDetailRecord(null)}
        footer={null}
        width={680}
        styles={{ content: { borderRadius: 20 } }}
      >
        {detailRecord && (
          <Descriptions column={1} bordered size="small" style={{ marginTop: 8 }}>
            <Descriptions.Item label="用户">{detailRecord.username}</Descriptions.Item>
            <Descriptions.Item label="类型">
              <TypePill type={detailRecord.type} />
            </Descriptions.Item>
            <Descriptions.Item label="模型">
              <Text strong style={{ color: '#1D1D1F' }}>{detailRecord.model_name}</Text>
              <Text type="secondary" style={{ marginLeft: 8, fontSize: 12 }}>ID: {detailRecord.model_id}</Text>
            </Descriptions.Item>
            <Descriptions.Item label="提示词">
              <div style={{ whiteSpace: 'pre-wrap', wordBreak: 'break-all' }}>{detailRecord.prompt}</div>
            </Descriptions.Item>
            <Descriptions.Item label="负面提示词">
              {detailRecord.negative_prompt ? (
                <div style={{ whiteSpace: 'pre-wrap', wordBreak: 'break-all', color: '#FF3B30' }}>{detailRecord.negative_prompt}</div>
              ) : <Text type="secondary">无</Text>}
            </Descriptions.Item>
            <Descriptions.Item label="生成参数">
              {renderDetailParams(detailRecord.params)}
            </Descriptions.Item>
            <Descriptions.Item label="消耗积分">{detailRecord.cost_credits}</Descriptions.Item>
            <Descriptions.Item label="状态">
              <StatusPill status={detailRecord.status} />
            </Descriptions.Item>
            {detailRecord.status === 'failed' && detailRecord.error_message && (
              <Descriptions.Item label="错误信息">
                <div style={{
                  padding: '12px 16px',
                  background: 'rgba(255,59,48,0.06)',
                  border: '1px solid rgba(255,59,48,0.12)',
                  borderRadius: 12,
                  color: '#FF3B30',
                  fontSize: 12,
                  lineHeight: 1.6,
                  whiteSpace: 'pre-wrap',
                  wordBreak: 'break-all',
                  fontFamily: APPLE_FONT,
                  maxWidth: 580,
                }}>
                  {detailRecord.error_message}
                </div>
              </Descriptions.Item>
            )}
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
                        <video key={i} src={toRelativeUrl(url)} controls style={{ width: 240, borderRadius: 12 }} />
                      ))}
                    </div>
                  ) : (
                    <Image.PreviewGroup>
                      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                        {urls.map((url, i) => (
                          <Image key={i} src={toRelativeUrl(url)} width={120} height={120} style={{ borderRadius: 12, objectFit: 'cover' }} preview={{ src: toRelativeUrl(url) }} />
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
