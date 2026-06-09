import { useNavigate } from 'react-router-dom';
import { Button, Row, Col } from 'antd';
import {
  PictureOutlined,
  VideoCameraOutlined,
  ThunderboltOutlined,
  SafetyCertificateOutlined,
  GlobalOutlined,
  StarOutlined,
} from '@ant-design/icons';

const appleFont = `-apple-system, BlinkMacSystemFont, 'Inter', 'Noto Sans SC', sans-serif`;

function HomePage() {
  const navigate = useNavigate();

  const features = [
    {
      icon: <PictureOutlined style={{ fontSize: 28, color: '#007AFF' }} />,
      title: 'AI 图片生成',
      description: '输入文字描述，AI 为你创造精美图片。支持多种风格和尺寸。',
    },
    {
      icon: <VideoCameraOutlined style={{ fontSize: 28, color: '#007AFF' }} />,
      title: 'AI 视频生成',
      description: '将创意转化为动态视频，让想象变为现实。',
    },
    {
      icon: <ThunderboltOutlined style={{ fontSize: 28, color: '#007AFF' }} />,
      title: '极速生成',
      description: '强大的算力支持，快速获得生成结果。',
    },
    {
      icon: <SafetyCertificateOutlined style={{ fontSize: 28, color: '#007AFF' }} />,
      title: '安全可靠',
      description: '数据加密存储，保障你的创作安全和隐私。',
    },
    {
      icon: <GlobalOutlined style={{ fontSize: 28, color: '#007AFF' }} />,
      title: '多模型支持',
      description: '集成多种先进 AI 模型，满足不同创作需求。',
    },
    {
      icon: <StarOutlined style={{ fontSize: 28, color: '#007AFF' }} />,
      title: '专业品质',
      description: '输出高品质作品，适用于各种专业场景。',
    },
  ];

  return (
    <div style={{ background: '#F5F5F7' }}>
      {/* Hero Section */}
      <section
        style={{
          background: 'linear-gradient(135deg, #007AFF, #5856D6)',
          padding: '100px 24px 80px',
          textAlign: 'center',
          position: 'relative',
          overflow: 'hidden',
        }}
      >
        <div style={{ maxWidth: 800, margin: '0 auto', position: 'relative', zIndex: 1 }}>
          <p
            style={{
              fontFamily: appleFont,
              fontSize: 15,
              fontWeight: 500,
              lineHeight: 1.3,
              color: 'rgba(255,255,255,0.8)',
              marginBottom: 12,
              letterSpacing: '0.02em',
            }}
          >
            全新发布
          </p>
          <h1
            style={{
              fontFamily: appleFont,
              fontSize: 52,
              fontWeight: 700,
              lineHeight: 1.1,
              letterSpacing: '-0.02em',
              color: '#FFFFFF',
              marginBottom: 20,
            }}
          >
            AI 创作平台
          </h1>
          <p
            style={{
              fontFamily: appleFont,
              fontSize: 19,
              fontWeight: 400,
              lineHeight: 1.5,
              color: 'rgba(255,255,255,0.85)',
              marginBottom: 36,
              maxWidth: 560,
              marginLeft: 'auto',
              marginRight: 'auto',
            }}
          >
            用 AI 的力量，释放你的创造力。图片、视频，一键生成。
          </p>
          <div style={{ display: 'flex', gap: 16, justifyContent: 'center', flexWrap: 'wrap' }}>
            <Button
              type="default"
              size="large"
              style={{
                padding: '0 32px',
                height: 48,
                fontSize: 16,
                fontWeight: 600,
                borderRadius: 8,
                border: 'none',
                background: '#FFFFFF',
                color: '#007AFF',
                boxShadow: '0 2px 8px rgba(0,0,0,0.08)',
              }}
              onClick={() => navigate('/register')}
            >
              立即开始
            </Button>
            <Button
              type="default"
              size="large"
              style={{
                padding: '0 32px',
                height: 48,
                fontSize: 16,
                fontWeight: 600,
                borderRadius: 8,
                background: 'transparent',
                color: '#FFFFFF',
                border: '2px solid rgba(255,255,255,0.6)',
              }}
              onClick={() => navigate('/')}
            >
              了解更多
            </Button>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section
        style={{
          background: '#FFFFFF',
          padding: '80px 24px',
        }}
      >
        <div style={{ maxWidth: 980, margin: '0 auto' }}>
          <h2
            style={{
              fontFamily: appleFont,
              fontSize: 36,
              fontWeight: 700,
              lineHeight: 1.15,
              letterSpacing: '-0.02em',
              color: '#1D1D1F',
              marginBottom: 8,
              textAlign: 'center',
            }}
          >
            探索无限可能
          </h2>
          <p
            style={{
              fontFamily: appleFont,
              fontSize: 17,
              fontWeight: 400,
              lineHeight: 1.6,
              color: '#86868B',
              textAlign: 'center',
              marginBottom: 48,
              maxWidth: 480,
              marginLeft: 'auto',
              marginRight: 'auto',
            }}
          >
            强大的 AI 模型，简洁的操作界面，让创作变得前所未有的简单。
          </p>

          <Row gutter={[20, 20]}>
            {features.map((feature, index) => (
              <Col xs={24} sm={12} lg={8} key={index}>
                <div
                  style={{
                    background: '#FFFFFF',
                    borderRadius: 16,
                    padding: 28,
                    height: '100%',
                    boxShadow: '0 2px 8px rgba(0,0,0,0.04), 0 4px 16px rgba(0,0,0,0.06)',
                    transition: 'transform 0.2s ease, box-shadow 0.2s ease',
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.transform = 'translateY(-2px)';
                    e.currentTarget.style.boxShadow = '0 4px 12px rgba(0,0,0,0.06), 0 8px 24px rgba(0,0,0,0.08)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.transform = 'translateY(0)';
                    e.currentTarget.style.boxShadow = '0 2px 8px rgba(0,0,0,0.04), 0 4px 16px rgba(0,0,0,0.06)';
                  }}
                >
                  <div
                    style={{
                      marginBottom: 16,
                      width: 48,
                      height: 48,
                      borderRadius: 12,
                      background: 'rgba(0,122,255,0.08)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    {feature.icon}
                  </div>
                  <h3
                    style={{
                      fontFamily: appleFont,
                      fontSize: 17,
                      fontWeight: 600,
                      lineHeight: 1.3,
                      color: '#1D1D1F',
                      marginBottom: 8,
                    }}
                  >
                    {feature.title}
                  </h3>
                  <p
                    style={{
                      fontFamily: appleFont,
                      fontSize: 15,
                      fontWeight: 400,
                      lineHeight: 1.6,
                      color: '#86868B',
                    }}
                  >
                    {feature.description}
                  </p>
                </div>
              </Col>
            ))}
          </Row>
        </div>
      </section>

      {/* CTA Section */}
      <section
        style={{
          background: 'linear-gradient(135deg, #007AFF, #5856D6)',
          padding: '80px 24px',
          textAlign: 'center',
        }}
      >
        <div style={{ maxWidth: 800, margin: '0 auto' }}>
          <h2
            style={{
              fontFamily: appleFont,
              fontSize: 36,
              fontWeight: 700,
              lineHeight: 1.15,
              letterSpacing: '-0.02em',
              color: '#FFFFFF',
              marginBottom: 12,
            }}
          >
            准备好开始了吗？
          </h2>
          <p
            style={{
              fontFamily: appleFont,
              fontSize: 17,
              fontWeight: 400,
              lineHeight: 1.6,
              color: 'rgba(255,255,255,0.85)',
              marginBottom: 32,
            }}
          >
            注册即可获得免费积分，立即体验 AI 创作的魅力。
          </p>
          <Button
            type="default"
            size="large"
            style={{
              padding: '0 32px',
              height: 48,
              fontSize: 16,
              fontWeight: 600,
              borderRadius: 8,
              border: 'none',
              background: '#FFFFFF',
              color: '#007AFF',
              boxShadow: '0 2px 8px rgba(0,0,0,0.08)',
            }}
            onClick={() => navigate('/register')}
          >
            免费注册
          </Button>
        </div>
      </section>

      {/* Footer */}
      <footer
        style={{
          background: '#1D1D1F',
          padding: '20px 24px',
          textAlign: 'center',
        }}
      >
        <p style={{ fontFamily: appleFont, fontSize: 13, color: '#86868B' }}>
          © 2024 AI 创作平台. All rights reserved.
        </p>
      </footer>
    </div>
  );
}

export default HomePage;
