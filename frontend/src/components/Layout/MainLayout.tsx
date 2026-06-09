import { useState, useEffect, useRef } from 'react';
import { Outlet, useNavigate, useLocation, Navigate } from 'react-router-dom';
import { Layout, Avatar, Dropdown, Tag, Space, Drawer, Tooltip } from 'antd';
import {
  PictureOutlined,
  VideoCameraOutlined,
  AppstoreOutlined,
  UserOutlined,
  CreditCardOutlined,
  LogoutOutlined,
  SettingOutlined,
  CrownOutlined,
  PartitionOutlined,
  ClockCircleOutlined,
  StarOutlined,
  MenuOutlined,
  HomeOutlined,
} from '@ant-design/icons';
import { useAuthStore } from '@/store/authStore';

const { Content } = Layout;

interface NavItem {
  key: string;
  icon: React.ReactNode;
  label: string;
}

const navItems: NavItem[] = [
  { key: '/workspace/gallery-showcase', icon: <StarOutlined />, label: '作品展示' },
  { key: '/workspace/image', icon: <PictureOutlined />, label: '图片生成' },
  { key: '/workspace/video', icon: <VideoCameraOutlined />, label: '视频生成' },
  { key: '/workspace/gallery', icon: <AppstoreOutlined />, label: '我的作品' },
  { key: '/workflow/apps', icon: <PartitionOutlined />, label: '我的应用' },
  { key: '/workflow/history', icon: <ClockCircleOutlined />, label: '运行历史' },
  { key: '/account', icon: <SettingOutlined />, label: '账户设置' },
  { key: '/account/credits', icon: <CreditCardOutlined />, label: '积分明细' },
];

function MainLayout() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, isAuthenticated, init, logout, refreshCredits } = useAuthStore();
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

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  const isActive = (key: string) => {
    if (key === '/workspace/gallery-showcase') return location.pathname === key;
    return location.pathname.startsWith(key);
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

  // Desktop: Icon sidebar + header + content
  if (!isMobile) {
    return (
      <Layout style={{ minHeight: '100vh', background: '#F5F5F7' }}>
        {/* Header */}
        <header
          style={{
            position: 'fixed',
            top: 0,
            left: 60,
            right: 0,
            height: 52,
            background: 'rgba(255, 255, 255, 0.72)',
            backdropFilter: 'blur(20px)',
            WebkitBackdropFilter: 'blur(20px)',
            borderBottom: '1px solid rgba(0, 0, 0, 0.08)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '0 24px',
            zIndex: 100,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <span style={{ fontSize: 15, fontWeight: 600, color: '#1D1D1F', letterSpacing: '-0.3px' }}>
              AI 创作平台
            </span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
            <Tag
              style={{
                margin: 0,
                fontSize: 12,
                fontWeight: 600,
                padding: '2px 10px',
                borderRadius: 20,
                background: 'rgba(0, 122, 255, 0.08)',
                color: '#007AFF',
                border: 'none',
              }}
            >
              <CreditCardOutlined style={{ marginRight: 4 }} />
              {user?.credits ?? 0} 积分
            </Tag>
            <Dropdown menu={{ items: userMenuItems }} placement="bottomRight">
              <Space style={{ cursor: 'pointer' }}>
                <Avatar
                  size={32}
                  src={user?.avatar_url}
                  icon={!user?.avatar_url && <UserOutlined />}
                  style={{
                    backgroundColor: '#007AFF',
                    color: '#fff',
                    fontSize: 14,
                  }}
                />
                <span style={{ fontSize: 13, fontWeight: 500, color: '#1D1D1F' }}>
                  {user?.username}
                </span>
              </Space>
            </Dropdown>
          </div>
        </header>

        {/* Icon Sidebar */}
        <nav
          style={{
            position: 'fixed',
            left: 0,
            top: 0,
            bottom: 0,
            width: 60,
            background: 'rgba(255, 255, 255, 0.72)',
            backdropFilter: 'blur(20px)',
            WebkitBackdropFilter: 'blur(20px)',
            borderRight: '1px solid rgba(0, 0, 0, 0.08)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            paddingTop: 8,
            paddingBottom: 16,
            zIndex: 200,
          }}
        >
          {/* Logo */}
          <div
            onClick={() => navigate('/workspace/image')}
            style={{
              width: 36,
              height: 36,
              borderRadius: 10,
              background: 'linear-gradient(135deg, #007AFF, #5856D6)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#fff',
              fontWeight: 700,
              fontSize: 13,
              cursor: 'pointer',
              marginBottom: 16,
              boxShadow: '0 2px 8px rgba(0, 122, 255, 0.3)',
            }}
          >
            AI
          </div>

          {/* Nav Icons */}
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 4, width: '100%', padding: '0 8px' }}>
            {navItems.slice(0, 4).map((item) => (
              <Tooltip key={item.key} title={item.label} placement="right">
                <div
                  onClick={() => navigate(item.key)}
                  style={{
                    width: 44,
                    height: 44,
                    borderRadius: 12,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'pointer',
                    transition: 'all 0.2s ease',
                    background: isActive(item.key) ? '#007AFF' : 'transparent',
                    color: isActive(item.key) ? '#fff' : '#86868B',
                    fontSize: 18,
                  }}
                  onMouseEnter={(e) => {
                    if (!isActive(item.key)) {
                      e.currentTarget.style.background = 'rgba(0, 122, 255, 0.08)';
                      e.currentTarget.style.color = '#007AFF';
                    }
                  }}
                  onMouseLeave={(e) => {
                    if (!isActive(item.key)) {
                      e.currentTarget.style.background = 'transparent';
                      e.currentTarget.style.color = '#86868B';
                    }
                  }}
                >
                  {item.icon}
                </div>
              </Tooltip>
            ))}

            {/* Divider */}
            <div style={{ height: 1, background: 'rgba(0, 0, 0, 0.06)', margin: '8px 4px' }} />

            {navItems.slice(4, 6).map((item) => (
              <Tooltip key={item.key} title={item.label} placement="right">
                <div
                  onClick={() => navigate(item.key)}
                  style={{
                    width: 44,
                    height: 44,
                    borderRadius: 12,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'pointer',
                    transition: 'all 0.2s ease',
                    background: isActive(item.key) ? '#007AFF' : 'transparent',
                    color: isActive(item.key) ? '#fff' : '#86868B',
                    fontSize: 18,
                  }}
                  onMouseEnter={(e) => {
                    if (!isActive(item.key)) {
                      e.currentTarget.style.background = 'rgba(0, 122, 255, 0.08)';
                      e.currentTarget.style.color = '#007AFF';
                    }
                  }}
                  onMouseLeave={(e) => {
                    if (!isActive(item.key)) {
                      e.currentTarget.style.background = 'transparent';
                      e.currentTarget.style.color = '#86868B';
                    }
                  }}
                >
                  {item.icon}
                </div>
              </Tooltip>
            ))}
          </div>

          {/* Bottom icons */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4, width: '100%', padding: '0 8px' }}>
            <div style={{ height: 1, background: 'rgba(0, 0, 0, 0.06)', margin: '4px' }} />
            {navItems.slice(6).map((item) => (
              <Tooltip key={item.key} title={item.label} placement="right">
                <div
                  onClick={() => navigate(item.key)}
                  style={{
                    width: 44,
                    height: 44,
                    borderRadius: 12,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'pointer',
                    transition: 'all 0.2s ease',
                    background: isActive(item.key) ? '#007AFF' : 'transparent',
                    color: isActive(item.key) ? '#fff' : '#86868B',
                    fontSize: 18,
                  }}
                  onMouseEnter={(e) => {
                    if (!isActive(item.key)) {
                      e.currentTarget.style.background = 'rgba(0, 122, 255, 0.08)';
                      e.currentTarget.style.color = '#007AFF';
                    }
                  }}
                  onMouseLeave={(e) => {
                    if (!isActive(item.key)) {
                      e.currentTarget.style.background = 'transparent';
                      e.currentTarget.style.color = '#86868B';
                    }
                  }}
                >
                  {item.icon}
                </div>
              </Tooltip>
            ))}
          </div>
        </nav>

        {/* Content */}
        <Content
          style={{
            marginLeft: 60,
            marginTop: 52,
            minHeight: 'calc(100vh - 52px)',
            background: '#F5F5F7',
            overflow: 'auto',
          }}
        >
          <Outlet />
        </Content>
      </Layout>
    );
  }

  // Mobile: Header + Drawer + Bottom Tab Bar
  return (
    <Layout style={{ minHeight: '100vh', background: '#F5F5F7' }}>
      {/* Mobile Header */}
      <header
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          height: 44,
          background: 'rgba(255, 255, 255, 0.72)',
          backdropFilter: 'blur(20px)',
          WebkitBackdropFilter: 'blur(20px)',
          borderBottom: '1px solid rgba(0, 0, 0, 0.08)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '0 12px',
          zIndex: 100,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <div
            onClick={() => setDrawerOpen(true)}
            style={{ cursor: 'pointer', padding: 4 }}
          >
            <MenuOutlined style={{ fontSize: 18, color: '#1D1D1F' }} />
          </div>
          <div
            style={{
              width: 24,
              height: 24,
              borderRadius: 6,
              background: 'linear-gradient(135deg, #007AFF, #5856D6)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#fff',
              fontWeight: 700,
              fontSize: 10,
            }}
          >
            AI
          </div>
          <span style={{ fontSize: 13, fontWeight: 600, color: '#1D1D1F' }}>AI 创作平台</span>
        </div>
        <Dropdown menu={{ items: userMenuItems }} placement="bottomRight">
          <Avatar
            size={28}
            src={user?.avatar_url}
            icon={!user?.avatar_url && <UserOutlined />}
            style={{ backgroundColor: '#007AFF', color: '#fff' }}
          />
        </Dropdown>
      </header>

      {/* Mobile Drawer */}
      <Drawer
        title={null}
        placement="left"
        onClose={() => setDrawerOpen(false)}
        open={drawerOpen}
        styles={{
          body: { padding: 0 },
          header: { display: 'none' },
        }}
        width={260}
        style={{ background: '#FFFFFF' }}
      >
        <div style={{ padding: '16px 12px' }}>
          {/* User info in drawer */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 20, padding: '8px 4px' }}>
            <Avatar
              size={40}
              src={user?.avatar_url}
              icon={!user?.avatar_url && <UserOutlined />}
              style={{ backgroundColor: '#007AFF', color: '#fff' }}
            />
            <div>
              <div style={{ fontWeight: 600, fontSize: 15, color: '#1D1D1F' }}>{user?.username}</div>
              <Tag
                style={{
                  margin: 0,
                  fontSize: 11,
                  padding: '0 8px',
                  borderRadius: 20,
                  background: 'rgba(0, 122, 255, 0.08)',
                  color: '#007AFF',
                  border: 'none',
                }}
              >
                {user?.credits} 积分
              </Tag>
            </div>
          </div>

          <div style={{ height: 1, background: 'rgba(0,0,0,0.06)', margin: '0 4px 12px' }} />

          {navItems.map((item) => (
            <div
              key={item.key}
              onClick={() => {
                navigate(item.key);
                setDrawerOpen(false);
              }}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 12,
                padding: '10px 12px',
                borderRadius: 10,
                cursor: 'pointer',
                transition: 'all 0.2s ease',
                background: isActive(item.key) ? 'rgba(0, 122, 255, 0.08)' : 'transparent',
                color: isActive(item.key) ? '#007AFF' : '#1D1D1F',
                fontWeight: isActive(item.key) ? 600 : 400,
                fontSize: 14,
                marginBottom: 2,
              }}
            >
              <span style={{ fontSize: 16 }}>{item.icon}</span>
              {item.label}
            </div>
          ))}
        </div>
      </Drawer>

      {/* Mobile Content */}
      <Content
        style={{
          marginTop: 44,
          minHeight: 'calc(100vh - 44px)',
          background: '#F5F5F7',
          overflow: 'auto',
        }}
      >
        <Outlet />
      </Content>
    </Layout>
  );
}

export default MainLayout;
