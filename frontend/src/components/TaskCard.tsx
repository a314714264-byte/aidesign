import { useState } from 'react';
import { Card, Tag, Button, App, Modal, Image } from 'antd';
import {
  ClockCircleOutlined,
  CheckCircleOutlined,
  CloseCircleOutlined,
  LoadingOutlined,
  CopyOutlined,
  DownloadOutlined,
  ExpandOutlined,
  PlayCircleOutlined,
} from '@ant-design/icons';
import type { GenerationTask } from '@/types';
import { copyToClipboard } from '@/utils/clipboard';

interface TaskCardProps {
  task: GenerationTask;
}

function TaskCard({ task }: TaskCardProps) {
  const { message } = App.useApp();
  const [previewOpen, setPreviewOpen] = useState(false);

  const statusConfig: Record<string, { color: string; icon: React.ReactNode; label: string }> = {
    pending: { color: '#86868B', icon: <ClockCircleOutlined />, label: '准备中' },
    queued: { color: '#007AFF', icon: <ClockCircleOutlined />, label: '排队中' },
    processing: { color: '#007AFF', icon: <LoadingOutlined />, label: '生成中' },
    completed: { color: '#34C759', icon: <CheckCircleOutlined />, label: '已完成' },
    failed: { color: '#FF3B30', icon: <CloseCircleOutlined />, label: '失败' },
  };

  const status = statusConfig[task.status] || statusConfig.pending;

  const handleCopyPrompt = () => {
    copyToClipboard(task.prompt || '', () => message.success('提示词已复制'), () => message.error('复制失败'));
  };

  const resultUrl = task.result_url || (task.result_urls && task.result_urls.length > 0 ? task.result_urls[0] : null);

  const handleDownload = async () => {
    if (resultUrl) {
      try {
        const response = await fetch(resultUrl);
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        const ext = task.type === 'video' ? '.mp4' : '.png';
        a.download = `${task.prompt?.slice(0, 20) || 'download'}${ext}`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        window.URL.revokeObjectURL(url);
      } catch {
        window.open(resultUrl, '_blank', 'noopener,noreferrer');
      }
    }
  };

  return (
    <>
      <style>{`
        @keyframes apple-pulse {
          0% { opacity: 1; }
          50% { opacity: 0.6; }
          100% { opacity: 1; }
        }
        .apple-task-card {
          border-radius: 16px !important;
          border: none !important;
          background: #fff !important;
          box-shadow: var(--apple-shadow-card, 0 1px 3px rgba(0,0,0,0.06), 0 1px 2px rgba(0,0,0,0.04)) !important;
          overflow: hidden;
          transition: transform 0.25s cubic-bezier(0.25, 0.46, 0.45, 0.94), box-shadow 0.25s cubic-bezier(0.25, 0.46, 0.45, 0.94);
        }
        .apple-task-card:hover {
          transform: translateY(-2px);
          box-shadow: var(--apple-shadow-hover, 0 8px 25px rgba(0,0,0,0.1), 0 4px 10px rgba(0,0,0,0.06)) !important;
        }
        .apple-task-card .ant-card-body {
          padding: 0 !important;
        }
        .apple-task-image-area {
          position: relative;
          background: #F5F5F7;
          min-height: 160px;
          display: flex;
          align-items: center;
          justify-content: center;
          overflow: hidden;
          border-radius: 12px 12px 0 0;
        }
        .apple-task-image-area video,
        .apple-task-image-area img {
          border-radius: 12px 12px 0 0;
        }
        .apple-status-pill {
          border-radius: 20px;
          margin: 0;
          font-size: 10px;
          padding: 0 8px;
          border: none;
          line-height: 20px;
          font-family: -apple-system, BlinkMacSystemFont, 'Inter', 'Noto Sans SC', sans-serif;
          font-weight: 500;
        }
        .apple-status-queued {
          animation: apple-pulse 2s ease-in-out infinite;
        }
        .apple-action-btn {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 4px;
          height: 28px;
          min-width: 28px;
          padding: 0 8px;
          border-radius: 14px;
          border: none;
          background: transparent;
          color: #86868B;
          font-size: 11px;
          cursor: pointer;
          transition: all 0.2s ease;
          font-family: -apple-system, BlinkMacSystemFont, 'Inter', 'Noto Sans SC', sans-serif;
        }
        .apple-action-btn:hover {
          background: rgba(0, 122, 255, 0.1);
          color: #007AFF;
        }
        .apple-action-btn:active {
          transform: scale(0.95);
        }
      `}</style>
      <Card
        className="apple-task-card"
        styles={{ body: { padding: 0 } }}
        hoverable
      >
        <div className="apple-task-image-area">
          {task.status === 'completed' && resultUrl ? (
            task.type === 'video' ? (
              <video
                src={resultUrl}
                style={{ width: '100%', maxHeight: 240, objectFit: 'cover' }}
                controls
                preload="metadata"
              />
            ) : (
              <Image
                src={resultUrl}
                alt={task.prompt}
                style={{ width: '100%', maxHeight: 240, objectFit: 'cover' }}
                preview={false}
                onClick={() => setPreviewOpen(true)}
              />
            )
          ) : task.status === 'completed' ? (
            <div style={{ textAlign: 'center', padding: 32 }}>
              <CheckCircleOutlined style={{ fontSize: 28, color: '#34C759' }} />
              <p style={{ marginTop: 10, color: '#86868B', fontSize: 12, fontFamily: "-apple-system, BlinkMacSystemFont, 'Inter', 'Noto Sans SC', sans-serif" }}>
                生成完成，结果处理中
              </p>
            </div>
          ) : task.status === 'processing' ? (
            <div style={{ textAlign: 'center', padding: 32 }}>
              <LoadingOutlined style={{ fontSize: 28, color: '#007AFF' }} spin />
              <p style={{ marginTop: 10, color: '#86868B', fontSize: 12, fontFamily: "-apple-system, BlinkMacSystemFont, 'Inter', 'Noto Sans SC', sans-serif" }}>
                正在生成...
              </p>
            </div>
          ) : task.status === 'queued' ? (
            <div style={{ textAlign: 'center', padding: 32 }} className="apple-status-queued">
              <ClockCircleOutlined style={{ fontSize: 28, color: '#007AFF' }} />
              <p style={{ marginTop: 10, color: '#007AFF', fontSize: 12, fontWeight: 500, fontFamily: "-apple-system, BlinkMacSystemFont, 'Inter', 'Noto Sans SC', sans-serif" }}>
                请求排队中，请稍候...
              </p>
            </div>
          ) : task.status === 'failed' ? (
            <div style={{ textAlign: 'center', padding: 32 }}>
              <CloseCircleOutlined style={{ fontSize: 28, color: '#FF3B30' }} />
              <p style={{ marginTop: 10, color: '#86868B', fontSize: 12, fontFamily: "-apple-system, BlinkMacSystemFont, 'Inter', 'Noto Sans SC', sans-serif" }}>
                生成失败
              </p>
            </div>
          ) : (
            <div style={{ textAlign: 'center', padding: 32 }}>
              <ClockCircleOutlined style={{ fontSize: 28, color: '#C7C7CC' }} />
              <p style={{ marginTop: 10, color: '#86868B', fontSize: 12, fontFamily: "-apple-system, BlinkMacSystemFont, 'Inter', 'Noto Sans SC', sans-serif" }}>
                排队中
              </p>
            </div>
          )}
        </div>

        <div style={{ padding: 12 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
            <Tag
              color={status.color}
              className="apple-status-pill"
              style={{
                background: `${status.color}1A`,
                color: status.color,
              }}
            >
              {status.icon} {status.label}
            </Tag>
            <span style={{ fontSize: 10, color: '#86868B', fontFamily: "-apple-system, BlinkMacSystemFont, 'Inter', 'Noto Sans SC', sans-serif" }}>
              {task.type === 'image' ? '图片' : '视频'}
            </span>
          </div>

          <p
            style={{
              fontSize: 13,
              lineHeight: 1.5,
              color: '#1D1D1F',
              marginBottom: 10,
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              display: '-webkit-box',
              WebkitLineClamp: 2,
              WebkitBoxOrient: 'vertical',
              fontFamily: "-apple-system, BlinkMacSystemFont, 'Inter', 'Noto Sans SC', sans-serif",
            }}
          >
            {task.prompt}
          </p>

          <div style={{ display: 'flex', gap: 4 }}>
            <button
              className="apple-action-btn"
              onClick={handleCopyPrompt}
            >
              <CopyOutlined style={{ fontSize: 12 }} />
              复制
            </button>
            {resultUrl && (
              <button
                className="apple-action-btn"
                onClick={handleDownload}
              >
                <DownloadOutlined style={{ fontSize: 12 }} />
                下载
              </button>
            )}
          </div>
        </div>
      </Card>

      <Modal
        open={previewOpen}
        onCancel={() => setPreviewOpen(false)}
        footer={null}
        width="auto"
        style={{ maxWidth: '90vw' }}
        styles={{ body: { padding: 0 } }}
      >
        {resultUrl && task.type === 'image' && (
          <img
            src={resultUrl}
            alt={task.prompt}
            style={{ width: '100%', maxHeight: '80vh', objectFit: 'contain', borderRadius: 8 }}
          />
        )}
      </Modal>
    </>
  );
}

export default TaskCard;
