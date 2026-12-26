import { requirePortal } from '@/lib/portal/auth';

export default async function FeesLayout({ children }: { children: React.ReactNode }) {
  await requirePortal('fees');
  return <>{children}</>;
}
