import { useEffect, useRef, useState } from 'react'
import * as echarts from 'echarts'
import type { ECharts } from 'echarts'
import { Spin, Alert } from 'antd'
import { PROVINCES } from '../data/provinceHospitals'

/**
 * 真实中国省级行政区轮廓图（基于 DataV 公开 GeoJSON）
 * - 颜色按 三甲医院数量 热力着色
 * - hover 时高亮省份并显示自定义浮卡
 * - 点击触发 onProvinceClick(省全称)
 *
 * GeoJSON 来源：阿里 DataV 公开数据接口（https://datav.aliyun.com/portal/school/atlas/area_selector）
 * 该接口返回的 feature.name 为省级全称（如 "北京市" / "广西壮族自治区"），
 * 与本项目 PROVINCES 中的 name 字段一一对应。
 */

const GEO_URL =
  'https://geo.datav.aliyun.com/areas_v3/bound/100000_full.json'

type Props = {
  height?: number
  onProvinceClick?: (provinceFullName: string) => void
}

export default function ChinaGeoMap({ height = 540, onProvinceClick }: Props) {
  const containerRef = useRef<HTMLDivElement>(null)
  const chartRef = useRef<ECharts | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!containerRef.current) return
    let disposed = false
    const chart = echarts.init(containerRef.current)
    chartRef.current = chart

    fetch(GEO_URL)
      .then((r) => {
        if (!r.ok) throw new Error(`GeoJSON 加载失败 (HTTP ${r.status})`)
        return r.json()
      })
      .then((geo) => {
        if (disposed) return
        echarts.registerMap('china', geo)

        // 将我们的省级数据映射成 ECharts series data
        const data = PROVINCES.map((p) => ({
          name: p.name, // 必须与 GeoJSON feature.name 完全一致
          value: p.tier3Count,
        }))

        const minVal = Math.min(...PROVINCES.map((p) => p.tier3Count))
        const maxVal = Math.max(...PROVINCES.map((p) => p.tier3Count))

        chart.setOption({
          backgroundColor: 'transparent',
          tooltip: {
            trigger: 'item',
            backgroundColor: '#ffffff',
            borderColor: '#e6ebf0',
            borderWidth: 1,
            extraCssText:
              'box-shadow: 0 18px 40px rgba(15,41,66,.18); border-radius: 12px; padding: 12px 14px;',
            formatter: (params: any) => {
              const p = PROVINCES.find((x) => x.name === params.name)
              if (!p) {
                return `<div style="color:#1a3a52;font-weight:600;">${params.name}</div>
                        <div style="color:#9aa7b3;font-size:12px;margin-top:4px;">暂无示例数据</div>`
              }
              return `
                <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;">
                  <span style="color:#1a3a52;font-weight:600;font-size:14px;">${p.name}</span>
                  <span style="font-size:11px;padding:2px 8px;border-radius:100px;
                    background:#e6f7f5;color:#00857a;border:1px solid #b3e6e0;">
                    ${kindLabel(p.kind)}
                  </span>
                </div>
                <div style="color:#6b7c8a;font-size:12px;line-height:1.5;margin:6px 0 10px;
                  max-width:240px;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;">
                  ${p.blurb}
                </div>
                <div style="display:flex;gap:14px;padding-top:8px;border-top:1px dashed #e6ebf0;">
                  <div>
                    <div style="font-size:14px;font-weight:600;color:#1a3a52;">${p.tier3Count}</div>
                    <div style="font-size:11px;color:#9aa7b3;">三甲医院</div>
                  </div>
                  <div>
                    <div style="font-size:14px;font-weight:600;color:#1a3a52;">${p.topDoctors}</div>
                    <div style="font-size:11px;color:#9aa7b3;">高级医生</div>
                  </div>
                  <div>
                    <div style="font-size:14px;font-weight:600;color:#1a3a52;">${p.keyDepartments}</div>
                    <div style="font-size:11px;color:#9aa7b3;">重点学科</div>
                  </div>
                </div>
                <div style="margin-top:8px;font-size:11px;color:#00a499;">
                  点击查看该省三甲医院 →
                </div>
              `
            },
          },
          visualMap: {
            min: minVal,
            max: maxVal,
            text: ['多', '少'],
            realtime: false,
            calculable: true,
            inRange: {
              color: ['#eaf6f4', '#c5e9e3', '#7fd3c8', '#39bbac', '#0fa094', '#06796f'],
            },
            left: 16,
            bottom: 16,
            itemWidth: 12,
            itemHeight: 110,
            textStyle: { color: '#6b7c8a', fontSize: 11 },
          },
          geo: {
            map: 'china',
            roam: false,
            zoom: 1.18,
            top: 30,
            label: {
              show: false,
            },
            itemStyle: {
              areaColor: '#f4f9f8',
              borderColor: 'rgba(255,255,255,0.7)',
              borderWidth: 0.6,
              shadowBlur: 6,
              shadowColor: 'rgba(0,164,153,0.08)',
              shadowOffsetY: 2,
            },
            emphasis: {
              disabled: true,
            },
          },
          series: [
            {
              name: '三甲医院数量',
              type: 'map',
              map: 'china',
              roam: false,
              zoom: 1.18,
              top: 30,
              geoIndex: 0,
              label: {
                show: true,
                color: '#1a3a52',
                fontSize: 10,
                formatter: (params: any) => {
                  const p = PROVINCES.find((x) => x.name === params.name)
                  return p?.short || params.name
                },
              },
              emphasis: {
                label: {
                  show: true,
                  color: '#ffffff',
                  fontSize: 12,
                  fontWeight: 700,
                },
                itemStyle: {
                  areaColor: '#00a499',
                  borderColor: '#ffffff',
                  borderWidth: 1.5,
                  shadowBlur: 22,
                  shadowColor: 'rgba(0,164,153,0.55)',
                },
              },
              select: {
                disabled: true,
              },
              itemStyle: {
                borderColor: 'rgba(255,255,255,0.8)',
                borderWidth: 0.6,
              },
              data,
            },
          ],
        })

        chart.on('click', (params: any) => {
          if (params.componentType !== 'series') return
          const matched = PROVINCES.find((x) => x.name === params.name)
          if (matched && onProvinceClick) {
            onProvinceClick(matched.name)
          }
        })

        setLoading(false)
      })
      .catch((err) => {
        if (disposed) return
        console.error(err)
        setError(err?.message || '地图数据加载失败')
        setLoading(false)
      })

    const onResize = () => chart.resize()
    window.addEventListener('resize', onResize)
    return () => {
      disposed = true
      window.removeEventListener('resize', onResize)
      chart.dispose()
      chartRef.current = null
    }
    // 仅在挂载时初始化；onProvinceClick 通过闭包内 ref 绑定可避免重渲，但这里页面级用法重渲少，直接依赖即可
  }, [onProvinceClick])

  return (
    <div className="china-geomap">
      {error && (
        <div className="china-geomap-error">
          <Alert
            type="warning"
            showIcon
            message="地图数据加载失败"
            description={`${error}（请检查网络或防火墙是否拦截 geo.datav.aliyun.com）`}
          />
        </div>
      )}
      {loading && !error && (
        <div className="china-geomap-loading">
          <Spin tip="加载全国地图数据..." size="large" />
        </div>
      )}
      <div
        ref={containerRef}
        style={{
          width: '100%',
          height,
          opacity: loading || error ? 0 : 1,
          transition: 'opacity .3s ease',
        }}
      />
    </div>
  )
}

function kindLabel(kind: 'province' | 'municipality' | 'autonomous' | 'sar') {
  return kind === 'autonomous'
    ? '自治区'
    : kind === 'sar'
    ? '特别行政区'
    : kind === 'municipality'
    ? '直辖市'
    : '省'
}
