import { useState, useEffect } from 'react';
import { Outlet, useNavigate, useLocation } from 'react-router-dom';
import { Drawer, Tooltip } from 'antd';
import {
  DashboardOutlined,
  PictureOutlined,
  CameraOutlined,
  CloudServerOutlined,
  KeyOutlined,
  PartitionOutlined,
  SafetyCertificateOutlined,
  CreditCardOutlined,
  GiftOutlined,
  BulbOutlined,
  SettingOutlined,
  MenuOutlined,
  TeamOutlined,
} from '@ant-design/icons';
import type { ReactNode } from 'react';

const fontFamily = `-apple-system, BlinkMacSystemFont, 'Inter', 'Noto Sans SC', sans-serif`;

const menuItems: { key: string; icon: ReactNode; label: string }[] = [
  { key: '/', icon: <DashboardOutlined />, label: '仪表盘' },
  { key: '/users', icon: <TeamOutlined />, label: '用户管理' },
  { key: '/generations', icon: <PictureOutlined />, label: '生成任务' },
  { key: '/gallery', icon: <CameraOutlined />, label: '画廊管理' },
  { key: '/models', icon: <CloudServerOutlined />, label: '模型管理' },
  { key: '/api-keys', icon: <KeyOutlined />, label: 'API Key' },
  { key: '/workflows', icon: <PartitionOutlined />, label: '工作流' },
  { key: '/permissions', icon: <SafetyCertificateOutlined />, label: '权限' },
  { key: '/credits', icon: <CreditCardOutlined />, label: '积分' },
  { key: '/invite-codes', icon: <GiftOutlined />, label: '邀请码' },
  { key: '/prompt-suggestions', icon: <BulbOutlined />, label: '提示词' },
  { key: '/settings', icon: <SettingOutlined />, label: '系统设置' },
];

function AdminLayout() {
  const navigate = useNavigate();
  const location = useLocation();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const checkMobile = () => setIsMobile(window.innerWidth < 768);
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  const handleMenuClick = (key: string) => {
    navigate(key);
    if (isMobile) setDrawerOpen(false);
  };

  const getSelectedKey = () => {
    const path = location.pathname;
    const match = menuItems.find(
      (item) => path === item.key || (item.key !== '/' && path.startsWith(item.key))
    );
    return match ? match.key : '/';
  };

  const navigateToUserSite = () => {
    const userPort = window.location.port === '3001' ? '3000' : window.location.port === '8087' ? '8086' : '3000';
    window.location.href = `${window.location.protocol}//${window.location.hostname}:${userPort}`;
  };

  const selectedKey = getSelectedKey();

  /* ───── Sidebar icon button (desktop) ───── */
  const iconBtn = (item: (typeof menuItems)[number], idx: number) => {
    const active = selectedKey === item.key;
    return (
      <Tooltip title={item.label} placement="right" key={item.key}>
        <div
          onClick={() => handleMenuClick(item.key)}
          style={{
            width: 44,
            height: 44,
            borderRadius: 12,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
            color: active ? '#fff' : '#86868B',
            background: active ? '#007AFF' : 'transparent',
            fontSize: 20,
            transition: 'all 0.2s ease',
            marginTop: idx === 0 ? 0 : 4,
            marginBottom: 4,
          }}
          onMouseEnter={(e) => {
            if (!active) {
              e.currentTarget.style.background = 'rgba(0,122,255,0.08)';
              e.currentTarget.style.color = '#007AFF';
            }
          }}
          onMouseLeave={(e) => {
            if (!active) {
              e.currentTarget.style.background = 'transparent';
              e.currentTarget.style.color = '#86868B';
            }
          }}
        >
          {item.icon}
        </div>
      </Tooltip>
    );
  };

  /* ───── Drawer menu item (mobile) ───── */
  const drawerItem = (item: (typeof menuItems)[number]) => {
    const active = selectedKey === item.key;
    return (
      <div
        key={item.key}
        onClick={() => handleMenuClick(item.key)}
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 12,
          padding: '10px 16px',
          borderRadius: 10,
          cursor: 'pointer',
          color: active ? '#007AFF' : '#1D1D1F',
          background: active ? 'rgba(0,122,255,0.08)' : 'transparent',
          fontWeight: active ? 600 : 400,
          fontSize: 15,
          transition: 'all 0.15s ease',
          fontFamily,
        }}
      >
        <span style={{ fontSize: 18, display: 'flex', alignItems: 'center' }}>{item.icon}</span>
        {item.label}
      </div>
    );
  };

  /* ───── Bottom tab (mobile) ───── */
  const bottomTab = (key: string) => {
    const item = menuItems.find((m) => m.key === key);
    if (!item) return null;
    const active = selectedKey === item.key;
    return (
      <div
        key={item.key}
        onClick={() => handleMenuClick(item.key)}
        style={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 2,
          cursor: 'pointer',
          color: active ? '#007AFF' : '#86868B',
          transition: 'color 0.15s ease',
        }}
      >
        <span style={{ fontSize: 20 }}>{item.icon}</span>
        <span style={{ fontSize: 10, fontFamily, fontWeight: active ? 600 : 400 }}>{item.label}</span>
      </div>
    );
  };

  /* ───── Logo ───── */
  const logo = (size: number, fontSize: number) => (
    <div
      style={{
        width: size,
        height: size,
        borderRadius: 10,
        background: 'linear-gradient(135deg, #007AFF, #5856D6)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        color: '#fff',
        fontWeight: 700,
        fontSize,
        flexShrink: 0,
        fontFamily,
      }}
    >
      A
    </div>
  );

  /* ───── "返回用户端" button ───── */
  const userSiteBtn = (compact = false) => (
    <button
      onClick={navigateToUserSite}
      style={{
        border: 'none',
        background: 'rgba(0,122,255,0.08)',
        color: '#007AFF',
        fontSize: compact ? 12 : 13,
        padding: compact ? '4px 10px' : '6px 14px',
        borderRadius: 8,
        cursor: 'pointer',
        fontWeight: 500,
        fontFamily,
        transition: 'background 0.15s ease',
        whiteSpace: 'nowrap',
      }}
      onMouseEnter={(e) => {
        e.currentTarget.style.background = 'rgba(0,122,255,0.14)';
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.background = 'rgba(0,122,255,0.08)';
      }}
    >
      返回用户端
    </button>
  );

  /* ───── Frosted header shared styles ───── */
  const frostedHeader = (height: number): React.CSSProperties => ({
    position: 'fixed',
    top: 0,
    left: 0,
    right: 0,
    height,
    zIndex: 100,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '0 16px',
    background: 'rgba(255,255,255,0.72)',
    backdropFilter: 'blur(20px)',
    WebkitBackdropFilter: 'blur(20px)',
    borderBottom: '1px solid rgba(0,0,0,0.08)',
    fontFamily,
  });

  return (
    <div style={{ minHeight: '100vh', background: '#F5F5F7', fontFamily }}>
      {isMobile ? (
        /* ═══════════════════ MOBILE LAYOUT ═══════════════════ */
        <>
          {/* Top header */}
          <div style={frostedHeader(44)}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <div
                onClick={() => setDrawerOpen(true)}
                style={{
                  width: 32,
                  height: 32,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                  color: '#1D1D1F',
                  fontSize: 18,
                  borderRadius: 8,
                  transition: 'background 0.15s ease',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.background = 'rgba(0,0,0,0.04)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.background = 'transparent';
                }}
              >
                <MenuOutlined />
              </div>
              {logo(24, 13)}
              <span style={{ fontSize: 15, fontWeight: 600, color: '#1D1D1F' }}>管理后台</span>
            </div>
            {userSiteBtn(true)}
          </div>

          {/* Drawer */}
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
          >
            <div
              style={{
                padding: '16px 8px',
                minHeight: '100%',
                display: 'flex',
                flexDirection: 'column',
                gap: 2,
              }}
            >
              <div style={{ padding: '0 16px 12px', display: 'flex', alignItems: 'center', gap: 10 }}>
                {logo(32, 16)}
                <span style={{ fontSize: 17, fontWeight: 600, color: '#1D1D1F' }}>管理后台</span>
              </div>
              <div style={{ height: 1, background: 'rgba(0,0,0,0.06)', margin: '0 16px 8px' }} />
              {menuItems.map(drawerItem)}
            </div>
          </Drawer>

          {/* Content */}
          <div style={{ padding: 12, marginTop: 44, minHeight: 'calc(100vh - 44px)' }}>
            <Outlet />
          </div>
        </>
      ) : (
        /* ═══════════════════ DESKTOP LAYOUT ═══════════════════ */
        <>
          {/* Left icon sidebar */}
          <div
            style={{
              position: 'fixed',
              left: 0,
              top: 0,
              bottom: 0,
              width: 60,
              background: 'rgba(255,255,255,0.72)',
              backdropFilter: 'blur(20px)',
              WebkitBackdropFilter: 'blur(20px)',
              borderRight: '1px solid rgba(0,0,0,0.08)',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              zIndex: 10,
              paddingTop: 12,
              fontFamily,
            }}
          >
            {/* Logo */}
            {logo(36, 18)}

            {/* Scrollable icons */}
            <div
              style={{
                flex: 1,
                overflowY: 'auto',
                overflowX: 'hidden',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                padding: '12px 0',
                width: '100%',
                /* Hide scrollbar */
                scrollbarWidth: 'none',
              }}
            >
              {menuItems.map((item, idx) => iconBtn(item, idx))}
            </div>
          </div>

          {/* Top header bar */}
          <div style={{ ...frostedHeader(52), left: 60 }}>
            <span style={{ fontSize: 16, fontWeight: 600, color: '#1D1D1F' }}>管理后台</span>
            {userSiteBtn()}
          </div>

          {/* Content area */}
          <div
            style={{
              marginLeft: 60,
              marginTop: 52,
              minHeight: 'calc(100vh - 52px)',
              background: '#F5F5F7',
            }}
          >
            <div style={{ padding: 24 }}>
              <Outlet />
            </div>
          </div>
        </>
      )}
    </div>
  );
}

export default AdminLayout;
