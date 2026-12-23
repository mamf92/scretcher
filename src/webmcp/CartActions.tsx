'use client';

import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { useCartStore } from '@/store/cartStore';
import { cartActions, undoChange, type CartChange } from './actions';
import { useDemo, countCall, recordEdit } from './timer';
import { discovery } from './discovery';
import { registerTools } from './register';

export default function CartActions() {
  const [change, setChange] = useState<CartChange>();
  const [undone, setUndone] = useState(false);
  const items = useCartStore((state) => state.items);

  const enabled = useDemo((s) => s.enabled);
  const loaded = useDemo((s) => s.loaded);
  useEffect(() => {
    if (!loaded) return;
    if (!enabled) {
      useDemo.setState({ shop: 'off' });
      return;
    }
    useDemo.setState({ shop: 'checking' });
    return registerTools(
      [
        ...discovery,
        ...cartActions((next) => {
          recordEdit(next);
          setChange(next);
          setUndone(false);
        }),
      ],
      (shop) => useDemo.setState({ shop }),
      countCall,
    );
  }, [enabled, loaded]);

  const visible = change && (undone ? items === change.before : items === change.after);
  return (
    <div role="status" aria-atomic="true">
      {visible && (
        <div className="bg-primary text-background fixed bottom-4 left-1/2 z-50 flex w-[min(32rem,calc(100%-2rem))] -translate-x-1/2 items-center gap-3 rounded-sm px-4 py-2 text-sm shadow-lg">
          <span className="flex-1">
            {undone ? 'Assistant change undone.' : 'Shopping assistant: ' + change.message}
          </span>
          {!undone && (
            <button
              className="min-h-11 underline underline-offset-4"
              type="button"
              onClick={() => setUndone(undoChange(change))}
            >
              Undo
            </button>
          )}
          <button
            type="button"
            className="grid size-11 place-items-center"
            aria-label="Dismiss cart update"
            onClick={() => setChange(undefined)}
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  );
}
