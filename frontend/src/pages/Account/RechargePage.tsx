import { useState } from 'react';
import { Card, Form, Input, Button, App, Row, Col, Divider } from 'antd';
import {
  CreditCardOutlined,
  GiftOutlined,
} from '@ant-design/icons';
import { useAuthStore } from '@/store/authStore';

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
    <div className="page-container">
      <div style={{ marginBottom: 32 }}>
        <h1 className="section-title">积分充值</h1>
        <p className="section-subtitle">充值积分，解锁更多 AI 创作能力</p>
      </div>

      <Card
        style={{
          borderRadius: 18,
          border: '1px solid #e0e0e0',
          boxShadow: 'none',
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
              background: '#0066cc15',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <CreditCardOutlined style={{ fontSize: 24, color: '#0066cc' }} />
          </div>
          <div>
            <p style={{ color: '#7a7a7a', fontSize: 14, letterSpacing: '-0.224px', marginBottom: 2 }}>
              当前积分
            </p>
            <p style={{ fontSize: 34, fontWeight: 600, color: '#0066cc', letterSpacing: '-0.374px', lineHeight: 1 }}>
              {user?.credits || 0}
            </p>
          </div>
        </div>
      </Card>

      <Row gutter={[24, 24]} style={{ marginBottom: 32 }}>
        {rechargeOptions.map((option) => (
          <Col xs={24} sm={8} key={option.credits}>
            <Card
              style={{
                borderRadius: 18,
                border: '1px solid #e0e0e0',
                boxShadow: 'none',
                textAlign: 'center',
                cursor: 'pointer',
                transition: 'border-color 0.15s ease',
              }}
              styles={{ body: { padding: 32 } }}
              hoverable
            >
              <p
                style={{
                  fontSize: 14,
                  fontWeight: 600,
                  color: '#0066cc',
                  letterSpacing: '-0.224px',
                  marginBottom: 8,
                }}
              >
                {option.label}
              </p>
              <p style={{ fontSize: 40, fontWeight: 600, color: '#1d1d1f', letterSpacing: 0, lineHeight: 1.1 }}>
                {option.credits}
              </p>
              <p style={{ color: '#7a7a7a', fontSize: 14, letterSpacing: '-0.224px', marginBottom: 16 }}>
                积分
              </p>
              <p style={{ fontSize: 21, fontWeight: 600, color: '#1d1d1f', letterSpacing: '0.231px' }}>
                {option.price}
              </p>
            </Card>
          </Col>
        ))}
      </Row>

      <Card
        style={{
          borderRadius: 18,
          border: '1px solid #e0e0e0',
          boxShadow: 'none',
        }}
        styles={{ body: { padding: 32 } }}
      >
        <h2
          style={{
            fontSize: 21,
            fontWeight: 600,
            letterSpacing: '0.231px',
            color: '#1d1d1f',
            marginBottom: 8,
          }}
        >
          充值码兑换
        </h2>
        <p style={{ color: '#7a7a7a', fontSize: 17, letterSpacing: '-0.374px', marginBottom: 24 }}>
          输入充值码，立即获得积分
        </p>

        <Form form={form} onFinish={handleRedeem} layout="inline" size="large">
          <Form.Item
            name="code"
            rules={[{ required: true, message: '请输入充值码' }]}
            style={{ flex: 1 }}
          >
            <Input
              prefix={<GiftOutlined style={{ color: '#7a7a7a' }} />}
              placeholder="请输入充值码"
              style={{ borderRadius: 11 }}
            />
          </Form.Item>
          <Form.Item>
            <Button
              type="primary"
              htmlType="submit"
              loading={loading}
              style={{
                height: 44,
                fontWeight: 400,
                fontSize: 17,
                letterSpacing: '-0.374px',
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
