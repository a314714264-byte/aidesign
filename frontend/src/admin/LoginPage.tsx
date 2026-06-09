import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Form, Input, Button, App } from 'antd';
import { UserOutlined, LockOutlined } from '@ant-design/icons';
import { useAuthStore } from '../store/authStore';

const appleFont = `-apple-system, BlinkMacSystemFont, 'Inter', 'Noto Sans SC', sans-serif`;

function AdminLoginPage() {
  const [loading, setLoading] = useState(false);
  const { adminLogin } = useAuthStore();
  const { message } = App.useApp();
  const navigate = useNavigate();

  const onFinish = async (values: { email: string; password: string }) => {
    setLoading(true);
    try {
      await adminLogin(values);
      message.success('登录成功');
      navigate('/', { replace: true });
    } catch (err: unknown) {
      const detail = (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail;
      if (detail) {
        message.error(detail);
      } else {
        message.error('登录失败，请检查邮箱和密码');
      }
    } finally {
      setLoading(false);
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
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'linear-gradient(135deg, #007AFF 0%, #5856D6 100%)',
        fontFamily: appleFont,
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      {/* Decorative background elements */}
      <div style={{ position: 'absolute', top: '-120px', right: '-80px', width: 400, height: 400, borderRadius: '50%', background: 'rgba(255,255,255,0.06)' }} />
      <div style={{ position: 'absolute', bottom: '-150px', left: '-100px', width: 500, height: 500, borderRadius: '50%', background: 'rgba(255,255,255,0.04)' }} />
      <div style={{ position: 'absolute', top: '20%', left: '15%', width: 200, height: 200, borderRadius: '50%', background: 'rgba(255,255,255,0.05)' }} />
      <div style={{ position: 'absolute', bottom: '25%', right: '20%', width: 160, height: 160, borderRadius: '50%', background: 'rgba(255,255,255,0.04)' }} />

      {/* Card */}
      <div
        style={{
          width: '100%',
          maxWidth: 420,
          background: '#fff',
          borderRadius: 24,
          padding: '48px 40px',
          boxShadow: '0 4px 12px rgba(0,0,0,0.08), 0 8px 32px rgba(0,0,0,0.12)',
          position: 'relative',
          zIndex: 1,
          margin: 24,
        }}
      >
        {/* Logo */}
        <div style={{ textAlign: 'center', marginBottom: 36 }}>
          <div
            style={{
              width: 72,
              height: 72,
              borderRadius: 18,
              background: 'linear-gradient(135deg, #007AFF, #5856D6)',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: 24,
              boxShadow: '0 4px 12px rgba(0,122,255,0.3)',
            }}
          >
            <span
              style={{
                color: '#fff',
                fontSize: 32,
                fontWeight: 700,
                letterSpacing: '-0.5px',
              }}
            >
              A
            </span>
          </div>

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
            管理后台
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
            请使用管理员账号登录
          </p>
        </div>

        {/* Form */}
        <Form
          name="admin_login"
          onFinish={onFinish}
          autoComplete="off"
          size="large"
          requiredMark={false}
        >
          <Form.Item
            name="email"
            rules={[{ required: true, message: '请输入用户名或邮箱' }]}
            style={{ marginBottom: 16 }}
          >
            <Input
              prefix={<UserOutlined style={{ color: '#86868B', fontSize: 16 }} />}
              placeholder="用户名或邮箱"
              autoComplete="username"
              style={inputStyle}
            />
          </Form.Item>

          <Form.Item
            name="password"
            rules={[{ required: true, message: '请输入密码' }]}
            style={{ marginBottom: 28 }}
          >
            <Input.Password
              prefix={<LockOutlined style={{ color: '#86868B', fontSize: 16 }} />}
              placeholder="密码"
              autoComplete="current-password"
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
              登录
            </Button>
          </Form.Item>
        </Form>

        {/* Footer */}
        <div style={{ textAlign: 'center', marginTop: 28 }}>
          <p
            style={{
              fontFamily: appleFont,
              color: '#86868B',
              fontSize: 13,
              letterSpacing: '-0.1px',
              marginBottom: 12,
            }}
          >
            仅限管理员访问
          </p>
          <Link
            to="/"
            style={{
              fontFamily: appleFont,
              color: '#007AFF',
              fontSize: 14,
              fontWeight: 500,
            }}
          >
            ← 返回用户端
          </Link>
        </div>
      </div>
    </div>
  );
}

export default AdminLoginPage;
