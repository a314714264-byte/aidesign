import { useState, useEffect, useRef } from 'react';
import { Card, Input, Button, Tag, Space, Typography, Descriptions, Spin, Modal, Alert, App } from 'antd';
import { CheckCircleOutlined, CloseCircleOutlined, SaveOutlined, ReloadOutlined, DownloadOutlined, UploadOutlined, ExclamationCircleOutlined } from '@ant-design/icons';
import { workflowAdminApi } from '@/api/workflowAdmin';
import { exportDatabase, importDatabase } from '@/api/admin';

const { Text } = Typography;

function SystemSettingsPage() {
  const { message } = App.useApp();
  const [comfyuiUrl, setComfyuiUrl] = useState('');
  const [comfyuiStatus, setComfyuiStatus] = useState<{ status: string; error?: string; data?: Record<string, unknown> } | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [checking, setChecking] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [importing, setImporting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    loadConfig();
    checkStatus();
  }, []);

  const loadConfig = async () => {
    try {
      const data = await workflowAdminApi.getConfig('comfyui_url');
      setComfyuiUrl(data.value || '');
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  };

  const checkStatus = async () => {
    setChecking(true);
    try {
      const data = await workflowAdminApi.getComfyUIStatus();
      setComfyuiStatus(data);
    } catch {
      setComfyuiStatus({ status: 'offline', error: '无法连接' });
    } finally {
      setChecking(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await workflowAdminApi.setConfig('comfyui_url', comfyuiUrl);
      message.success('配置保存成功，ComfyUI 地址已立即生效');
      checkStatus();
    } catch (err: unknown) {
      const errorMsg = (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail || '保存失败';
      message.error(errorMsg);
    } finally {
      setSaving(false);
    }
  };

  const handleExport = async () => {
    setExporting(true);
    try {
      const blob = await exportDatabase();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
      a.download = `ai_creative_backup_${timestamp}.db`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
      message.success('数据库导出成功');
    } catch (err: unknown) {
      const errorMsg = (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail || '导出失败';
      message.error(errorMsg);
    } finally {
      setExporting(false);
    }
  };

  const handleImport = async (file: File) => {
    Modal.confirm({
      title: '确认导入数据库',
      icon: <ExclamationCircleOutlined />,
      content: (
        <div>
          <Alert
            type="warning"
            showIcon
            message="危险操作"
            description="导入将覆盖当前所有数据，且不可恢复！建议先导出当前数据作为备份。"
            style={{ marginBottom: 12 }}
          />
          <Text>即将导入文件：<Text strong>{file.name}</Text></Text>
        </div>
      ),
      okText: '确认导入',
      okType: 'danger',
      cancelText: '取消',
      onOk: async () => {
        setImporting(true);
        try {
          const result = await importDatabase(file);
          message.success(result.message || '数据库导入成功');
        } catch (err: unknown) {
          const errorMsg = (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail || '导入失败';
          message.error(errorMsg);
        } finally {
          setImporting(false);
        }
      },
    });
  };

  if (loading) {
    return <div style={{ textAlign: 'center', padding: 100 }}><Spin size="large" /></div>;
  }

  const isOnline = comfyuiStatus?.status === 'online';
  const devices = (comfyuiStatus?.data as { devices?: Array<Record<string, unknown>> })?.devices || [];
  const systemInfo = (comfyuiStatus?.data as { system?: Record<string, unknown> })?.system || {};

  return (
    <div>
      <h2 style={{ fontSize: 20, fontWeight: 600, marginBottom: 16 }}>系统设置</h2>

      <Card title="数据库备份与恢复" style={{ borderRadius: 8, marginBottom: 16 }}>
        <Space direction="vertical" style={{ width: '100%' }} size={16}>
          <Alert
            type="info"
            showIcon
            message="定期备份数据库可以防止数据丢失。重新部署前建议先导出备份。"
          />
          <Space size="middle">
            <Button
              type="primary"
              icon={<DownloadOutlined />}
              onClick={handleExport}
              loading={exporting}
            >
              导出数据库
            </Button>
            <Button
              icon={<UploadOutlined />}
              onClick={() => fileInputRef.current?.click()}
              loading={importing}
              danger
            >
              导入数据库
            </Button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".db"
              style={{ display: 'none' }}
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) {
                  handleImport(file);
                  e.target.value = '';
                }
              }}
            />
          </Space>
          <Text type="secondary" style={{ fontSize: 12 }}>
            导出会下载完整的 .db 备份文件（不含审计日志），导入会覆盖当前所有数据
          </Text>
        </Space>
      </Card>

      <Card title="ComfyUI 服务配置" style={{ borderRadius: 8, marginBottom: 16 }}>
        <Space direction="vertical" style={{ width: '100%' }} size={16}>
          <div>
            <Text strong style={{ display: 'block', marginBottom: 8 }}>ComfyUI 服务地址</Text>
            <Space.Compact style={{ width: '100%' }}>
              <Input
                value={comfyuiUrl}
                onChange={(e) => setComfyuiUrl(e.target.value)}
                placeholder="http://127.0.0.1:8188"
                style={{ flex: 1 }}
              />
              <Button type="primary" icon={<SaveOutlined />} onClick={handleSave} loading={saving}>
                保存
              </Button>
            </Space.Compact>
            <Text type="secondary" style={{ fontSize: 12, marginTop: 4, display: 'block' }}>
              修改后立即生效，无需重启服务
            </Text>
          </div>

          <div>
            <Space>
              <Text strong>连接状态：</Text>
              {checking ? (
                <Spin size="small" />
              ) : isOnline ? (
                <Tag icon={<CheckCircleOutlined />} color="success">已连接</Tag>
              ) : (
                <Tag icon={<CloseCircleOutlined />} color="error">未连接</Tag>
              )}
              <Button size="small" icon={<ReloadOutlined />} onClick={checkStatus} loading={checking}>
                重新检测
              </Button>
            </Space>
          </div>
        </Space>
      </Card>

      {isOnline && (
        <Card title="ComfyUI 系统信息" style={{ borderRadius: 8 }}>
          <Descriptions column={2} size="small">
            <Descriptions.Item label="系统">{String(systemInfo.os || '-')}</Descriptions.Item>
            <Descriptions.Item label="Python">{String(systemInfo.python_version || '-')}</Descriptions.Item>
            {devices.map((device, idx) => (
              <Descriptions.Item key={idx} label={`GPU ${idx + 1}`} span={2}>
                <Space>
                  <Text>{String(device.name || device.type || '-')}</Text>
                  {device.vram_total ? <Tag>显存: {(Number(device.vram_total) / 1024 / 1024 / 1024).toFixed(1)}GB</Tag> : null}
                  {device.vram_free ? <Tag color="success">可用: {(Number(device.vram_free) / 1024 / 1024 / 1024).toFixed(1)}GB</Tag> : null}
                </Space>
              </Descriptions.Item>
            ))}
          </Descriptions>
        </Card>
      )}

      {!isOnline && comfyuiStatus?.error && (
        <Card style={{ borderRadius: 8, borderColor: '#ff4d4f' }}>
          <Space>
            <CloseCircleOutlined style={{ color: '#ff4d4f', fontSize: 16 }} />
            <Text type="danger">连接失败: {comfyuiStatus.error}</Text>
          </Space>
        </Card>
      )}
    </div>
  );
}

export default SystemSettingsPage;
