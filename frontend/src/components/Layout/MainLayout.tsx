import { useState, useEffect, useRef } from 'react';
import { Outlet, useNavigate, useLocation, Navigate } from 'react-router-dom';
import { Layout, Menu, Avatar, Dropdown, Button, Tag, Space, Drawer } from 'antd';
import {
  PictureOutlined,
  VideoCameraOutlined,
  AppstoreOutlined,
  UserOutlined,
  CreditCardOutlined,
  LogoutOutlined,
  SettingOutlined,
  MenuOutlined,
  CrownOutlined,
  PartitionOutlined,
  ClockCircleOutlined,
} from '@ant-design/icons';
import { useAuthStore } from '@/store/authStore';

const { Header, Sider, Content } = Layout;

const menuItems = [
  {
    key: 'workspace-group',
    icon: <AppstoreOutlined />,
    label: '工作台',
    children: [
      {
        key: '/workspace/image',
        icon: <PictureOutlined />,
        label: '图片生成',
      },
      {
        key: '/workspace/video',
        icon: <VideoCameraOutlined />,
        label: '视频生成',
      },
      {
        key: '/workspace/gallery',
        icon: <AppstoreOutlined />,
        label: '我的作品',
      },
    ],
  },
  {
    key: 'workflow-group',
    icon: <PartitionOutlined />,
    label: '工作流',
    children: [
      {
        key: '/workflow/apps',
        icon: <PartitionOutlined />,
        label: '我的应用',
      },
      {
        key: '/workflow/history',
        icon: <ClockCircleOutlined />,
        label: '运行历史',
      },
    ],
  },
  {
    key: 'account-group',
    icon: <UserOutlined />,
    label: '个人中心',
    children: [
      {
        key: '/account',
        icon: <SettingOutlined />,
        label: '账户设置',
      },
      {
        key: '/account/credits',
        icon: <CreditCardOutlined />,
        label: '积分明细',
      },
    ],
  },
];

function MainLayout() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, isAuthenticated, init, logout, refreshCredits } = useAuthStore();
  const [collapsed, setCollapsed] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const lastRefreshRef = useRef(0);

  useEffect(() => {
    init();
    const checkMobile = () => setIsMobile(window.innerWidth < 768);
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, [init]);

  useEffect(() => {
    if (isAuthenticated) {
      const now = Date.now();
      if (now - lastRefreshRef.current > 30000) {
        lastRefreshRef.current = now;
        refreshCredits();
      }
    }
  }, [location.pathname, isAuthenticated, refreshCredits]);

  if (!isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  const handleMenuClick = ({ key }: { key: string }) => {
    navigate(key);
    if (isMobile) setDrawerOpen(false);
  };

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  const getOpenKeys = () => {
    const path = location.pathname;
    if (path.startsWith('/workspace')) return ['workspace-group'];
    if (path.startsWith('/workflow')) return ['workflow-group'];
    if (path.startsWith('/account')) return ['account-group'];
    return [];
  };

  const userMenuItems = [
    {
      key: 'profile',
      icon: <UserOutlined />,
      label: '个人中心',
      onClick: () => navigate('/account'),
    },
    {
      key: 'credits',
      icon: <CreditCardOutlined />,
      label: '积分明细',
      onClick: () => navigate('/account/credits'),
    },
    ...(user?.role === 'admin'
      ? [
          {
            key: 'admin',
            icon: <CrownOutlined />,
            label: '管理后台',
            onClick: () => {
              const adminPort = window.location.port === '8680' ? '8681' : '3001';
              window.location.href = `${window.location.protocol}//${window.location.hostname}:${adminPort}`;
            },
          },
        ]
      : []),
    { type: 'divider' as const },
    {
      key: 'logout',
      icon: <LogoutOutlined />,
      label: '退出登录',
      danger: true,
      onClick: handleLogout,
    },
  ];

  const sidebarContent = (
    <Menu
      mode="inline"
      selectedKeys={[location.pathname]}
      defaultOpenKeys={getOpenKeys()}
      items={menuItems}
      onClick={handleMenuClick}
      theme="dark"
      style={{
        border: 'none',
        background: 'transparent',
        fontFamily: `'Inter', 'SF Pro Text', system-ui, -apple-system, BlinkMacSystemFont, 'Noto Sans SC', sans-serif`,
        fontSize: 13,
      }}
    />
  );

  return (
    <Layout style={{ minHeight: '100vh', background: '#f5f5f7' }}>
      <Header
        style={{
          background: '#000000',
          padding: isMobile ? '0 12px' : '0 20px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          position: 'sticky',
          top: 0,
          zIndex: 100,
          height: 40,
          borderBottom: 'none',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: isMobile ? 6 : 12 }}>
          {isMobile && (
            <Button
              type="text"
              icon={<MenuOutlined />}
              onClick={() => setDrawerOpen(true)}
              style={{ fontSize: 14, padding: '2px 6px', color: '#ffffff' }}
            />
          )}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              cursor: 'pointer',
            }}
            onClick={() => navigate('/workspace/image')}
          >
            <div
              style={{
                width: 20,
                height: 20,
                borderRadius: 4,
                background: '#0066cc',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#ffffff',
                fontWeight: 600,
                fontSize: 9,
                letterSpacing: '-0.1px',
              }}
            >
              AI
            </div>
            {!isMobile && (
              <span
                style={{
                  fontSize: 11,
                  fontWeight: 500,
                  color: '#ffffff',
                  whiteSpace: 'nowrap',
                  letterSpacing: '-0.1px',
                  fontFamily: `'Inter', 'SF Pro Text', system-ui, -apple-system, BlinkMacSystemFont, 'Noto Sans SC', sans-serif`,
                }}
              >
                AI 创作平台
              </span>
            )}
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: isMobile ? 6 : 12 }}>
          {isAuthenticated && user ? (
            <Dropdown menu={{ items: userMenuItems }} placement="bottomRight">
              <Space style={{ cursor: 'pointer' }}>
                <Tag
                  style={{
                    margin: 0,
                    fontSize: 10,
                    fontWeight: 500,
                    padding: '0 6px',
                    borderRadius: 9999,
                    background: 'rgba(210, 210, 215, 0.64)',
                    color: '#ffffff',
                    border: 'none',
                    letterSpacing: '-0.1px',
                  }}
                >
                  <CreditCardOutlined style={{ marginRight: 2 }} />
                  {user.credits}
                </Tag>
                <Avatar
                  size={isMobile ? 22 : 24}
                  src={user.avatar_url}
                  icon={!user.avatar_url && <UserOutlined />}
                  style={{
                    backgroundColor: 'rgba(210, 210, 215, 0.64)',
                    color: '#ffffff',
                  }}
                />
                {!isMobile && (
                  <span style={{ color: '#ffffff', fontWeight: 500, fontSize: 11, letterSpacing: '-0.1px' }}>
                    {user.username}
                  </span>
                )}
              </Space>
            </Dropdown>
          ) : (
            <Space size={isMobile ? 4 : 6}>
              <Button
                type="text"
                size="small"
                onClick={() => navigate('/')}
                style={{ color: '#ffffff', fontSize: 11, fontWeight: 500 }}
              >
                登录
              </Button>
              <button
                className="apple-btn-primary"
                style={{ padding: '4px 12px', fontSize: 11 }}
                onClick={() => navigate('/register')}
              >
                注册
              </button>
            </Space>
          )}
        </div>
      </Header>

      <Layout>
        {!isMobile && (
          <Sider
            width={200}
            collapsedWidth={52}
            collapsible
            collapsed={collapsed}
            onCollapse={setCollapsed}
            style={{
              background: '#272729',
              overflow: 'auto',
              height: 'calc(100vh - 40px)',
              position: 'sticky',
              top: 40,
              borderRight: 'none',
            }}
            theme="dark"
          >
            <div style={{ padding: '12px 6px' }}>{sidebarContent}</div>
          </Sider>
        )}

        {isMobile && (
          <Drawer
            title={null}
            placement="left"
            onClose={() => setDrawerOpen(false)}
            open={drawerOpen}
            styles={{
              body: { padding: 0 },
              header: { display: 'none' },
            }}
            width={240}
            style={{ background: '#272729' }}
          >
            <div style={{ padding: '12px 6px', background: '#272729', minHeight: '100%' }}>
              {sidebarContent}
            </div>
          </Drawer>
        )}

        <Content
          style={{
            background: '#f5f5f7',
            minHeight: isMobile ? 'calc(100vh - 40px)' : 'calc(100vh - 40px)',
            overflow: 'auto',
          }}
        >
          <Outlet />
        </Content>
      </Layout>
    </Layout>
  );
}

export default MainLayout;
