import { requirePortal } from '@/lib/portal/auth';

export default async function PaymentLayout({ children }: { children: React.ReactNode }) {
  await requirePortal('fees');
  return <>{children}</>;
}
