import { useState, useEffect } from 'react';
import { Outlet, useNavigate, useLocation } from 'react-router-dom';
import { Layout, Menu, Typography, Button, Drawer } from 'antd';
import {
  DashboardOutlined,
  UserOutlined,
  AppstoreOutlined,
  KeyOutlined,
  CreditCardOutlined,
  GiftOutlined,
  BulbOutlined,
  MenuOutlined,
  ArrowLeftOutlined,
  ThunderboltOutlined,
  PartitionOutlined,
  TeamOutlined,
  SettingOutlined,
} from '@ant-design/icons';

const { Sider, Content, Header } = Layout;

const menuItems = [
  {
    key: '/',
    icon: <DashboardOutlined />,
    label: '仪表盘',
  },
  {
    key: '/users',
    icon: <UserOutlined />,
    label: '用户管理',
  },
  {
    key: '/generations',
    icon: <ThunderboltOutlined />,
    label: '生成任务',
  },
  {
    key: '/models',
    icon: <AppstoreOutlined />,
    label: '模型管理',
  },
  {
    key: '/api-keys',
    icon: <KeyOutlined />,
    label: 'API Key 管理',
  },
  {
    key: '/workflows',
    icon: <PartitionOutlined />,
    label: '工作流管理',
  },
  {
    key: '/permissions',
    icon: <TeamOutlined />,
    label: '权限分配',
  },
  {
    key: '/credits',
    icon: <CreditCardOutlined />,
    label: '积分管理',
  },
  {
    key: '/invite-codes',
    icon: <GiftOutlined />,
    label: '邀请码管理',
  },
  {
    key: '/prompt-suggestions',
    icon: <BulbOutlined />,
    label: '提示词推荐',
  },
  {
    key: '/settings',
    icon: <SettingOutlined />,
    label: '系统设置',
  },
];

function AdminLayout() {
  const navigate = useNavigate();
  const location = useLocation();
  const [collapsed, setCollapsed] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const checkMobile = () => setIsMobile(window.innerWidth < 768);
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  const handleMenuClick = ({ key }: { key: string }) => {
    navigate(key);
    if (isMobile) setDrawerOpen(false);
  };

  const getSelectedKey = () => {
    const path = location.pathname;
    const match = menuItems.find(
      (item) => path === item.key || (item.key !== '/' && path.startsWith(item.key))
    );
    return match ? [match.key] : ['/'];
  };

  const sidebarContent = (
    <Menu
      mode="inline"
      selectedKeys={getSelectedKey()}
      items={menuItems}
      onClick={handleMenuClick}
      theme="dark"
      style={{
        border: 'none',
        background: 'transparent',
        fontFamily: `'Inter', 'SF Pro Text', system-ui, -apple-system, BlinkMacSystemFont, 'Noto Sans SC', sans-serif`,
      }}
    />
  );

  return (
    <Layout style={{ minHeight: '100vh', background: '#f5f5f7' }}>
      {isMobile ? (
        <>
          <Header
            style={{
              background: '#000000',
              padding: '0 12px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              position: 'sticky',
              top: 0,
              zIndex: 100,
              height: 44,
              borderBottom: 'none',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Button
                type="text"
                icon={<MenuOutlined />}
                onClick={() => setDrawerOpen(true)}
                style={{ fontSize: 16, padding: '4px 8px', color: '#ffffff' }}
              />
              <div
                style={{
                  width: 24,
                  height: 24,
                  borderRadius: 6,
                  background: '#0066cc',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#ffffff',
                  fontWeight: 600,
                  fontSize: 11,
                }}
              >
                A
              </div>
              <span style={{ fontSize: 12, fontWeight: 400, color: '#ffffff', letterSpacing: '-0.12px' }}>管理后台</span>
            </div>
            <button
              className="apple-btn-dark-utility"
              style={{ fontSize: 11, padding: '4px 10px' }}
              onClick={() => {
                const userPort = window.location.port === '3001' ? '3000' : window.location.port === '8087' ? '8086' : '3000';
                window.location.href = `${window.location.protocol}//${window.location.hostname}:${userPort}`;
              }}
            >
              用户端
            </button>
          </Header>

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
            style={{ background: '#272729' }}
          >
            <div style={{ padding: '16px 8px', background: '#272729', minHeight: '100%' }}>
              {sidebarContent}
            </div>
          </Drawer>

          <Content style={{ padding: 12, minHeight: 'calc(100vh - 44px)' }}>
            <Outlet />
          </Content>
        </>
      ) : (
        <>
          <Sider
            width={220}
            collapsedWidth={60}
            collapsible
            collapsed={collapsed}
            onCollapse={setCollapsed}
            style={{
              background: '#272729',
              overflow: 'auto',
              height: '100vh',
              position: 'fixed',
              left: 0,
              top: 0,
              zIndex: 10,
              borderRight: 'none',
            }}
            theme="dark"
          >
            <div
              style={{
                padding: '16px',
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                borderBottom: '1px solid rgba(255,255,255,0.08)',
              }}
            >
              <div
                style={{
                  width: 28,
                  height: 28,
                  borderRadius: 6,
                  background: '#0066cc',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#ffffff',
                  fontWeight: 600,
                  fontSize: 12,
                  flexShrink: 0,
                }}
              >
                A
              </div>
              {!collapsed && (
                <span style={{
                  fontSize: 14,
                  fontWeight: 600,
                  color: '#ffffff',
                  whiteSpace: 'nowrap',
                  letterSpacing: '-0.224px',
                  fontFamily: `'Inter', 'SF Pro Text', system-ui, -apple-system, BlinkMacSystemFont, 'Noto Sans SC', sans-serif`,
                }}>
                  管理后台
                </span>
              )}
            </div>
            <div style={{ padding: '8px' }}>{sidebarContent}</div>
          </Sider>

          <Layout
            style={{
              marginLeft: collapsed ? 60 : 220,
              transition: 'margin-left 0.2s',
              background: '#f5f5f7',
            }}
          >
            <Content style={{ padding: 24, minHeight: '100vh' }}>
              <Outlet />
            </Content>
          </Layout>
        </>
      )}
    </Layout>
  );
}

export default AdminLayout;
