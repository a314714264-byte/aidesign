import { useState, useEffect } from 'react';
import { Typography, Tag, Image, Empty, Spin, Space, Select, Tooltip } from 'antd';
import client from '@/api/client';

const { Title, Text, Paragraph } = Typography;

const appleFont = `-apple-system, BlinkMacSystemFont, 'Inter', 'Noto Sans SC', sans-serif`;

const galleryConfig: Record<string, { color: string; text: string }> = {
  featured: { color: '#FF9500', text: '精选' },
  excellent: { color: '#AF52DE', text: '优秀' },
  good: { color: '#007AFF', text: '良好' },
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

function GalleryHomePage() {
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [levelFilter, setLevelFilter] = useState<string | undefined>(undefined);

  useEffect(() => {
    fetchGallery();
  }, [levelFilter]);

  const fetchGallery = async () => {
    setLoading(true);
    try {
      const params: any = { page: 1, page_size: 60 };
      if (levelFilter) params.level = levelFilter;
      const res = await client.get('/gallery/featured', { params });
      setItems(res.data.items || []);
    } catch {
      setItems([]);
    } finally {
      setLoading(false);
    }
  };

  const levelOptions = [
    { label: '全部', value: 'all' },
    { label: '⭐ 精选', value: 'featured' },
    { label: '💜 优秀', value: 'excellent' },
    { label: '💙 良好', value: 'good' },
  ];

  return (
    <div style={{ padding: '0 0 24px', background: '#F5F5F7', minHeight: '100%' }}>
      <div style={{ textAlign: 'center', marginBottom: 40, padding: '40px 24px 0' }}>
        <Title
          level={2}
          style={{
            fontFamily: appleFont,
            marginBottom: 8,
            color: '#1D1D1F',
            fontWeight: 700,
          }}
        >
          优秀作品展示
        </Title>
        <Paragraph
          style={{
            fontFamily: appleFont,
            fontSize: 17,
            color: '#86868B',
          }}
        >
          探索由 AI 生成的精彩图片与视频作品
        </Paragraph>
        <Space style={{ marginTop: 8 }}>
          {levelOptions.map((opt) => (
            <button
              key={opt.value}
              onClick={() => setLevelFilter(opt.value === 'all' ? undefined : opt.value)}
              style={{
                padding: '6px 18px',
                borderRadius: 20,
                border: 'none',
                fontSize: 14,
                fontFamily: appleFont,
                fontWeight: 500,
                cursor: 'pointer',
                transition: 'all 0.2s ease',
                background:
                  (opt.value === 'all' && !levelFilter) || levelFilter === opt.value
                    ? '#007AFF'
                    : '#FFFFFF',
                color:
                  (opt.value === 'all' && !levelFilter) || levelFilter === opt.value
                    ? '#FFFFFF'
                    : '#1D1D1F',
                boxShadow: '0 1px 3px rgba(0,0,0,0.06)',
              }}
            >
              {opt.label}
            </button>
          ))}
        </Space>
      </div>

      <Spin spinning={loading}>
        {items.length === 0 && !loading ? (
          <Empty description="暂无推荐作品" style={{ padding: '80px 0' }} />
        ) : (
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))',
            gap: 20,
            padding: '0 24px',
          }}>
            {items.map((item) => {
              const tag = galleryConfig[item.gallery_status] || { color: '#86868B', text: '' };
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
                    background: '#fff',
                    boxShadow: '0 2px 8px rgba(0,0,0,0.04), 0 4px 16px rgba(0,0,0,0.06)',
                    transition: 'all 0.3s ease',
                    display: 'flex',
                    flexDirection: 'column',
                    cursor: 'pointer',
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.boxShadow = '0 4px 12px rgba(0,0,0,0.08), 0 8px 24px rgba(0,0,0,0.1)';
                    e.currentTarget.style.transform = 'translateY(-2px) scale(1.02)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.boxShadow = '0 2px 8px rgba(0,0,0,0.04), 0 4px 16px rgba(0,0,0,0.06)';
                    e.currentTarget.style.transform = 'translateY(0) scale(1)';
                  }}
                >
                  <div style={{ position: 'relative', flexShrink: 0 }}>
                    {item.type === 'video' ? (
                      <video
                        src={resultUrls[0]}
                        style={{ width: '100%', aspectRatio: '4/3', objectFit: 'cover', display: 'block' }}
                        muted
                      />
                    ) : hasRef ? (
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr' }}>
                        <div>
                          <div style={{ padding: '4px 8px', background: '#F5F5F7', fontSize: 11, color: '#86868B', textAlign: 'center', fontFamily: appleFont }}>
                            参考图
                          </div>
                          <Image.PreviewGroup>
                            {refImages.slice(0, 1).map((url, i) => (
                              <Image key={i} src={url} style={{ width: '100%', aspectRatio: '1', objectFit: 'cover', display: 'block' }} preview={{ src: url }} />
                            ))}
                          </Image.PreviewGroup>
                        </div>
                        <div>
                          <div style={{ padding: '4px 8px', background: '#F5F5F7', fontSize: 11, color: '#86868B', textAlign: 'center', fontFamily: appleFont }}>
                            生成图
                          </div>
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
                      <Tag
                        style={{
                          position: 'absolute',
                          top: 8,
                          right: 8,
                          margin: 0,
                          fontSize: 11,
                          borderRadius: 20,
                          border: 'none',
                          background: 'rgba(0,0,0,0.55)',
                          color: '#FFFFFF',
                          fontFamily: appleFont,
                        }}
                      >
                        视频
                      </Tag>
                    )}
                  </div>

                  {resultUrls.length > 1 && (
                    <div style={{ padding: '8px 12px 0', display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                      {resultUrls.slice(0, 5).map((url: string, i: number) => (
                        <img key={i} src={url} style={{ width: 40, height: 40, borderRadius: 6, objectFit: 'cover', border: '1px solid rgba(0,0,0,0.06)' }} />
                      ))}
                      {resultUrls.length > 5 && (
                        <div style={{ width: 40, height: 40, borderRadius: 8, background: '#F5F5F7', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, color: '#86868B', fontFamily: appleFont }}>
                          +{resultUrls.length - 5}
                        </div>
                      )}
                    </div>
                  )}

                  <div style={{ padding: '12px 16px 16px', flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                    <div>
                      <div style={{ display: 'flex', alignItems: 'flex-start', gap: 6, marginBottom: 8 }}>
                        <Tag
                          style={{
                            margin: 0,
                            fontSize: 11,
                            flexShrink: 0,
                            lineHeight: '20px',
                            borderRadius: 20,
                            border: 'none',
                            background: `${tag.color}18`,
                            color: tag.color,
                            fontFamily: appleFont,
                          }}
                        >
                          {tag.text}
                        </Tag>
                        <Tooltip title={item.prompt} placement="topLeft">
                          <Paragraph
                            ellipsis={{ rows: 2 }}
                            style={{ fontSize: 14, color: '#1D1D1F', marginBottom: 0, lineHeight: '22px', flex: 1, minWidth: 0, fontFamily: appleFont }}
                          >
                            {item.prompt}
                          </Paragraph>
                        </Tooltip>
                      </div>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 4 }}>
                      <Text style={{ fontSize: 13, color: '#86868B', fontFamily: appleFont }} ellipsis>
                        {item.username}
                      </Text>
                      <Text
                        style={{
                          fontSize: 12,
                          background: '#F5F5F7',
                          padding: '2px 10px',
                          borderRadius: 20,
                          flexShrink: 0,
                          marginLeft: 8,
                          color: '#86868B',
                          fontFamily: appleFont,
                        }}
                      >
                        {item.model_name}
                      </Text>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Spin>
    </div>
  );
}

export default GalleryHomePage;
