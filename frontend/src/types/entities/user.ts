export interface User {
  id: string
  email: string
  password: string  // 패스워드 필드 추가
  name: string
  company?: string
  phone?: string  // 휴대폰 번호 필드 추가
  type: 'enterprise' | 'local' | 'admin'
  createdAt: string
}

export interface Admin {
  id: string
  email: string
  password: string // 해시 처리 예정
  name: string
  role: 'super_admin' | 'admin' | 'manager'
  permissions?: Permission[]
  lastLoginAt?: string
  createdAt: string
  updatedAt: string
}

export interface Permission {
  resource: string
  actions: ('create' | 'read' | 'update' | 'delete')[]
}
