import { requirePortal } from '@/lib/portal/auth';

export default async function CharacterLayout({ children }: { children: React.ReactNode }) {
  await requirePortal('character');
  return <>{children}</>;
}
