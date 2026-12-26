import { requirePortal } from '@/lib/portal/auth';

export default async function OwnerLayout({ children }: { children: React.ReactNode }) {
  await requirePortal('owner');
  return <>{children}</>;
}
