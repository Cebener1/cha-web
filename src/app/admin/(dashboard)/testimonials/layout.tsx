import { requireStaff } from '@/lib/auth';

export default async function TestimonialsLayout({ children }: { children: React.ReactNode }) {
  await requireStaff();
  return <>{children}</>;
}
