'use client';

import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import { Camera, ImagePlus, Loader2, Trash2, UploadCloud } from 'lucide-react';

const ALLOWED = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
const MAX_BYTES = 2 * 1024 * 1024;

/**
 * Profile photo picker. The chosen file is posted as `avatar_file` with the
 * surrounding profile form; the server action validates and stores it.
 */
export function AvatarUpload({
  name,
  currentUrl,
  displayName,
}: {
  name: string;
  currentUrl?: string | null;
  displayName: string;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [fileName, setFileName] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    return () => {
      if (preview) URL.revokeObjectURL(preview);
    };
  }, [preview]);

  function onChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!ALLOWED.includes(file.type)) {
      setError('Please choose a JPG, PNG, WebP or GIF image.');
      event.target.value = '';
      return;
    }
    if (file.size > MAX_BYTES) {
      setError('Photo is too large. Maximum size is 2 MB.');
      event.target.value = '';
      return;
    }
    setError('');
    setFileName(file.name);
    setPreview((old) => {
      if (old) URL.revokeObjectURL(old);
      return URL.createObjectURL(file);
    });
  }

  function clear() {
    setPreview((old) => {
      if (old) URL.revokeObjectURL(old);
      return null;
    });
    setFileName('');
    setError('');
    if (inputRef.current) inputRef.current.value = '';
  }

  const shown = preview ?? currentUrl ?? null;

  return (
    <div>
      <p className="admin-label">Profile photo</p>
      <div className="flex flex-col gap-4 rounded-xl sm:rounded-2xl border border-dashed border-slate-300 bg-slate-50/70 p-3 sm:p-4 sm:flex-row sm:items-center">
        <div className="relative h-24 w-24 shrink-0 overflow-hidden rounded-xl sm:rounded-2xl bg-gradient-to-br from-brand-blue to-brand-blueMid shadow-soft ring-4 ring-white">
          {shown ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={shown} alt="Profile photo preview" className="h-full w-full object-cover" />
          ) : (
            <span className="flex h-full w-full items-center justify-center font-heading text-3xl font-extrabold text-white">
              {(displayName || 'U').slice(0, 1).toUpperCase()}
            </span>
          )}
          <span className="absolute bottom-1.5 right-1.5 flex h-7 w-7 items-center justify-center rounded-full bg-brand-gold text-brand-blueDark shadow">
            <Camera className="h-3.5 w-3.5" />
          </span>
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-slate-800">
            {preview ? 'New photo selected' : currentUrl ? 'Current profile photo' : 'Add a profile photo'}
          </p>
          <p className="mt-0.5 text-xs leading-5 text-slate-500">
            JPG, PNG, WebP or GIF up to 2 MB. It appears beside your name in the portal menu and on your profile.
          </p>
          {fileName ? <p className="mt-1 truncate text-[11px] font-medium text-brand-blue">{fileName}</p> : null}
          <div className="mt-3 flex flex-wrap gap-2">
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:border-brand-blue hover:text-brand-blue hover:shadow-soft">
              {preview ? <Loader2 className="h-3.5 w-3.5" /> : <ImagePlus className="h-3.5 w-3.5" />}
              {preview ? 'Choose another' : currentUrl ? 'Replace photo' : 'Upload photo'}
              <input ref={inputRef} type="file" name={name} accept={ALLOWED.join(',')} onChange={onChange} className="sr-only" />
            </label>
            {preview ? (
              <button
                type="button"
                onClick={clear}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-red-600 transition hover:border-red-200 hover:bg-red-50"
              >
                <Trash2 className="h-3.5 w-3.5" /> Remove selection
              </button>
            ) : null}
          </div>
          {error ? <p className="mt-1.5 text-xs font-medium text-red-600" role="alert">{error}</p> : null}
        </div>
      </div>
      <div className="mt-3 flex items-center gap-2 text-[11px] text-slate-500">
        <UploadCloud className="h-3.5 w-3.5 shrink-0" /> You can also paste a photo link below instead of uploading.
      </div>
    </div>
  );
}
