import { redirect } from 'next/navigation'

export default function EnterpriseCampaignPage() {
  // Server-side redirect to step-1
  redirect('/campaign/enterprise/step-1')
}