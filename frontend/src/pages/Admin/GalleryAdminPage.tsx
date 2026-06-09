import { useState, useEffect } from 'react';
import { Card, Typography, Tag, Space, App, Image, Empty, Select, Button, Dropdown, Tooltip } from 'antd';
import { StarOutlined, ReloadOutlined } from '@ant-design/icons';
import client from '@/api/client';

const { Title, Paragraph, Text } = Typography;

const APPLE_FONT = "-apple-system, BlinkMacSystemFont, 'Inter', 'Noto Sans SC', sans-serif";
const CARD_SHADOW = '0 2px 8px rgba(0,0,0,0.04), 0 4px 16px rgba(0,0,0,0.06)';

const galleryConfig: Record<string, { bg: string; color: string; text: string }> = {
  featured: { bg: 'rgba(255,149,0,0.1)', color: '#FF9F0A', text: '精选' },
  excellent: { bg: 'rgba(88,86,214,0.1)', color: '#5856D6', text: '优秀' },
  good: { bg: 'rgba(0,122,255,0.1)', color: '#007AFF', text: '良好' },
};

function getRefImages(params: Record<string, unknown> | null): string[] {
  if (!params) return [];
  const images: string[] = [];
  for (const [key, val] of Object.entries(params)) {
    if (['images', 'image', 'reference_image', 'reference_images'].includes(key)) {
      if (Array.isArray(val)) {
        images.push(...val.filter((v: unknown) => typeof v === 'string'));
      } else if (typeof val === 'string') {
        images.push(val);
      }
    }
  }
  return images;
}

function GalleryAdminPage() {
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [levelFilter, setLevelFilter] = useState<string | undefined>(undefined);
  const { message } = App.useApp();

  useEffect(() => {
    fetchGallery();
  }, [levelFilter]);

  const fetchGallery = async () => {
    setLoading(true);
    try {
      const params: any = { page: 1, page_size: 100 };
      if (levelFilter) params.level = levelFilter;
      const res = await client.get('/gallery/featured', { params });
      setItems(res.data.items || []);
    } catch {
      message.error('获取画廊数据失败');
    } finally {
      setLoading(false);
    }
  };

  const handleGallery = async (id: string, level: string | null) => {
    try {
      await client.put(`/admin/generations/${id}/gallery`, { gallery_status: level });
      message.success(level ? `已设为${galleryConfig[level].text}` : '已取消推荐');
      fetchGallery();
    } catch {
      message.error('操作失败');
    }
  };

  return (
    <div>
      <div style={{ marginBottom: 24 }}>
        <Title level={3} style={{ marginBottom: 4, fontFamily: APPLE_FONT, color: '#1D1D1F' }}>画廊展示管理</Title>
        <Paragraph style={{ color: '#86868B', fontFamily: APPLE_FONT }}>预览用户端首页的画廊展示效果，可调整推荐等级或取消推荐</Paragraph>
      </div>

      <Card style={{ borderRadius: 16, boxShadow: CARD_SHADOW, border: 'none' }} styles={{ body: { padding: 24 } }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
          <Space>
            <Select
              placeholder="等级筛选"
              allowClear
              style={{ width: 140, borderRadius: 8 }}
              value={levelFilter}
              onChange={(val) => setLevelFilter(val)}
              options={[
                { label: '全部', value: undefined },
                { label: '⭐ 精选', value: 'featured' },
                { label: '💜 优秀', value: 'excellent' },
                { label: '💙 良好', value: 'good' },
              ]}
            />
          </Space>
          <Space>
            <Text type="secondary" style={{ fontFamily: APPLE_FONT }}>共 {items.length} 件作品</Text>
            <Button icon={<ReloadOutlined />} onClick={fetchGallery} style={{ borderRadius: 8 }}>刷新</Button>
          </Space>
        </div>

        {items.length === 0 ? (
          <Empty description="暂无推荐作品，请在生成记录中推荐优秀作品" />
        ) : (
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))',
            gap: 20,
          }}>
            {items.map((item) => {
              const tag = galleryConfig[item.gallery_status] || { bg: 'rgba(134,134,139,0.1)', color: '#86868B', text: '未知' };
              const resultUrls = item.result_urls || (item.result_url ? [item.result_url] : []);
              if (resultUrls.length === 0) return null;
              const refImages = getRefImages(item.params);
              const hasRef = refImages.length > 0;

              return (
                <div
                  key={item.id}
                  style={{
                    borderRadius: 16,
                    overflow: 'hidden',
                    border: 'none',
                    background: '#fff',
                    boxShadow: CARD_SHADOW,
                    transition: 'all 0.3s ease',
                    display: 'flex',
                    flexDirection: 'column',
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.boxShadow = '0 8px 24px rgba(0,0,0,0.1), 0 4px 16px rgba(0,0,0,0.06)';
                    e.currentTarget.style.transform = 'translateY(-2px)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.boxShadow = CARD_SHADOW;
                    e.currentTarget.style.transform = 'translateY(0)';
                  }}
                >
                  <div style={{ position: 'relative', flexShrink: 0 }}>
                    {item.type === 'video' ? (
                      <video src={resultUrls[0]} style={{ width: '100%', aspectRatio: '4/3', objectFit: 'cover', display: 'block' }} muted />
                    ) : hasRef ? (
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr' }}>
                        <div>
                          <div style={{ padding: '4px 8px', background: '#F5F5F7', fontSize: 11, color: '#86868B', textAlign: 'center', fontFamily: APPLE_FONT }}>参考图</div>
                          <Image.PreviewGroup>
                            {refImages.slice(0, 1).map((url, i) => (
                              <Image key={i} src={url} style={{ width: '100%', aspectRatio: '1', objectFit: 'cover', display: 'block' }} preview={{ src: url }} />
                            ))}
                          </Image.PreviewGroup>
                        </div>
                        <div>
                          <div style={{ padding: '4px 8px', background: '#F5F5F7', fontSize: 11, color: '#86868B', textAlign: 'center', fontFamily: APPLE_FONT }}>生成图</div>
                          <Image.PreviewGroup>
                            {resultUrls.slice(0, 1).map((url: string, i: number) => (
                              <Image key={i} src={url} style={{ width: '100%', aspectRatio: '1', objectFit: 'cover', display: 'block' }} preview={{ src: url }} />
                            ))}
                          </Image.PreviewGroup>
                        </div>
                      </div>
                    ) : (
                      <Image.PreviewGroup>
                        {resultUrls.slice(0, 1).map((url: string, i: number) => (
                          <Image key={i} src={url} style={{ width: '100%', aspectRatio: '4/3', objectFit: 'cover', display: 'block' }} preview={{ src: url }} />
                        ))}
                      </Image.PreviewGroup>
                    )}

                    {item.type === 'video' && (
                      <span style={{
                        position: 'absolute', top: 8, right: 8,
                        display: 'inline-block',
                        padding: '2px 10px',
                        borderRadius: 20,
                        fontSize: 11,
                        fontWeight: 500,
                        background: 'rgba(0,0,0,0.5)',
                        color: '#fff',
                      }}>
                        视频
                      </span>
                    )}
                  </div>

                  {resultUrls.length > 1 && (
                    <div style={{ padding: '8px 12px 0', display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                      {resultUrls.slice(0, 5).map((url: string, i: number) => (
                        <img key={i} src={url} style={{ width: 40, height: 40, borderRadius: 8, objectFit: 'cover', border: '1px solid rgba(0,0,0,0.06)' }} />
                      ))}
                      {resultUrls.length > 5 && (
                        <div style={{ width: 40, height: 40, borderRadius: 8, background: '#F5F5F7', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, color: '#86868B', fontFamily: APPLE_FONT }}>
                          +{resultUrls.length - 5}
                        </div>
                      )}
                    </div>
                  )}

                  <div style={{ padding: '12px 16px', flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                    <div>
                      <div style={{ display: 'flex', alignItems: 'flex-start', gap: 6, marginBottom: 8 }}>
                        <span style={{
                          display: 'inline-block',
                          padding: '2px 10px',
                          borderRadius: 20,
                          fontSize: 11,
                          fontWeight: 500,
                          background: tag.bg,
                          color: tag.color,
                          flexShrink: 0,
                          lineHeight: '20px',
                        }}>{tag.text}</span>
                        <Tooltip title={item.prompt} placement="topLeft">
                          <Paragraph ellipsis={{ rows: 2 }} style={{ fontSize: 14, color: '#1D1D1F', marginBottom: 0, lineHeight: '22px', flex: 1, minWidth: 0, fontFamily: APPLE_FONT }}>
                            {item.prompt}
                          </Paragraph>
                        </Tooltip>
                      </div>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 4 }}>
                      <Space size={4} style={{ minWidth: 0, flex: 1, overflow: 'hidden' }}>
                        <Text type="secondary" style={{ fontSize: 13, fontFamily: APPLE_FONT }} ellipsis>{item.username}</Text>
                        <Text style={{ fontSize: 12, background: '#F5F5F7', padding: '2px 8px', borderRadius: 8, flexShrink: 0, color: '#86868B', fontFamily: APPLE_FONT }}>
                          {item.model_name}
                        </Text>
                      </Space>
                      <Dropdown
                        menu={{
                          items: [
                            { key: 'featured', label: '精选', icon: <StarOutlined style={{ color: '#FF9F0A' }} /> },
                            { key: 'excellent', label: '优秀', icon: <StarOutlined style={{ color: '#5856D6' }} /> },
                            { key: 'good', label: '良好', icon: <StarOutlined style={{ color: '#007AFF' }} /> },
                            { type: 'divider' },
                            { key: 'clear', label: '取消推荐', danger: true },
                          ],
                          onClick: ({ key }) => handleGallery(item.id, key === 'clear' ? null : key),
                        }}
                        trigger={['click']}
                      >
                        <Button type="text" size="small" icon={<StarOutlined />} style={{ color: '#C7C7CC', flexShrink: 0, marginLeft: 4 }} />
                      </Dropdown>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Card>
    </div>
  );
}

export default GalleryAdminPage;
