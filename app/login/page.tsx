import LoginForm from '@/components/auth/LoginForm';
import { safeNextPath } from '@/src/shared/safeNext';
import { demoEnabled } from '@/src/server/services/demo.service';

export default function Page({ searchParams }: { searchParams: { next?: string } }) {
  return <LoginForm next={safeNextPath(searchParams.next)} demo={demoEnabled()} />;
}
