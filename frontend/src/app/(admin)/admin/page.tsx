import { redirect } from 'next/navigation'

export default function AdminPage() {
  // /admin 접근 시 매체 관리로 리다이렉트
  redirect('/admin/media')
}