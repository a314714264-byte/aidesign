import { useState, useEffect } from 'react';
import { Row, Col, App, Empty, Pagination, Select, Input, Tag, Spin } from 'antd';
import { AppstoreOutlined, SearchOutlined } from '@ant-design/icons';
import { getHistory } from '@/api/generate';
import TaskCard from '@/components/TaskCard';
import type { GenerationTask } from '@/types';

const appleFont = `-apple-system, BlinkMacSystemFont, 'Inter', 'Noto Sans SC', sans-serif`;

function GalleryPage() {
  const { message } = App.useApp();
  const [tasks, setTasks] = useState<GenerationTask[]>([]);
  const [loading, setLoading] = useState(false);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [typeFilter, setTypeFilter] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<string>('');

  useEffect(() => {
    loadTasks();
  }, [page, typeFilter, statusFilter]);

  const loadTasks = async () => {
    setLoading(true);
    try {
      const params: any = {
        page,
        page_size: 12,
      };
      if (typeFilter) params.type = typeFilter;
      if (statusFilter) params.status = statusFilter;
      const data = await getHistory(params);
      setTasks(data.items || []);
      setTotal(data.total || 0);
    } catch {
      message.error('加载作品列表失败');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ padding: '24px', background: '#F5F5F7', minHeight: '100%' }}>
      <div style={{ marginBottom: 24 }}>
        <h1 style={{ fontFamily: appleFont, fontSize: 28, fontWeight: 700, color: '#1D1D1F', margin: 0 }}>
          我的作品
        </h1>
        <p style={{ fontFamily: appleFont, fontSize: 15, color: '#86868B', marginTop: 4 }}>
          查看和管理你的所有 AI 生成作品
        </p>
      </div>

      <div
        style={{
          display: 'flex',
          gap: 12,
          marginBottom: 24,
          flexWrap: 'wrap',
          alignItems: 'center',
        }}
      >
        <Select
          placeholder="类型筛选"
          allowClear
          style={{ width: 140, fontFamily: appleFont }}
          onChange={(val) => {
            setTypeFilter(val || '');
            setPage(1);
          }}
        >
          <Select.Option value="image">图片</Select.Option>
          <Select.Option value="video">视频</Select.Option>
        </Select>

        <Select
          placeholder="状态筛选"
          allowClear
          style={{ width: 140, fontFamily: appleFont }}
          onChange={(val) => {
            setStatusFilter(val || '');
            setPage(1);
          }}
        >
          <Select.Option value="completed">已完成</Select.Option>
          <Select.Option value="processing">处理中</Select.Option>
          <Select.Option value="failed">失败</Select.Option>
        </Select>
      </div>

      {loading ? (
        <div style={{ display: 'flex', justifyContent: 'center', padding: '80px 0' }}>
          <Spin size="large" />
        </div>
      ) : tasks.length === 0 ? (
        <div
          style={{
            background: '#ffffff',
            borderRadius: 16,
            boxShadow: '0 2px 8px rgba(0,0,0,0.04), 0 4px 16px rgba(0,0,0,0.06)',
            padding: '64px 20px',
            textAlign: 'center',
          }}
        >
          <AppstoreOutlined style={{ fontSize: 36, color: '#C7C7CC', marginBottom: 16 }} />
          <p style={{ color: '#86868B', fontSize: 15, fontFamily: appleFont }}>
            还没有作品，去创作吧
          </p>
        </div>
      ) : (
        <>
          <Row gutter={[16, 16]}>
            {tasks.map((task) => (
              <Col xs={24} sm={12} lg={8} xl={6} key={task.id}>
                <TaskCard task={task} />
              </Col>
            ))}
          </Row>

          {total > 12 && (
            <div style={{ textAlign: 'center', marginTop: 32 }}>
              <Pagination
                current={page}
                total={total}
                pageSize={12}
                onChange={(p) => setPage(p)}
                showSizeChanger={false}
              />
            </div>
          )}
        </>
      )}
    </div>
  );
}

export default GalleryPage;
