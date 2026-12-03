import ProjectsPage from '@/components/ws/projects/ProjectsPage';

export default function Page({ params, searchParams }: { params: { slug: string }; searchParams: { new?: string } }) {
  return <ProjectsPage slug={params.slug} openCreate={searchParams.new === '1'} />;
}
