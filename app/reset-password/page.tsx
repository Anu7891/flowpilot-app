import ResetForm from '@/components/auth/ResetForm';

export default function Page({ searchParams }: { searchParams: { token?: string } }) {
  return <ResetForm token={searchParams.token ?? ''} />;
}
