import { requirePortal } from '@/lib/portal/auth';

export default async function AchievementsLayout({ children }: { children: React.ReactNode }) {
  await requirePortal('achievements');
  return <>{children}</>;
}
