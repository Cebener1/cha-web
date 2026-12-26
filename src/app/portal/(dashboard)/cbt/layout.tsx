import { requirePortal } from '@/lib/portal/auth';

export default async function CbtLayout({ children }: { children: React.ReactNode }) {
  await requirePortal('cbt');
  return <>{children}</>;
}
