'use client';

import { useId, useState, type ChangeEvent } from 'react';
import { ImagePlus, Loader2, Trash2, UploadCloud } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';

const MAX_BYTES = 8 * 1024 * 1024;
const ALLOWED = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/svg+xml'];

function safeFileName(name: string) {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9.\-_]+/g, '-')
    .replace(/-+/g, '-')
    .slice(-80);
}

/**
 * Image uploader backed by Supabase Storage (`media` bucket, public read, staff write).
 * Submits the resulting URL through a hidden input named `name`.
 */
export function ImageUpload({
  name,
  label = 'Image',
  defaultValue = '',
  helpText,
  previewClassName = 'h-36 w-full rounded-xl object-cover',
  onChange,
}: {
  name: string;
  label?: string;
  defaultValue?: string | null;
  helpText?: string;
  previewClassName?: string;
  /** Optional callback so a parent editor can mirror the uploaded URL. */
  onChange?: (value: string) => void;
}) {
  const inputId = useId();
  const [value, setValue] = useState(defaultValue ?? '');
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');

  function updateValue(next: string) {
    setValue(next);
    onChange?.(next);
  }

  async function onFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (!ALLOWED.includes(file.type)) {
      setError('Please choose a JPG, PNG, WebP, GIF or SVG image.');
      return;
    }
    if (file.size > MAX_BYTES) {
      setError('Image is too large. Maximum size is 8 MB.');
      return;
    }
    setError('');
    setUploading(true);
    try {
      const supabase = createClient();
      const path = `uploads/${Date.now()}-${Math.random().toString(36).slice(2, 8)}-${safeFileName(file.name)}`;
      const { data, error: uploadError } = await supabase.storage.from('media').upload(path, file, {
        cacheControl: '31536000',
        upsert: false,
        contentType: file.type,
      });
      if (uploadError || !data) {
        setError(uploadError?.message || 'Upload failed. Check that you are signed in and try again.');
        return;
      }
      const { data: publicUrlData } = supabase.storage.from('media').getPublicUrl(data.path);
      updateValue(publicUrlData.publicUrl);
    } catch {
      setError('Upload failed. Please check your connection and try again.');
    } finally {
      setUploading(false);
    }
  }

  return (
    <div>
      <label htmlFor={inputId} className="admin-label">
        {label}
      </label>
      <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50/70 p-3">
        {value ? (
          <div className="space-y-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={value} alt="Selected preview" className={previewClassName} />
            <div className="flex flex-wrap items-center gap-2">
              <label
                htmlFor={inputId}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-brand-blue hover:text-brand-blue"
              >
                {uploading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <UploadCloud className="h-3.5 w-3.5" />}
                {uploading ? 'Uploading…' : 'Replace image'}
              </label>
              <button
                type="button"
                onClick={() => updateValue('')}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-red-600 transition hover:border-red-300 hover:bg-red-50"
              >
                <Trash2 className="h-3.5 w-3.5" /> Remove
              </button>
            </div>
          </div>
        ) : (
          <label
            htmlFor={inputId}
            className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-lg px-4 py-6 text-center transition hover:bg-white"
          >
            {uploading ? (
              <Loader2 className="h-7 w-7 animate-spin text-brand-blue" />
            ) : (
              <ImagePlus className="h-7 w-7 text-brand-blue/70" />
            )}
            <span className="text-sm font-semibold text-slate-700">
              {uploading ? 'Uploading image…' : 'Click to upload an image'}
            </span>
            <span className="text-xs text-slate-500">JPG, PNG, WebP, GIF or SVG • up to 8 MB</span>
          </label>
        )}
        <input
          id={inputId}
          type="file"
          accept={ALLOWED.join(',')}
          onChange={onFileChange}
          disabled={uploading}
          className="sr-only"
        />
      </div>
      <input type="hidden" name={name} value={value} />
      <input
        inputMode="text"
        type="text"
        value={value}
        onChange={(e) => updateValue(e.target.value)}
        placeholder="Or paste an image URL / path (e.g. /assets/cha/hero.jpg)"
        aria-label={`${label} URL`}
        className="admin-input mt-2 text-xs"
      />
      {error ? (
        <p className="mt-1.5 text-xs font-medium text-red-600" role="alert">
          {error}
        </p>
      ) : null}
      {helpText ? <p className="mt-1 text-xs leading-5 text-slate-500">{helpText}</p> : null}
    </div>
  );
}
