import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Form, Input, Button, App } from 'antd';
import { UserOutlined, LockOutlined, MailOutlined, GiftOutlined } from '@ant-design/icons';
import { useAuthStore } from '@/store/authStore';

const appleFont = `-apple-system, BlinkMacSystemFont, 'Inter', 'Noto Sans SC', sans-serif`;

function RegisterPage() {
  const navigate = useNavigate();
  const { register, loading, isAuthenticated } = useAuthStore();
  const [form] = Form.useForm();
  const { message } = App.useApp();

  useEffect(() => {
    if (isAuthenticated) {
      navigate('/workspace/image', { replace: true });
    }
  }, [isAuthenticated, navigate]);

  const handleRegister = async (values: {
    username: string;
    email: string;
    password: string;
    confirm_password: string;
    invite_code: string;
  }) => {
    try {
      const { confirm_password, ...registerData } = values;
      await register(registerData);
      message.success('注册成功');
      navigate('/workspace/image', { replace: true });
    } catch (error: unknown) {
      const err = error as { response?: { data?: { detail?: string; message?: string } } };
      const errorMsg = err.response?.data?.detail || err.response?.data?.message || '注册失败，请稍后重试';
      message.error(errorMsg);
    }
  };

  const inputStyle: React.CSSProperties = {
    height: 44,
    borderRadius: 8,
    background: '#F5F5F7',
    border: '1px solid #E5E5EA',
    fontSize: 15,
    fontFamily: appleFont,
  };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', fontFamily: appleFont }}>
      {/* Left side - Gradient illustration */}
      <div
        style={{
          flex: 1,
          background: 'linear-gradient(135deg, #5856D6 0%, #AF52DE 50%, #FF2D55 100%)',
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
        <div style={{ position: 'absolute', top: '-60px', right: '-100px', width: 320, height: 320, borderRadius: '50%', background: 'rgba(255,255,255,0.07)' }} />
        <div style={{ position: 'absolute', bottom: '-100px', left: '-80px', width: 360, height: 360, borderRadius: '50%', background: 'rgba(255,255,255,0.05)' }} />
        <div style={{ position: 'absolute', top: '30%', right: '55%', width: 180, height: 180, borderRadius: '50%', background: 'rgba(255,255,255,0.06)' }} />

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
          加入 AI 创作平台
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
          注册即可获得 100 积分，立即体验强大的 AI 图像和视频生成能力。
        </p>

        {/* Feature pills */}
        <div style={{ display: 'flex', gap: 12, marginTop: 40, flexWrap: 'wrap', justifyContent: 'center' }}>
          {['100 积分赠送', '免费体验', '多模型选择', '持续更新'].map((tag) => (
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
          <div style={{ marginBottom: 36 }}>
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
              创建账户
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
              注册 AI 创作平台，开始你的 AI 创作之旅
            </p>
          </div>

          {/* Form card */}
          <div
            style={{
              background: '#fff',
              borderRadius: 16,
              padding: '28px 28px',
              boxShadow: '0 2px 8px rgba(0,0,0,0.04), 0 4px 16px rgba(0,0,0,0.06)',
            }}
          >
            <Form
              form={form}
              onFinish={handleRegister}
              layout="vertical"
              size="large"
              requiredMark={false}
            >
              <Form.Item
                name="invite_code"
                rules={[{ required: true, message: '请输入邀请码' }]}
                style={{ marginBottom: 16 }}
              >
                <Input
                  prefix={<GiftOutlined style={{ color: '#86868B', fontSize: 16 }} />}
                  placeholder="邀请码"
                  style={inputStyle}
                />
              </Form.Item>

              <Form.Item
                name="username"
                rules={[
                  { required: true, message: '请输入用户名' },
                  { min: 3, message: '用户名至少 3 个字符' },
                  { max: 20, message: '用户名最多 20 个字符' },
                  { pattern: /^[a-zA-Z0-9_]+$/, message: '用户名只能包含英文字母、数字和下划线' },
                ]}
                style={{ marginBottom: 16 }}
              >
                <Input
                  prefix={<UserOutlined style={{ color: '#86868B', fontSize: 16 }} />}
                  placeholder="用户名（英文、数字、下划线）"
                  style={inputStyle}
                />
              </Form.Item>

              <Form.Item
                name="email"
                rules={[
                  { required: true, message: '请输入邮箱' },
                  { type: 'email', message: '请输入有效的邮箱地址' },
                ]}
                style={{ marginBottom: 16 }}
              >
                <Input
                  prefix={<MailOutlined style={{ color: '#86868B', fontSize: 16 }} />}
                  placeholder="邮箱"
                  style={inputStyle}
                />
              </Form.Item>

              <Form.Item
                name="password"
                rules={[
                  { required: true, message: '请输入密码' },
                  { min: 8, message: '密码至少 8 个字符' },
                  { pattern: /^(?=.*[a-zA-Z])(?=.*\d).+$/, message: '密码需包含字母和数字' },
                ]}
                style={{ marginBottom: 16 }}
              >
                <Input.Password
                  prefix={<LockOutlined style={{ color: '#86868B', fontSize: 16 }} />}
                  placeholder="密码"
                  style={inputStyle}
                />
              </Form.Item>

              <Form.Item
                name="confirm_password"
                dependencies={['password']}
                rules={[
                  { required: true, message: '请确认密码' },
                  ({ getFieldValue }) => ({
                    validator(_, value) {
                      if (!value || getFieldValue('password') === value) {
                        return Promise.resolve();
                      }
                      return Promise.reject(new Error('两次输入的密码不一致'));
                    },
                  }),
                ]}
                style={{ marginBottom: 24 }}
              >
                <Input.Password
                  prefix={<LockOutlined style={{ color: '#86868B', fontSize: 16 }} />}
                  placeholder="确认密码"
                  style={inputStyle}
                />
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
                  注册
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
              已有账户？{' '}
              <Link
                to="/"
                style={{
                  fontFamily: appleFont,
                  color: '#007AFF',
                  fontWeight: 500,
                }}
              >
                立即登录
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
            min-height: 240px !important;
            flex: none !important;
            padding: 36px 24px !important;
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

export default RegisterPage;
