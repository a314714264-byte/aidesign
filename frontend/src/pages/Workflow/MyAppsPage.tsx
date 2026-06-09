import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Row, Col, Tag, Empty, Spin, App } from 'antd';
import { ThunderboltOutlined, AppstoreOutlined } from '@ant-design/icons';
import { workflowApi } from '@/api/workflow';
import type { WorkflowTemplate, PaginatedResponse } from '@/types';

const appleFont = "-apple-system, BlinkMacSystemFont, 'Inter', 'Noto Sans SC', sans-serif";

function MyAppsPage() {
  const navigate = useNavigate();
  const { message } = App.useApp();
  const [workflows, setWorkflows] = useState<WorkflowTemplate[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadWorkflows();
  }, []);

  const loadWorkflows = async () => {
    try {
      const data = await workflowApi.listAvailable(1, 50) as PaginatedResponse<WorkflowTemplate>;
      setWorkflows(data.items || []);
    } catch {
      message.error('加载应用列表失败');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: 400 }}>
        <Spin size="large" />
      </div>
    );
  }

  if (workflows.length === 0) {
    return (
      <div style={{ padding: 24, fontFamily: appleFont }}>
        <h2 style={{ fontSize: 22, fontWeight: 700, marginBottom: 4, color: '#1D1D1F', letterSpacing: -0.5 }}>我的应用</h2>
        <p style={{ color: '#86868B', marginBottom: 24, fontSize: 14 }}>管理员分配给您可使用的 AI 工作流应用</p>
        <Empty description="暂无可用应用，请联系管理员获取使用权限" />
      </div>
    );
  }

  return (
    <div style={{ padding: 24, fontFamily: appleFont }}>
      <h2 style={{ fontSize: 22, fontWeight: 700, marginBottom: 4, color: '#1D1D1F', letterSpacing: -0.5 }}>我的应用</h2>
      <p style={{ color: '#86868B', marginBottom: 24, fontSize: 14 }}>管理员分配给您可使用的 AI 工作流应用</p>
      <Row gutter={[16, 16]}>
        {workflows.map((wf) => (
          <Col xs={24} sm={12} lg={8} xl={6} key={wf.id}>
            <div
              onClick={() => navigate(`/workflow/workshop/${wf.id}`)}
              style={{
                background: '#FFFFFF',
                borderRadius: 16,
                padding: 20,
                cursor: 'pointer',
                height: '100%',
                transition: 'all 0.3s cubic-bezier(0.25, 0.1, 0.25, 1)',
                boxShadow: '0 2px 8px rgba(0,0,0,0.04), 0 4px 16px rgba(0,0,0,0.06)',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.transform = 'translateY(-2px)';
                e.currentTarget.style.boxShadow = '0 4px 12px rgba(0,0,0,0.06), 0 8px 24px rgba(0,0,0,0.1)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.transform = 'translateY(0)';
                e.currentTarget.style.boxShadow = '0 2px 8px rgba(0,0,0,0.04), 0 4px 16px rgba(0,0,0,0.06)';
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', marginBottom: 14 }}>
                <div style={{
                  width: 40,
                  height: 40,
                  borderRadius: 10,
                  background: 'linear-gradient(135deg, #007AFF, #5856D6)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginRight: 12,
                  flexShrink: 0,
                }}>
                  <AppstoreOutlined style={{ color: '#FFFFFF', fontSize: 18 }} />
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <h3 style={{
                    fontSize: 15,
                    fontWeight: 600,
                    margin: 0,
                    color: '#1D1D1F',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                  }}>
                    {wf.name}
                  </h3>
                </div>
              </div>
              {wf.description && (
                <p style={{
                  color: '#86868B',
                  fontSize: 13,
                  marginBottom: 14,
                  lineHeight: 1.5,
                  display: '-webkit-box',
                  WebkitLineClamp: 2,
                  WebkitBoxOrient: 'vertical',
                  overflow: 'hidden',
                }}>
                  {wf.description}
                </p>
              )}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ color: '#86868B', fontSize: 12 }}>
                  <AppstoreOutlined style={{ marginRight: 4 }} />
                  {wf.form_schema?.filter((f) => f.visible !== false).length || 0} 个参数
                </span>
                <div style={{ display: 'flex', gap: 6 }}>
                  <Tag
                    icon={<ThunderboltOutlined />}
                    style={{
                      margin: 0,
                      fontSize: 11,
                      borderRadius: 20,
                      padding: '0 8px',
                      lineHeight: '20px',
                      background: 'rgba(0,122,255,0.08)',
                      color: '#007AFF',
                      border: 'none',
                    }}
                  >
                    {wf.run_count} 次
                  </Tag>
                  <Tag
                    style={{
                      margin: 0,
                      fontSize: 11,
                      borderRadius: 20,
                      padding: '0 8px',
                      lineHeight: '20px',
                      background: 'rgba(255,149,0,0.08)',
                      color: '#FF9500',
                      border: 'none',
                    }}
                  >
                    {wf.credits_per_run} 积分/次
                  </Tag>
                </div>
              </div>
            </div>
          </Col>
        ))}
      </Row>
    </div>
  );
}

export default MyAppsPage;
