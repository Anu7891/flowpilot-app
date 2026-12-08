import SignupForm from '@/components/auth/SignupForm';
import { safeNextPath } from '@/src/shared/safeNext';

export default function Page({ searchParams }: { searchParams: { next?: string } }) {
  return <SignupForm next={safeNextPath(searchParams.next)} />;
}
