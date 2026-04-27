import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { ConfigProvider, App as AntApp } from 'antd'
import zhCN from 'antd/locale/zh_CN'

import { AuthProvider } from './auth/AuthContext'
import { ProtectedRoute } from './auth/ProtectedRoute'
import AppLayout from './components/AppLayout'
import LoginPage from './pages/LoginPage'
import HomePage from './pages/HomePage'
import MapHomePage from './pages/MapHomePage'
import ProvinceHospitalsPage from './pages/ProvinceHospitalsPage'
import HospitalDetailPage from './pages/HospitalDetailPage'
import AdminHospitalsPage from './pages/AdminHospitalsPage'

export default function App() {
  return (
    <ConfigProvider
      locale={zhCN}
      theme={{
        token: {
          colorPrimary: '#005eb8',
          colorInfo: '#005eb8',
          colorSuccess: '#00a499',
          colorBgLayout: '#f4f7fa',
          colorTextHeading: '#1a3a52',
          colorText: '#1a3a52',
          colorTextSecondary: '#6b7c8a',
          borderRadius: 8,
          fontFamily:
            "-apple-system, BlinkMacSystemFont, 'PingFang SC', 'Microsoft YaHei', 'Helvetica Neue', sans-serif",
        },
        components: {
          Layout: { headerBg: '#ffffff', headerHeight: 64 },
          Button: { primaryShadow: 'none', controlHeightLG: 46 },
          Input: { controlHeight: 40 },
          Select: { controlHeight: 40 },
          Card: { headerBg: 'transparent' },
          Table: { headerBg: '#f7f9fb', rowHoverBg: '#f4f9ff' },
        },
      }}
    >
      <AntApp>
        <AuthProvider>
          <BrowserRouter>
            <Routes>
              <Route path="/login" element={<LoginPage />} />
              <Route
                element={
                  <ProtectedRoute>
                    <AppLayout />
                  </ProtectedRoute>
                }
              >
                <Route path="/" element={<MapHomePage />} />
                <Route path="/search" element={<HomePage />} />
                <Route path="/provinces/:province" element={<ProvinceHospitalsPage />} />
                <Route path="/hospitals/:id" element={<HospitalDetailPage />} />
                <Route
                  path="/admin/hospitals"
                  element={
                    <ProtectedRoute requireAdmin>
                      <AdminHospitalsPage />
                    </ProtectedRoute>
                  }
                />
              </Route>
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </BrowserRouter>
        </AuthProvider>
      </AntApp>
    </ConfigProvider>
  )
}
