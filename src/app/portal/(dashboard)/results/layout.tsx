import { requirePortal } from '@/lib/portal/auth';

export default async function ResultsLayout({ children }: { children: React.ReactNode }) {
  await requirePortal('results');
  return <>{children}</>;
}
