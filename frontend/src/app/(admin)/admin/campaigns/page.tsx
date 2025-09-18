import { redirect } from 'next/navigation'

export default function CampaignsPage() {
  // /admin/campaigns 접근 시 캠페인 목록으로 리다이렉트
  redirect('/admin/campaigns/list')
}