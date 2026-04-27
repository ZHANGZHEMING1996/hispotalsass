import { useMemo } from 'react'
import { Card, Tooltip } from 'antd'
import {
  MedicineBoxOutlined,
  TeamOutlined,
  ExperimentOutlined,
  EnvironmentOutlined,
  RightOutlined,
  ThunderboltFilled,
  HeartFilled,
  StarFilled,
} from '@ant-design/icons'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import {
  PROVINCES,
  NATIONAL_SUMMARY,
} from '../data/provinceHospitals'
import ChinaGeoMap from '../components/ChinaGeoMap'

export default function MapHomePage() {
  const navigate = useNavigate()
  const { user } = useAuth()

  const top5 = useMemo(
    () => [...PROVINCES].sort((a, b) => b.tier3Count - a.tier3Count).slice(0, 5),
    [],
  )
  const minCount = useMemo(() => Math.min(...PROVINCES.map((p) => p.tier3Count)), [])
  const maxCount = useMemo(() => Math.max(...PROVINCES.map((p) => p.tier3Count)), [])

  const goProvince = (fullName: string) => {
    navigate(`/provinces/${encodeURIComponent(fullName)}`)
  }

  return (
    <div className="map-page">
      {/* === Hero === */}
      <div className="map-hero">
        <div className="map-hero-text">
          <div className="map-hero-eyebrow">
            <ThunderboltFilled /> 全国医疗资源 · 实时聚合
          </div>
          <h1 className="map-hero-title">
            欢迎回来，{user?.full_name || user?.email?.split('@')[0] || '同行'}
          </h1>
          <p className="map-hero-sub">
            点击任意省份，查看该省 <b>三甲医院</b> 详情、重点学科、专家团队与就医路径。
          </p>
        </div>

        <div className="map-hero-stats">
          <StatCard
            icon={<EnvironmentOutlined />}
            label="覆盖省级行政区"
            value={NATIONAL_SUMMARY.totalProvinces}
            unit="个"
            tone="indigo"
          />
          <StatCard
            icon={<MedicineBoxOutlined />}
            label="三甲医院总数"
            value={NATIONAL_SUMMARY.totalTier3}
            unit="家"
            tone="teal"
          />
          <StatCard
            icon={<TeamOutlined />}
            label="高级职称医生"
            value={NATIONAL_SUMMARY.totalDoctors}
            unit="位"
            tone="violet"
          />
          <StatCard
            icon={<ExperimentOutlined />}
            label="重点学科"
            value={NATIONAL_SUMMARY.totalKeyDepts}
            unit="个"
            tone="amber"
          />
        </div>
      </div>

      {/* === Map + side panel === */}
      <div className="map-grid">
        {/* ECharts China map */}
        <Card
          className="map-card"
          title={
            <div className="map-card-title">
              <span className="map-card-title-text">
                <HeartFilled style={{ color: '#00a499' }} /> 全国三甲医院分布图
              </span>
              <Legend min={minCount} max={maxCount} />
            </div>
          }
        >
          <div className="map-svg-wrap">
            <ChinaGeoMap height={540} onProvinceClick={goProvince} />
          </div>

          <div className="map-foot">
            <span className="map-foot-tip">
              色彩深浅代表 三甲医院 数量 · 鼠标悬浮查看详情 · 点击省份钻取
            </span>
          </div>
        </Card>

        {/* Side panel */}
        <div className="map-side">
          <Card
            className="map-side-card"
            title={
              <span>
                <StarFilled style={{ color: '#f59e0b' }} /> 三甲数量 · 省份榜
              </span>
            }
          >
            <ul className="rank-list">
              {top5.map((p, i) => (
                <li key={p.name} onClick={() => goProvince(p.name)}>
                  <span className={`rank-num rank-${i + 1}`}>{i + 1}</span>
                  <div className="rank-body">
                    <div className="rank-name">{p.name}</div>
                    <div className="rank-meta">
                      重点学科 {p.keyDepartments} · 高职医生 {p.topDoctors}
                    </div>
                  </div>
                  <div className="rank-bar">
                    <div
                      className="rank-bar-fill"
                      style={{ width: `${(p.tier3Count / maxCount) * 100}%` }}
                    />
                    <span>{p.tier3Count}</span>
                  </div>
                </li>
              ))}
            </ul>
          </Card>

          <Card className="map-side-card" title="快捷入口">
            <div className="quick-grid">
              <QuickAction
                tone="teal"
                icon={<MedicineBoxOutlined />}
                title="搜索全国医院"
                desc="按省、市、等级、科室、关键词组合检索"
                onClick={() => navigate('/search')}
              />
              <QuickAction
                tone="indigo"
                icon={<TeamOutlined />}
                title="名医专家"
                desc="主任医师 / 副主任医师 · 优势学科匹配"
                onClick={() => navigate('/search')}
              />
              <QuickAction
                tone="violet"
                icon={<ExperimentOutlined />}
                title="重点学科地图"
                desc="国家临床重点专科 + 区域医疗中心"
                onClick={() => navigate('/search')}
              />
              <QuickAction
                tone="amber"
                icon={<ThunderboltFilled />}
                title="AI 智能推荐"
                desc="基于症状、地区、预算的就医路径建议"
                onClick={() => navigate('/search')}
              />
            </div>
          </Card>
        </div>
      </div>
    </div>
  )
}

/* ----------------------------- Sub-components ----------------------------- */

function StatCard({
  icon,
  label,
  value,
  unit,
  tone,
}: {
  icon: React.ReactNode
  label: string
  value: number
  unit: string
  tone: 'teal' | 'indigo' | 'violet' | 'amber'
}) {
  return (
    <div className={`stat-card stat-${tone}`}>
      <div className="stat-card-icon">{icon}</div>
      <div className="stat-card-body">
        <div className="stat-card-value">
          {value.toLocaleString()}
          <span className="stat-card-unit">{unit}</span>
        </div>
        <div className="stat-card-label">{label}</div>
      </div>
    </div>
  )
}

function Legend({ min, max }: { min: number; max: number }) {
  return (
    <Tooltip title={`从 ${min} 家到 ${max} 家`}>
      <div className="map-legend">
        <span className="map-legend-label">少</span>
        <span className="map-legend-bar" />
        <span className="map-legend-label">多</span>
      </div>
    </Tooltip>
  )
}

function QuickAction({
  tone,
  icon,
  title,
  desc,
  onClick,
}: {
  tone: 'teal' | 'indigo' | 'violet' | 'amber'
  icon: React.ReactNode
  title: string
  desc: string
  onClick: () => void
}) {
  return (
    <button className={`quick quick-${tone}`} onClick={onClick}>
      <span className="quick-icon">{icon}</span>
      <span className="quick-text">
        <span className="quick-title">{title}</span>
        <span className="quick-desc">{desc}</span>
      </span>
      <RightOutlined className="quick-arrow" />
    </button>
  )
}
