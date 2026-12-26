import { requirePortal } from '@/lib/portal/auth';

export default async function FeeCategoriesLayout({ children }: { children: React.ReactNode }) {
  await requirePortal('fee-categories');
  return <>{children}</>;
}
