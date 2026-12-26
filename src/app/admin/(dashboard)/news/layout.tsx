import { requireStaff } from '@/lib/auth';

export default async function NewsLayout({ children }: { children: React.ReactNode }) {
  await requireStaff();
  return <>{children}</>;
}
