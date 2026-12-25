import type { FeeCategory, Payment, PortalStudent } from './types';

export interface FeeCategoryShare {
  category: FeeCategory;
  amount: number;
  paid: number;
  balance: number;
}

export interface StudentFeeSummary {
  total: number;
  paid: number;
  balance: number;
  percentPaid: number;
  categories: FeeCategoryShare[];
}

export function applicableFeeCategories(categories: FeeCategory[], className: string | null | undefined) {
  return categories.filter((c) => c.is_active && (!c.class_name || c.class_name === className));
}

/**
 * Computes a student's bill from active fee categories that apply to the whole
 * school or to the student's class, and their confirmed payments.
 */
export function summariseStudentFees(
  student: Pick<PortalStudent, 'id' | 'class_name'>,
  categories: FeeCategory[],
  payments: Payment[],
): StudentFeeSummary {
  const applicable = applicableFeeCategories(categories, student.class_name);
  const completed = payments.filter((p) => p.student_id === student.id && p.status === 'completed');
  const total = applicable.reduce((sum, c) => sum + Number(c.amount || 0), 0);
  const paid = completed.reduce((sum, p) => sum + Number(p.amount || 0), 0);
  const balance = Math.max(0, total - paid);

  const categoryShares: FeeCategoryShare[] = applicable.map((category) => {
    const paidForCategory = completed
      .filter((p) => p.category_id === category.id)
      .reduce((sum, p) => sum + Number(p.amount || 0), 0);
    return {
      category,
      amount: Number(category.amount || 0),
      paid: paidForCategory,
      balance: Math.max(0, Number(category.amount || 0) - paidForCategory),
    };
  });

  return {
    total,
    paid,
    balance,
    percentPaid: total > 0 ? Math.min(100, Math.round((paid / total) * 100)) : 100,
    categories: categoryShares,
  };
}

/** Whether a family may view results based on the current school-wide fee gate. */
export function canViewResultsWithGate(
  summary: StudentFeeSummary,
  resultGatePercent: number,
) {
  if (!resultGatePercent || resultGatePercent <= 0) return true;
  if (summary.total <= 0) return true;
  return (summary.paid / summary.total) * 100 >= resultGatePercent;
}
