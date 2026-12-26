import { AdminPageHeader, Field } from '@/components/admin/AdminPageHeader';
import { ActionForm } from '@/components/admin/ActionForm';
import { ImageUpload } from '@/components/admin/ImageUpload';
import { requireManager } from '@/lib/auth';
import { createClient } from '@/lib/supabase/server';
import { getSettings } from '@/lib/content';
import { updateSettingsAction } from '@/actions/settings';

export const dynamic = 'force-dynamic';

export default async function AdminSettingsPage() {
  await requireManager();
  const supabase = await createClient();
  const settings = await getSettings(supabase);

  return (
    <div>
      <AdminPageHeader
        title="Website Settings"
        description="Update school information, contact details, branding, social links, map and SEO. Changes publish immediately across the website."
      />

      <ActionForm action={updateSettingsAction} submitLabel="Save Website Settings" className="space-y-6">
        <section className="admin-card">
          <h2 className="font-heading text-lg font-bold text-slate-900">School Information</h2>
          <p className="mb-4 mt-0.5 text-sm text-slate-500">Provisional details from the public listing — please confirm with school management.</p>
          <div className="grid gap-4 md:grid-cols-2">
            <Field label="School Name *" htmlFor="school_name">
              <input inputMode="text" id="school_name" name="school_name" required defaultValue={settings.school_name} className="admin-input" />
            </Field>
            <Field label="Tagline" htmlFor="tagline">
              <input inputMode="text" id="tagline" name="tagline" defaultValue={settings.tagline ?? ''} className="admin-input" />
            </Field>
            <Field label="Full Address" htmlFor="address" className="md:col-span-2">
              <input inputMode="text" id="address" name="address" defaultValue={settings.address ?? ''} className="admin-input" />
            </Field>
            <Field label="Primary Phone" htmlFor="phone_primary">
              <input inputMode="tel" id="phone_primary" name="phone_primary" defaultValue={settings.phone_primary ?? ''} className="admin-input" placeholder="e.g. 0806 091 5447" />
            </Field>
            <Field label="Secondary Phone" htmlFor="phone_secondary">
              <input inputMode="tel" id="phone_secondary" name="phone_secondary" defaultValue={settings.phone_secondary ?? ''} className="admin-input" />
            </Field>
            <Field label="Email Address" htmlFor="email" hint="Add a confirmed school email when available.">
              <input inputMode="email" id="email" name="email" type="email" defaultValue={settings.email ?? ''} className="admin-input" placeholder="info@example.com" />
            </Field>
            <Field label="WhatsApp Number" htmlFor="whatsapp" hint="International format without + or spaces, e.g. 2348060915447.">
              <input id="whatsapp" name="whatsapp" defaultValue={settings.whatsapp ?? ''} className="admin-input" inputMode="numeric" />
            </Field>
            <Field label="Footer Note" htmlFor="footer_text" className="md:col-span-2">
              <input inputMode="text" id="footer_text" name="footer_text" defaultValue={settings.footer_text ?? ''} className="admin-input" />
            </Field>
          </div>
        </section>

        <section className="admin-card">
          <h2 className="font-heading text-lg font-bold text-slate-900">Branding &amp; Logo</h2>
          <p className="mb-4 mt-0.5 text-sm text-slate-500">
            Upload the school&apos;s original logo when available. Until then, a text wordmark is used and no unofficial logo is presented.
          </p>
          <div className="grid gap-4 md:grid-cols-2">
            <ImageUpload
              name="logo_url"
              label="School Logo"
              defaultValue={settings.logo_url}
              previewClassName="mx-auto h-28 w-auto max-w-full rounded-xl bg-white object-contain"
              helpText="PNG, WebP or SVG with transparent background works best. Shown in the header, footer and loading screen."
            />
            <ImageUpload
              name="og_image_url"
              label="Social Sharing Image (Open Graph)"
              defaultValue={settings.og_image_url}
              previewClassName="h-36 w-full rounded-xl object-cover"
              helpText="Used when the website is shared on WhatsApp, Facebook or X. Recommended 1200×630."
            />
          </div>
        </section>

        <section className="admin-card">
          <h2 className="font-heading text-lg font-bold text-slate-900">Social Media &amp; Map</h2>
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            <Field label="Facebook URL" htmlFor="facebook_url">
              <input inputMode="url" id="facebook_url" name="facebook_url" type="url" defaultValue={settings.facebook_url ?? ''} className="admin-input" placeholder="https://facebook.com/..." />
            </Field>
            <Field label="Instagram URL" htmlFor="instagram_url">
              <input inputMode="url" id="instagram_url" name="instagram_url" type="url" defaultValue={settings.instagram_url ?? ''} className="admin-input" />
            </Field>
            <Field label="X / Twitter URL" htmlFor="twitter_url">
              <input inputMode="url" id="twitter_url" name="twitter_url" type="url" defaultValue={settings.twitter_url ?? ''} className="admin-input" />
            </Field>
            <Field label="YouTube URL" htmlFor="youtube_url">
              <input inputMode="url" id="youtube_url" name="youtube_url" type="url" defaultValue={settings.youtube_url ?? ''} className="admin-input" />
            </Field>
            <Field
              label="Google Maps Embed URL"
              htmlFor="map_embed_url"
              className="md:col-span-2"
              hint="Use the embed URL from Google Maps → Share → Embed a map. The current map search link works without an API key."
            >
              <input inputMode="url" id="map_embed_url" name="map_embed_url" type="url" defaultValue={settings.map_embed_url ?? ''} className="admin-input" />
            </Field>
          </div>
        </section>

        <section className="admin-card">
          <h2 className="font-heading text-lg font-bold text-slate-900">SEO &amp; Social Preview</h2>
          <div className="mt-4 grid gap-4">
            <Field label="Default SEO Title" htmlFor="seo_title">
              <input inputMode="text" id="seo_title" name="seo_title" defaultValue={settings.seo_title ?? ''} className="admin-input" />
            </Field>
            <Field label="Default Meta Description" htmlFor="seo_description" hint="Aim for 150–160 characters.">
              <textarea id="seo_description" name="seo_description" rows={3} defaultValue={settings.seo_description ?? ''} className="admin-input" />
            </Field>
          </div>
        </section>
      </ActionForm>
    </div>
  );
}
