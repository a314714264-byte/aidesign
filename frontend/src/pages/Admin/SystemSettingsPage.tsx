import { useState, useEffect, useRef } from 'react';
import { Card, Input, InputNumber, Button, Tag, Space, Typography, Descriptions, Spin, Modal, Alert, App } from 'antd';
import { CheckCircleOutlined, CloseCircleOutlined, SaveOutlined, ReloadOutlined, DownloadOutlined, UploadOutlined, ExclamationCircleOutlined, EyeInvisibleOutlined, EyeOutlined } from '@ant-design/icons';
import { workflowAdminApi } from '@/api/workflowAdmin';
import { exportDatabase, importDatabase } from '@/api/admin';

const { Text } = Typography;

const appleCardStyle: React.CSSProperties = {
  background: '#fff',
  borderRadius: 16,
  boxShadow: '0 2px 8px rgba(0,0,0,0.04), 0 4px 16px rgba(0,0,0,0.06)',
  border: 'none',
  marginBottom: 20,
};

const appleInputStyle: React.CSSProperties = {
  borderRadius: 8,
};

const appleButtonPrimary: React.CSSProperties = {
  background: '#007AFF',
  borderColor: '#007AFF',
  borderRadius: 8,
  fontWeight: 500,
  boxShadow: '0 1px 3px rgba(0,122,255,0.3)',
};

function SystemSettingsPage() {
  const { message } = App.useApp();
  const [comfyuiUrl, setComfyuiUrl] = useState('');
  const [comfyuiStatus, setComfyuiStatus] = useState<{ status: string; error?: string; data?: Record<string, unknown> } | null>(null);
  const [aiApiBaseUrl, setAiApiBaseUrl] = useState('');
  const [aiApiKey, setAiApiKey] = useState('');
  const [aiApiKeyMasked, setAiApiKeyMasked] = useState('');
  const [showApiKey, setShowApiKey] = useState(false);
  const [aiApiBaseUrlBackup, setAiApiBaseUrlBackup] = useState('');
  const [aiApiKeyBackup, setAiApiKeyBackup] = useState('');
  const [aiApiKeyBackupMasked, setAiApiKeyBackupMasked] = useState('');
  const [showApiKeyBackup, setShowApiKeyBackup] = useState(false);
  const [welcomeCredits, setWelcomeCredits] = useState<number>(1000);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savingNewApi, setSavingNewApi] = useState(false);
  const [savingCredits, setSavingCredits] = useState(false);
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
      const [comfyuiData, urlData, keyData, creditsData, backupUrlData, backupKeyData] = await Promise.all([
        workflowAdminApi.getConfig('comfyui_url'),
        workflowAdminApi.getConfig('ai_api_base_url'),
        workflowAdminApi.getConfig('ai_api_key'),
        workflowAdminApi.getConfig('welcome_credits'),
        workflowAdminApi.getConfig('ai_api_base_url_backup'),
        workflowAdminApi.getConfig('ai_api_key_backup'),
      ]);
      setComfyuiUrl(comfyuiData.value || '');
      setAiApiBaseUrl(urlData.value || '');
      if (keyData.value) {
        setAiApiKeyMasked(keyData.value);
        setAiApiKey('');
      } else {
        setAiApiKeyMasked('');
        setAiApiKey('');
      }
      setAiApiBaseUrlBackup(backupUrlData.value || '');
      if (backupKeyData.value) {
        setAiApiKeyBackupMasked(backupKeyData.value);
        setAiApiKeyBackup('');
      } else {
        setAiApiKeyBackupMasked('');
        setAiApiKeyBackup('');
      }
      setWelcomeCredits(creditsData.value ? parseInt(creditsData.value, 10) : 1000);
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

  const handleSaveNewApi = async () => {
    setSavingNewApi(true);
    try {
      await workflowAdminApi.setConfig('ai_api_base_url', aiApiBaseUrl);
      if (aiApiKey) {
        const result = await workflowAdminApi.setConfig('ai_api_key', aiApiKey);
        setAiApiKeyMasked(result.value || '');
        setAiApiKey('');
        setShowApiKey(false);
      } else if (!aiApiKeyMasked && !showApiKey) {
        // do nothing
      }
      await workflowAdminApi.setConfig('ai_api_base_url_backup', aiApiBaseUrlBackup);
      if (aiApiKeyBackup) {
        const backupResult = await workflowAdminApi.setConfig('ai_api_key_backup', aiApiKeyBackup);
        setAiApiKeyBackupMasked(backupResult.value || '');
        setAiApiKeyBackup('');
        setShowApiKeyBackup(false);
      }
      message.success('NewAPI 配置保存成功，已立即生效');
    } catch (err: unknown) {
      const errorMsg = (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail || '保存失败';
      message.error(errorMsg);
    } finally {
      setSavingNewApi(false);
    }
  };

  const handleSaveCredits = async () => {
    setSavingCredits(true);
    try {
      await workflowAdminApi.setConfig('welcome_credits', String(welcomeCredits));
      message.success('注册赠送积分配置已保存');
    } catch (err: unknown) {
      const errorMsg = (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail || '保存失败';
      message.error(errorMsg);
    } finally {
      setSavingCredits(false);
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
      a.download = `ai_creative_backup_${timestamp}.zip`;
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
      title: <span style={{ fontWeight: 600, color: '#1D1D1F' }}>确认导入数据库</span>,
      icon: <ExclamationCircleOutlined style={{ color: '#FF9500' }} />,
      content: (
        <div>
          <Alert
            type="warning"
            showIcon
            message="危险操作"
            description="导入将覆盖当前所有数据，且不可恢复！建议先导出当前数据作为备份。"
            style={{ marginBottom: 12, borderRadius: 8 }}
          />
          <Text>即将导入文件：<Text strong style={{ color: '#1D1D1F' }}>{file.name}</Text></Text>
        </div>
      ),
      okText: '确认导入',
      okType: 'danger',
      cancelText: '取消',
      styles: { content: { borderRadius: 20 } },
      okButtonProps: { style: { borderRadius: 8 } },
      cancelButtonProps: { style: { borderRadius: 8 } },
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
    return (
      <div style={{
        textAlign: 'center',
        padding: 100,
        fontFamily: "-apple-system, BlinkMacSystemFont, 'Inter', 'Noto Sans SC', sans-serif",
      }}>
        <Spin size="large" />
      </div>
    );
  }

  const isOnline = comfyuiStatus?.status === 'online';
  const devices = (comfyuiStatus?.data as { devices?: Array<Record<string, unknown>> })?.devices || [];
  const systemInfo = (comfyuiStatus?.data as { system?: Record<string, unknown> })?.system || {};

  return (
    <div style={{ fontFamily: "-apple-system, BlinkMacSystemFont, 'Inter', 'Noto Sans SC', sans-serif" }}>
      <h2 style={{ fontSize: 28, fontWeight: 700, marginBottom: 24, color: '#1D1D1F', letterSpacing: -0.5 }}>
        系统设置
      </h2>

      <div style={appleCardStyle}>
        <div style={{ padding: '20px 24px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16 }}>
            <span style={{ fontSize: 17, fontWeight: 600, color: '#1D1D1F' }}>用户注册设置</span>
          </div>
          <Space direction="vertical" style={{ width: '100%' }} size={16}>
            <div>
              <Text strong style={{ display: 'block', marginBottom: 8, color: '#1D1D1F', fontSize: 14 }}>新用户注册赠送积分</Text>
              <Space.Compact>
                <InputNumber
                  value={welcomeCredits}
                  onChange={(val) => setWelcomeCredits(val ?? 1000)}
                  min={0}
                  max={100000}
                  style={{ width: 200, borderRadius: 8 }}
                  addonAfter="积分"
                />
                <Button type="primary" icon={<SaveOutlined />} onClick={handleSaveCredits} loading={savingCredits} style={appleButtonPrimary}>
                  保存
                </Button>
              </Space.Compact>
              <Text style={{ fontSize: 13, marginTop: 6, display: 'block', color: '#86868B' }}>
                新用户通过邀请码注册成功后，系统自动赠送的积分数量。默认 1000 积分。
              </Text>
            </div>
          </Space>
        </div>
      </div>

      <div style={appleCardStyle}>
        <div style={{ padding: '20px 24px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16 }}>
            <span style={{ fontSize: 17, fontWeight: 600, color: '#1D1D1F' }}>数据库备份与恢复</span>
          </div>
          <Space direction="vertical" style={{ width: '100%' }} size={16}>
            <Alert
              type="info"
              showIcon
              message="定期备份数据库可以防止数据丢失。重新部署前建议先导出备份。导出文件包含数据库和所有上传的图片/视频文件。"
              style={{ borderRadius: 8, background: '#D1E8FF', border: 'none' }}
            />
            <Space size="middle">
              <Button
                type="primary"
                icon={<DownloadOutlined />}
                onClick={handleExport}
                loading={exporting}
                style={appleButtonPrimary}
              >
                导出数据库
              </Button>
              <Button
                icon={<UploadOutlined />}
                onClick={() => fileInputRef.current?.click()}
                loading={importing}
                danger
                style={{ borderRadius: 8 }}
              >
                导入数据库
              </Button>
              <input
                ref={fileInputRef}
                type="file"
                accept=".zip,.db"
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
            <Text style={{ fontSize: 13, color: '#86868B' }}>
              导出会下载包含数据库和所有上传文件的 .zip 备份文件，导入会覆盖当前所有数据（同时支持旧的 .db 格式）
            </Text>
          </Space>
        </div>
      </div>

      <div style={appleCardStyle}>
        <div style={{ padding: '20px 24px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16 }}>
            <span style={{ fontSize: 17, fontWeight: 600, color: '#1D1D1F' }}>NewAPI 服务配置</span>
          </div>
          <Space direction="vertical" style={{ width: '100%' }} size={16}>
            <Alert
              type="info"
              showIcon
              message="配置 NewAPI 中转网关的地址和密钥，所有图片/视频生成请求将通过此网关转发。如果设置了全局 API Key，将优先使用全局 Key，否则使用各模型单独配置的 Key。"
              style={{ borderRadius: 8, background: '#D1E8FF', border: 'none' }}
            />
            <div>
              <Text strong style={{ display: 'block', marginBottom: 8, color: '#1D1D1F', fontSize: 14 }}>API 服务地址</Text>
              <Input
                value={aiApiBaseUrl}
                onChange={(e) => setAiApiBaseUrl(e.target.value)}
                placeholder="https://your-newapi-gateway.com"
                style={{ width: '100%', ...appleInputStyle }}
              />
              <Text style={{ fontSize: 13, marginTop: 6, display: 'block', color: '#86868B' }}>
                NewAPI 中转网关地址，如 https://api.example.com，无需尾部斜杠
              </Text>
            </div>
            <div>
              <Text strong style={{ display: 'block', marginBottom: 8, color: '#1D1D1F', fontSize: 14 }}>全局 API Key</Text>
              {aiApiKeyMasked && !showApiKey ? (
                <Space.Compact style={{ width: '100%' }}>
                  <Input
                    value={aiApiKeyMasked}
                    disabled
                    style={{ flex: 1, borderRadius: 8, background: '#F5F5F7', color: '#86868B' }}
                  />
                  <Button
                    icon={<EyeOutlined />}
                    onClick={() => {
                      setShowApiKey(true);
                      setAiApiKey('');
                    }}
                    style={{ borderRadius: 8 }}
                  >
                    修改
                  </Button>
                </Space.Compact>
              ) : (
                <Space.Compact style={{ width: '100%' }}>
                  <Input.Password
                    value={aiApiKey}
                    onChange={(e) => setAiApiKey(e.target.value)}
                    placeholder="输入新的 API Key（留空则不修改）"
                    style={{ flex: 1, borderRadius: 8 }}
                  />
                  {aiApiKeyMasked && (
                    <Button
                      icon={<EyeInvisibleOutlined />}
                      onClick={() => {
                        setShowApiKey(false);
                        setAiApiKey('');
                      }}
                      style={{ borderRadius: 8 }}
                    >
                      取消
                    </Button>
                  )}
                </Space.Compact>
              )}
              <Text style={{ fontSize: 13, marginTop: 6, display: 'block', color: '#86868B' }}>
                设置后所有模型共用此 Key，优先级高于各模型单独配置的 Key
              </Text>
            </div>
            <div style={{ marginTop: 8, paddingTop: 16, borderTop: '1px solid #E5E5EA' }}>
              <Tag style={{
                borderRadius: 20,
                background: '#FFF3CD',
                color: '#864E00',
                border: 'none',
                marginBottom: 12,
                padding: '2px 12px',
              }}>
                备用配置
              </Tag>
              <Text style={{ fontSize: 13, display: 'block', marginBottom: 12, color: '#86868B' }}>
                当主配置连续失败超过 2 次时，系统会自动切换到备用配置。主配置恢复成功后自动切回。
              </Text>
              <div style={{ marginBottom: 12 }}>
                <Text strong style={{ display: 'block', marginBottom: 8, color: '#1D1D1F', fontSize: 14 }}>备用 API 服务地址</Text>
                <Input
                  value={aiApiBaseUrlBackup}
                  onChange={(e) => setAiApiBaseUrlBackup(e.target.value)}
                  placeholder="https://your-backup-gateway.com（选填）"
                  style={{ width: '100%', ...appleInputStyle }}
                />
              </div>
              <div>
                <Text strong style={{ display: 'block', marginBottom: 8, color: '#1D1D1F', fontSize: 14 }}>备用 API Key</Text>
                {aiApiKeyBackupMasked && !showApiKeyBackup ? (
                  <Space.Compact style={{ width: '100%' }}>
                    <Input value={aiApiKeyBackupMasked} disabled style={{ flex: 1, borderRadius: 8, background: '#F5F5F7', color: '#86868B' }} />
                    <Button icon={<EyeOutlined />} onClick={() => { setShowApiKeyBackup(true); setAiApiKeyBackup(''); }} style={{ borderRadius: 8 }}>
                      修改
                    </Button>
                  </Space.Compact>
                ) : (
                  <Space.Compact style={{ width: '100%' }}>
                    <Input.Password
                      value={aiApiKeyBackup}
                      onChange={(e) => setAiApiKeyBackup(e.target.value)}
                      placeholder="输入备用 API Key（留空则不修改）"
                      style={{ flex: 1, borderRadius: 8 }}
                    />
                    {aiApiKeyBackupMasked && (
                      <Button icon={<EyeInvisibleOutlined />} onClick={() => { setShowApiKeyBackup(false); setAiApiKeyBackup(''); }} style={{ borderRadius: 8 }}>
                        取消
                      </Button>
                    )}
                  </Space.Compact>
                )}
              </div>
            </div>
            <div>
              <Button type="primary" icon={<SaveOutlined />} onClick={handleSaveNewApi} loading={savingNewApi} style={appleButtonPrimary}>
                保存 NewAPI 配置
              </Button>
            </div>
          </Space>
        </div>
      </div>

      <div style={appleCardStyle}>
        <div style={{ padding: '20px 24px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16 }}>
            <span style={{ fontSize: 17, fontWeight: 600, color: '#1D1D1F' }}>ComfyUI 服务配置</span>
          </div>
          <Space direction="vertical" style={{ width: '100%' }} size={16}>
            <div>
              <Text strong style={{ display: 'block', marginBottom: 8, color: '#1D1D1F', fontSize: 14 }}>ComfyUI 服务地址</Text>
              <Space.Compact style={{ width: '100%' }}>
                <Input
                  value={comfyuiUrl}
                  onChange={(e) => setComfyuiUrl(e.target.value)}
                  placeholder="http://127.0.0.1:8188"
                  style={{ flex: 1, ...appleInputStyle }}
                />
                <Button type="primary" icon={<SaveOutlined />} onClick={handleSave} loading={saving} style={appleButtonPrimary}>
                  保存
                </Button>
              </Space.Compact>
              <Text style={{ fontSize: 13, marginTop: 6, display: 'block', color: '#86868B' }}>
                修改后立即生效，无需重启服务
              </Text>
            </div>

            <div>
              <Space>
                <Text strong style={{ color: '#1D1D1F' }}>连接状态：</Text>
                {checking ? (
                  <Spin size="small" />
                ) : isOnline ? (
                  <span style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 6,
                    borderRadius: 20,
                    padding: '2px 12px',
                    background: '#D1FADF',
                    color: '#054F31',
                    fontSize: 13,
                    fontWeight: 500,
                  }}>
                    <CheckCircleOutlined /> 已连接
                  </span>
                ) : (
                  <span style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 6,
                    borderRadius: 20,
                    padding: '2px 12px',
                    background: '#FFE2DD',
                    color: '#A61C00',
                    fontSize: 13,
                    fontWeight: 500,
                  }}>
                    <CloseCircleOutlined /> 未连接
                  </span>
                )}
                <Button
                  size="small"
                  icon={<ReloadOutlined />}
                  onClick={checkStatus}
                  loading={checking}
                  style={{ borderRadius: 8 }}
                >
                  重新检测
                </Button>
              </Space>
            </div>
          </Space>
        </div>
      </div>

      {isOnline && (
        <div style={appleCardStyle}>
          <div style={{ padding: '20px 24px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16 }}>
              <span style={{ fontSize: 17, fontWeight: 600, color: '#1D1D1F' }}>ComfyUI 系统信息</span>
            </div>
            <Descriptions column={2} size="small" labelStyle={{ color: '#86868B' }} contentStyle={{ color: '#1D1D1F' }}>
              <Descriptions.Item label="系统">{String(systemInfo.os || '-')}</Descriptions.Item>
              <Descriptions.Item label="Python">{String(systemInfo.python_version || '-')}</Descriptions.Item>
              {devices.map((device, idx) => (
                <Descriptions.Item key={idx} label={`GPU ${idx + 1}`} span={2}>
                  <Space>
                    <Text style={{ color: '#1D1D1F' }}>{String(device.name || device.type || '-')}</Text>
                    {device.vram_total ? (
                      <Tag style={{ borderRadius: 20, background: '#F5F5F7', color: '#6E6E73', border: 'none' }}>
                        显存: {(Number(device.vram_total) / 1024 / 1024 / 1024).toFixed(1)}GB
                      </Tag>
                    ) : null}
                    {device.vram_free ? (
                      <Tag style={{ borderRadius: 20, background: '#D1FADF', color: '#054F31', border: 'none' }}>
                        可用: {(Number(device.vram_free) / 1024 / 1024 / 1024).toFixed(1)}GB
                      </Tag>
                    ) : null}
                  </Space>
                </Descriptions.Item>
              ))}
            </Descriptions>
          </div>
        </div>
      )}

      {!isOnline && comfyuiStatus?.error && (
        <div style={{
          ...appleCardStyle,
          borderColor: '#FF3B30',
          borderWidth: 1,
          borderStyle: 'solid',
        }}>
          <div style={{ padding: '20px 24px' }}>
            <Space>
              <CloseCircleOutlined style={{ color: '#FF3B30', fontSize: 18 }} />
              <Text style={{ color: '#FF3B30', fontWeight: 500 }}>连接失败: {comfyuiStatus.error}</Text>
            </Space>
          </div>
        </div>
      )}
    </div>
  );
}

export default SystemSettingsPage;
