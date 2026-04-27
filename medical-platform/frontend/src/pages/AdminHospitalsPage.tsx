import { useEffect, useState } from 'react'
import {
  Card, Table, Button, Space, Modal, Form, Input, Select, Switch,
  InputNumber, Tag, Popconfirm, message,
} from 'antd'
import { PlusOutlined, EditOutlined, DeleteOutlined } from '@ant-design/icons'
import { api } from '../api/client'
import type { Hospital, HospitalCreate, PageResp } from '../types'

const LEVELS = ['三甲', '三乙', '二甲', '二乙']
const TYPES = ['综合医院', '专科医院', '中医院', '妇幼保健院']

export default function AdminHospitalsPage() {
  const [data, setData] = useState<PageResp<Hospital>>({ total: 0, page: 1, size: 20, items: [] })
  const [loading, setLoading] = useState(false)
  const [provinces, setProvinces] = useState<string[]>([])
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<Hospital | null>(null)
  const [form] = Form.useForm<HospitalCreate>()

  useEffect(() => {
    api.get<string[]>('/regions/provinces').then((r) => setProvinces(r.data))
    fetchData(1)
  }, [])

  const fetchData = async (page = 1, size = 20) => {
    setLoading(true)
    try {
      const r = await api.get<PageResp<Hospital>>('/hospitals', { params: { page, size } })
      setData(r.data)
    } finally {
      setLoading(false)
    }
  }

  const onAdd = () => {
    setEditing(null)
    form.resetFields()
    form.setFieldsValue({ is_public: true })
    setOpen(true)
  }

  const onEdit = (h: Hospital) => {
    setEditing(h)
    form.setFieldsValue({
      ...h,
      tags: (h.tags || []) as any,
    })
    setOpen(true)
  }

  const onSubmit = async () => {
    const v = await form.validateFields()
    try {
      if (editing) {
        await api.put(`/hospitals/${editing.id}`, v)
        message.success('更新成功')
      } else {
        await api.post('/hospitals', v)
        message.success('创建成功')
      }
      setOpen(false)
      fetchData(data.page, data.size)
    } catch {
      /* axios interceptor 已经弹错 */
    }
  }

  const onDelete = async (id: number) => {
    await api.delete(`/hospitals/${id}`)
    message.success('已删除')
    fetchData(data.page, data.size)
  }

  const columns = [
    { title: 'ID', dataIndex: 'id', width: 60 },
    { title: '名称', dataIndex: 'name', render: (v: string) => <strong>{v}</strong> },
    {
      title: '地区',
      render: (_: any, r: Hospital) => `${r.province} ${r.city}`,
      width: 160,
    },
    { title: '等级', dataIndex: 'level', width: 80, render: (v: string) => v && <Tag className="tag-level">{v}</Tag> },
    { title: '类型', dataIndex: 'type', width: 110 },
    {
      title: '性质',
      dataIndex: 'is_public',
      width: 80,
      render: (v: boolean) =>
        v ? <Tag className="tag-skill">公立</Tag> : <Tag>私立</Tag>,
    },
    {
      title: '操作',
      width: 160,
      render: (_: any, r: Hospital) => (
        <Space>
          <Button size="small" icon={<EditOutlined />} onClick={() => onEdit(r)}>
            编辑
          </Button>
          <Popconfirm title="确定删除？" onConfirm={() => onDelete(r.id)}>
            <Button size="small" danger icon={<DeleteOutlined />}>
              删除
            </Button>
          </Popconfirm>
        </Space>
      ),
    },
  ]

  return (
    <Card
      title={
        <span>
          医院维护
          <span style={{ color: '#9aa7b3', fontWeight: 400, fontSize: 13, marginLeft: 8 }}>
            管理员
          </span>
        </span>
      }
      extra={
        <Button type="primary" icon={<PlusOutlined />} onClick={onAdd} size="large">
          新增医院
        </Button>
      }
    >
      <Table<Hospital>
        rowKey="id"
        loading={loading}
        columns={columns as any}
        dataSource={data.items}
        pagination={{
          current: data.page,
          pageSize: data.size,
          total: data.total,
          onChange: (p, s) => fetchData(p, s),
        }}
      />

      <Modal
        title={editing ? '编辑医院' : '新增医院'}
        open={open}
        onCancel={() => setOpen(false)}
        onOk={onSubmit}
        okText="保存"
        width={720}
        destroyOnClose
      >
        <Form form={form} layout="vertical" preserve={false}>
          <Form.Item label="医院名称" name="name" rules={[{ required: true }]}>
            <Input placeholder="如：江苏省人民医院" />
          </Form.Item>
          <Space.Compact style={{ width: '100%' }}>
            <Form.Item
              label="省份"
              name="province"
              rules={[{ required: true }]}
              style={{ flex: 1, marginRight: 8 }}
            >
              <Select
                placeholder="选择省份"
                options={provinces.map((p) => ({ label: p, value: p }))}
              />
            </Form.Item>
            <Form.Item label="城市" name="city" rules={[{ required: true }]} style={{ flex: 1 }}>
              <Input placeholder="如：南京市" />
            </Form.Item>
          </Space.Compact>
          <Form.Item label="地址" name="address">
            <Input />
          </Form.Item>
          <Space.Compact style={{ width: '100%' }}>
            <Form.Item label="等级" name="level" style={{ flex: 1, marginRight: 8 }}>
              <Select allowClear options={LEVELS.map((l) => ({ label: l, value: l }))} />
            </Form.Item>
            <Form.Item label="类型" name="type" style={{ flex: 1, marginRight: 8 }}>
              <Select allowClear options={TYPES.map((t) => ({ label: t, value: t }))} />
            </Form.Item>
            <Form.Item label="公立" name="is_public" valuePropName="checked">
              <Switch />
            </Form.Item>
          </Space.Compact>
          <Space.Compact style={{ width: '100%' }}>
            <Form.Item label="电话" name="phone" style={{ flex: 1, marginRight: 8 }}>
              <Input />
            </Form.Item>
            <Form.Item label="网站" name="website" style={{ flex: 1, marginRight: 8 }}>
              <Input placeholder="https://..." />
            </Form.Item>
            <Form.Item label="评分" name="rating">
              <InputNumber min={0} max={5} step={0.1} style={{ width: 100 }} />
            </Form.Item>
          </Space.Compact>
          <Form.Item label="优势学科标签" name="tags" tooltip="回车确认每个标签">
            <Select mode="tags" placeholder="如：心血管强、肿瘤强" tokenSeparators={[',']} />
          </Form.Item>
          <Form.Item label="简介" name="description">
            <Input.TextArea rows={3} />
          </Form.Item>
        </Form>
      </Modal>
    </Card>
  )
}
