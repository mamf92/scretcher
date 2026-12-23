'use client';

import { Minus, Plus } from 'lucide-react';
import { MAX_QUANTITY } from '@/store/cartStore';

type QuantityProps = {
  label: string;
  value: number;
  min?: number;
  max?: number;
  onChange: (next: number) => void;
};

export function Quantity({ label, value, min = 1, max = MAX_QUANTITY, onChange }: QuantityProps) {
  return (
    <div
      role="group"
      aria-label={`Quantity for ${label}`}
      className="border-muted inline-flex w-[124px] shrink-0 items-center justify-between rounded-sm border"
    >
      <button
        type="button"
        className="icon-button min-h-11"
        aria-label={`Decrease quantity for ${label}`}
        onClick={() => onChange(value - 1)}
        disabled={value <= min}
      >
        <Minus size={16} aria-hidden />
      </button>
      <span className="font-medium tabular-nums" aria-live="polite" aria-atomic>
        {value}
      </span>
      <button
        type="button"
        className="icon-button min-h-11"
        aria-label={`Increase quantity for ${label}`}
        onClick={() => onChange(value + 1)}
        disabled={value >= max}
      >
        <Plus size={16} aria-hidden />
      </button>
    </div>
  );
}
