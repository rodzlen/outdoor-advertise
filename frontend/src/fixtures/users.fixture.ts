import { User, Admin } from '@/types/entities/user'

// Mock users for authentication
export const MOCK_USERS: User[] = [
  {
    id: 'user-1',
    email: 'user@example.com',
    password: 'password123',
    name: '홍길동',
    company: '테스트 회사',
    phone: '010-1234-5678',
    type: 'enterprise',
    createdAt: '2024-01-01T00:00:00Z',
  },
  {
    id: 'user-2',
    email: 'local@example.com',
    password: 'password123',
    name: '김철수',
    company: '지역 상점',
    phone: '010-9876-5432',
    type: 'local',
    createdAt: '2024-01-01T00:00:00Z',
  },
  {
    id: 'user-3',
    email: 'test@test.com',
    password: 'test123!',
    name: '테스트',
    company: '테스트 회사',
    phone: '010-0000-0000',
    type: 'enterprise',
    createdAt: '2024-01-01T00:00:00Z',
  },
]

export const MOCK_ADMINS: Admin[] = [
  {
    id: 'admin-1',
    email: 'admin@example.com',
    password: 'admin123',
    name: '관리자',
    role: 'super_admin',
    createdAt: '2024-01-01T00:00:00Z',
    updatedAt: '2024-01-01T00:00:00Z',
  },
]

export const getMockUserByEmail = (email: string): User | Admin | undefined => {
  const user = MOCK_USERS.find(u => u.email === email)
  if (user) return user
  return MOCK_ADMINS.find(a => a.email === email)
}
