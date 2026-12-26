import { requirePortal } from '@/lib/portal/auth';

export default async function TeamLayout({ children }: { children: React.ReactNode }) {
  await requirePortal('team');
  return <>{children}</>;
}
