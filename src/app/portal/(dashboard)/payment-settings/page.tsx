import { CheckCircle2, CreditCard, KeyRound, ShieldAlert } from 'lucide-react';
import { PortalPageHeader, Panel, Field, Notice, Badge } from '@/components/portal/ui';
import { ActionForm } from '@/components/admin/ActionForm';
import { requirePortal } from '@/lib/portal/auth';
import { readPaymentSettingsForAdmin } from '@/lib/portal/payments';
import { savePaymentSettingsAction } from '@/actions/portal/fees';

export const dynamic = 'force-dynamic';

export default async function PaymentSettingsPage() {
  await requirePortal('payment-settings');
  const settings = await readPaymentSettingsForAdmin();
  const row = settings.row;

  return (
    <div>
      <PortalPageHeader
        title="Payment settings"
        description="Connect Paystack for online fee payments. Keys entered here are stored privately and only read on the server. Only a Super Administrator can view or change this page."
      />

      <div className="mb-6 grid gap-4 lg:grid-cols-3">
        <div className="rounded-xl sm:rounded-2xl border border-slate-200 bg-white p-3 sm:p-5 shadow-sm">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">Online payments</p>
          <p className="mt-2 font-heading text-xl font-bold text-slate-900">{settings.resolved.enabled ? 'Enabled' : 'Not enabled'}</p>
          <p className="mt-1 text-xs text-slate-500">Active source: {settings.resolved.source === 'database' ? 'Database settings' : settings.resolved.source === 'env' ? 'Server environment variables' : 'None'}</p>
        </div>
        <div className="rounded-xl sm:rounded-2xl border border-slate-200 bg-white p-3 sm:p-5 shadow-sm">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">Mode</p>
          <p className="mt-2 font-heading text-xl font-bold text-slate-900">{settings.resolved.mode === 'live' ? 'Live' : 'Test'}</p>
          <p className="mt-1 text-xs text-slate-500">Use test mode until the school is ready to collect real payments.</p>
        </div>
        <div className="rounded-xl sm:rounded-2xl border border-slate-200 bg-white p-3 sm:p-5 shadow-sm">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">Server environment</p>
          <p className="mt-2 font-heading text-xl font-bold text-slate-900">{settings.envConfigured ? 'Configured' : 'Not set'}</p>
          <p className="mt-1 text-xs text-slate-500">PAYSTACK_SECRET_KEY and NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY act as a fallback when database settings are disabled.</p>
        </div>
      </div>

      {!settings.resolved.enabled ? (
        <div className="mb-6"><Notice tone="amber">Online fee payment is currently unavailable to families. Families can still see balances and the school can record offline payments. Enable Paystack below once keys are entered.</Notice></div>
      ) : null}

      <Panel title="Paystack credentials" description="Secrets are never sent back to the browser. Leave a secret field blank to keep the saved value.">
        <ActionForm action={savePaymentSettingsAction} submitLabel="Save payment settings">
          <div className="grid gap-4 md:grid-cols-2">
            <Field label="Mode *" htmlFor="mode">
              <select id="mode" name="mode" defaultValue={row?.mode ?? settings.resolved.mode} className="admin-input">
                <option value="test">Test mode (no real money moves)</option>
                <option value="live">Live mode (real payments)</option>
              </select>
            </Field>
            <div className="flex items-end pb-2">
              <label className="flex items-center gap-2 text-sm font-medium text-slate-700">
                <input type="checkbox" name="enabled" defaultChecked={row?.enabled ?? false} className="h-4 w-4 accent-brand-blue" /> Enable online Paystack payments
              </label>
            </div>
          </div>

          <div className="mt-6 grid gap-6 lg:grid-cols-2">
            <div className="rounded-xl sm:rounded-2xl border border-slate-200 bg-slate-50/60 p-3 sm:p-4">
              <p className="flex items-center gap-2 font-heading text-sm font-bold text-slate-900"><KeyRound className="h-4 w-4 text-brand-blue" /> Test keys</p>
              <div className="mt-4 space-y-3">
                <Field label="Test public key" htmlFor="test-public">
                  <input inputMode="text" id="test-public" name="test_public_key" defaultValue={row?.test_public_key ?? ''} className="admin-input font-mono text-xs" placeholder="pk_test_…" autoComplete="off" />
                </Field>
                <Field label="Test secret key" htmlFor="test-secret" hint={row?.has_test_secret ? `Saved: ${row.test_secret_key}. Leave blank to keep it.` : 'Not saved yet.'}>
                  <input id="test-secret" name="test_secret_key" type="password" className="admin-input font-mono text-xs" placeholder="sk_test_… (leave blank to keep saved key)" autoComplete="new-password" />
                </Field>
                {row?.has_test_secret ? (
                  <label className="flex items-center gap-2 text-xs text-red-600">
                    <input type="checkbox" name="clear_test_secret" className="h-4 w-4 accent-red-600" /> Remove saved test secret key
                  </label>
                ) : null}
              </div>
            </div>

            <div className="rounded-xl sm:rounded-2xl border border-slate-200 bg-slate-50/60 p-3 sm:p-4">
              <p className="flex items-center gap-2 font-heading text-sm font-bold text-slate-900"><CreditCard className="h-4 w-4 text-brand-orange" /> Live keys</p>
              <div className="mt-4 space-y-3">
                <Field label="Live public key" htmlFor="live-public">
                  <input inputMode="text" id="live-public" name="live_public_key" defaultValue={row?.live_public_key ?? ''} className="admin-input font-mono text-xs" placeholder="pk_live_…" autoComplete="off" />
                </Field>
                <Field label="Live secret key" htmlFor="live-secret" hint={row?.has_live_secret ? `Saved: ${row.live_secret_key}. Leave blank to keep it.` : 'Not saved yet.'}>
                  <input id="live-secret" name="live_secret_key" type="password" className="admin-input font-mono text-xs" placeholder="sk_live_… (leave blank to keep saved key)" autoComplete="new-password" />
                </Field>
                {row?.has_live_secret ? (
                  <label className="flex items-center gap-2 text-xs text-red-600">
                    <input type="checkbox" name="clear_live_secret" className="h-4 w-4 accent-red-600" /> Remove saved live secret key
                  </label>
                ) : null}
              </div>
            </div>
          </div>

          <div className="mt-4 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs leading-6 text-amber-900">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
            <span>Test keys start with <code>pk_test_</code> / <code>sk_test_</code> and live keys with <code>pk_live_</code> / <code>sk_live_</code>. Paystack payments are only enabled when both the public and secret key for the selected mode are present and the Enabled box is ticked.</span>
          </div>
        </ActionForm>
      </Panel>

      <div className="mt-6 grid gap-4 md:grid-cols-2">
        <Panel title="How online payments work">
          <ol className="list-inside list-decimal space-y-2 text-xs leading-6 text-slate-600">
            <li>A parent or student opens Fees &amp; payments and chooses “Pay with Paystack”.</li>
            <li>CHA creates a pending payment and sends the parent to Paystack’s secure checkout.</li>
            <li>Paystack returns the parent to CHA, where the transaction is verified on the server before the payment is marked completed.</li>
            <li>The payment appears immediately in fee records and analytics. No card details ever touch CHA servers.</li>
          </ol>
        </Panel>
        <Panel title="Good practice">
          <ul className="space-y-2 text-xs leading-6 text-slate-600">
            <li className="flex gap-2"><CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" /> Use test mode with a Paystack test card before switching to live.</li>
            <li className="flex gap-2"><CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" /> Keep live secret keys only in this page or server environment variables, never in WhatsApp or email.</li>
            <li className="flex gap-2"><CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" /> Reconcile online payments against Paystack’s dashboard regularly.</li>
            <li className="flex gap-2"><Badge tone="blue">Server verified</Badge> Every callback is checked for status, amount, currency and student metadata before a payment is confirmed.</li>
          </ul>
        </Panel>
      </div>
    </div>
  );
}
