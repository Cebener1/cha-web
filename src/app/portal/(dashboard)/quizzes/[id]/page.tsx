import { AssessmentDetailPage } from '@/components/portal/AssessmentViews';

export const dynamic = 'force-dynamic';

export default async function WeeklyQuizDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <AssessmentDetailPage kind="quiz" id={id} />;
}
