import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Form, Input, Button, Card, Typography, App } from 'antd';
import { UserOutlined, LockOutlined, MailOutlined, GiftOutlined } from '@ant-design/icons';
import { useAuthStore } from '@/store/authStore';

const { Title, Paragraph } = Typography;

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
            创建账户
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
            注册 AI 创作平台，开始你的 AI 创作之旅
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
          <Form form={form} onFinish={handleRegister} layout="vertical" size="large">
            <Form.Item
              name="invite_code"
              rules={[{ required: true, message: '请输入邀请码' }]}
            >
              <Input
                prefix={<GiftOutlined style={{ color: '#7a7a7a' }} />}
                placeholder="邀请码"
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
            >
              <Input
                prefix={<UserOutlined style={{ color: '#7a7a7a' }} />}
                placeholder="用户名（英文、数字、下划线）"
              />
            </Form.Item>

            <Form.Item
              name="email"
              rules={[
                { required: true, message: '请输入邮箱' },
                { type: 'email', message: '请输入有效的邮箱地址' },
              ]}
            >
              <Input
                prefix={<MailOutlined style={{ color: '#7a7a7a' }} />}
                placeholder="邮箱"
              />
            </Form.Item>

            <Form.Item
              name="password"
              rules={[
                { required: true, message: '请输入密码' },
                { min: 8, message: '密码至少 8 个字符' },
                { pattern: /^(?=.*[a-zA-Z])(?=.*\d).+$/, message: '密码需包含字母和数字' },
              ]}
            >
              <Input.Password
                prefix={<LockOutlined style={{ color: '#7a7a7a' }} />}
                placeholder="密码"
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
            >
              <Input.Password
                prefix={<LockOutlined style={{ color: '#7a7a7a' }} />}
                placeholder="确认密码"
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
                注册
              </Button>
            </Form.Item>
          </Form>

          <div style={{ textAlign: 'center' }}>
            <p style={{ color: '#7a7a7a', fontSize: 17, letterSpacing: '-0.374px' }}>
              已有账户？{' '}
              <Link to="/" style={{ color: '#0066cc', fontWeight: 400 }}>
                立即登录
              </Link>
            </p>
          </div>
        </Card>
      </div>
    </div>
  );
}

export default RegisterPage;
