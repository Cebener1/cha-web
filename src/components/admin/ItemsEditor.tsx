'use client';

import { useState } from 'react';
import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react';
import type { BlockItem } from '@/lib/types';

/**
 * Repeater for content-block items (e.g. feature cards, process steps, FAQs).
 * Serializes to a hidden input named `name` as JSON.
 */
export function ItemsEditor({
  name = 'items',
  defaultItems = [],
  titleLabel = 'Title',
  textLabel = 'Text',
  addLabel = 'Add item',
}: {
  name?: string;
  defaultItems?: BlockItem[];
  titleLabel?: string;
  textLabel?: string;
  addLabel?: string;
}) {
  const [items, setItems] = useState<BlockItem[]>(defaultItems.length ? defaultItems : []);
  const [newTitle, setNewTitle] = useState('');
  const [newText, setNewText] = useState('');
  const [error, setError] = useState('');

  const update = (index: number, patch: Partial<BlockItem>) => {
    setItems((prev) => prev.map((item, i) => (i === index ? { ...item, ...patch } : item)));
  };

  const remove = (index: number) => setItems((prev) => prev.filter((_, i) => i !== index));

  const move = (index: number, direction: -1 | 1) => {
    setItems((prev) => {
      const next = [...prev];
      const target = index + direction;
      if (target < 0 || target >= next.length) return prev;
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  };

  const add = () => {
    const title = newTitle.trim();
    const text = newText.trim();
    if (!title && !text) {
      setError('Enter a title or text for the new item.');
      return;
    }
    setError('');
    setItems((prev) => [...prev, { title, text }]);
    setNewTitle('');
    setNewText('');
  };

  return (
    <div>
      <p className="admin-label">Items / Cards</p>
      <div className="space-y-3">
        {items.length === 0 ? (
          <p className="rounded-xl bg-slate-50 px-3.5 py-3 text-xs text-slate-500">
            No items yet. Items appear as cards, steps, feature points or FAQs depending on the section.
          </p>
        ) : null}
        {items.map((item, index) => (
          <div key={index} className="rounded-xl border border-slate-200 bg-slate-50/60 p-3">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wide text-slate-400">Item {index + 1}</span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => move(index, -1)}
                  disabled={index === 0}
                  className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 transition hover:text-brand-blue disabled:opacity-40"
                  aria-label={`Move item ${index + 1} up`}
                >
                  <ArrowUp className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => move(index, 1)}
                  disabled={index === items.length - 1}
                  className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 transition hover:text-brand-blue disabled:opacity-40"
                  aria-label={`Move item ${index + 1} down`}
                >
                  <ArrowDown className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => remove(index)}
                  className="rounded-lg border border-slate-200 bg-white p-1.5 text-red-600 transition hover:border-red-300 hover:bg-red-50"
                  aria-label={`Remove item ${index + 1}`}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
            <div className="grid gap-2 sm:grid-cols-2">
              <input
                inputMode="text"
                type="text"
                value={item.title}
                onChange={(e) => update(index, { title: e.target.value })}
                placeholder={titleLabel}
                aria-label={`${titleLabel} for item ${index + 1}`}
                className="admin-input"
              />
              <input
                inputMode="text"
                type="text"
                value={item.text}
                onChange={(e) => update(index, { text: e.target.value })}
                placeholder={textLabel}
                aria-label={`${textLabel} for item ${index + 1}`}
                className="admin-input"
              />
            </div>
          </div>
        ))}
      </div>

      <div className="mt-3 rounded-xl border border-brand-line bg-brand-blueSoft/50 p-3">
        <div className="grid gap-2 sm:grid-cols-2">
          <input
            inputMode="text"
            type="text"
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            placeholder={titleLabel}
            aria-label={`New item ${titleLabel}`}
            className="admin-input"
          />
          <input
            inputMode="text"
            type="text"
            value={newText}
            onChange={(e) => setNewText(e.target.value)}
            placeholder={textLabel}
            aria-label={`New item ${textLabel}`}
            className="admin-input"
          />
        </div>
        {error ? <p className="mt-1.5 text-xs font-medium text-red-600">{error}</p> : null}
        <button
          type="button"
          onClick={add}
          className="mt-2 inline-flex items-center gap-1.5 rounded-lg bg-brand-blue px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-brand-blueDark"
        >
          <Plus className="h-3.5 w-3.5" /> {addLabel}
        </button>
      </div>

      <input type="hidden" name={name} value={JSON.stringify(items)} readOnly />
      <p className="mt-1.5 text-xs text-slate-500">
        Changes to items are saved when you click the section&apos;s save button.
      </p>
    </div>
  );
}
