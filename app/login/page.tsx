import LoginForm from '@/components/auth/LoginForm';
import { safeNextPath } from '@/src/shared/safeNext';

export default function Page({ searchParams }: { searchParams: { next?: string } }) {
  return <LoginForm next={safeNextPath(searchParams.next)} />;
}
