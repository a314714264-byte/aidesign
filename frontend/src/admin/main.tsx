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

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <ConfigProvider
      locale={zhCN}
      theme={{
        token: {
          colorPrimary: '#0066cc',
          borderRadius: 11,
          fontFamily: `'Inter', 'SF Pro Text', system-ui, -apple-system, BlinkMacSystemFont, 'Noto Sans SC', sans-serif`,
          fontSize: 17,
          colorBgContainer: '#ffffff',
          colorBgLayout: '#f5f5f7',
          colorBorder: '#e0e0e0',
          colorBorderSecondary: '#f0f0f0',
          colorText: '#1d1d1f',
          colorTextSecondary: '#7a7a7a',
          colorTextTertiary: '#333333',
        },
        components: {
          Button: {
            borderRadius: 9999,
            controlHeight: 44,
            fontWeight: 400,
          },
          Card: {
            borderRadiusLG: 18,
          },
          Input: {
            borderRadius: 11,
            controlHeight: 44,
          },
          Select: {
            borderRadius: 11,
            controlHeight: 44,
          },
          Tag: {
            borderRadiusSM: 9999,
          },
          Menu: {
            itemBorderRadius: 11,
            subMenuItemBorderRadius: 11,
          },
        },
      }}
    >
      <BrowserRouter basename={basename || undefined}>
        <AntApp>
          <AdminApp />
        </AntApp>
      </BrowserRouter>
    </ConfigProvider>
  </React.StrictMode>,
);
