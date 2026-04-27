import { Layout, Menu, Avatar, Dropdown, Tag } from 'antd'
import {
  UserOutlined, LogoutOutlined, HomeOutlined, SettingOutlined,
  MedicineBoxFilled, DownOutlined, GlobalOutlined,
} from '@ant-design/icons'
import { Link, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'

const { Header, Content } = Layout

export default function AppLayout() {
  const { user, logout } = useAuth()
  const location = useLocation()

  const items = [
    { key: '/', icon: <GlobalOutlined />, label: <Link to="/">全国地图</Link> },
    { key: '/search', icon: <HomeOutlined />, label: <Link to="/search">医院查询</Link> },
  ]
  if (user?.role === 'admin') {
    items.push({
      key: '/admin/hospitals',
      icon: <SettingOutlined />,
      label: <Link to="/admin/hospitals">医院维护</Link>,
    })
  }

  const selected =
    items
      .map((i) => i.key)
      .filter((k) => location.pathname === k || location.pathname.startsWith(k + '/'))
      .pop() || '/'

  const roleLabel =
    user?.role === 'admin' ? '管理员' : user?.role === 'paid' ? '付费会员' : '免费用户'
  const roleColor = user?.role === 'admin' ? 'gold' : user?.role === 'paid' ? 'cyan' : 'blue'

  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Header className="app-layout-header">
        <Link to="/" className="app-brand">
          <span className="app-brand-icon">
            <MedicineBoxFilled />
          </span>
          <span>医疗信息聚合平台</span>
        </Link>

        <Menu mode="horizontal" selectedKeys={[selected]} items={items} />

        <Dropdown
          menu={{
            items: [
              { key: 'profile', icon: <UserOutlined />, label: user?.email, disabled: true },
              { type: 'divider' },
              { key: 'logout', icon: <LogoutOutlined />, label: '退出登录', onClick: logout },
            ],
          }}
        >
          <div className="app-user-area">
            <Avatar
              size="small"
              style={{
                background: 'linear-gradient(135deg, #005eb8 0%, #00a499 100%)',
                color: '#fff',
              }}
              icon={<UserOutlined />}
            />
            <span style={{ fontWeight: 500 }}>{user?.full_name || user?.email}</span>
            <Tag color={roleColor} style={{ margin: 0 }}>{roleLabel}</Tag>
            <DownOutlined style={{ fontSize: 11, color: '#9aa7b3' }} />
          </div>
        </Dropdown>
      </Header>

      <Content className="app-content">
        <div className="page-wrap">
          <Outlet />
        </div>
      </Content>
    </Layout>
  )
}
