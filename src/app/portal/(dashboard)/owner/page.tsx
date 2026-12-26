import Link from 'next/link';
import {
  Activity,
  Building2,
  CheckCircle2,
  CreditCard,
  FileText,
  Plus,
  ReceiptText,
  Settings2,
  ShieldCheck,
  Trash2,
  TriangleAlert,
  Users,
} from 'lucide-react';
import { PortalPageHeader, Panel, Field, Badge, EmptyState, Notice, StatCard, PageTabs } from '@/components/portal/ui';
import { ActionForm } from '@/components/admin/ActionForm';
import { requirePortal } from '@/lib/portal/auth';
import { getPortalClient } from '@/lib/portal/scoped-client';
import { formatNaira, formatPortalDate, formatPortalDateTime } from '@/lib/portal/utils';
import { cn } from '@/lib/utils';
import {
  OWNER_FEATURES,
  PLAN_HINTS,
  PLAN_PRICES,
  PLATFORM_PLANS,
  PLATFORM_SUBSCRIPTIONS,
  planIncludesFeature,
} from '@/lib/portal/platform';
import {
  createPlatformInvoiceAction,
  deletePlatformInvoiceAction,
  deletePlatformSchoolAction,
  savePlatformFeaturesAction,
  savePlatformSchoolAction,
  savePlatformSettingsAction,
  updatePlatformInvoiceStatusAction,
} from '@/actions/portal/owner';
import type {
  PlatformAuditEntry,
  PlatformInvoice,
  PlatformSchool,
  PlatformSchoolFeature,
  PlatformSettings,
} from '@/lib/portal/types';

export const dynamic = 'force-dynamic';

const deleteButton = 'inline-flex items-center gap-2 rounded-xl border border-red-200 bg-white px-3 py-1.5 text-[11px] font-semibold text-red-600 transition hover:bg-red-50';
const TABS = [
  { key: 'schools', label: 'Schools & plans' },
  { key: 'features', label: 'Feature overrides' },
  { key: 'billing', label: 'Invoices' },
  { key: 'settings', label: 'Support settings' },
  { key: 'audit', label: 'Audit log' },
];

function SchoolFields({ school }: { school?: PlatformSchool }) {
  const key = school?.id ?? 'new';
  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
      <Field label="School name *" htmlFor={`pf-name-${key}`} className="lg:col-span-2">
        <input inputMode="text" id={`pf-name-${key}`} name="name" defaultValue={school?.name ?? ''} required minLength={2} maxLength={120} className="admin-input" placeholder="e.g. Creative Hands Academy" />
      </Field>
      <Field label="Short name *" htmlFor={`pf-short-${key}`}>
        <input inputMode="text" id={`pf-short-${key}`} name="short_name" defaultValue={school?.short_name ?? ''} required maxLength={20} className="admin-input" placeholder="e.g. CHA" />
      </Field>
      <Field label="Plan *" htmlFor={`pf-plan-${key}`} hint={PLAN_HINTS[(school?.plan ?? 'Basic') as keyof typeof PLAN_HINTS]}>
        <select id={`pf-plan-${key}`} name="plan" defaultValue={school?.plan ?? 'Basic'} className="admin-input">
          {PLATFORM_PLANS.map((plan) => <option key={plan} value={plan}>{plan} — suggested {formatNaira(PLAN_PRICES[plan])}/month</option>)}
        </select>
      </Field>
      <Field label="Subscription *" htmlFor={`pf-sub-${key}`}>
        <select id={`pf-sub-${key}`} name="subscription" defaultValue={school?.subscription ?? 'Trial'} className="admin-input">
          {PLATFORM_SUBSCRIPTIONS.map((sub) => <option key={sub} value={sub}>{sub}</option>)}
        </select>
      </Field>
      <Field label="Monthly fee (₦) *" htmlFor={`pf-fee-${key}`} hint="0 for a free or unpaid tenant.">
        <input inputMode="decimal" id={`pf-fee-${key}`} name="monthly_fee" type="number" min={0} step={500} defaultValue={school?.monthly_fee ?? PLAN_PRICES[(school?.plan ?? 'Basic') as keyof typeof PLAN_PRICES]} required className="admin-input" />
      </Field>
      <Field label="Sections" htmlFor={`pf-div-${key}`}>
        <input inputMode="text" id={`pf-div-${key}`} name="division" defaultValue={school?.division ?? 'all'} maxLength={80} className="admin-input" placeholder="e.g. Nursery, Primary & High School" />
      </Field>
      <Field label="School administrator" htmlFor={`pf-admin-${key}`}>
        <input inputMode="text" id={`pf-admin-${key}`} name="admin_name" defaultValue={school?.admin_name ?? ''} maxLength={120} className="admin-input" placeholder="Contact person" />
      </Field>
      <Field label="Administrator email" htmlFor={`pf-email-${key}`}>
        <input inputMode="email" id={`pf-email-${key}`} name="admin_email" type="email" defaultValue={school?.admin_email ?? ''} maxLength={160} className="admin-input" />
      </Field>
      <Field label="Phone" htmlFor={`pf-phone-${key}`}>
        <input inputMode="tel" id={`pf-phone-${key}`} name="phone" type="tel" defaultValue={school?.phone ?? ''} maxLength={40} className="admin-input" />
      </Field>
      <Field label="Paystack mode" htmlFor={`pf-pay-${key}`} hint="Owner-level mode flag; school keys stay private in Payment settings.">
        <select id={`pf-pay-${key}`} name="paystack_mode" defaultValue={school?.paystack_mode ?? 'test'} className="admin-input">
          <option value="test">Test</option>
          <option value="live">Live</option>
        </select>
      </Field>
      <Field label="Next renewal" htmlFor={`pf-renew-${key}`}>
        <input id={`pf-renew-${key}`} name="next_renewal" type="date" defaultValue={school?.next_renewal ?? ''} className="admin-input" />
      </Field>
      <Field label="Address" htmlFor={`pf-addr-${key}`} className="md:col-span-2 lg:col-span-1">
        <input inputMode="text" id={`pf-addr-${key}`} name="address" defaultValue={school?.address ?? ''} maxLength={200} className="admin-input" />
      </Field>
      <div className="flex flex-wrap items-center gap-5 md:col-span-2 lg:col-span-3">
        <label className="flex items-center gap-2 text-xs font-medium text-slate-700">
          <input type="checkbox" name="active" defaultChecked={school?.active ?? true} className="h-4 w-4 accent-brand-blue" /> Tenant active
        </label>
        <label className="flex items-center gap-2 text-xs font-medium text-slate-700">
          <input type="checkbox" name="maintenance" defaultChecked={school?.maintenance ?? false} className="h-4 w-4 accent-brand-orange" /> Maintenance mode
        </label>
      </div>
    </div>
  );
}

export default async function OwnerConsolePage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string; school?: string }>;
}) {
  const session = await requirePortal('owner');
  const params = await searchParams;
  const tab = TABS.some((t) => t.key === params.tab) ? (params.tab as string) : 'schools';
  const supabase = await getPortalClient();

  const [schoolsRes, invoicesRes, featuresRes, auditRes, settingsRes, studentsCountRes] = await Promise.all([
    supabase.from('platform_schools').select('*').order('created_at', { ascending: true }),
    supabase.from('platform_invoices').select('*').order('created_at', { ascending: false }).limit(100),
    supabase.from('platform_school_features').select('*'),
    supabase.from('platform_audit').select('*').order('at', { ascending: false }).limit(30),
    supabase.from('platform_settings').select('*').eq('id', 'owner').maybeSingle(),
    supabase.from('students').select('id', { count: 'exact', head: true }).eq('status', 'active'),
  ]);

  const setupMissing = Boolean(schoolsRes.error);
  const schools = ((schoolsRes.data ?? []) as PlatformSchool[]);
  const invoices = ((invoicesRes.data ?? []) as PlatformInvoice[]);
  const overrides = ((featuresRes.data ?? []) as PlatformSchoolFeature[]);
  const audit = ((auditRes.data ?? []) as PlatformAuditEntry[]);
  const settings = (settingsRes.data as PlatformSettings | null) ?? { id: 'owner' as const, mode: 'live' as const, support_email: '', support_phone: '', notice: '' };
  const activeStudents = studentsCountRes.count ?? 0;

  const activeSubs = schools.filter((s) => s.active && s.subscription === 'Active');
  const mrr = activeSubs.reduce((sum, s) => sum + s.monthly_fee, 0);
  const collected = invoices.filter((i) => i.status === 'Paid').reduce((sum, i) => sum + i.amount, 0);
  const outstanding = invoices.filter((i) => i.status === 'Pending').reduce((sum, i) => sum + i.amount, 0);
  const activeTab = tab;
  const focusedSchool = params.school && schools.some((s) => s.id === params.school) ? params.school : schools[0]?.id ?? '';

  return (
    <div>
      <PortalPageHeader
        title="Software Owner console"
        description="Platform control centre for the school tenants running on this portal: plans, subscriptions, invoices, feature overrides, support settings and the owner audit log. Only a Super Administrator can open this page."
        actions={<Badge tone="gold">Super Administrator only</Badge>}
      />

      {setupMissing ? (
        <div className="mb-5">
          <Notice tone="amber">
            The owner console tables are not available yet. Apply the latest Supabase migration (<code className="font-mono">20261225010900_portal_owner_console.sql</code>) and refresh this page.
          </Notice>
        </div>
      ) : null}

      <div className="mb-5 grid grid-cols-2 gap-2 sm:gap-4 xl:grid-cols-4">
        <StatCard label="School tenants" value={schools.length} hint={`${schools.filter((s) => s.active).length} active · ${schools.filter((s) => s.maintenance).length} in maintenance`} icon={<Building2 className="h-4 w-4" />} />
        <StatCard label="Monthly recurring" value={formatNaira(mrr)} hint={`${activeSubs.length} active subscription${activeSubs.length === 1 ? '' : 's'}`} tone="green" icon={<CreditCard className="h-4 w-4" />} />
        <StatCard label="Invoices collected" value={formatNaira(collected)} hint={`${formatNaira(outstanding)} pending`} tone="gold" icon={<ReceiptText className="h-4 w-4" />} />
        <StatCard label="Active students (this school)" value={activeStudents} hint="Live count from student records" tone="blue" icon={<Users className="h-4 w-4" />} />
      </div>

      <PageTabs
        tabs={TABS.map((t) => ({ label: t.label, param: t.key, active: activeTab === t.key }))}
        param="tab"
        basePath="/portal/owner"
      />

      {activeTab === 'schools' ? (
        <div className="space-y-5">
          <Panel
            title="Add a school tenant"
            description="Register another school on the platform console. Each tenant keeps its own portal, users and records."
            icon={<Plus className="h-4 w-4" />}
            collapsible
            defaultOpen={schools.length === 0}
          >
            <ActionForm action={savePlatformSchoolAction} submitLabel="Add school tenant" resetOnSuccess>
              <SchoolFields />
            </ActionForm>
          </Panel>

          {schools.length === 0 ? (
            <Panel>
              <EmptyState icon={<Building2 className="h-5 w-5" />} title="No school tenants yet" description="Add the school running on this portal using the form above." />
            </Panel>
          ) : (
            <div className="space-y-4">
              {schools.map((school) => {
                const schoolOverrides = overrides.filter((o) => o.school_id === school.id);
                const disabledCount = schoolOverrides.filter((o) => !o.enabled).length;
                return (
                  <article key={school.id} className="rounded-xl sm:rounded-2xl border border-slate-200 bg-white p-3 shadow-sm transition-all duration-300 hover:border-brand-blue/30 hover:shadow-soft sm:p-5">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="flex min-w-0 items-start gap-3">
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-brand-blue to-brand-blueMid font-heading text-xs font-extrabold text-white">
                          {school.short_name.slice(0, 4).toUpperCase()}
                        </span>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <h2 className="font-heading text-base font-bold text-slate-900">{school.name}</h2>
                            <Badge tone={school.plan === 'Professional' ? 'gold' : school.plan === 'Premium' ? 'purple' : 'blue'}>{school.plan}</Badge>
                            <Badge tone={school.subscription === 'Active' ? 'green' : school.subscription === 'Trial' ? 'blue' : school.subscription === 'Past due' ? 'orange' : 'red'}>{school.subscription}</Badge>
                            {!school.active ? <Badge tone="slate">Inactive</Badge> : null}
                            {school.maintenance ? <Badge tone="orange">Maintenance</Badge> : null}
                          </div>
                          <p className="mt-1 text-xs text-slate-500">
                            {school.division || 'All sections'} · {formatNaira(school.monthly_fee)}/month · {school.paystack_mode === 'live' ? 'Live payments' : 'Test payments'}
                          </p>
                          <p className="mt-0.5 text-[11px] text-slate-400">
                            ID <span className="font-mono">{school.id}</span>
                            {school.admin_email ? ` · ${school.admin_email}` : ''}
                            {school.next_renewal ? ` · Next renewal ${formatPortalDate(school.next_renewal)}` : ''}
                            {school.last_payment_at ? ` · Last paid ${formatPortalDate(school.last_payment_at)}` : ''}
                          </p>
                          <div className="mt-2 flex flex-wrap gap-1.5">
                            <Badge tone="slate">{schoolOverrides.length} override{schoolOverrides.length === 1 ? '' : 's'}</Badge>
                            {disabledCount > 0 ? <Badge tone="red">{disabledCount} feature{disabledCount === 1 ? '' : 's'} disabled</Badge> : null}
                          </div>
                        </div>
                      </div>
                      <Link href={`/portal/owner?tab=features&school=${encodeURIComponent(school.id)}`} className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-[11px] font-semibold text-slate-600 transition hover:border-brand-blue hover:text-brand-blue">
                        Manage features
                      </Link>
                    </div>

                    <details className="group/edit mt-3 border-t border-slate-100 pt-3">
                      <summary className="cursor-pointer text-xs font-semibold text-brand-blue">Edit tenant plan, subscription and contact details</summary>
                      <div className="mt-4 rounded-xl bg-slate-50/70 p-3 sm:p-4">
                        <ActionForm action={savePlatformSchoolAction} submitLabel="Save tenant">
                          <input type="hidden" name="id" value={school.id} />
                          <SchoolFields school={school} />
                        </ActionForm>
                        {school.id !== 'creative-hands-academy' ? (
                          <div className="mt-4 border-t border-slate-200 pt-4">
                            <ActionForm
                              action={deletePlatformSchoolAction}
                              submitLabel="Remove tenant"
                              compact
                              confirmText={`Remove ${school.name} from the platform console? This deletes its platform invoices and feature overrides but not school portal records.`}
                              submitClassName={deleteButton}
                            >
                              <input type="hidden" name="id" value={school.id} />
                              <Trash2 className="h-3.5 w-3.5" />
                            </ActionForm>
                          </div>
                        ) : (
                          <p className="mt-4 border-t border-slate-200 pt-3 text-[11px] text-slate-500">This is the primary Creative Hands Academy tenant and cannot be removed.</p>
                        )}
                      </div>
                    </details>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      ) : null}

      {activeTab === 'features' ? (
        <div className="space-y-5">
          <Notice tone="blue">
            Each feature can follow the school&apos;s plan, be explicitly enabled, or be explicitly disabled for a single tenant. Overrides are stored against the tenant and are audited. The plan baseline shown below is for guidance.
          </Notice>

          {schools.length === 0 ? (
            <Panel><EmptyState icon={<ShieldCheck className="h-5 w-5" />} title="No tenants to configure" description="Add a school tenant first." /></Panel>
          ) : (
            <>
              <div className="flex flex-wrap gap-2">
                {schools.map((school) => (
                  <Link
                    key={school.id}
                    href={`/portal/owner?tab=features&school=${encodeURIComponent(school.id)}`}
                    className={cn(
                      'rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all duration-300',
                      focusedSchool === school.id ? 'bg-brand-blue text-white shadow-soft' : 'border border-slate-200 bg-white text-slate-600 hover:border-brand-blue hover:text-brand-blue',
                    )}
                  >
                    {school.name}
                  </Link>
                ))}
              </div>

              {schools.filter((s) => s.id === focusedSchool).map((school) => {
                const map = new Map(overrides.filter((o) => o.school_id === school.id).map((o) => [o.feature, o.enabled]));
                return (
                  <Panel
                    key={school.id}
                    title={`${school.name} — feature access`}
                    description={`Plan ${school.plan}: ${PLAN_HINTS[school.plan]}`}
                    icon={<ShieldCheck className="h-4 w-4" />}
                  >
                    <ActionForm action={savePlatformFeaturesAction} submitLabel="Save feature access">
                      <input type="hidden" name="school_id" value={school.id} />
                      <div className="overflow-x-auto rounded-xl border border-slate-200">
                        <table className="w-full min-w-[620px] text-left text-xs">
                          <thead className="bg-slate-50 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                            <tr>
                              <th className="px-4 py-2.5">Feature</th>
                              <th className="px-4 py-2.5">Included in {school.plan}</th>
                              <th className="px-4 py-2.5">Effective access for this tenant</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {OWNER_FEATURES.map((feature) => {
                              const inPlan = planIncludesFeature(school.plan, feature.key);
                              const override = map.get(feature.key);
                              const value = override === true ? 'enabled' : override === false ? 'disabled' : 'inherit';
                              const effective = override === undefined ? inPlan : override;
                              return (
                                <tr key={feature.key} className="transition hover:bg-slate-50/70">
                                  <td className="px-4 py-2.5 font-semibold text-slate-800">{feature.label}</td>
                                  <td className="px-4 py-2.5 text-slate-500">{inPlan ? 'Yes' : 'No'}</td>
                                  <td className="px-4 py-2.5">
                                    <div className="flex flex-wrap items-center gap-2">
                                      <select
                                        name={`feature__${feature.key}`}
                                        defaultValue={value}
                                        aria-label={`${feature.label} access for ${school.name}`}
                                        className="admin-input !w-auto min-w-[150px] !py-1.5 text-xs"
                                      >
                                        <option value="inherit">Follow plan ({inPlan ? 'included' : 'not included'})</option>
                                        <option value="enabled">Enabled for tenant</option>
                                        <option value="disabled">Disabled for tenant</option>
                                      </select>
                                      <Badge tone={effective ? 'green' : 'red'}>{effective ? 'Enabled' : 'Disabled'}</Badge>
                                    </div>
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                      <p className="mt-3 text-[11px] leading-5 text-slate-500">
                        Overrides are stored in the platform console for billing and rollout control. Contact level feature gating is applied when the school&apos;s plan is enforced.
                      </p>
                    </ActionForm>
                  </Panel>
                );
              })}
            </>
          )}
        </div>
      ) : null}

      {activeTab === 'billing' ? (
        <div className="space-y-5">
          <Panel
            title="Record a subscription invoice"
            description="Track software subscription bills sent to school tenants and mark them paid when settled."
            icon={<ReceiptText className="h-4 w-4" />}
            collapsible
            defaultOpen={invoices.length === 0}
          >
            {schools.length === 0 ? (
              <Notice tone="amber">Add a school tenant before recording invoices.</Notice>
            ) : (
              <ActionForm action={createPlatformInvoiceAction} submitLabel="Record invoice" resetOnSuccess>
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                  <Field label="School tenant *" htmlFor="inv-school">
                    <select id="inv-school" name="school_id" required defaultValue={schools[0]?.id ?? ''} className="admin-input">
                      {schools.map((school) => <option key={school.id} value={school.id}>{school.name}</option>)}
                    </select>
                  </Field>
                  <Field label="Amount (₦) *" htmlFor="inv-amount">
                    <input inputMode="decimal" id="inv-amount" name="amount" type="number" min={1} step={500} required defaultValue={schools[0]?.monthly_fee || ''} className="admin-input" />
                  </Field>
                  <Field label="Billing period *" htmlFor="inv-period">
                    <input inputMode="text" id="inv-period" name="period" required maxLength={60} className="admin-input" placeholder="e.g. 2027/2028 Term 1" />
                  </Field>
                  <Field label="Payment reference *" htmlFor="inv-reference" hint="Unique reference, e.g. bank transfer or Paystack reference.">
                    <input inputMode="text" id="inv-reference" name="reference" required minLength={4} maxLength={80} className="admin-input font-mono text-xs" placeholder="e.g. CHA-SUB-2027-001" />
                  </Field>
                  <Field label="Status *" htmlFor="inv-status">
                    <select id="inv-status" name="status" defaultValue="Pending" className="admin-input">
                      <option value="Pending">Pending</option>
                      <option value="Paid">Paid</option>
                      <option value="Failed">Failed</option>
                    </select>
                  </Field>
                </div>
              </ActionForm>
            )}
          </Panel>

          <Panel title="Subscription invoices" description={`${invoices.length} invoice${invoices.length === 1 ? '' : 's'} recorded`} icon={<FileText className="h-4 w-4" />}>
            {invoices.length === 0 ? (
              <EmptyState icon={<ReceiptText className="h-5 w-5" />} title="No invoices yet" description="Record a subscription invoice above to start tracking payments." />
            ) : (
              <div className="space-y-3">
                {invoices.map((invoice) => (
                  <article key={invoice.id} className="rounded-xl border border-slate-200 p-3.5 transition hover:border-brand-blue/30 hover:bg-brand-blueSoft/15">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <h3 className="text-sm font-bold text-slate-900">{invoice.school_name || schools.find((s) => s.id === invoice.school_id)?.name || invoice.school_id}</h3>
                          <Badge tone={invoice.status === 'Paid' ? 'green' : invoice.status === 'Failed' ? 'red' : 'orange'}>{invoice.status}</Badge>
                        </div>
                        <p className="mt-1 text-xs text-slate-500">
                          {formatNaira(invoice.amount)} · {invoice.period} · Ref <span className="font-mono">{invoice.reference}</span>
                        </p>
                        <p className="mt-0.5 text-[11px] text-slate-400">
                          {invoice.paid_at ? `Paid ${formatPortalDate(invoice.paid_at)}` : `Recorded ${formatPortalDate(invoice.created_at)}`}
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        {invoice.status !== 'Paid' ? (
                          <ActionForm action={updatePlatformInvoiceStatusAction} submitLabel="Mark paid" compact submitClassName="rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 transition hover:bg-emerald-100">
                            <input type="hidden" name="id" value={invoice.id} />
                            <input type="hidden" name="status" value="Paid" />
                          </ActionForm>
                        ) : null}
                        {invoice.status !== 'Pending' ? (
                          <ActionForm action={updatePlatformInvoiceStatusAction} submitLabel="Mark pending" compact submitClassName="rounded-lg border border-slate-200 px-2.5 py-1 text-[11px] font-semibold text-slate-600 transition hover:border-brand-blue hover:text-brand-blue">
                            <input type="hidden" name="id" value={invoice.id} />
                            <input type="hidden" name="status" value="Pending" />
                          </ActionForm>
                        ) : null}
                        <ActionForm action={deletePlatformInvoiceAction} submitLabel="Delete" compact confirmText={`Delete invoice ${invoice.reference}?`} submitClassName="rounded-lg border border-red-200 px-2.5 py-1 text-[11px] font-semibold text-red-600 transition hover:bg-red-50">
                          <input type="hidden" name="id" value={invoice.id} />
                        </ActionForm>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </Panel>
        </div>
      ) : null}

      {activeTab === 'settings' ? (
        <Panel
          title="Platform support settings"
          description="Contact details and notices shown on owner-owned platform surfaces. Paystack secret keys are never stored here — each school manages its own keys in Payment settings."
          icon={<Settings2 className="h-4 w-4" />}
        >
          <ActionForm action={savePlatformSettingsAction} submitLabel="Save platform settings">
            <div className="grid gap-4 md:grid-cols-2">
              <Field label="Billing mode *" htmlFor="ps-mode">
                <select id="ps-mode" name="mode" defaultValue={settings.mode} className="admin-input">
                  <option value="live">Live</option>
                  <option value="test">Test</option>
                </select>
              </Field>
              <Field label="Support email" htmlFor="ps-email">
                <input inputMode="email" id="ps-email" name="support_email" type="email" defaultValue={settings.support_email} maxLength={160} className="admin-input" />
              </Field>
              <Field label="Support phone" htmlFor="ps-phone">
                <input inputMode="tel" id="ps-phone" name="support_phone" type="tel" defaultValue={settings.support_phone} maxLength={40} className="admin-input" />
              </Field>
              <Field label="Platform notice" htmlFor="ps-notice" className="md:col-span-2" hint="Optional. Maximum 500 characters.">
                <textarea id="ps-notice" name="notice" defaultValue={settings.notice} rows={3} maxLength={500} className="admin-input" placeholder="e.g. Scheduled maintenance window…" />
              </Field>
            </div>
          </ActionForm>
          <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3 text-[11px] leading-5 text-slate-500">
            <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0 text-brand-orange" />
            <span>Keep payment secrets out of the owner console. Paystack keys are stored privately per school under Payment settings and are only read on the server.</span>
          </div>
        </Panel>
      ) : null}

      {activeTab === 'audit' ? (
        <Panel title="Owner audit log" description="Recent platform actions recorded with the signed-in owner account." icon={<Activity className="h-4 w-4" />}>
          {audit.length === 0 ? (
            <EmptyState icon={<Activity className="h-5 w-5" />} title="No owner actions recorded yet" description="Changes to tenants, plans, invoices and feature overrides will appear here." />
          ) : (
            <ol className="space-y-2.5">
              {audit.map((entry) => (
                <li key={entry.id} className="flex items-start gap-3 rounded-xl border border-slate-200 p-3">
                  <span
                    className={cn(
                      'mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg',
                      entry.tone === 'emerald' ? 'bg-emerald-50 text-emerald-600' : entry.tone === 'red' ? 'bg-red-50 text-red-600' : entry.tone === 'amber' ? 'bg-amber-50 text-amber-600' : 'bg-brand-blueSoft text-brand-blue',
                    )}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold text-slate-800">{entry.action}</p>
                    <p className="mt-0.5 text-[11px] text-slate-500">
                      {entry.scope ? `${entry.scope} · ` : ''}{entry.actor || entry.actor_email || 'Super Administrator'}{entry.actor_email ? ` (${entry.actor_email})` : ''}
                    </p>
                  </div>
                  <time className="shrink-0 text-[10px] text-slate-400">{formatPortalDateTime(entry.at)}</time>
                </li>
              ))}
            </ol>
          )}
        </Panel>
      ) : null}
    </div>
  );
}
