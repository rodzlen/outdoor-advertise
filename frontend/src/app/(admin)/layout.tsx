import { redirect } from 'next/navigation'
import { cookies } from 'next/headers'

interface AdminLayoutProps {
  children: React.ReactNode
}

export default async function AdminLayout({ children }: AdminLayoutProps) {
  // 관리자 세션 체크
  const cookieStore = await cookies()
  const adminSession = cookieStore.get('admin_session')

  // 세션이 없거나 관리자 세션이 아닌 경우 로그인 페이지로 리다이렉트
  if (!adminSession || !adminSession.value.startsWith('admin_session_')) {
    redirect('/admin/login')
  }

  // TODO: 실제 프로덕션에서는 DB에서 세션 검증 필요
  // 현재는 쿠키 존재 여부만 확인

  return <>{children}</>
}