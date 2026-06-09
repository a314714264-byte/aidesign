import { useState } from 'react';
import { Card, Form, Input, Button, App, Row, Col, Divider } from 'antd';
import {
  CreditCardOutlined,
  GiftOutlined,
} from '@ant-design/icons';
import { useAuthStore } from '@/store/authStore';

const appleFont = `-apple-system, BlinkMacSystemFont, 'Inter', 'Noto Sans SC', sans-serif`;

function RechargePage() {
  const { user, refreshCredits } = useAuthStore();
  const [form] = Form.useForm();
  const { message } = App.useApp();
  const [loading, setLoading] = useState(false);

  const handleRedeem = async (values: { code: string }) => {
    setLoading(true);
    try {
      message.info('充值码功能开发中');
      form.resetFields();
    } finally {
      setLoading(false);
    }
  };

  const rechargeOptions = [
    {
      credits: 100,
      price: '¥10',
      label: '体验包',
    },
    {
      credits: 500,
      price: '¥45',
      label: '标准包',
    },
    {
      credits: 2000,
      price: '¥160',
      label: '专业包',
    },
  ];

  return (
    <div style={{ padding: '24px', background: '#F5F5F7', minHeight: '100%' }}>
      <div style={{ marginBottom: 32 }}>
        <h1 style={{ fontFamily: appleFont, fontSize: 28, fontWeight: 700, color: '#1D1D1F', margin: 0 }}>
          积分充值
        </h1>
        <p style={{ fontFamily: appleFont, fontSize: 15, color: '#86868B', marginTop: 4 }}>
          充值积分，解锁更多 AI 创作能力
        </p>
      </div>

      <Card
        style={{
          borderRadius: 16,
          border: 'none',
          boxShadow: '0 2px 8px rgba(0,0,0,0.04), 0 4px 16px rgba(0,0,0,0.06)',
          marginBottom: 24,
        }}
        styles={{ body: { padding: 24 } }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <div
            style={{
              width: 48,
              height: 48,
              borderRadius: 12,
              background: 'rgba(0,122,255,0.08)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <CreditCardOutlined style={{ fontSize: 24, color: '#007AFF' }} />
          </div>
          <div>
            <p style={{ color: '#86868B', fontSize: 14, fontFamily: appleFont, marginBottom: 2 }}>
              当前积分
            </p>
            <p style={{ fontSize: 36, fontWeight: 700, color: '#007AFF', fontFamily: appleFont, lineHeight: 1 }}>
              {user?.credits || 0}
            </p>
          </div>
        </div>
      </Card>

      <Row gutter={[20, 20]} style={{ marginBottom: 32 }}>
        {rechargeOptions.map((option) => (
          <Col xs={24} sm={8} key={option.credits}>
            <Card
              style={{
                borderRadius: 16,
                border: 'none',
                boxShadow: '0 2px 8px rgba(0,0,0,0.04), 0 4px 16px rgba(0,0,0,0.06)',
                textAlign: 'center',
                cursor: 'pointer',
                transition: 'transform 0.2s ease, box-shadow 0.2s ease',
              }}
              styles={{ body: { padding: 32 } }}
              hoverable
            >
              <p
                style={{
                  fontSize: 14,
                  fontWeight: 600,
                  color: '#86868B',
                  fontFamily: appleFont,
                  marginBottom: 8,
                }}
              >
                {option.label}
              </p>
              <p style={{ fontSize: 44, fontWeight: 700, color: '#007AFF', fontFamily: appleFont, lineHeight: 1.1 }}>
                {option.credits}
              </p>
              <p style={{ color: '#86868B', fontSize: 14, fontFamily: appleFont, marginBottom: 16 }}>
                积分
              </p>
              <p style={{ fontSize: 22, fontWeight: 700, color: '#1D1D1F', fontFamily: appleFont }}>
                {option.price}
              </p>
            </Card>
          </Col>
        ))}
      </Row>

      <Card
        style={{
          borderRadius: 16,
          border: 'none',
          boxShadow: '0 2px 8px rgba(0,0,0,0.04), 0 4px 16px rgba(0,0,0,0.06)',
        }}
        styles={{ body: { padding: 32 } }}
      >
        <h2
          style={{
            fontSize: 20,
            fontWeight: 700,
            fontFamily: appleFont,
            color: '#1D1D1F',
            marginBottom: 8,
          }}
        >
          充值码兑换
        </h2>
        <p style={{ color: '#86868B', fontSize: 15, fontFamily: appleFont, marginBottom: 24 }}>
          输入充值码，立即获得积分
        </p>

        <Form form={form} onFinish={handleRedeem} layout="inline" size="large">
          <Form.Item
            name="code"
            rules={[{ required: true, message: '请输入充值码' }]}
            style={{ flex: 1 }}
          >
            <Input
              prefix={<GiftOutlined style={{ color: '#86868B' }} />}
              placeholder="请输入充值码"
              style={{ borderRadius: 8, fontFamily: appleFont }}
            />
          </Form.Item>
          <Form.Item>
            <Button
              type="primary"
              htmlType="submit"
              loading={loading}
              style={{
                height: 44,
                fontWeight: 600,
                fontSize: 15,
                fontFamily: appleFont,
                borderRadius: 8,
              }}
            >
              兑换
            </Button>
          </Form.Item>
        </Form>
      </Card>
    </div>
  );
}

export default RechargePage;
