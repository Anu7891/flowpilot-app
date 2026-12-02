import SearchPage from '@/components/ws/SearchPage';

export default function Page({ params }: { params: { slug: string } }) {
  return <SearchPage slug={params.slug} />;
}
