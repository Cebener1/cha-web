'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronLeft, ChevronRight, Expand, Info, X } from 'lucide-react';
import type { GalleryCategory, GalleryImage } from '@/lib/types';
import { cn } from '@/lib/utils';

export function GalleryGrid({
  images,
  categories,
}: {
  images: GalleryImage[];
  categories: GalleryCategory[];
}) {
  const [active, setActive] = useState<string>('all');
  const [index, setIndex] = useState<number | null>(null);

  const filtered = useMemo(
    () => (active === 'all' ? images : images.filter((img) => img.category_id === active)),
    [active, images],
  );

  const categoryName = useCallback(
    (id: string | null) => categories.find((c) => c.id === id)?.name ?? 'Gallery',
    [categories],
  );

  const close = useCallback(() => setIndex(null), []);
  const prev = useCallback(() => {
    setIndex((i) => (i === null ? i : (i - 1 + filtered.length) % filtered.length));
  }, [filtered.length]);
  const next = useCallback(() => {
    setIndex((i) => (i === null ? i : (i + 1) % filtered.length));
  }, [filtered.length]);

  useEffect(() => {
    if (index === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close();
      if (e.key === 'ArrowLeft') prev();
      if (e.key === 'ArrowRight') next();
    };
    window.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [index, close, prev, next]);

  if (images.length === 0) {
    return (
      <div className="card text-center">
        <Info className="mx-auto h-10 w-10 text-brand-blue/50" />
        <h3 className="mt-4 text-xl font-bold">Gallery photos coming soon</h3>
        <p className="mx-auto mt-2 max-w-md text-sm leading-7 text-brand-muted">
          Official school photographs will be published here once supplied by the school.
        </p>
      </div>
    );
  }

  const activeImage = index !== null ? filtered[index] : null;

  return (
    <div>
      <div className="mb-8 flex flex-wrap items-center justify-center gap-2">
        <button
          type="button"
          onClick={() => {
            setActive('all');
            setIndex(null);
          }}
          className={cn(
            'rounded-full px-4 py-2 text-sm font-semibold ring-1 ring-inset transition-all duration-300 hover:-translate-y-0.5',
            active === 'all' ? 'bg-brand-blue text-white shadow-soft ring-brand-blue' : 'bg-white text-brand-blue ring-brand-blue/15 hover:bg-blue-100 hover:shadow-soft',
          )}
        >
          All Photos
        </button>
        {categories.map((category) => (
          <button
            key={category.id}
            type="button"
            onClick={() => {
              setActive(category.id);
              setIndex(null);
            }}
            className={cn(
              'rounded-full px-4 py-2 text-sm font-semibold ring-1 ring-inset transition-all duration-300 hover:-translate-y-0.5',
              active === category.id
                ? 'bg-brand-blue text-white shadow-soft ring-brand-blue'
                : 'bg-white text-brand-blue ring-brand-blue/15 hover:bg-blue-100 hover:shadow-soft',
            )}
          >
            {category.name}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <p className="py-12 text-center text-sm text-brand-muted">No images in this category yet.</p>
      ) : (
        <div className="columns-1 gap-5 sm:columns-2 lg:columns-3">
          {filtered.map((image, i) => (
            <motion.button
              key={image.id}
              type="button"
              layout
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-40px' }}
              transition={{ duration: 0.45, delay: Math.min(i * 0.04, 0.3) }}
              onClick={() => setIndex(i)}
              className="group relative mb-5 block w-full break-inside-avoid overflow-hidden rounded-3xl border border-brand-blue/10 bg-brand-blueSoft text-left shadow-soft transition-all duration-500 hover:-translate-y-1 hover:border-brand-blue/30 hover:shadow-card focus-visible:outline-none"
              aria-label={`Open image: ${image.title || 'Gallery image'}`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={image.image_url}
                alt={image.alt_text || image.title || 'Creative Hands Academy gallery image'}
                loading="lazy"
                className="h-auto w-full transition duration-700 group-hover:scale-[1.07]"
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-brand-blueDark/80 via-brand-blueDark/10 to-transparent opacity-0 transition duration-300 group-hover:opacity-100" />
              <div className="pointer-events-none absolute inset-x-0 bottom-0 translate-y-2 p-5 opacity-0 transition duration-300 group-hover:translate-y-0 group-hover:opacity-100">
                <p className="text-sm font-bold text-white">{image.title || 'School gallery'}</p>
                <p className="mt-0.5 text-xs text-blue-100">{categoryName(image.category_id)}</p>
              </div>
              <span className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full bg-white/95 text-brand-blue opacity-0 shadow-soft transition-all duration-300 group-hover:rotate-6 group-hover:scale-110 group-hover:opacity-100">
                <Expand className="h-4 w-4" />
              </span>
              {image.is_placeholder ? (
                <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full bg-brand-gold px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-brand-blueDark shadow">
                  <Info className="h-3 w-3" /> Illustrative placeholder
                </span>
              ) : null}
            </motion.button>
          ))}
        </div>
      )}

      <AnimatePresence>
        {activeImage && index !== null ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[90] flex items-center justify-center bg-brand-blueDark/95 p-4 backdrop-blur-sm sm:p-8"
            role="dialog"
            aria-modal="true"
            aria-label={activeImage.title || 'Gallery image preview'}
            onClick={close}
          >
            <button
              type="button"
              onClick={close}
              className="absolute right-4 top-4 flex h-11 w-11 items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-white/20"
              aria-label="Close preview"
            >
              <X className="h-5 w-5" />
            </button>
            {filtered.length > 1 ? (
              <>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    prev();
                  }}
                  className="absolute left-3 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-white/20 sm:left-6"
                  aria-label="Previous image"
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    next();
                  }}
                  className="absolute right-3 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-white/20 sm:right-6"
                  aria-label="Next image"
                >
                  <ChevronRight className="h-5 w-5" />
                </button>
              </>
            ) : null}
            <motion.div
              key={activeImage.id}
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              transition={{ duration: 0.25 }}
              className="w-full max-w-4xl"
              onClick={(e) => e.stopPropagation()}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={activeImage.image_url}
                alt={activeImage.alt_text || activeImage.title || 'Gallery image'}
                className="mx-auto max-h-[72vh] w-auto rounded-2xl bg-white object-contain shadow-2xl"
              />
              <div className="mt-4 text-center text-white">
                <p className="font-heading text-lg font-bold">{activeImage.title || 'School gallery'}</p>
                {activeImage.caption ? <p className="mt-1 text-sm text-blue-100">{activeImage.caption}</p> : null}
                {activeImage.is_placeholder ? (
                  <p className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-brand-gold/20 px-3 py-1 text-xs font-semibold text-brand-gold">
                    <Info className="h-3.5 w-3.5" /> Temporary illustrative image — not an actual school photograph
                  </p>
                ) : null}
                <p className="mt-2 text-xs uppercase tracking-widest text-blue-200/70">
                  {index + 1} / {filtered.length} • {categoryName(activeImage.category_id)}
                </p>
              </div>
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
