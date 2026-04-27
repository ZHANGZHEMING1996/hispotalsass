import { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { Card, Descriptions, Tag, Table, Space, Button, Spin } from 'antd'
import {
  ArrowLeftOutlined, EnvironmentOutlined, PhoneOutlined,
  GlobalOutlined, BankOutlined,
} from '@ant-design/icons'
import { api } from '../api/client'
import type { Hospital, Doctor, PageResp } from '../types'

export default function HospitalDetailPage() {
  const { id } = useParams()
  const [hospital, setHospital] = useState<Hospital | null>(null)
  const [doctors, setDoctors] = useState<Doctor[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!id) return
    Promise.all([
      api.get<Hospital>(`/hospitals/${id}`),
      api.get<PageResp<Doctor>>('/doctors', { params: { hospital_id: id, size: 50 } }),
    ])
      .then(([h, d]) => {
        setHospital(h.data)
        setDoctors(d.data.items)
      })
      .finally(() => setLoading(false))
  }, [id])

  if (loading)
    return (
      <div style={{ display: 'flex', justifyContent: 'center', padding: 80 }}>
        <Spin size="large" />
      </div>
    )
  if (!hospital) return <div>医院不存在</div>

  const columns = [
    { title: '姓名', dataIndex: 'name', width: 120, render: (v: string) => <strong>{v}</strong> },
    {
      title: '职称',
      dataIndex: 'title',
      width: 130,
      render: (v: string) => v && <Tag className="tag-dept">{v}</Tag>,
    },
    {
      title: '擅长领域',
      dataIndex: 'specialty_tags',
      render: (tags?: string[] | null) =>
        (tags || []).map((t) => (
          <Tag key={t} className="tag-skill" style={{ marginRight: 6 }}>
            {t}
          </Tag>
        )),
    },
    { title: '从业年限', dataIndex: 'experience_years', width: 100, render: (v: number) => `${v} 年` },
    {
      title: '评分',
      dataIndex: 'rating',
      width: 100,
      render: (v?: number | null) => (v != null ? <Tag className="tag-rating">⭐ {v}</Tag> : '—'),
    },
  ]

  return (
    <Space direction="vertical" size="large" style={{ width: '100%' }}>
      <Link to="/">
        <Button icon={<ArrowLeftOutlined />}>返回列表</Button>
      </Link>

      {/* hero */}
      <div className="detail-hero">
        <Space size="middle" wrap>
          {hospital.level && <Tag>{hospital.level}</Tag>}
          {hospital.type && <Tag>{hospital.type}</Tag>}
          <Tag>{hospital.is_public ? '公立医院' : '私立医院'}</Tag>
        </Space>
        <h1 style={{ marginTop: 16 }}>
          <BankOutlined style={{ marginRight: 12, opacity: 0.85 }} />
          {hospital.name}
        </h1>
        <Space size="large" wrap style={{ color: 'rgba(255,255,255,.85)', fontSize: 14 }}>
          <span>
            <EnvironmentOutlined style={{ marginRight: 6 }} />
            {hospital.province} {hospital.city}
          </span>
          {hospital.phone && (
            <span>
              <PhoneOutlined style={{ marginRight: 6 }} />
              {hospital.phone}
            </span>
          )}
          {hospital.website && (
            <a
              href={hospital.website}
              target="_blank"
              rel="noreferrer"
              style={{ color: '#bfeae5' }}
            >
              <GlobalOutlined style={{ marginRight: 6 }} />
              {hospital.website}
            </a>
          )}
          {hospital.rating != null && <Tag>⭐ {hospital.rating}</Tag>}
        </Space>
      </div>

      {/* 基本信息 */}
      <Card title="医院信息">
        <Descriptions column={2} colon={false} labelStyle={{ color: '#6b7c8a', width: 100 }}>
          <Descriptions.Item label="详细地址" span={2}>
            {hospital.address || '暂无'}
          </Descriptions.Item>
          <Descriptions.Item label="优势学科" span={2}>
            {(hospital.tags || []).length > 0
              ? (hospital.tags || []).map((t) => (
                  <Tag key={t} className="tag-dept" style={{ marginRight: 6 }}>
                    {t}
                  </Tag>
                ))
              : '暂无'}
          </Descriptions.Item>
          <Descriptions.Item label="医院简介" span={2}>
            {hospital.description || '暂无'}
          </Descriptions.Item>
        </Descriptions>
      </Card>

      {/* 医生 */}
      <Card
        title={
          <span>
            在职医生{' '}
            <span style={{ color: '#9aa7b3', fontWeight: 400, fontSize: 13 }}>
              共 {doctors.length} 位
            </span>
          </span>
        }
      >
        <Table<Doctor>
          rowKey="id"
          columns={columns as any}
          dataSource={doctors}
          pagination={false}
          locale={{ emptyText: '暂无医生信息' }}
        />
      </Card>
    </Space>
  )
}
