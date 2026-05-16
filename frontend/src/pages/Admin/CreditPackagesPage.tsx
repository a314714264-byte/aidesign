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
    },
    {
      title: '积分',
      dataIndex: 'credits',
      key: 'credits',
      render: (v: number) => <Tag color="blue">{v}</Tag>,
    },
    {
      title: '价格',
      dataIndex: 'price',
      key: 'price',
      render: (v: number, record: CreditPackageAdmin) => `¥${v} ${record.price_unit}`,
    },
    {
      title: '排序',
      dataIndex: 'sort_order',
      key: 'sort_order',
    },
    {
      title: '状态',
      dataIndex: 'is_active',
      key: 'is_active',
      render: (v: boolean) => v ? <Tag color="green">启用</Tag> : <Tag color="default">禁用</Tag>,
    },
    {
      title: '操作',
      key: 'action',
      render: (_: unknown, record: CreditPackageAdmin) => (
        <Space>
          <Button size="small" icon={<EditOutlined />} onClick={() => handleEdit(record)}>编辑</Button>
          <Popconfirm title="确定删除？" onConfirm={() => handleDelete(record.id)}>
            <Button size="small" danger icon={<DeleteOutlined />}>删除</Button>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 16 }}>
        <h2 style={{ margin: 0 }}>充值套餐管理</h2>
        <Button type="primary" icon={<PlusOutlined />} onClick={handleCreate} style={{ background: '#4F46E5', borderColor: '#4F46E5' }}>
          新增套餐
        </Button>
      </div>

      <Table
        columns={columns}
        dataSource={packages}
        rowKey="id"
        loading={loading}
        pagination={false}
      />

      <Modal
        title={editingPkg ? '编辑套餐' : '新增套餐'}
        open={modalOpen}
        onOk={handleSave}
        onCancel={() => setModalOpen(false)}
        okText="保存"
      >
        <Form form={form} layout="vertical">
          <Form.Item name="name" label="套餐名称" rules={[{ required: true, message: '请输入名称' }]}>
            <Input placeholder="如：基础套餐" />
          </Form.Item>
          <Form.Item name="credits" label="积分数量" rules={[{ required: true, message: '请输入积分' }]}>
            <InputNumber min={1} style={{ width: '100%' }} placeholder="100" />
          </Form.Item>
          <Form.Item name="price" label="价格" rules={[{ required: true, message: '请输入价格' }]}>
            <InputNumber min={0.01} step={0.01} style={{ width: '100%' }} placeholder="9.9" />
          </Form.Item>
          <Form.Item name="price_unit" label="货币单位">
            <Input placeholder="CNY" />
          </Form.Item>
          <Form.Item name="sort_order" label="排序（越小越靠前）">
            <InputNumber min={0} style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="is_active" label="启用" valuePropName="checked">
            <Switch />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}

export default CreditPackagesPage;
