import { requirePortal } from '@/lib/portal/auth';

export default async function ProgressLayout({ children }: { children: React.ReactNode }) {
  await requirePortal('progress');
  return <>{children}</>;
}
