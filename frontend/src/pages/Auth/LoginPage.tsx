import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Form, Input, Button, Checkbox, App } from 'antd';
import { UserOutlined, LockOutlined } from '@ant-design/icons';
import { useAuthStore } from '@/store/authStore';

const appleFont = `-apple-system, BlinkMacSystemFont, 'Inter', 'Noto Sans SC', sans-serif`;

function LoginPage() {
  const navigate = useNavigate();
  const { login, loading, isAuthenticated } = useAuthStore();
  const [form] = Form.useForm();
  const { message } = App.useApp();

  useEffect(() => {
    if (isAuthenticated) {
      navigate('/workspace/image', { replace: true });
    }
  }, [isAuthenticated, navigate]);

  const handleLogin = async (values: { email: string; password: string; remember: boolean }) => {
    try {
      await login({ email: values.email, password: values.password });
      message.success('登录成功');
      navigate('/workspace/image', { replace: true });
    } catch (error: unknown) {
      const err = error as { response?: { data?: { detail?: string; message?: string } } };
      message.error(err.response?.data?.detail || err.response?.data?.message || '登录失败，请检查用户名和密码');
    }
  };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', fontFamily: appleFont }}>
      {/* Left side - Gradient illustration */}
      <div
        style={{
          flex: 1,
          background: 'linear-gradient(135deg, #007AFF 0%, #5856D6 50%, #AF52DE 100%)',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          padding: 48,
          position: 'relative',
          overflow: 'hidden',
        }}
      >
        {/* Decorative circles */}
        <div style={{ position: 'absolute', top: '-80px', left: '-80px', width: 300, height: 300, borderRadius: '50%', background: 'rgba(255,255,255,0.08)' }} />
        <div style={{ position: 'absolute', bottom: '-120px', right: '-60px', width: 400, height: 400, borderRadius: '50%', background: 'rgba(255,255,255,0.06)' }} />
        <div style={{ position: 'absolute', top: '40%', left: '60%', width: 200, height: 200, borderRadius: '50%', background: 'rgba(255,255,255,0.05)' }} />

        {/* Logo */}
        <div
          style={{
            width: 80,
            height: 80,
            borderRadius: 20,
            background: 'rgba(255,255,255,0.2)',
            backdropFilter: 'blur(10px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#fff',
            fontWeight: 700,
            fontSize: 36,
            letterSpacing: '-1px',
            marginBottom: 32,
            border: '1px solid rgba(255,255,255,0.3)',
          }}
        >
          AI
        </div>

        <h1
          style={{
            color: '#fff',
            fontSize: 40,
            fontWeight: 700,
            letterSpacing: '-0.5px',
            lineHeight: 1.2,
            textAlign: 'center',
            marginBottom: 16,
          }}
        >
          AI 创作平台
        </h1>
        <p
          style={{
            color: 'rgba(255,255,255,0.8)',
            fontSize: 18,
            fontWeight: 400,
            lineHeight: 1.6,
            textAlign: 'center',
            maxWidth: 360,
            letterSpacing: '-0.2px',
          }}
        >
          用 AI 的力量，释放你的创造力。图像生成、视频创作，一站搞定。
        </p>

        {/* Feature pills */}
        <div style={{ display: 'flex', gap: 12, marginTop: 40, flexWrap: 'wrap', justifyContent: 'center' }}>
          {['图像生成', '视频创作', '工作流编排', '多模型支持'].map((tag) => (
            <span
              key={tag}
              style={{
                padding: '8px 20px',
                borderRadius: 20,
                background: 'rgba(255,255,255,0.15)',
                color: '#fff',
                fontSize: 14,
                fontWeight: 500,
                backdropFilter: 'blur(4px)',
                border: '1px solid rgba(255,255,255,0.2)',
              }}
            >
              {tag}
            </span>
          ))}
        </div>
      </div>

      {/* Right side - Form */}
      <div
        style={{
          width: 480,
          minHeight: '100vh',
          background: '#F5F5F7',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: 48,
        }}
      >
        <div style={{ width: '100%', maxWidth: 380 }}>
          {/* Title area */}
          <div style={{ marginBottom: 40 }}>
            <h1
              style={{
                fontFamily: appleFont,
                fontSize: 28,
                fontWeight: 700,
                letterSpacing: '-0.5px',
                color: '#1D1D1F',
                marginBottom: 8,
                lineHeight: 1.3,
              }}
            >
              欢迎回来
            </h1>
            <p
              style={{
                fontFamily: appleFont,
                fontSize: 15,
                color: '#86868B',
                fontWeight: 400,
                letterSpacing: '-0.2px',
                lineHeight: 1.5,
              }}
            >
              登录你的 AI 创作平台账户
            </p>
          </div>

          {/* Form card */}
          <div
            style={{
              background: '#fff',
              borderRadius: 16,
              padding: '32px 28px',
              boxShadow: '0 2px 8px rgba(0,0,0,0.04), 0 4px 16px rgba(0,0,0,0.06)',
            }}
          >
            <Form
              form={form}
              onFinish={handleLogin}
              layout="vertical"
              size="large"
              initialValues={{ remember: true }}
              requiredMark={false}
            >
              <Form.Item
                name="email"
                rules={[{ required: true, message: '请输入用户名或邮箱' }]}
                style={{ marginBottom: 20 }}
              >
                <Input
                  prefix={<UserOutlined style={{ color: '#86868B', fontSize: 16 }} />}
                  placeholder="用户名或邮箱"
                  style={{
                    height: 44,
                    borderRadius: 8,
                    background: '#F5F5F7',
                    border: '1px solid #E5E5EA',
                    fontSize: 15,
                    fontFamily: appleFont,
                  }}
                />
              </Form.Item>

              <Form.Item
                name="password"
                rules={[{ required: true, message: '请输入密码' }]}
                style={{ marginBottom: 20 }}
              >
                <Input.Password
                  prefix={<LockOutlined style={{ color: '#86868B', fontSize: 16 }} />}
                  placeholder="密码"
                  style={{
                    height: 44,
                    borderRadius: 8,
                    background: '#F5F5F7',
                    border: '1px solid #E5E5EA',
                    fontSize: 15,
                    fontFamily: appleFont,
                  }}
                />
              </Form.Item>

              <Form.Item style={{ marginBottom: 24 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Form.Item name="remember" valuePropName="checked" noStyle>
                    <Checkbox
                      style={{
                        fontFamily: appleFont,
                        fontSize: 14,
                        color: '#86868B',
                      }}
                    >
                      记住我
                    </Checkbox>
                  </Form.Item>
                  <a
                    href="#"
                    style={{
                      fontFamily: appleFont,
                      color: '#007AFF',
                      fontSize: 14,
                      fontWeight: 500,
                    }}
                  >
                    忘记密码？
                  </a>
                </div>
              </Form.Item>

              <Form.Item style={{ marginBottom: 0 }}>
                <Button
                  type="primary"
                  htmlType="submit"
                  loading={loading}
                  block
                  style={{
                    height: 44,
                    borderRadius: 8,
                    fontWeight: 600,
                    fontSize: 16,
                    fontFamily: appleFont,
                    background: '#007AFF',
                    border: 'none',
                    letterSpacing: '-0.2px',
                  }}
                >
                  登录
                </Button>
              </Form.Item>
            </Form>
          </div>

          {/* Bottom link */}
          <div style={{ textAlign: 'center', marginTop: 28 }}>
            <p
              style={{
                fontFamily: appleFont,
                color: '#86868B',
                fontSize: 14,
                letterSpacing: '-0.1px',
              }}
            >
              还没有账户？{' '}
              <Link
                to="/register"
                style={{
                  fontFamily: appleFont,
                  color: '#007AFF',
                  fontWeight: 500,
                }}
              >
                立即注册
              </Link>
            </p>
          </div>
        </div>
      </div>

      {/* Mobile responsive styles */}
      <style>{`
        @media (max-width: 768px) {
          .apple-login-container {
            flex-direction: column !important;
          }
          .apple-login-left {
            min-height: 280px !important;
            flex: none !important;
            padding: 40px 24px !important;
          }
          .apple-login-right {
            width: 100% !important;
            min-height: auto !important;
            padding: 32px 20px !important;
          }
          .apple-login-left h1 {
            font-size: 28px !important;
          }
          .apple-login-left p {
            font-size: 15px !important;
          }
          .apple-login-feature-pills {
            display: none !important;
          }
        }
      `}</style>
    </div>
  );
}

export default LoginPage;
