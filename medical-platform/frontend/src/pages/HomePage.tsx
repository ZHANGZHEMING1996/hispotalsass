import { useEffect, useState } from 'react'
import { Card, Form, Select, Input, Button, Table, Tag, Row, Col, Space } from 'antd'
import { SearchOutlined, ReloadOutlined, EnvironmentOutlined } from '@ant-design/icons'
import { Link } from 'react-router-dom'
import { api } from '../api/client'
import type { Hospital, Department, PageResp } from '../types'

const LEVELS = ['三甲', '三乙', '二甲', '二乙']

export default function HomePage() {
  const [provinces, setProvinces] = useState<string[]>([])
  const [cities, setCities] = useState<string[]>([])
  const [departments, setDepartments] = useState<Department[]>([])
  const [data, setData] = useState<PageResp<Hospital>>({ total: 0, page: 1, size: 20, items: [] })
  const [loading, setLoading] = useState(false)
  const [form] = Form.useForm()

  useEffect(() => {
    api.get<string[]>('/regions/provinces').then((r) => setProvinces(r.data))
    api.get<Department[]>('/departments').then((r) => setDepartments(r.data))
    fetchHospitals(1)
  }, [])

  const onProvinceChange = async (province?: string) => {
    form.setFieldValue('city', undefined)
    setCities([])
    if (!province) return
    const r = await api.get<string[]>('/regions/cities', { params: { province } })
    setCities(r.data)
  }

  const fetchHospitals = async (page = 1, size = 20) => {
    setLoading(true)
    try {
      const v = form.getFieldsValue()
      const params: Record<string, any> = { page, size }
      if (v.province) params.province = v.province
      if (v.city) params.city = v.city
      if (v.level) params.level = v.level
      if (v.department) params.department = v.department
      if (v.keyword) params.keyword = v.keyword
      const r = await api.get<PageResp<Hospital>>('/hospitals', { params })
      setData(r.data)
    } finally {
      setLoading(false)
    }
  }

  const onReset = () => {
    form.resetFields()
    setCities([])
    fetchHospitals(1)
  }

  const columns = [
    {
      title: '医院名称',
      dataIndex: 'name',
      render: (v: string, r: Hospital) => (
        <Link to={`/hospitals/${r.id}`} className="row-link">
          {v}
        </Link>
      ),
    },
    {
      title: '所在地',
      width: 180,
      render: (_: any, r: Hospital) => (
        <span style={{ color: '#5a6776' }}>
          <EnvironmentOutlined style={{ marginRight: 4, color: '#9aa7b3' }} />
          {r.province} {r.city}
        </span>
      ),
    },
    {
      title: '等级',
      dataIndex: 'level',
      width: 90,
      render: (v: string) => v && <Tag className="tag-level">{v}</Tag>,
    },
    { title: '类型', dataIndex: 'type', width: 110 },
    {
      title: '优势学科',
      dataIndex: 'tags',
      render: (tags?: string[] | null) =>
        (tags || []).map((t) => (
          <Tag key={t} className="tag-dept" style={{ marginRight: 6 }}>
            {t}
          </Tag>
        )),
    },
    {
      title: '评分',
      dataIndex: 'rating',
      width: 100,
      render: (v?: number | null) => (v != null ? <Tag className="tag-rating">⭐ {v}</Tag> : '—'),
    },
  ]

  return (
    <>
      {/* Hero 搜索区 */}
      <div className="search-hero">
        <h2 className="search-hero-title">查询全国医院</h2>
        <p className="search-hero-sub">按省市、等级、科室或关键词筛选，找到适合您的就医选择</p>

        <Form form={form} layout="vertical" onFinish={() => fetchHospitals(1)}>
          <Row gutter={16}>
            <Col xs={24} sm={12} md={5}>
              <Form.Item label="省份" name="province" style={{ marginBottom: 12 }}>
                <Select
                  placeholder="选择省份"
                  allowClear
                  options={provinces.map((p) => ({ label: p, value: p }))}
                  onChange={onProvinceChange}
                />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12} md={5}>
              <Form.Item label="城市" name="city" style={{ marginBottom: 12 }}>
                <Select
                  placeholder="选择城市"
                  allowClear
                  options={cities.map((c) => ({ label: c, value: c }))}
                  disabled={cities.length === 0}
                />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12} md={4}>
              <Form.Item label="等级" name="level" style={{ marginBottom: 12 }}>
                <Select
                  placeholder="医院等级"
                  allowClear
                  options={LEVELS.map((l) => ({ label: l, value: l }))}
                />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12} md={4}>
              <Form.Item label="科室" name="department" style={{ marginBottom: 12 }}>
                <Select
                  placeholder="选择科室"
                  allowClear
                  showSearch
                  options={departments.map((d) => ({ label: d.name, value: d.name }))}
                />
              </Form.Item>
            </Col>
            <Col xs={24} sm={24} md={6}>
              <Form.Item label="关键词" name="keyword" style={{ marginBottom: 12 }}>
                <Input placeholder="医院名 / 标签 模糊搜索" allowClear />
              </Form.Item>
            </Col>
          </Row>

          <Space>
            <Button
              type="primary"
              htmlType="submit"
              icon={<SearchOutlined />}
              loading={loading}
              size="large"
              style={{ minWidth: 120 }}
            >
              查询
            </Button>
            <Button onClick={onReset} icon={<ReloadOutlined />} size="large">
              重置
            </Button>
          </Space>
        </Form>
      </div>

      {/* 结果列表 */}
      <Card
        title={
          <span>
            医院列表 <span style={{ color: '#9aa7b3', fontWeight: 400, fontSize: 13 }}>共 {data.total} 条</span>
          </span>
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
            showSizeChanger: true,
            showTotal: (t) => `共 ${t} 条`,
            onChange: (p, s) => fetchHospitals(p, s),
          }}
        />
      </Card>
    </>
  )
}
