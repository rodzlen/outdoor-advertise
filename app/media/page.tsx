'use client';

import { Sidebar } from '@/components/layout/sidebar';
import { MediaTypeSelector } from '@/components/media/media-type-selector';
import { MediaSearchHeader } from '@/components/media/media-search-header-simple';

export default function MediaPage() {
  return (
    <div className="min-h-screen bg-[#fafafa]">
      <Sidebar />

      <main className="ml-64 p-8">
        <div className="max-w-6xl mx-auto">
          <MediaSearchHeader />
          <MediaTypeSelector />
        </div>
      </main>
    </div>
  );
}
