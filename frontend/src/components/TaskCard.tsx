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
    pending: { color: '#7a7a7a', icon: <ClockCircleOutlined />, label: '排队中' },
    processing: { color: '#0066cc', icon: <LoadingOutlined />, label: '生成中' },
    completed: { color: '#34c759', icon: <CheckCircleOutlined />, label: '已完成' },
    failed: { color: '#ff3b30', icon: <CloseCircleOutlined />, label: '失败' },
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
      <Card
        style={{
          borderRadius: 12,
          border: '1px solid #e0e0e0',
          boxShadow: 'none',
          overflow: 'hidden',
        }}
        styles={{ body: { padding: 0 } }}
        hoverable
      >
        <div
          style={{
            position: 'relative',
            background: '#f5f5f7',
            minHeight: 160,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            overflow: 'hidden',
          }}
        >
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
              <CheckCircleOutlined style={{ fontSize: 24, color: '#34c759' }} />
              <p style={{ marginTop: 8, color: '#7a7a7a', fontSize: 12 }}>
                生成完成，结果处理中
              </p>
            </div>
          ) : task.status === 'processing' ? (
            <div style={{ textAlign: 'center', padding: 32 }}>
              <LoadingOutlined style={{ fontSize: 24, color: '#0066cc' }} spin />
              <p style={{ marginTop: 8, color: '#7a7a7a', fontSize: 12, letterSpacing: '-0.1px' }}>
                正在生成...
              </p>
            </div>
          ) : task.status === 'failed' ? (
            <div style={{ textAlign: 'center', padding: 32 }}>
              <CloseCircleOutlined style={{ fontSize: 24, color: '#ff3b30' }} />
              <p style={{ marginTop: 8, color: '#7a7a7a', fontSize: 12, letterSpacing: '-0.1px' }}>
                生成失败
              </p>
            </div>
          ) : (
            <div style={{ textAlign: 'center', padding: 32 }}>
              <ClockCircleOutlined style={{ fontSize: 24, color: '#d2d2d7' }} />
              <p style={{ marginTop: 8, color: '#7a7a7a', fontSize: 12, letterSpacing: '-0.1px' }}>
                排队中
              </p>
            </div>
          )}
        </div>

        <div style={{ padding: 12 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
            <Tag
              color={status.color}
              style={{
                borderRadius: 9999,
                margin: 0,
                fontSize: 10,
                padding: '0 6px',
                letterSpacing: '-0.1px',
                border: 'none',
                background: `${status.color}15`,
                color: status.color,
              }}
            >
              {status.icon} {status.label}
            </Tag>
            <span style={{ fontSize: 10, color: '#7a7a7a', letterSpacing: '-0.1px' }}>
              {task.type === 'image' ? '图片' : '视频'}
            </span>
          </div>

          <p
            style={{
              fontSize: 12,
              lineHeight: 1.45,
              letterSpacing: '-0.1px',
              color: '#1d1d1f',
              marginBottom: 8,
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              display: '-webkit-box',
              WebkitLineClamp: 2,
              WebkitBoxOrient: 'vertical',
            }}
          >
            {task.prompt}
          </p>

          <div style={{ display: 'flex', gap: 4 }}>
            <Button
              type="text"
              size="small"
              icon={<CopyOutlined />}
              onClick={handleCopyPrompt}
              style={{ fontSize: 11, color: '#7a7a7a' }}
            >
              复制
            </Button>
            {resultUrl && (
              <Button
                type="text"
                size="small"
                icon={<DownloadOutlined />}
                onClick={handleDownload}
                style={{ fontSize: 11, color: '#7a7a7a' }}
              >
                下载
              </Button>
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
            style={{ width: '100%', maxHeight: '80vh', objectFit: 'contain' }}
          />
        )}
      </Modal>
    </>
  );
}

export default TaskCard;
