import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, Row, Col, Tag, Empty, Spin, App } from 'antd';
import { ThunderboltOutlined, AppstoreOutlined } from '@ant-design/icons';
import { workflowApi } from '@/api/workflow';
import type { WorkflowTemplate, PaginatedResponse } from '@/types';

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
      <div style={{ padding: 20 }}>
        <h2 style={{ fontSize: 16, fontWeight: 600, marginBottom: 4 }}>我的应用</h2>
        <p style={{ color: '#86868b', marginBottom: 16 }}>管理员分配给您可使用的 AI 工作流应用</p>
        <Empty description="暂无可用应用，请联系管理员获取使用权限" />
      </div>
    );
  }

  return (
    <div style={{ padding: 20 }}>
      <h2 style={{ fontSize: 16, fontWeight: 600, marginBottom: 4 }}>我的应用</h2>
      <p style={{ color: '#86868b', marginBottom: 16 }}>管理员分配给您可使用的 AI 工作流应用</p>
      <Row gutter={[16, 16]}>
        {workflows.map((wf) => (
          <Col xs={24} sm={12} lg={8} xl={6} key={wf.id}>
            <Card
              hoverable
              onClick={() => navigate(`/workflow/workshop/${wf.id}`)}
              style={{ borderRadius: 12, height: '100%' }}
              styles={{ body: { padding: 16 } }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 }}>
                <h3 style={{ fontSize: 14, fontWeight: 600, margin: 0, flex: 1, marginRight: 8 }}>{wf.name}</h3>
                <Tag icon={<ThunderboltOutlined />} color="blue" style={{ margin: 0, fontSize: 10 }}>
                  {wf.run_count} 次
                </Tag>
              </div>
              {wf.description && (
                <p style={{ color: '#86868b', fontSize: 12, marginBottom: 12, lineHeight: 1.5, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                  {wf.description}
                </p>
              )}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ color: '#86868b', fontSize: 11 }}>
                  <AppstoreOutlined style={{ marginRight: 4 }} />
                  {wf.form_schema?.filter((f) => f.visible !== false).length || 0} 个参数
                </span>
                <Tag color="orange" style={{ margin: 0, fontSize: 10 }}>
                  {wf.credits_per_run} 积分/次
                </Tag>
              </div>
            </Card>
          </Col>
        ))}
      </Row>
    </div>
  );
}

export default MyAppsPage;
