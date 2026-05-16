import { useState, useEffect } from 'react';
import { Card, Form, Input, Button, Avatar, App, Descriptions, Upload, Divider, Row, Col } from 'antd';
import { UserOutlined, MailOutlined, CameraOutlined, SaveOutlined } from '@ant-design/icons';
import { useAuthStore } from '@/store/authStore';
import { updateProfile } from '@/api/user';
import { uploadImage } from '@/api/upload';

function ProfilePage() {
  const { user, setUser } = useAuthStore();
  const [form] = Form.useForm();
  const { message } = App.useApp();
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (user) {
      form.setFieldsValue({
        username: user.username,
        email: user.email,
      });
    }
  }, [user, form]);

  const handleSave = async (values: any) => {
    setLoading(true);
    try {
      const updated = await updateProfile(values);
      setUser(updated);
      message.success('个人信息已更新');
    } catch (error: any) {
      message.error(error?.response?.data?.detail || '更新失败');
    } finally {
      setLoading(false);
    }
  };

  const handleAvatarUpload = async (file: File) => {
    const validTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
    if (!validTypes.includes(file.type)) {
      message.error('仅支持 JPG、PNG、WebP、GIF 格式的图片');
      return false;
    }
    if (file.size > 5 * 1024 * 1024) {
      message.error('图片大小不能超过 5MB');
      return false;
    }
    try {
      const result = await uploadImage(file);
      const updated = await updateProfile({ avatar_url: result.url });
      setUser(updated);
      message.success('头像已更新');
    } catch {
      message.error('头像上传失败');
    }
    return false;
  };

  return (
    <div className="page-container">
      <div style={{ marginBottom: 32 }}>
        <h1 className="section-title">账户设置</h1>
        <p className="section-subtitle">管理你的个人信息和账户偏好</p>
      </div>

      <Row gutter={[24, 24]}>
        <Col xs={24} lg={8}>
          <Card
            style={{
              borderRadius: 18,
              border: '1px solid #e0e0e0',
              boxShadow: 'none',
              textAlign: 'center',
            }}
            styles={{ body: { padding: 32 } }}
          >
            <Upload
              showUploadList={false}
              beforeUpload={(file) => {
                handleAvatarUpload(file);
                return false;
              }}
              accept="image/*"
            >
              <div style={{ position: 'relative', display: 'inline-block', cursor: 'pointer' }}>
                <Avatar
                  size={96}
                  src={user?.avatar_url}
                  icon={!user?.avatar_url && <UserOutlined />}
                  style={{
                    backgroundColor: '#f5f5f7',
                    color: '#7a7a7a',
                    fontSize: 36,
                  }}
                />
                <div
                  style={{
                    position: 'absolute',
                    bottom: 0,
                    right: 0,
                    width: 28,
                    height: 28,
                    borderRadius: '50%',
                    background: '#0066cc',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    border: '2px solid #ffffff',
                  }}
                >
                  <CameraOutlined style={{ color: '#ffffff', fontSize: 12 }} />
                </div>
              </div>
            </Upload>

            <h3
              style={{
                marginTop: 16,
                fontSize: 21,
                fontWeight: 600,
                letterSpacing: '0.231px',
                color: '#1d1d1f',
              }}
            >
              {user?.username}
            </h3>
            <p style={{ color: '#7a7a7a', fontSize: 14, letterSpacing: '-0.224px' }}>
              {user?.email}
            </p>

            <Divider style={{ margin: '16px 0' }} />

            <div style={{ textAlign: 'left' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                <span style={{ color: '#7a7a7a', fontSize: 14, letterSpacing: '-0.224px' }}>当前积分</span>
                <span style={{ color: '#0066cc', fontWeight: 600, fontSize: 17, letterSpacing: '-0.374px' }}>
                  {user?.credits}
                </span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: '#7a7a7a', fontSize: 14, letterSpacing: '-0.224px' }}>账户角色</span>
                <span style={{ color: '#1d1d1f', fontWeight: 600, fontSize: 14, letterSpacing: '-0.224px' }}>
                  {user?.role === 'admin' ? '管理员' : '用户'}
                </span>
              </div>
            </div>
          </Card>
        </Col>

        <Col xs={24} lg={16}>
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
                marginBottom: 24,
              }}
            >
              基本信息
            </h2>

            <Form
              form={form}
              onFinish={handleSave}
              layout="vertical"
              size="large"
            >
              <Form.Item
                name="username"
                label={
                  <span style={{ fontWeight: 600, fontSize: 17, letterSpacing: '-0.374px' }}>
                    用户名
                  </span>
                }
                rules={[
                  { required: true, message: '请输入用户名' },
                  { min: 3, message: '用户名至少 3 个字符' },
                  { max: 50, message: '用户名最多 50 个字符' },
                  { pattern: /^[a-zA-Z0-9_]+$/, message: '用户名只能包含英文字母、数字和下划线' },
                ]}
              >
                <Input
                  prefix={<UserOutlined style={{ color: '#7a7a7a' }} />}
                  placeholder="用户名"
                />
              </Form.Item>

              <Form.Item
                name="email"
                label={
                  <span style={{ fontWeight: 600, fontSize: 17, letterSpacing: '-0.374px' }}>
                    邮箱
                  </span>
                }
              >
                <Input
                  prefix={<MailOutlined style={{ color: '#7a7a7a' }} />}
                  placeholder="邮箱"
                  disabled
                />
              </Form.Item>

              <Form.Item>
                <Button
                  type="primary"
                  htmlType="submit"
                  loading={loading}
                  icon={<SaveOutlined />}
                  style={{
                    height: 48,
                    fontWeight: 400,
                    fontSize: 17,
                    letterSpacing: '-0.374px',
                    paddingLeft: 32,
                    paddingRight: 32,
                  }}
                >
                  保存修改
                </Button>
              </Form.Item>
            </Form>
          </Card>
        </Col>
      </Row>
    </div>
  );
}

export default ProfilePage;
