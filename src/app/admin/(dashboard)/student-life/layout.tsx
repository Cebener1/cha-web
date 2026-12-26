import { requireStaff } from '@/lib/auth';

export default async function StudentLifeLayout({ children }: { children: React.ReactNode }) {
  await requireStaff();
  return <>{children}</>;
}
