import Image from 'next/image';
import Link from 'next/link';

// Media type card data
const mediaTypes = [
  {
    id: 'billboard',
    title: '전광판 광고',
    imageUrl: '/images/media/billboard.jpg',
  },
  {
    id: 'subway',
    title: '지하철 광고',
    imageUrl: '/images/media/subway.jpg',
  },
  {
    id: 'bus',
    title: '버스 정류장 광고',
    imageUrl: '/images/media/bus-stop.jpg',
  },
  {
    id: 'apartment',
    title: '아파트 엘리베이터 광고',
    imageUrl: '/images/media/elevator.jpg',
  },
];

interface MediaCardProps {
  id: string;
  title: string;
  imageUrl: string;
}

function MediaCard({ id, title, imageUrl }: MediaCardProps) {
  return (
    <Link href={`/media-list?type=${id}`} className="relative group cursor-pointer block">
      {/* Card Container */}
      <div className="relative aspect-square rounded-2xl sm:rounded-3xl overflow-hidden bg-gray-100 shadow-sm group-hover:shadow-lg transition-shadow duration-300">
        <Image
          src={imageUrl}
          alt={title}
          fill
          className="object-cover group-hover:scale-105 transition-transform duration-300"
          sizes="(max-width: 640px) 100vw, (max-width: 768px) 50vw, (max-width: 1024px) 33vw, 25vw"
          priority={id === 'billboard'}
        />

        {/* Hover Overlay */}
        <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors duration-300" />
      </div>

      {/* Title */}
      <h3 className="mt-4 sm:mt-6 text-lg sm:text-xl lg:text-2xl font-normal text-[#111111] text-left leading-tight">
        {title}
      </h3>
    </Link>
  );
}

export default function MediaSearchPage() {
  return (
    <div className="min-h-screen bg-white">
      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 py-16 sm:px-6 sm:py-24 lg:px-8 lg:py-32">
        {/* Page Title */}
        <div className="mb-8 sm:mb-12 lg:mb-16">
          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-semibold text-[#111111]">
            매체 유형
          </h1>
        </div>

        {/* Media Type Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 sm:gap-8 lg:gap-10 xl:gap-12 pb-8 sm:pb-12 lg:pb-20">
          {mediaTypes.map((media) => (
            <MediaCard
              key={media.id}
              id={media.id}
              title={media.title}
              imageUrl={media.imageUrl}
            />
          ))}
        </div>
      </main>
    </div>
  );
}