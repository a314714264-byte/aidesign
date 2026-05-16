import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Form, Input, Button, Card, App } from 'antd';
import { UserOutlined, LockOutlined } from '@ant-design/icons';
import { useAuthStore } from '../store/authStore';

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

  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: '#272729',
      }}
    >
      <Card
        style={{
          width: 400,
          borderRadius: 18,
          border: '1px solid rgba(255,255,255,0.08)',
          boxShadow: 'none',
          background: '#ffffff',
        }}
        styles={{ body: { padding: 40 } }}
      >
        <div style={{ textAlign: 'center', marginBottom: 32 }}>
          <div
            style={{
              width: 56,
              height: 56,
              borderRadius: 14,
              background: '#0066cc',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: 20,
              color: '#ffffff',
              fontSize: 24,
              fontWeight: 600,
              letterSpacing: '-0.28px',
            }}
          >
            A
          </div>
          <h1
            style={{
              fontFamily: `'Inter', 'SF Pro Display', system-ui, -apple-system, BlinkMacSystemFont, 'Noto Sans SC', sans-serif`,
              fontSize: 34,
              fontWeight: 600,
              lineHeight: 1.47,
              letterSpacing: '-0.374px',
              color: '#1d1d1f',
              marginBottom: 8,
            }}
          >
            管理后台登录
          </h1>
          <p style={{ color: '#7a7a7a', fontSize: 17, letterSpacing: '-0.374px' }}>请使用管理员账号登录</p>
        </div>

        <Form
          name="admin_login"
          onFinish={onFinish}
          autoComplete="off"
          size="large"
        >
          <Form.Item
            name="email"
            rules={[{ required: true, message: '请输入用户名或邮箱' }]}
          >
            <Input
              prefix={<UserOutlined style={{ color: '#7a7a7a' }} />}
              placeholder="用户名或邮箱"
              autoComplete="username"
            />
          </Form.Item>

          <Form.Item
            name="password"
            rules={[{ required: true, message: '请输入密码' }]}
          >
            <Input.Password
              prefix={<LockOutlined style={{ color: '#7a7a7a' }} />}
              placeholder="密码"
              autoComplete="current-password"
            />
          </Form.Item>

          <Form.Item>
            <Button
              type="primary"
              htmlType="submit"
              loading={loading}
              block
              style={{
                height: 48,
                fontWeight: 400,
                fontSize: 17,
                letterSpacing: '-0.374px',
              }}
            >
              登录
            </Button>
          </Form.Item>
        </Form>

        <div style={{ textAlign: 'center' }}>
          <p style={{ color: '#7a7a7a', fontSize: 14, letterSpacing: '-0.224px' }}>
            仅限管理员访问
          </p>
        </div>
      </Card>
    </div>
  );
}

export default AdminLoginPage;
