import { useState, useCallback, useEffect } from 'react';
import { Input, InputNumber, Slider, Select, Button, Card, Typography, App, Divider } from 'antd';
import { UploadOutlined } from '@ant-design/icons';
import type { FormFieldSchema } from '@/types';
import client from '@/api/client';

const { TextArea } = Input;

const appleFontFamily = "-apple-system, BlinkMacSystemFont, 'Inter', 'Noto Sans SC', sans-serif";

interface WorkflowFormProps {
  formSchema: FormFieldSchema[];
  values: Record<string, unknown>;
  onChange: (values: Record<string, unknown>) => void;
}

function WorkflowForm({ formSchema, values, onChange }: WorkflowFormProps) {
  const handleChange = useCallback(
    (nodeId: string, field: string, value: unknown) => {
      onChange({ ...values, [`${nodeId}.${field}`]: value });
    },
    [values, onChange]
  );

  const basicFields = formSchema.filter((f) => f.group !== 'advanced' && f.visible !== false);
  const advancedFields = formSchema.filter((f) => f.group === 'advanced' && f.visible !== false);

  const renderField = (field: FormFieldSchema) => {
    const fieldKey = `${field.node_id}.${field.field}`;
    const currentValue = values[fieldKey] ?? field.default;

    switch (field.type) {
      case 'textarea':
        return (
          <div key={fieldKey} style={{ marginBottom: 16 }}>
            <Typography.Text strong style={{ display: 'block', marginBottom: 6, color: '#1D1D1F', fontWeight: 600, fontFamily: appleFontFamily, fontSize: 13 }}>
              {field.label}
            </Typography.Text>
            <TextArea
              value={String(currentValue ?? '')}
              onChange={(e) => handleChange(field.node_id, field.field, e.target.value)}
              rows={3}
              style={{ borderRadius: 8, fontSize: 13, fontFamily: appleFontFamily }}
            />
          </div>
        );

      case 'text':
        return (
          <div key={fieldKey} style={{ marginBottom: 16 }}>
            <Typography.Text strong style={{ display: 'block', marginBottom: 6, color: '#1D1D1F', fontWeight: 600, fontFamily: appleFontFamily, fontSize: 13 }}>
              {field.label}
            </Typography.Text>
            <Input
              value={String(currentValue ?? '')}
              onChange={(e) => handleChange(field.node_id, field.field, e.target.value)}
              style={{ borderRadius: 8, height: 44, fontSize: 13, fontFamily: appleFontFamily }}
            />
          </div>
        );

      case 'slider':
        return (
          <div key={fieldKey} style={{ marginBottom: 16 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
              <Typography.Text strong style={{ color: '#1D1D1F', fontWeight: 600, fontFamily: appleFontFamily, fontSize: 13 }}>{field.label}</Typography.Text>
              <Typography.Text style={{ color: '#86868B', fontFamily: appleFontFamily, fontSize: 13 }}>{Number(currentValue)}</Typography.Text>
            </div>
            <Slider
              value={Number(currentValue)}
              onChange={(v) => handleChange(field.node_id, field.field, v)}
              min={field.min ?? 0}
              max={field.max ?? 100}
              step={field.step ?? 1}
            />
          </div>
        );

      case 'select':
        return (
          <div key={fieldKey} style={{ marginBottom: 16 }}>
            <Typography.Text strong style={{ display: 'block', marginBottom: 6, color: '#1D1D1F', fontWeight: 600, fontFamily: appleFontFamily, fontSize: 13 }}>
              {field.label}
            </Typography.Text>
            <Select
              value={String(currentValue ?? '')}
              onChange={(v) => handleChange(field.node_id, field.field, v)}
              style={{ width: '100%' }}
              options={field.options?.map((opt: unknown) =>
                typeof opt === 'object' && opt !== null
                  ? { label: String((opt as Record<string, unknown>).label || (opt as Record<string, unknown>).value), value: (opt as Record<string, unknown>).value }
                  : { label: String(opt), value: opt }
              )}
            />
          </div>
        );

      case 'seed':
        return (
          <div key={fieldKey} style={{ marginBottom: 16 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
              <Typography.Text strong style={{ color: '#1D1D1F', fontWeight: 600, fontFamily: appleFontFamily, fontSize: 13 }}>{field.label}</Typography.Text>
              <Button
                size="small"
                onClick={() =>
                  handleChange(
                    field.node_id,
                    field.field,
                    Math.floor(Math.random() * 2147483647)
                  )
                }
                style={{ borderRadius: 8, fontSize: 12, fontFamily: appleFontFamily }}
              >
                随机
              </Button>
            </div>
            <InputNumber
              value={Number(currentValue)}
              onChange={(v) => handleChange(field.node_id, field.field, v ?? 0)}
              style={{ width: '100%', borderRadius: 8 }}
            />
          </div>
        );

      case 'image_upload':
        return (
          <ImageUploadField
            key={fieldKey}
            field={field}
            fieldKey={fieldKey}
            currentValue={currentValue}
            handleChange={handleChange}
          />
        );

      case 'number':
        return (
          <div key={fieldKey} style={{ marginBottom: 16 }}>
            <Typography.Text strong style={{ display: 'block', marginBottom: 6, color: '#1D1D1F', fontWeight: 600, fontFamily: appleFontFamily, fontSize: 13 }}>
              {field.label}
            </Typography.Text>
            <InputNumber
              value={Number(currentValue)}
              onChange={(v) => handleChange(field.node_id, field.field, v ?? 0)}
              min={field.min}
              max={field.max}
              step={field.step}
              style={{ width: '100%', borderRadius: 8 }}
            />
          </div>
        );

      default:
        return null;
    }
  };

  if (formSchema.length === 0) {
    return (
      <div style={{ textAlign: 'center', padding: 40, color: '#86868B', fontFamily: appleFontFamily }}>
        暂无可用参数字段
      </div>
    );
  }

  return (
    <div>
      {basicFields.length > 0 && (
        <Card
          title={<span style={{ fontFamily: appleFontFamily, fontWeight: 600, color: '#1D1D1F', fontSize: 14 }}>基本参数</span>}
          size="small"
          style={{
            marginBottom: 16,
            borderRadius: 16,
            border: 'none',
            boxShadow: 'var(--apple-shadow-card, 0 1px 3px rgba(0,0,0,0.06), 0 1px 2px rgba(0,0,0,0.04))',
          }}
          styles={{
            body: { fontFamily: appleFontFamily },
            header: { borderBottom: '1px solid #F2F2F7', fontFamily: appleFontFamily },
          }}
        >
          {basicFields.map(renderField)}
        </Card>
      )}

      {advancedFields.length > 0 && (
        <Card
          title={<span style={{ fontFamily: appleFontFamily, fontWeight: 600, color: '#1D1D1F', fontSize: 14 }}>高级参数</span>}
          size="small"
          style={{
            borderRadius: 16,
            border: 'none',
            boxShadow: 'var(--apple-shadow-card, 0 1px 3px rgba(0,0,0,0.06), 0 1px 2px rgba(0,0,0,0.04))',
          }}
          styles={{
            body: { fontFamily: appleFontFamily },
            header: { borderBottom: '1px solid #F2F2F7', fontFamily: appleFontFamily },
          }}
        >
          {advancedFields.map(renderField)}
        </Card>
      )}
    </div>
  );
}

function ImageUploadField({
  field,
  fieldKey,
  currentValue,
  handleChange,
}: {
  field: FormFieldSchema;
  fieldKey: string;
  currentValue: unknown;
  handleChange: (nodeId: string, fieldName: string, value: unknown) => void;
}) {
  const [uploading, setUploading] = useState(false);
  const [preview, setPreview] = useState<string | null>(null);
  const { message } = App.useApp();

  useEffect(() => {
    return () => {
      if (preview) {
        URL.revokeObjectURL(preview);
      }
    };
  }, [preview]);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (preview) {
      URL.revokeObjectURL(preview);
    }
    const objectUrl = URL.createObjectURL(file);
    setPreview(objectUrl);

    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const res = await client.post<{ name: string }>('/workflows/upload-image', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      handleChange(field.node_id, field.field, res.data.name);
      message.success('图片上传成功');
    } catch {
      message.error('图片上传失败');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div style={{ marginBottom: 16 }}>
      <Typography.Text strong style={{ display: 'block', marginBottom: 6, color: '#1D1D1F', fontWeight: 600, fontFamily: appleFontFamily, fontSize: 13 }}>
        {field.label}
      </Typography.Text>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <label
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 6,
            cursor: uploading ? 'not-allowed' : 'pointer',
            padding: '8px 16px',
            border: '1px solid #E5E5EA',
            borderRadius: 8,
            fontSize: 13,
            opacity: uploading ? 0.6 : 1,
            fontFamily: appleFontFamily,
            color: '#1D1D1F',
            background: '#fff',
            transition: 'all 0.2s ease',
            height: 40,
          }}
          onMouseEnter={(e) => {
            if (!uploading) {
              e.currentTarget.style.borderColor = '#007AFF';
              e.currentTarget.style.color = '#007AFF';
            }
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.borderColor = '#E5E5EA';
            e.currentTarget.style.color = '#1D1D1F';
          }}
        >
          <UploadOutlined />
          {uploading ? '上传中...' : '选择图片'}
          <input
            type="file"
            accept="image/png,image/jpeg,image/webp,image/gif"
            onChange={handleFileChange}
            disabled={uploading}
            style={{ display: 'none' }}
          />
        </label>
      </div>
      {preview && (
        <img
          src={preview}
          alt="预览"
          style={{ height: 80, width: 80, objectFit: 'cover', borderRadius: 12, border: '1px solid #F2F2F7', marginTop: 8 }}
        />
      )}
      {typeof currentValue === 'string' && currentValue && (
        <Typography.Text style={{ fontSize: 12, display: 'block', marginTop: 4, color: '#86868B', fontFamily: appleFontFamily }}>
          当前文件: {currentValue}
        </Typography.Text>
      )}
    </div>
  );
}

export default WorkflowForm;
