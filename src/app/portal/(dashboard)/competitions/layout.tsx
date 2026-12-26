import { requirePortal } from '@/lib/portal/auth';

export default async function CompetitionsLayout({ children }: { children: React.ReactNode }) {
  await requirePortal('competitions');
  return <>{children}</>;
}
