import { requireStaff } from '@/lib/auth';

export default async function LeadershipLayout({ children }: { children: React.ReactNode }) {
  await requireStaff();
  return <>{children}</>;
}
