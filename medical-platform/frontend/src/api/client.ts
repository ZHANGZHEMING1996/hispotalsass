import axios from 'axios'
import { message } from 'antd'

export const TOKEN_KEY = 'medical_token'

export const api = axios.create({
  baseURL: '/api/v1',
  timeout: 15000,
})

// 请求：自动带 token
api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY)
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

// 响应：401 跳登录；统一错误提示
api.interceptors.response.use(
  (resp) => resp,
  (err) => {
    const status = err?.response?.status
    const detail = err?.response?.data?.detail || err.message
    if (status === 401) {
      localStorage.removeItem(TOKEN_KEY)
      // 不在登录页时才跳
      if (!location.pathname.startsWith('/login')) {
        message.error('登录已过期，请重新登录')
        location.href = '/login'
      }
    } else if (status === 403) {
      message.error(detail || '没有权限')
    } else {
      message.error(typeof detail === 'string' ? detail : '请求失败')
    }
    return Promise.reject(err)
  }
)
