'use client';

import { useState } from 'react';
import { ArrowDown, ArrowUp, Clock, ImageIcon, Plus, Trash2 } from 'lucide-react';
import { ImageUpload } from '@/components/admin/ImageUpload';
import type { BlockItem } from '@/lib/types';

type SlideDraft = {
  key: string;
  title: string;
  text: string;
  image_url: string;
  type_ms: number;
  hold_ms: number;
};

const DEFAULT_TYPE_MS = 45;
const DEFAULT_HOLD_MS = 4500;
const MIN_TYPE_MS = 10;
const MAX_TYPE_MS = 250;
const MIN_HOLD_MS = 800;
const MAX_HOLD_MS = 30000;

let keySeed = 0;
function makeKey() {
  keySeed += 1;
  return `hero-slide-${Date.now().toString(36)}-${keySeed}`;
}

function clampNumber(value: number, min: number, max: number, fallback: number) {
  if (!Number.isFinite(value)) return fallback;
  return Math.min(max, Math.max(min, Math.round(value)));
}

function toDraft(item: BlockItem): SlideDraft {
  return {
    key: makeKey(),
    title: item.title ?? '',
    text: item.text ?? '',
    image_url: item.image_url ?? '',
    type_ms: clampNumber(Number(item.type_ms ?? DEFAULT_TYPE_MS), MIN_TYPE_MS, MAX_TYPE_MS, DEFAULT_TYPE_MS),
    hold_ms: clampNumber(Number(item.hold_ms ?? DEFAULT_HOLD_MS), MIN_HOLD_MS, MAX_HOLD_MS, DEFAULT_HOLD_MS),
  };
}

function toItem(slide: SlideDraft): BlockItem {
  const item: BlockItem = {
    title: slide.title.trim(),
    text: slide.text.trim(),
  };
  const imageUrl = slide.image_url.trim();
  if (imageUrl) item.image_url = imageUrl;
  item.type_ms = clampNumber(slide.type_ms, MIN_TYPE_MS, MAX_TYPE_MS, DEFAULT_TYPE_MS);
  item.hold_ms = clampNumber(slide.hold_ms, MIN_HOLD_MS, MAX_HOLD_MS, DEFAULT_HOLD_MS);
  return item;
}

/**
 * Homepage hero slider editor (CMS pages → Homepage → Hero).
 * Each slide pairs a headline, supporting text, image and typing/hold timing;
 * slide 1 also mirrors the block's title/subtitle/image fields for fallback.
 */
export function HeroSlidesEditor({ defaultItems }: { defaultItems: BlockItem[] }) {
  const [slides, setSlides] = useState<SlideDraft[]>(() =>
    defaultItems.length ? defaultItems.map(toDraft) : [toDraft({ title: '', text: '', image_url: '' })],
  );

  const update = (index: number, patch: Partial<SlideDraft>) => {
    setSlides((prev) => prev.map((slide, i) => (i === index ? { ...slide, ...patch } : slide)));
  };

  const remove = (index: number) => {
    setSlides((prev) => prev.filter((_, i) => i !== index));
  };

  const move = (index: number, direction: -1 | 1) => {
    setSlides((prev) => {
      const next = [...prev];
      const target = index + direction;
      if (target < 0 || target >= next.length) return prev;
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  };

  const add = () => {
    setSlides((prev) => [
      ...prev,
      toDraft({ title: '', text: '', image_url: '', type_ms: DEFAULT_TYPE_MS, hold_ms: DEFAULT_HOLD_MS }),
    ]);
  };

  const serializedItems = slides.map(toItem).filter((item) => item.title || item.text);
  const first = slides[0];

  return (
    <div>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="admin-label">Hero slides (typing slider)</p>
          <p className="text-xs leading-5 text-slate-500">
            Each slide has its own picture, headline and supporting text. On the website the headline and text type
            out, wait for the hold time, then the picture switches with the next slide. Timing is set per slide below.
          </p>
        </div>
        <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-600">
          <ImageIcon className="h-3.5 w-3.5" /> {slides.length} slide{slides.length === 1 ? '' : 's'}
        </span>
      </div>

      <div className="mt-3 space-y-4">
        {slides.length === 0 ? (
          <p className="rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-5 text-center text-xs text-slate-500">
            No slides yet. Add at least one slide with a headline, supporting text and picture.
          </p>
        ) : null}

        {slides.map((slide, index) => (
          <div key={slide.key} className="rounded-2xl border border-slate-200 bg-slate-50/60 p-3.5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-wide text-slate-500">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-brand-blue text-[10px] font-bold text-white">
                  {index + 1}
                </span>
                Slide {index + 1}
                {index === 0 ? (
                  <span className="rounded-full bg-brand-goldSoft px-2 py-0.5 text-[10px] font-semibold normal-case tracking-normal text-brand-blue">
                    Opens the homepage
                  </span>
                ) : null}
              </span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => move(index, -1)}
                  disabled={index === 0}
                  className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 transition hover:text-brand-blue disabled:opacity-40"
                  aria-label={`Move slide ${index + 1} up`}
                >
                  <ArrowUp className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => move(index, 1)}
                  disabled={index === slides.length - 1}
                  className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 transition hover:text-brand-blue disabled:opacity-40"
                  aria-label={`Move slide ${index + 1} down`}
                >
                  <ArrowDown className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => remove(index)}
                  className="rounded-lg border border-slate-200 bg-white p-1.5 text-red-600 transition hover:border-red-300 hover:bg-red-50"
                  aria-label={`Remove slide ${index + 1}`}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            <div className="grid gap-4 lg:grid-cols-[minmax(0,230px)_minmax(0,1fr)]">
              <ImageUpload
                name={`hero_slide_image_${slide.key}`}
                label="Slide picture"
                defaultValue={slide.image_url}
                onChange={(value) => update(index, { image_url: value })}
                previewClassName="aspect-[4/3] h-auto w-full rounded-xl object-cover"
                helpText="Shown on the right of the hero while this slide's text types out."
              />

              <div className="space-y-3">
                <div>
                  <label htmlFor={`hero-title-${slide.key}`} className="admin-label">
                    Headline (typed first)
                  </label>
                  <input
                    inputMode="text"
                    id={`hero-title-${slide.key}`}
                    type="text"
                    value={slide.title}
                    onChange={(e) => update(index, { title: e.target.value })}
                    placeholder="e.g. Where Creativity Meets Excellence in Education"
                    className="admin-input"
                  />
                </div>
                <div>
                  <label htmlFor={`hero-text-${slide.key}`} className="admin-label">
                    Supporting text (typed after the headline)
                  </label>
                  <textarea
                    id={`hero-text-${slide.key}`}
                    value={slide.text}
                    onChange={(e) => update(index, { text: e.target.value })}
                    rows={3}
                    placeholder="A short sentence shown under the headline."
                    className="admin-input"
                  />
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label htmlFor={`hero-type-${slide.key}`} className="admin-label">
                      Typing speed (ms per letter)
                    </label>
                    <input
                      inputMode="numeric"
                      id={`hero-type-${slide.key}`}
                      type="number"
                      min={MIN_TYPE_MS}
                      max={MAX_TYPE_MS}
                      step={5}
                      value={slide.type_ms}
                      onChange={(e) =>
                        update(index, {
                          type_ms: Number.isFinite(e.target.valueAsNumber) ? e.target.valueAsNumber : DEFAULT_TYPE_MS,
                        })
                      }
                      onBlur={(e) =>
                        update(index, {
                          type_ms: clampNumber(e.target.valueAsNumber, MIN_TYPE_MS, MAX_TYPE_MS, DEFAULT_TYPE_MS),
                        })
                      }
                      className="admin-input max-w-[180px]"
                    />
                    <p className="mt-1 text-[11px] leading-4 text-slate-500">
                      Lower is faster. {MIN_TYPE_MS}–{MAX_TYPE_MS} ms (default {DEFAULT_TYPE_MS}).
                    </p>
                  </div>
                  <div>
                    <label htmlFor={`hero-hold-${slide.key}`} className="admin-label">
                      Hold after typing (seconds)
                    </label>
                    <input
                      inputMode="numeric"
                      id={`hero-hold-${slide.key}`}
                      type="number"
                      min={MIN_HOLD_MS / 1000}
                      max={MAX_HOLD_MS / 1000}
                      step={0.5}
                      value={Math.round(slide.hold_ms / 100) / 10}
                      onChange={(e) =>
                        update(index, {
                          hold_ms: Number.isFinite(e.target.valueAsNumber)
                            ? Math.round(e.target.valueAsNumber * 1000)
                            : DEFAULT_HOLD_MS,
                        })
                      }
                      onBlur={(e) =>
                        update(index, {
                          hold_ms: clampNumber(
                            Math.round(e.target.valueAsNumber * 1000),
                            MIN_HOLD_MS,
                            MAX_HOLD_MS,
                            DEFAULT_HOLD_MS,
                          ),
                        })
                      }
                      className="admin-input max-w-[180px]"
                    />
                    <p className="mt-1 text-[11px] leading-4 text-slate-500">
                      How long the completed slide stays before switching picture and text.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      <button
        type="button"
        onClick={add}
        className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-brand-blue px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-brand-blueDark"
      >
        <Plus className="h-3.5 w-3.5" /> Add slide
      </button>

      <p className="mt-2 inline-flex items-start gap-1.5 text-xs text-slate-500">
        <Clock className="mt-0.5 h-3.5 w-3.5 shrink-0" />
        Add two or more slides to rotate the hero. With one slide the text types out once and stays. Changes are saved
        when you click “Save Section” below.
      </p>

      {/* Serialized slides + block mirror fields for updateBlockAction */}
      <input type="hidden" name="items" value={JSON.stringify(serializedItems)} readOnly />
      <input type="hidden" name="title" value={first?.title ?? ''} readOnly />
      <input type="hidden" name="subtitle" value={first?.text ?? ''} readOnly />
      <input type="hidden" name="image_url" value={first?.image_url ?? ''} readOnly />
    </div>
  );
}
