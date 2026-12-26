import { requirePortal } from '@/lib/portal/auth';

export default async function FeeAnalyticsLayout({ children }: { children: React.ReactNode }) {
  await requirePortal('fee-analytics');
  return <>{children}</>;
}
