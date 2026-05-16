import { useState, useEffect } from 'react';
import {
  Card,
  Table,
  Typography,
  Pagination,
  App,
  Button,
  Space,
  Tag,
  InputNumber,
  Modal,
  Select,
} from 'antd';
import { ReloadOutlined, PlusOutlined, GiftOutlined, CopyOutlined } from '@ant-design/icons';
import type { InviteCode } from '@/types';
import { generateInviteCodes, getInviteCodes } from '@/api/admin';
import { copyToClipboard } from '@/utils/clipboard';

const { Title, Paragraph, Text } = Typography;

function InviteCodesPage() {
  const [codes, setCodes] = useState<InviteCode[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize] = useState(20);
  const [statusFilter, setStatusFilter] = useState<string | undefined>(undefined);
  const [genCount, setGenCount] = useState(1);
  const [genLoading, setGenLoading] = useState(false);
  const [generatedCodes, setGeneratedCodes] = useState<InviteCode[]>([]);
  const [resultModalOpen, setResultModalOpen] = useState(false);
  const { message } = App.useApp();

  useEffect(() => {
    fetchCodes();
  }, [page, statusFilter]);

  const fetchCodes = async () => {
    setLoading(true);
    try {
      const result = await getInviteCodes({ page, page_size: pageSize, status: statusFilter });
      setCodes((result as any).items || []);
      setTotal((result as any).total || 0);
    } catch {
      message.error('获取邀请码列表失败');
    } finally {
      setLoading(false);
    }
  };

  const handleGenerate = async () => {
    setGenLoading(true);
    try {
      const result = await generateInviteCodes(genCount);
      setGeneratedCodes(result);
      setResultModalOpen(true);
      fetchCodes();
    } catch (error: unknown) {
      const err = error as { response?: { data?: { detail?: string; message?: string } } };
      message.error(err.response?.data?.detail || err.response?.data?.message || '生成失败');
    } finally {
      setGenLoading(false);
    }
  };

  const handleCopy = (code: string) => {
    copyToClipboard(code, () => message.success('已复制到剪贴板'), () => message.error('复制失败，请手动复制'));
  };

  const handleCopyAll = () => {
    const text = generatedCodes.map((c) => c.code).join('\n');
    copyToClipboard(text, () => message.success('已复制全部邀请码'), () => message.error('复制失败，请手动复制'));
  };

  const columns = [
    {
      title: '邀请码',
      dataIndex: 'code',
      key: 'code',
      width: 140,
      render: (code: string) => (
        <Text code style={{ fontSize: 14, fontWeight: 600, letterSpacing: 1 }}>{code}</Text>
      ),
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      width: 100,
      render: (status: string) => (
        <Tag color={status === 'unused' ? '#10B981' : '#9CA3AF'}>
          {status === 'unused' ? '未使用' : '已使用'}
        </Tag>
      ),
    },
    {
      title: '使用者',
      dataIndex: 'used_by',
      key: 'used_by',
      width: 120,
      render: (val: string | undefined) => val || <Text type="secondary">-</Text>,
    },
    {
      title: '使用时间',
      dataIndex: 'used_at',
      key: 'used_at',
      width: 180,
      render: (val: string | undefined) =>
        val ? new Date(val).toLocaleString('zh-CN') : <Text type="secondary">-</Text>,
    },
    {
      title: '创建时间',
      dataIndex: 'created_at',
      key: 'created_at',
      width: 180,
      render: (val: string) => new Date(val).toLocaleString('zh-CN'),
    },
    {
      title: '操作',
      key: 'action',
      width: 80,
      render: (_: unknown, record: InviteCode) => (
        <Button
          type="link"
          size="small"
          icon={<CopyOutlined />}
          onClick={() => handleCopy(record.code)}
        >
          复制
        </Button>
      ),
    },
  ];

  return (
    <div>
      <div style={{ marginBottom: 24 }}>
        <Title level={3} style={{ marginBottom: 4 }}>
          <GiftOutlined style={{ color: '#4F46E5', marginRight: 8 }} />
          邀请码管理
        </Title>
        <Paragraph style={{ color: '#6B7280' }}>生成和管理注册邀请码，每个邀请码仅可使用一次</Paragraph>
      </div>

      <Card style={{ borderRadius: 12 }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: 16,
            flexWrap: 'wrap',
            gap: 12,
          }}
        >
          <Space>
            <Text type="secondary">共 {total} 个邀请码</Text>
            <Select
              value={statusFilter}
              onChange={(val) => {
                setStatusFilter(val || undefined);
                setPage(1);
              }}
              style={{ width: 120 }}
              allowClear
              placeholder="筛选状态"
              options={[
                { label: '未使用', value: 'unused' },
                { label: '已使用', value: 'used' },
              ]}
            />
          </Space>
          <Space>
            <Button icon={<ReloadOutlined />} onClick={fetchCodes}>
              刷新
            </Button>
            <Space.Compact>
              <InputNumber
                min={1}
                max={50}
                value={genCount}
                onChange={(v) => setGenCount(v || 1)}
                style={{ width: 80 }}
              />
              <Button
                type="primary"
                icon={<PlusOutlined />}
                onClick={handleGenerate}
                loading={genLoading}
                style={{ background: '#4F46E5', borderColor: '#4F46E5' }}
              >
                生成邀请码
              </Button>
            </Space.Compact>
          </Space>
        </div>

        <Table
          columns={columns}
          dataSource={codes}
          rowKey="id"
          loading={loading}
          pagination={false}
          locale={{ emptyText: '暂无邀请码数据' }}
          scroll={{ x: 800 }}
        />

        <div style={{ textAlign: 'center', marginTop: 16 }}>
          <Pagination
            current={page}
            pageSize={pageSize}
            total={total}
            onChange={setPage}
            showTotal={(t) => `共 ${t} 条记录`}
          />
        </div>
      </Card>

      <Modal
        title="邀请码生成成功"
        open={resultModalOpen}
        onCancel={() => setResultModalOpen(false)}
        footer={[
          <Button key="copy" icon={<CopyOutlined />} onClick={handleCopyAll}>
            复制全部
          </Button>,
          <Button key="close" type="primary" onClick={() => setResultModalOpen(false)} style={{ background: '#4F46E5', borderColor: '#4F46E5' }}>
            关闭
          </Button>,
        ]}
      >
        <div style={{ marginBottom: 12 }}>
          <Text type="secondary">成功生成 {generatedCodes.length} 个邀请码：</Text>
        </div>
        <div
          style={{
            background: '#F9FAFB',
            borderRadius: 8,
            padding: 16,
            border: '1px solid #E5E7EB',
          }}
        >
          {generatedCodes.map((c, i) => (
            <div
              key={c.id}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '8px 0',
                borderBottom: i < generatedCodes.length - 1 ? '1px solid #F3F4F6' : 'none',
              }}
            >
              <Text code style={{ fontSize: 16, fontWeight: 700, letterSpacing: 2, color: '#4F46E5' }}>
                {c.code}
              </Text>
              <Button
                type="text"
                size="small"
                icon={<CopyOutlined />}
                onClick={() => handleCopy(c.code)}
              >
                复制
              </Button>
            </div>
          ))}
        </div>
      </Modal>
    </div>
  );
}

export default InviteCodesPage;
