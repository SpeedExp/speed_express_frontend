'use client';

import React, { useState } from 'react';
import { Hash, Plus, X } from 'lucide-react';

interface OrderTagsInputProps {
  tags: string[];
  onChange: (tags: string[]) => void;
  draft?: string;
  onDraftChange?: (draft: string) => void;
  maxTags?: number;
}

export function mergeTagsWithDraft(tags: string[], draft: string, maxTags = 8): string[] {
  const cleaned = draft.replace(/\D/g, '').slice(0, 24);
  if (!cleaned || tags.length >= maxTags || tags.includes(cleaned)) return tags;
  return [...tags, cleaned];
}

export function OrderTagsInput({
  tags,
  onChange,
  draft: controlledDraft,
  onDraftChange,
  maxTags = 8,
}: OrderTagsInputProps) {
  const [internalDraft, setInternalDraft] = useState('');
  const [hint, setHint] = useState('');

  const draft = controlledDraft !== undefined ? controlledDraft : internalDraft;
  const setDraft = (val: string) => {
    if (onDraftChange) onDraftChange(val);
    else setInternalDraft(val);
  };

  const addTag = (raw: string, silentIfEmpty = false) => {
    const cleaned = raw.replace(/\D/g, '').slice(0, 24);
    if (!cleaned) {
      if (!silentIfEmpty) setHint('Enter numbers only (0–9).');
      return;
    }
    if (tags.length >= maxTags) {
      setHint(`Maximum ${maxTags} tag numbers allowed.`);
      return;
    }
    if (tags.includes(cleaned)) {
      setHint(`Tag number ${cleaned} is already added.`);
      setDraft('');
      return;
    }
    onChange([...tags, cleaned]);
    setDraft('');
    setHint('');
  };

  const removeTag = (tagToRemove: string) => {
    onChange(tags.filter((t) => t !== tagToRemove));
    setHint('');
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      addTag(draft);
    }
  };

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label className="label-text mb-0 flex items-center gap-1">
          <Hash className="h-3 w-3 text-brand-600" /> Tag Number (optional)
        </label>
        <span className="text-[10px] font-medium text-slate-500">
          {tags.length}/{maxTags} numbers only
        </span>
      </div>

      <div className="flex gap-2">
        <input
          type="text"
          inputMode="numeric"
          pattern="[0-9]*"
          value={draft}
          onChange={(e) => {
            const digitsOnly = e.target.value.replace(/\D/g, '');
            if (e.target.value !== digitsOnly) {
              setHint('Only numbers (0–9) are allowed.');
            } else {
              setHint('');
            }
            setDraft(digitsOnly);
          }}
          onBlur={() => {
            if (draft) addTag(draft, true);
          }}
          onKeyDown={handleKeyDown}
          maxLength={24}
          disabled={tags.length >= maxTags}
          placeholder="Enter tag number (e.g. 123 or 42271)"
          className="input-field py-2 font-mono text-xs"
        />
        <button
          type="button"
          onClick={() => addTag(draft)}
          disabled={!draft || tags.length >= maxTags}
          className="btn-secondary shrink-0 px-3 py-2 text-xs"
        >
          <Plus className="h-3.5 w-3.5" /> Add
        </button>
      </div>

      {hint ? (
        <p className="text-[11px] font-medium text-amber-700">{hint}</p>
      ) : (
        draft && (
          <p className="text-[11px] font-medium text-emerald-700">
            Tag <strong>#{draft}</strong> will be saved automatically (click <strong>+ Add</strong>{' '}
            to add more).
          </p>
        )
      )}

      {tags.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {tags.map((tag) => (
            <span
              key={tag}
              className="inline-flex items-center gap-1 rounded-full bg-brand-600 px-2.5 py-1 font-mono text-[11px] font-semibold text-white"
            >
              #{tag}
              <button
                type="button"
                onClick={() => removeTag(tag)}
                aria-label={`Remove tag number ${tag}`}
                className="rounded-full p-0.5 hover:bg-white/20"
              >
                <X className="h-3 w-3" />
              </button>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
