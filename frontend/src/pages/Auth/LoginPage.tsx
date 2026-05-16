import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Form, Input, Button, Card, Typography, Checkbox, App } from 'antd';
import { UserOutlined, LockOutlined } from '@ant-design/icons';
import { useAuthStore } from '@/store/authStore';

const { Title, Paragraph } = Typography;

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
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: '#f5f5f7',
        padding: 24,
      }}
    >
      <div style={{ width: '100%', maxWidth: 420 }}>
        <div style={{ textAlign: 'center', marginBottom: 48 }}>
          <div
            style={{
              width: 56,
              height: 56,
              borderRadius: 14,
              background: '#0066cc',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#ffffff',
              fontWeight: 600,
              fontSize: 24,
              marginBottom: 24,
              letterSpacing: '-0.28px',
            }}
          >
            AI
          </div>
          <h1
            style={{
              fontFamily: `'Inter', 'SF Pro Display', system-ui, -apple-system, BlinkMacSystemFont, 'Noto Sans SC', sans-serif`,
              fontSize: 40,
              fontWeight: 600,
              lineHeight: 1.1,
              letterSpacing: 0,
              color: '#1d1d1f',
              marginBottom: 8,
            }}
          >
            欢迎回来
          </h1>
          <p
            style={{
              fontSize: 17,
              fontWeight: 400,
              lineHeight: 1.47,
              letterSpacing: '-0.374px',
              color: '#7a7a7a',
            }}
          >
            登录你的 AI 创作平台账户
          </p>
        </div>

        <Card
          style={{
            borderRadius: 18,
            border: '1px solid #e0e0e0',
            boxShadow: 'none',
          }}
          styles={{ body: { padding: 32 } }}
        >
          <Form
            form={form}
            onFinish={handleLogin}
            layout="vertical"
            size="large"
            initialValues={{ remember: true }}
          >
            <Form.Item
              name="email"
              rules={[{ required: true, message: '请输入用户名或邮箱' }]}
            >
              <Input
                prefix={<UserOutlined style={{ color: '#7a7a7a' }} />}
                placeholder="用户名或邮箱"
              />
            </Form.Item>

            <Form.Item
              name="password"
              rules={[{ required: true, message: '请输入密码' }]}
            >
              <Input.Password
                prefix={<LockOutlined style={{ color: '#7a7a7a' }} />}
                placeholder="密码"
              />
            </Form.Item>

            <Form.Item>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <Form.Item name="remember" valuePropName="checked" noStyle>
                  <Checkbox>记住我</Checkbox>
                </Form.Item>
                <a href="#" style={{ color: '#0066cc' }}>
                  忘记密码？
                </a>
              </div>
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
            <p style={{ color: '#7a7a7a', fontSize: 17, letterSpacing: '-0.374px' }}>
              还没有账户？{' '}
              <Link to="/register" style={{ color: '#0066cc', fontWeight: 400 }}>
                立即注册
              </Link>
            </p>
          </div>
        </Card>
      </div>
    </div>
  );
}

export default LoginPage;
