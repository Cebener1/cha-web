import { createAdminClient } from '@/lib/supabase/admin';

export interface PaymentSettingsRow {
  id: number;
  provider: string;
  mode: 'test' | 'live';
  enabled: boolean;
  test_public_key: string | null;
  test_secret_key: string | null;
  live_public_key: string | null;
  live_secret_key: string | null;
  updated_at?: string;
}

export interface ResolvedPaymentConfig {
  enabled: boolean;
  mode: 'test' | 'live';
  publicKey: string;
  secretKey: string;
  source: 'database' | 'env' | 'none';
}

/** Server-only: resolves active Paystack credentials (DB settings override env). */
export async function resolvePaymentConfig(): Promise<ResolvedPaymentConfig> {
  const envSecret = (process.env.PAYSTACK_SECRET_KEY ?? '').trim();
  const envPublic = (process.env.NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY ?? '').trim();
  const envMode: 'test' | 'live' = envSecret.startsWith('sk_live_') ? 'live' : 'test';

  try {
    const admin = createAdminClient();
    const { data } = await admin.from('payment_settings').select('*').eq('id', 1).maybeSingle();
    const row = data as PaymentSettingsRow | null;
    if (row?.enabled) {
      const publicKey = (row.mode === 'live' ? row.live_public_key : row.test_public_key)?.trim() ?? '';
      const secretKey = (row.mode === 'live' ? row.live_secret_key : row.test_secret_key)?.trim() ?? '';
      if (publicKey && secretKey) {
        return { enabled: true, mode: row.mode, publicKey, secretKey, source: 'database' };
      }
    }
  } catch (error) {
    console.error('resolvePaymentConfig: could not read payment_settings', error);
  }

  if (envSecret && envPublic) {
    return { enabled: true, mode: envMode, publicKey: envPublic, secretKey: envSecret, source: 'env' };
  }
  return { enabled: false, mode: envMode, publicKey: '', secretKey: '', source: 'none' };
}

/** Server-only settings view for the Super Admin payment settings page. Never expose secrets to the client. */
export async function readPaymentSettingsForAdmin() {
  const admin = createAdminClient();
  const { data } = await admin.from('payment_settings').select('*').eq('id', 1).maybeSingle();
  const row = (data ?? null) as PaymentSettingsRow | null;
  const envConfigured = Boolean(process.env.PAYSTACK_SECRET_KEY && process.env.NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY);
  const resolved = await resolvePaymentConfig();
  return {
    row: row
      ? {
          ...row,
          test_public_key: row.test_public_key ?? '',
          test_secret_key: row.test_secret_key ? `••••••••${row.test_secret_key.slice(-4)}` : '',
          live_public_key: row.live_public_key ?? '',
          live_secret_key: row.live_secret_key ? `••••••••${row.live_secret_key.slice(-4)}` : '',
          has_test_secret: Boolean(row.test_secret_key),
          has_live_secret: Boolean(row.live_secret_key),
        }
      : null,
    resolved: { enabled: resolved.enabled, mode: resolved.mode, source: resolved.source },
    envConfigured,
  };
}

export async function paystackInitialize(input: {
  secretKey: string;
  email: string;
  amountKobo: number;
  reference: string;
  callbackUrl: string;
  metadata?: Record<string, unknown>;
}) {
  const response = await fetch('https://api.paystack.co/transaction/initialize', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${input.secretKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      email: input.email,
      amount: input.amountKobo,
      reference: input.reference,
      callback_url: input.callbackUrl,
      metadata: input.metadata ?? {},
    }),
    cache: 'no-store',
  });
  const body = (await response.json().catch(() => null)) as {
    status?: boolean;
    message?: string;
    data?: { authorization_url?: string; access_code?: string; reference?: string };
  } | null;
  return { ok: response.ok && Boolean(body?.status && body?.data?.authorization_url), body, message: body?.message };
}

export async function paystackVerify(reference: string, secretKey: string) {
  const response = await fetch(`https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`, {
    headers: { Authorization: `Bearer ${secretKey}` },
    cache: 'no-store',
  });
  const body = (await response.json().catch(() => null)) as {
    status?: boolean;
    message?: string;
    data?: { status?: string; amount?: number; reference?: string; id?: number; paid_at?: string; currency?: string; metadata?: Record<string, unknown> };
  } | null;
  const paid = Boolean(response.ok && body?.status && body?.data?.status === 'success');
  return { ok: paid, body, message: body?.message };
}
