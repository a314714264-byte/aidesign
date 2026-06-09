import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { ConfigProvider, App as AntApp } from 'antd';
import zhCN from 'antd/locale/zh_CN';
import AdminApp from './App';
import { useAuthStore } from '../store/authStore';
import '../index.css';

const basename = import.meta.env.BASE_URL.replace(/\/$/, '');

useAuthStore.getState().init();

const appleTheme = {
  token: {
    colorPrimary: '#007AFF',
    borderRadius: 8,
    fontFamily: `-apple-system, BlinkMacSystemFont, 'Inter', 'Noto Sans SC', 'Segoe UI', Roboto, Helvetica, Arial, sans-serif`,
    fontSize: 14,
    colorBgContainer: '#FFFFFF',
    colorBgLayout: '#F5F5F7',
    colorBorder: 'rgba(0, 0, 0, 0.08)',
    colorBorderSecondary: 'rgba(0, 0, 0, 0.06)',
    colorText: '#1D1D1F',
    colorTextSecondary: '#86868B',
    colorTextTertiary: '#AEAEB2',
    colorLink: '#007AFF',
    colorLinkHover: '#0056CC',
  },
  components: {
    Button: {
      borderRadius: 8,
      controlHeight: 40,
      fontWeight: 500,
      primaryShadow: '0 2px 4px rgba(0, 122, 255, 0.2)',
    },
    Card: {
      borderRadiusLG: 16,
    },
    Input: {
      borderRadius: 8,
      controlHeight: 44,
    },
    Select: {
      borderRadius: 8,
      controlHeight: 44,
    },
    Tag: {
      borderRadiusSM: 20,
    },
    Menu: {
      itemBorderRadius: 8,
      subMenuItemBorderRadius: 8,
    },
    Modal: {
      borderRadiusLG: 20,
    },
    Table: {
      borderRadiusLG: 16,
    },
  },
};

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <ConfigProvider locale={zhCN} theme={appleTheme}>
      <BrowserRouter basename={basename || undefined}>
        <AntApp>
          <AdminApp />
        </AntApp>
      </BrowserRouter>
    </ConfigProvider>
  </React.StrictMode>,
);
