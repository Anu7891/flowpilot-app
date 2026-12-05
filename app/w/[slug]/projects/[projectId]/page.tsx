import BoardPage from '@/components/ws/projects/BoardPage';

export default function Page({ params, searchParams }: { params: { slug: string; projectId: string }; searchParams: { task?: string } }) {
  return <BoardPage slug={params.slug} projectId={params.projectId} initialTaskId={searchParams.task} />;
}
