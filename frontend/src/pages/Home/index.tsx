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

function HomePage() {
  const navigate = useNavigate();

  const features = [
    {
      icon: <PictureOutlined style={{ fontSize: 40, color: '#0066cc' }} />,
      title: 'AI 图片生成',
      description: '输入文字描述，AI 为你创造精美图片。支持多种风格和尺寸。',
    },
    {
      icon: <VideoCameraOutlined style={{ fontSize: 40, color: '#0066cc' }} />,
      title: 'AI 视频生成',
      description: '将创意转化为动态视频，让想象变为现实。',
    },
    {
      icon: <ThunderboltOutlined style={{ fontSize: 40, color: '#0066cc' }} />,
      title: '极速生成',
      description: '强大的算力支持，快速获得生成结果。',
    },
    {
      icon: <SafetyCertificateOutlined style={{ fontSize: 40, color: '#0066cc' }} />,
      title: '安全可靠',
      description: '数据加密存储，保障你的创作安全和隐私。',
    },
    {
      icon: <GlobalOutlined style={{ fontSize: 40, color: '#0066cc' }} />,
      title: '多模型支持',
      description: '集成多种先进 AI 模型，满足不同创作需求。',
    },
    {
      icon: <StarOutlined style={{ fontSize: 40, color: '#0066cc' }} />,
      title: '专业品质',
      description: '输出高品质作品，适用于各种专业场景。',
    },
  ];

  return (
    <div style={{ background: '#ffffff' }}>
      <section
        style={{
          background: '#000000',
          padding: '120px 24px 100px',
          textAlign: 'center',
          position: 'relative',
          overflow: 'hidden',
        }}
      >
        <div style={{ maxWidth: 980, margin: '0 auto', position: 'relative', zIndex: 1 }}>
          <p
            style={{
              fontFamily: `'Inter', 'SF Pro Text', system-ui, -apple-system, BlinkMacSystemFont, 'Noto Sans SC', sans-serif`,
              fontSize: 21,
              fontWeight: 600,
              lineHeight: 1.19,
              letterSpacing: '0.231px',
              color: '#2997ff',
              marginBottom: 16,
            }}
          >
            全新发布
          </p>
          <h1
            style={{
              fontFamily: `'Inter', 'SF Pro Display', system-ui, -apple-system, BlinkMacSystemFont, 'Noto Sans SC', sans-serif`,
              fontSize: 56,
              fontWeight: 600,
              lineHeight: 1.07,
              letterSpacing: '-0.005em',
              color: '#ffffff',
              marginBottom: 20,
            }}
          >
            AI 创作平台
          </h1>
          <p
            style={{
              fontFamily: `'Inter', 'SF Pro Text', system-ui, -apple-system, BlinkMacSystemFont, 'Noto Sans SC', sans-serif`,
              fontSize: 28,
              fontWeight: 400,
              lineHeight: 1.14,
              letterSpacing: '0.196px',
              color: '#cccccc',
              marginBottom: 40,
              maxWidth: 680,
              marginLeft: 'auto',
              marginRight: 'auto',
            }}
          >
            用 AI 的力量，释放你的创造力。图片、视频，一键生成。
          </p>
          <div style={{ display: 'flex', gap: 16, justifyContent: 'center', flexWrap: 'wrap' }}>
            <button
              className="apple-btn-primary"
              style={{ padding: '14px 28px', fontSize: 17 }}
              onClick={() => navigate('/register')}
            >
              立即开始
            </button>
            <button
              className="apple-btn-secondary"
              style={{
                padding: '14px 28px',
                fontSize: 17,
                borderColor: '#2997ff',
                color: '#2997ff',
              }}
              onClick={() => navigate('/')}
            >
              了解更多
            </button>
          </div>
        </div>
      </section>

      <section
        style={{
          background: '#f5f5f7',
          padding: '80px 24px',
        }}
      >
        <div style={{ maxWidth: 980, margin: '0 auto' }}>
          <h2
            style={{
              fontFamily: `'Inter', 'SF Pro Display', system-ui, -apple-system, BlinkMacSystemFont, 'Noto Sans SC', sans-serif`,
              fontSize: 40,
              fontWeight: 600,
              lineHeight: 1.1,
              letterSpacing: 0,
              color: '#1d1d1f',
              marginBottom: 8,
              textAlign: 'center',
            }}
          >
            探索无限可能
          </h2>
          <p
            style={{
              fontSize: 17,
              fontWeight: 400,
              lineHeight: 1.47,
              letterSpacing: '-0.374px',
              color: '#7a7a7a',
              textAlign: 'center',
              marginBottom: 48,
              maxWidth: 600,
              marginLeft: 'auto',
              marginRight: 'auto',
            }}
          >
            强大的 AI 模型，简洁的操作界面，让创作变得前所未有的简单。
          </p>

          <Row gutter={[24, 24]}>
            {features.map((feature, index) => (
              <Col xs={24} sm={12} lg={8} key={index}>
                <div
                  style={{
                    background: '#ffffff',
                    border: '1px solid #e0e0e0',
                    borderRadius: 18,
                    padding: 32,
                    height: '100%',
                    transition: 'transform 0.15s ease',
                  }}
                >
                  <div style={{ marginBottom: 16 }}>{feature.icon}</div>
                  <h3
                    style={{
                      fontFamily: `'Inter', 'SF Pro Display', system-ui, -apple-system, BlinkMacSystemFont, 'Noto Sans SC', sans-serif`,
                      fontSize: 21,
                      fontWeight: 600,
                      lineHeight: 1.19,
                      letterSpacing: '0.231px',
                      color: '#1d1d1f',
                      marginBottom: 8,
                    }}
                  >
                    {feature.title}
                  </h3>
                  <p
                    style={{
                      fontSize: 17,
                      fontWeight: 400,
                      lineHeight: 1.47,
                      letterSpacing: '-0.374px',
                      color: '#7a7a7a',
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

      <section
        style={{
          background: '#272729',
          padding: '80px 24px',
          textAlign: 'center',
        }}
      >
        <div style={{ maxWidth: 980, margin: '0 auto' }}>
          <h2
            style={{
              fontFamily: `'Inter', 'SF Pro Display', system-ui, -apple-system, BlinkMacSystemFont, 'Noto Sans SC', sans-serif`,
              fontSize: 40,
              fontWeight: 600,
              lineHeight: 1.1,
              letterSpacing: 0,
              color: '#ffffff',
              marginBottom: 12,
            }}
          >
            准备好开始了吗？
          </h2>
          <p
            style={{
              fontSize: 21,
              fontWeight: 400,
              lineHeight: 1.19,
              letterSpacing: '0.231px',
              color: '#cccccc',
              marginBottom: 40,
            }}
          >
            注册即可获得免费积分，立即体验 AI 创作的魅力。
          </p>
          <button
            className="apple-btn-primary"
            style={{ padding: '14px 28px', fontSize: 17 }}
            onClick={() => navigate('/register')}
          >
            免费注册
          </button>
        </div>
      </section>

      <footer
        style={{
          background: '#000000',
          padding: '20px 24px',
          textAlign: 'center',
        }}
      >
        <p style={{ fontSize: 12, color: '#7a7a7a', letterSpacing: '-0.12px' }}>
          © 2024 AI 创作平台. All rights reserved.
        </p>
      </footer>
    </div>
  );
}

export default HomePage;
