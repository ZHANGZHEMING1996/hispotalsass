export interface User {
  id: number
  email: string
  full_name?: string | null
  role: 'admin' | 'free' | 'paid'
  is_active: boolean
}

export interface LoginResp {
  access_token: string
  token_type: string
  role: User['role']
  email: string
  full_name?: string | null
}

export interface Hospital {
  id: number
  name: string
  province: string
  city: string
  address?: string | null
  level?: string | null
  type?: string | null
  is_public?: boolean
  phone?: string | null
  website?: string | null
  description?: string | null
  tags?: string[] | null
  rating?: number | null
}

export interface HospitalCreate
  extends Omit<Hospital, 'id'> {}

export interface Doctor {
  id: number
  name: string
  hospital_id: number
  department_id?: number | null
  title?: string | null
  gender?: string | null
  specialties?: string | null
  specialty_tags?: string[] | null
  experience_years?: number | null
  rating?: number | null
  is_verified?: boolean
}

export interface Department {
  id: number
  name: string
  category?: string | null
}

export interface PageResp<T> {
  total: number
  page: number
  size: number
  items: T[]
}
