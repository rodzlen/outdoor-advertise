import { Suspense } from 'react'
import MediaBookmarkClient from './media-bookmark-client'

export default function MediaBookmarkPage() {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <MediaBookmarkClient />
    </Suspense>
  )
}