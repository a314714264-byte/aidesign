import { useState, useCallback } from 'react';
import { Upload, Typography, Alert } from 'antd';
import { CloudUploadOutlined } from '@ant-design/icons';
import type { UploadProps } from 'antd';

const { Dragger } = Upload;
const { Paragraph } = Typography;

interface WorkflowUploaderProps {
  onUpload: (json: Record<string, unknown>, filename: string) => void;
}

function WorkflowUploader({ onUpload }: WorkflowUploaderProps) {
  const [error, setError] = useState<string | null>(null);

  const parseJsonFile = useCallback(
    (file: File) => {
      setError(null);
      if (!file.name.endsWith('.json')) {
        setError('请上传 JSON 格式的工作流文件');
        return;
      }

      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          const text = e.target?.result as string;
          if (text.length > 5 * 1024 * 1024) {
            setError('文件大小超过 5MB 限制');
            return;
          }
          const json = JSON.parse(text);

          const isComfyUIApiFormat = Object.values(json).some(
            (node) =>
              typeof node === 'object' &&
              node !== null &&
              'class_type' in (node as Record<string, unknown>) &&
              'inputs' in (node as Record<string, unknown>)
          );

          const isComfyUIFrontendFormat =
            'nodes' in json && Array.isArray((json as Record<string, unknown>).nodes);

          if (!isComfyUIApiFormat && !isComfyUIFrontendFormat) {
            setError('这不是有效的 ComfyUI 工作流 JSON 文件');
            return;
          }

          onUpload(json, file.name);
        } catch {
          setError('JSON 解析失败，请检查文件格式');
        }
      };
      reader.readAsText(file);
    },
    [onUpload]
  );

  const uploadProps: UploadProps = {
    name: 'file',
    multiple: false,
    accept: '.json',
    showUploadList: false,
    beforeUpload: (file) => {
      parseJsonFile(file);
      return false;
    },
  };

  return (
    <div style={{ maxWidth: 600, margin: '0 auto' }}>
      <Dragger {...uploadProps}>
        <p className="ant-upload-drag-icon">
          <CloudUploadOutlined style={{ fontSize: 48, color: '#0066cc' }} />
        </p>
        <p style={{ fontSize: 16, fontWeight: 500, marginTop: 8 }}>
          拖拽 ComfyUI 工作流 JSON 文件到此处
        </p>
        <Paragraph type="secondary" style={{ fontSize: 13, marginTop: 4 }}>
          支持 ComfyUI 导出的工作流 JSON 文件（API Format 或前端格式均可）
        </Paragraph>
      </Dragger>
      {error && (
        <Alert
          message={error}
          type="error"
          showIcon
          closable
          onClose={() => setError(null)}
          style={{ marginTop: 16 }}
        />
      )}
    </div>
  );
}

export default WorkflowUploader;
