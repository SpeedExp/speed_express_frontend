'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown } from 'lucide-react';

export interface SelectOption<T extends string = string> {
  value: T;
  label: string;
  dotClass?: string;
  description?: string;
}

interface CustomSelectProps<T extends string = string> {
  id?: string;
  value: T;
  onChange: (value: T) => void;
  options: Array<SelectOption<T>>;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
  ariaLabel?: string;
  hasError?: boolean;
  size?: 'sm' | 'md';
}

export function CustomSelect<T extends string = string>({
  id,
  value,
  onChange,
  options,
  placeholder = 'Select…',
  disabled = false,
  className = '',
  ariaLabel,
  hasError = false,
  size = 'md',
}: CustomSelectProps<T>) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const selected = options.find((opt) => opt.value === value);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [open]);

  const heightClass = size === 'sm' ? 'h-9 px-3 text-xs' : 'h-[42px] px-3.5 text-sm';

  return (
    <div ref={containerRef} className={`relative ${open ? 'z-40' : ''} ${className}`}>
      <button
        id={id}
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={ariaLabel}
        onClick={() => setOpen((v) => !v)}
        className={`flex w-full items-center justify-between gap-2 rounded-xl border bg-white text-left shadow-sm transition-all focus:outline-none disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-400 ${heightClass} ${
          hasError
            ? 'border-rose-400 ring-4 ring-rose-500/10'
            : open
              ? 'border-brand-500 ring-4 ring-brand-500/10'
              : 'border-slate-200 hover:border-brand-300'
        }`}
      >
        <span className="flex min-w-0 items-center gap-2">
          {selected?.dotClass && (
            <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${selected.dotClass}`} />
          )}
          <span
            className={`truncate font-semibold ${selected ? 'text-slate-900' : 'text-slate-400'}`}
          >
            {selected ? selected.label : placeholder}
          </span>
        </span>
        <ChevronDown
          className={`h-4 w-4 shrink-0 text-slate-400 transition-transform duration-150 ${
            open ? 'rotate-180 text-brand-600' : ''
          }`}
        />
      </button>

      {open && (
        <div
          role="listbox"
          className="light-scroll absolute left-0 right-0 z-50 mt-1.5 max-h-60 overflow-y-auto rounded-xl border border-slate-200 bg-white p-1.5 shadow-xl shadow-brand-950/10"
        >
          {options.length === 0 ? (
            <div className="px-3 py-2.5 text-center text-xs text-slate-400">No options</div>
          ) : (
            options.map((opt) => {
              const active = opt.value === value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  role="option"
                  aria-selected={active}
                  onClick={() => {
                    onChange(opt.value);
                    setOpen(false);
                  }}
                  className={`flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-sm transition-colors ${
                    active
                      ? 'bg-brand-50 font-bold text-brand-900'
                      : 'font-medium text-slate-700 hover:bg-slate-50 hover:text-brand-950'
                  }`}
                >
                  <span className="flex min-w-0 items-center gap-2.5">
                    {opt.dotClass && (
                      <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${opt.dotClass}`} />
                    )}
                    <span className="min-w-0">
                      <span className="block truncate">{opt.label}</span>
                      {opt.description && (
                        <span className="block truncate text-[11px] font-normal text-slate-500">
                          {opt.description}
                        </span>
                      )}
                    </span>
                  </span>
                  {active && <Check className="h-4 w-4 shrink-0 text-brand-600" />}
                </button>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}
