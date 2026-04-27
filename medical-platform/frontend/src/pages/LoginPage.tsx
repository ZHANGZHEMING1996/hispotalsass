import { useState } from 'react'
import { Form, Input, Button, Alert, Checkbox } from 'antd'
import {
  UserOutlined, LockOutlined, MedicineBoxFilled,
  SafetyCertificateOutlined, GlobalOutlined, ThunderboltOutlined,
} from '@ant-design/icons'
import { useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'

export default function LoginPage() {
  const { login } = useAuth()
  const nav = useNavigate()
  const loc = useLocation() as any
  const [loading, setLoading] = useState(false)
  const [err, setErr] = useState<string | null>(null)

  const onFinish = async (v: { email: string; password: string }) => {
    setLoading(true)
    setErr(null)
    try {
      await login(v.email, v.password)
      nav(loc.state?.from?.pathname || '/', { replace: true })
    } catch (e: any) {
      setErr(e?.response?.data?.detail || '登录失败，请检查账号或密码')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="login-page">
      {/* ============ 左侧：品牌区 ============ */}
      <div className="login-brand">
        {/* 装饰图案：医疗十字 + 圆点的网格 */}
        <svg
          className="login-brand-pattern"
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 600 800"
          preserveAspectRatio="xMidYMid slice"
          aria-hidden
        >
          <defs>
            <pattern id="cross" width="80" height="80" patternUnits="userSpaceOnUse">
              <g fill="#ffffff" fillOpacity="0.7">
                <rect x="36" y="20" width="8" height="40" rx="1.5" />
                <rect x="20" y="36" width="40" height="8" rx="1.5" />
              </g>
              <circle cx="0" cy="0" r="2" fill="#ffffff" fillOpacity="0.55" />
              <circle cx="80" cy="80" r="2" fill="#ffffff" fillOpacity="0.55" />
            </pattern>
            <radialGradient id="halo" cx="20%" cy="20%" r="60%">
              <stop offset="0%" stopColor="#fff" stopOpacity="0.18" />
              <stop offset="100%" stopColor="#fff" stopOpacity="0" />
            </radialGradient>
          </defs>
          <rect width="600" height="800" fill="url(#cross)" />
          <rect width="600" height="800" fill="url(#halo)" />
          {/* 大装饰：心电图线 */}
          <path
            d="M 0 620 L 120 620 L 150 580 L 180 660 L 210 540 L 240 620 L 360 620 L 390 580 L 420 660 L 450 540 L 480 620 L 600 620"
            fill="none"
            stroke="#80e0d6"
            strokeWidth="3"
            strokeOpacity="0.55"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>

        <div className="login-brand-content">
          <div className="login-logo">
            <MedicineBoxFilled />
          </div>
          <h1>
            全国医疗信息<br />聚合平台
          </h1>
          <p className="login-brand-sub">
            汇集全国三甲医院与权威专家数据，<br />
            为您智能匹配最适合的就医方案。
          </p>

          <ul className="login-features">
            <li>
              <GlobalOutlined />
              <span>覆盖全国 30+ 省市优质医疗资源</span>
            </li>
            <li>
              <SafetyCertificateOutlined />
              <span>权威三甲医院专家信息核验</span>
            </li>
            <li>
              <ThunderboltOutlined />
              <span>AI 智能匹配 · 一键找到对的医生</span>
            </li>
          </ul>
        </div>

        <div className="login-brand-footer">
          © 2026 Medical Platform · 让每一次就医选择都更有据可依
        </div>
      </div>

      {/* ============ 右侧：表单区 ============ */}
      <div className="login-form-wrap">
        <div className="login-form-card">
          <div className="login-form-header">
            <h2>欢迎回来 👋</h2>
            <p>请使用您的账号登录系统</p>
          </div>

          {err && (
            <Alert
              type="error"
              showIcon
              message={err}
              style={{ marginBottom: 18, borderRadius: 8 }}
              closable
              onClose={() => setErr(null)}
            />
          )}

          <Form
            layout="vertical"
            onFinish={onFinish}
            initialValues={{
              email: 'admin@local.com',
              password: 'admin123',
              remember: true,
            }}
            requiredMark={false}
            size="large"
          >
            <Form.Item
              label="账号"
              name="email"
              rules={[
                { required: true, message: '请输入邮箱' },
                { type: 'email', message: '邮箱格式不正确' },
              ]}
            >
              <Input
                prefix={<UserOutlined style={{ color: '#9aa7b3' }} />}
                placeholder="请输入邮箱地址"
                autoComplete="username"
              />
            </Form.Item>

            <Form.Item
              label="密码"
              name="password"
              rules={[{ required: true, message: '请输入密码' }]}
            >
              <Input.Password
                prefix={<LockOutlined style={{ color: '#9aa7b3' }} />}
                placeholder="请输入登录密码"
                autoComplete="current-password"
              />
            </Form.Item>

            <Form.Item style={{ marginBottom: 14 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <Form.Item name="remember" valuePropName="checked" noStyle>
                  <Checkbox>保持登录</Checkbox>
                </Form.Item>
                <a style={{ color: 'var(--c-primary)', fontSize: 13 }}>忘记密码？</a>
              </div>
            </Form.Item>

            <Button
              type="primary"
              htmlType="submit"
              size="large"
              block
              loading={loading}
              className="login-submit-btn"
            >
              登 录
            </Button>
          </Form>

          <div className="login-default-accounts">
            <div className="label">🔑 测试账号（开发环境）</div>
            <div style={{ lineHeight: 1.9 }}>
              管理员 <code>admin@local.com</code> / <code>admin123</code>
              <br />
              普通用户 <code>user@local.com</code> / <code>user123</code>
            </div>
          </div>
        </div>

        <div className="login-footer">登录即视为同意《用户协议》与《隐私政策》</div>
      </div>
    </div>
  )
}
