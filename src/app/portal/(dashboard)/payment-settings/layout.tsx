import { requirePortal } from '@/lib/portal/auth';

export default async function PaymentSettingsLayout({ children }: { children: React.ReactNode }) {
  await requirePortal('payment-settings');
  return <>{children}</>;
}
