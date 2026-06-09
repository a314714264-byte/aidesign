import { useState, useEffect } from 'react';
import { Table, Button, Space, Modal, Form, Input, InputNumber, Switch, App, Tag, Popconfirm } from 'antd';
import { PlusOutlined, EditOutlined, DeleteOutlined } from '@ant-design/icons';
import {
  getAdminCreditPackages,
  createCreditPackage,
  updateCreditPackage,
  deleteCreditPackage,
} from '@/api/creditPackage';
import type { CreditPackageAdmin } from '@/api/creditPackage';

const appleCardStyle: React.CSSProperties = {
  background: '#fff',
  borderRadius: 16,
  boxShadow: '0 2px 8px rgba(0,0,0,0.04), 0 4px 16px rgba(0,0,0,0.06)',
  padding: 24,
};

function CreditPackagesPage() {
  const { message } = App.useApp();
  const [packages, setPackages] = useState<CreditPackageAdmin[]>([]);
  const [loading, setLoading] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingPkg, setEditingPkg] = useState<CreditPackageAdmin | null>(null);
  const [form] = Form.useForm();

  useEffect(() => {
    loadPackages();
  }, []);

  const loadPackages = async () => {
    setLoading(true);
    try {
      const data = await getAdminCreditPackages();
      setPackages(data);
    } catch {
      message.error('加载套餐列表失败');
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = () => {
    setEditingPkg(null);
    form.resetFields();
    form.setFieldsValue({ price_unit: 'CNY', is_active: true, sort_order: 0 });
    setModalOpen(true);
  };

  const handleEdit = (pkg: CreditPackageAdmin) => {
    setEditingPkg(pkg);
    form.setFieldsValue(pkg);
    setModalOpen(true);
  };

  const handleSave = async () => {
    try {
      const values = await form.validateFields();
      if (editingPkg) {
        await updateCreditPackage(editingPkg.id, values);
        message.success('套餐已更新');
      } else {
        await createCreditPackage(values);
        message.success('套餐已创建');
      }
      setModalOpen(false);
      loadPackages();
    } catch {
      // validation error
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteCreditPackage(id);
      message.success('套餐已删除');
      loadPackages();
    } catch {
      message.error('删除失败');
    }
  };

  const columns = [
    {
      title: '套餐名称',
      dataIndex: 'name',
      key: 'name',
      render: (v: string) => <span style={{ fontWeight: 600, color: '#1D1D1F' }}>{v}</span>,
    },
    {
      title: '积分',
      dataIndex: 'credits',
      key: 'credits',
      render: (v: number) => (
        <span style={{
          display: 'inline-block',
          borderRadius: 20,
          padding: '2px 12px',
          background: '#D1E8FF',
          color: '#003C78',
          fontWeight: 600,
          fontSize: 13,
        }}>
          {v}
        </span>
      ),
    },
    {
      title: '价格',
      dataIndex: 'price',
      key: 'price',
      render: (v: number, record: CreditPackageAdmin) => (
        <span style={{ color: '#007AFF', fontWeight: 600, fontSize: 15 }}>
          ¥{v} <span style={{ fontSize: 12, color: '#86868B', fontWeight: 400 }}>{record.price_unit}</span>
        </span>
      ),
    },
    {
      title: '排序',
      dataIndex: 'sort_order',
      key: 'sort_order',
      render: (v: number) => <span style={{ color: '#86868B' }}>{v}</span>,
    },
    {
      title: '状态',
      dataIndex: 'is_active',
      key: 'is_active',
      render: (v: boolean) => (
        <span style={{
          display: 'inline-block',
          borderRadius: 20,
          padding: '2px 12px',
          fontSize: 13,
          fontWeight: 500,
          background: v ? '#D1FADF' : '#E8E8ED',
          color: v ? '#054F31' : '#6E6E73',
        }}>
          {v ? '启用' : '禁用'}
        </span>
      ),
    },
    {
      title: '操作',
      key: 'action',
      render: (_: unknown, record: CreditPackageAdmin) => (
        <Space>
          <Button
            size="small"
            icon={<EditOutlined />}
            onClick={() => handleEdit(record)}
            style={{ borderRadius: 8 }}
          >
            编辑
          </Button>
          <Popconfirm title="确定删除？" onConfirm={() => handleDelete(record.id)}>
            <Button size="small" danger icon={<DeleteOutlined />} style={{ borderRadius: 8 }}>删除</Button>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <div style={{ fontFamily: "-apple-system, BlinkMacSystemFont, 'Inter', 'Noto Sans SC', sans-serif" }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
        <h2 style={{ margin: 0, fontSize: 28, fontWeight: 700, color: '#1D1D1F', letterSpacing: -0.5 }}>
          充值套餐管理
        </h2>
        <Button
          type="primary"
          icon={<PlusOutlined />}
          onClick={handleCreate}
          style={{
            background: '#007AFF',
            borderColor: '#007AFF',
            borderRadius: 8,
            height: 40,
            paddingInline: 20,
            fontWeight: 500,
            boxShadow: '0 1px 3px rgba(0,122,255,0.3)',
          }}
        >
          新增套餐
        </Button>
      </div>

      <div style={appleCardStyle}>
        <Table
          columns={columns}
          dataSource={packages}
          rowKey="id"
          loading={loading}
          pagination={false}
        />
      </div>

      <Modal
        title={<span style={{ fontWeight: 600, color: '#1D1D1F', fontSize: 17 }}>{editingPkg ? '编辑套餐' : '新增套餐'}</span>}
        open={modalOpen}
        onOk={handleSave}
        onCancel={() => setModalOpen(false)}
        okText="保存"
        styles={{ content: { borderRadius: 20, padding: 24 } }}
        okButtonProps={{
          style: {
            background: '#007AFF',
            borderColor: '#007AFF',
            borderRadius: 8,
            height: 40,
            paddingInline: 24,
            fontWeight: 600,
          },
        }}
        cancelButtonProps={{ style: { borderRadius: 8, height: 40 } }}
      >
        <Form form={form} layout="vertical" style={{ marginTop: 16 }}>
          <Form.Item
            name="name"
            label={<span style={{ color: '#1D1D1F', fontWeight: 500 }}>套餐名称</span>}
            rules={[{ required: true, message: '请输入名称' }]}
          >
            <Input placeholder="如：基础套餐" style={{ borderRadius: 8 }} />
          </Form.Item>
          <Form.Item
            name="credits"
            label={<span style={{ color: '#1D1D1F', fontWeight: 500 }}>积分数量</span>}
            rules={[{ required: true, message: '请输入积分' }]}
          >
            <InputNumber min={1} style={{ width: '100%', borderRadius: 8 }} placeholder="100" />
          </Form.Item>
          <Form.Item
            name="price"
            label={<span style={{ color: '#1D1D1F', fontWeight: 500 }}>价格</span>}
            rules={[{ required: true, message: '请输入价格' }]}
          >
            <InputNumber min={0.01} step={0.01} style={{ width: '100%', borderRadius: 8 }} placeholder="9.9" />
          </Form.Item>
          <Form.Item
            name="price_unit"
            label={<span style={{ color: '#1D1D1F', fontWeight: 500 }}>货币单位</span>}
          >
            <Input placeholder="CNY" style={{ borderRadius: 8 }} />
          </Form.Item>
          <Form.Item
            name="sort_order"
            label={<span style={{ color: '#1D1D1F', fontWeight: 500 }}>排序（越小越靠前）</span>}
          >
            <InputNumber min={0} style={{ width: '100%', borderRadius: 8 }} />
          </Form.Item>
          <Form.Item
            name="is_active"
            label={<span style={{ color: '#1D1D1F', fontWeight: 500 }}>启用</span>}
            valuePropName="checked"
          >
            <Switch />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}

export default CreditPackagesPage;
