import { useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import {
  Button, Card, Empty, Input, Tag, Tooltip, Segmented, Space, Result,
} from 'antd'
import {
  ArrowLeftOutlined,
  EnvironmentOutlined,
  StarFilled,
  MedicineBoxOutlined,
  TeamOutlined,
  ExperimentOutlined,
  PhoneOutlined,
  GlobalOutlined,
  SearchOutlined,
  FilterOutlined,
  RightOutlined,
} from '@ant-design/icons'
import {
  PROVINCES,
  findProvince,
  type SampleHospital,
} from '../data/provinceHospitals'

type SortMode = 'rating' | 'beds' | 'founded'

export default function ProvinceHospitalsPage() {
  const navigate = useNavigate()
  const { province: slug } = useParams<{ province: string }>()
  const province = useMemo(() => findProvince(decodeURIComponent(slug || '')), [slug])

  const [keyword, setKeyword] = useState('')
  const [city, setCity] = useState<string>('all')
  const [sort, setSort] = useState<SortMode>('rating')

  if (!province) {
    return (
      <Result
        status="404"
        title="未找到该省份"
        subTitle="请返回全国地图重新选择。"
        extra={
          <Button type="primary" onClick={() => navigate('/')}>
            返回全国地图
          </Button>
        }
      />
    )
  }

  const cities = useMemo(() => {
    const set = new Set(province.hospitals.map((h) => h.city))
    return ['all', ...Array.from(set)]
  }, [province])

  const filtered: SampleHospital[] = useMemo(() => {
    const k = keyword.trim().toLowerCase()
    let list = province.hospitals.filter((h) => {
      if (city !== 'all' && h.city !== city) return false
      if (!k) return true
      return (
        h.name.toLowerCase().includes(k) ||
        h.specialties.some((s) => s.toLowerCase().includes(k))
      )
    })
    list = [...list].sort((a, b) => {
      if (sort === 'rating') return b.rating - a.rating
      if (sort === 'beds') return b.beds - a.beds
      return a.founded - b.founded
    })
    return list
  }, [province, keyword, city, sort])

  // Neighboring suggestions: 4 provinces sorted by tier3 count (excluding current)
  const neighbors = useMemo(
    () =>
      PROVINCES
        .filter((p) => p.name !== province.name)
        .sort((a, b) => b.tier3Count - a.tier3Count)
        .slice(0, 4),
    [province],
  )

  return (
    <div className="prov-page">
      {/* === Header / Hero === */}
      <div className={`prov-hero prov-hero--${province.kind}`}>
        <div className="prov-hero-bg" />
        <div className="prov-hero-content">
          <Button
            type="text"
            icon={<ArrowLeftOutlined />}
            className="prov-back"
            onClick={() => navigate('/')}
          >
            返回全国地图
          </Button>

          <div className="prov-hero-row">
            <div className="prov-hero-left">
              <div className="prov-hero-eyebrow">
                <EnvironmentOutlined /> {kindLabel(province.kind)} · {province.short}
              </div>
              <h1 className="prov-hero-title">{province.name}</h1>
              <p className="prov-hero-blurb">{province.blurb}</p>
            </div>

            <div className="prov-hero-stats">
              <HeroStat
                icon={<MedicineBoxOutlined />}
                label="三甲医院"
                value={province.tier3Count}
                unit="家"
              />
              <HeroStat
                icon={<TeamOutlined />}
                label="高级职称医生"
                value={province.topDoctors}
                unit="位"
              />
              <HeroStat
                icon={<ExperimentOutlined />}
                label="重点学科"
                value={province.keyDepartments}
                unit="个"
              />
            </div>
          </div>
        </div>
      </div>

      {/* === Toolbar === */}
      <Card className="prov-toolbar">
        <Space size="middle" wrap>
          <Input
            allowClear
            prefix={<SearchOutlined />}
            placeholder="搜索医院 / 科室"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            style={{ width: 260 }}
          />
          <Space size={6}>
            <FilterOutlined style={{ color: '#9aa7b3' }} />
            <Segmented
              value={city}
              onChange={(v) => setCity(String(v))}
              options={cities.map((c) => ({
                label: c === 'all' ? `全部城市 (${province.hospitals.length})` : c,
                value: c,
              }))}
            />
          </Space>
          <Space size={6}>
            <span className="prov-toolbar-label">排序</span>
            <Segmented
              value={sort}
              onChange={(v) => setSort(v as SortMode)}
              options={[
                { label: '评分', value: 'rating' },
                { label: '床位', value: 'beds' },
                { label: '建院年份', value: 'founded' },
              ]}
            />
          </Space>
        </Space>
      </Card>

      {/* === Hospital cards === */}
      {filtered.length === 0 ? (
        <Card>
          <Empty description="暂无匹配的三甲医院" />
        </Card>
      ) : (
        <div className="hosp-grid">
          {filtered.map((h, i) => (
            <HospitalCard key={h.name} h={h} rank={i + 1} />
          ))}
        </div>
      )}

      {/* === Neighbor suggestions === */}
      <Card title={<span><EnvironmentOutlined /> 也可以看看这些省份</span>} className="prov-near">
        <div className="prov-near-grid">
          {neighbors.map((p) => (
            <button
              key={p.name}
              className="prov-near-card"
              onClick={() => navigate(`/provinces/${encodeURIComponent(p.name)}`)}
            >
              <div className="prov-near-name">{p.name}</div>
              <div className="prov-near-meta">三甲 {p.tier3Count} 家 · 学科 {p.keyDepartments}</div>
              <RightOutlined className="prov-near-arrow" />
            </button>
          ))}
        </div>
      </Card>
    </div>
  )
}

/* --------------------------- Sub-components --------------------------- */

function HeroStat({
  icon, label, value, unit,
}: { icon: React.ReactNode; label: string; value: number; unit: string }) {
  return (
    <div className="prov-hero-stat">
      <div className="prov-hero-stat-icon">{icon}</div>
      <div>
        <div className="prov-hero-stat-v">
          {value.toLocaleString()}
          <span>{unit}</span>
        </div>
        <div className="prov-hero-stat-k">{label}</div>
      </div>
    </div>
  )
}

function HospitalCard({ h, rank }: { h: SampleHospital; rank: number }) {
  return (
    <div className="hosp-card">
      <div className="hosp-card-rank">{rank.toString().padStart(2, '0')}</div>
      <div className="hosp-card-head">
        <div className="hosp-card-name">{h.name}</div>
        <div className="hosp-card-tags">
          <Tag color="cyan" className="hosp-card-tag-level">{h.level}</Tag>
          <Tag color={h.is_public ? 'blue' : 'gold'}>{h.is_public ? '公立' : '民营/特色'}</Tag>
        </div>
      </div>

      <div className="hosp-card-meta">
        <span><EnvironmentOutlined /> {h.city}</span>
        <span><StarFilled style={{ color: '#f59e0b' }} /> {h.rating.toFixed(1)}</span>
        <span>{h.beds.toLocaleString()} 床</span>
        <span>{h.founded} 年建院</span>
      </div>

      <div className="hosp-card-specs">
        {h.specialties.map((s) => (
          <span key={s} className="hosp-card-spec">{s}</span>
        ))}
      </div>

      <div className="hosp-card-foot">
        <Tooltip title="预约电话（示例）">
          <span className="hosp-card-link"><PhoneOutlined /> 预约</span>
        </Tooltip>
        <Tooltip title="医院官网（示例）">
          <span className="hosp-card-link"><GlobalOutlined /> 官网</span>
        </Tooltip>
        <span className="hosp-card-spacer" />
        <Button type="link" size="small">
          详情 <RightOutlined />
        </Button>
      </div>
    </div>
  )
}

function kindLabel(kind: 'province' | 'municipality' | 'autonomous' | 'sar') {
  return kind === 'autonomous' ? '自治区' : kind === 'sar' ? '特别行政区' : kind === 'municipality' ? '直辖市' : '省'
}
