import { requirePortal } from '@/lib/portal/auth';

export default async function LmsLayout({ children }: { children: React.ReactNode }) {
  await requirePortal('lms');
  return <>{children}</>;
}
