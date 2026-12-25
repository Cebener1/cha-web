import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { AdminPageHeader } from '@/components/admin/AdminPageHeader';
import { NewsForm } from '@/components/admin/NewsForm';
import { requireStaff } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export default async function AdminNewArticlePage() {
  await requireStaff();

  return (
    <div>
      <AdminPageHeader
        title="New Article"
        description="Write a news article, announcement or event update. Save it as a draft, schedule it for later or publish it straight away."
        actions={
          <Link href="/admin/news" className="btn-outline btn-sm">
            <ArrowLeft className="h-4 w-4" /> Back to articles
          </Link>
        }
      />
      <NewsForm />
    </div>
  );
}
