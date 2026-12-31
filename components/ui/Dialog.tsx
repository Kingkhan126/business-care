"use client";

import * as React from "react";
import { cn } from "@/lib/utils";
import { X } from "lucide-react";

export interface DialogProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  description?: string;
  children: React.ReactNode;
  className?: string;
}

export function Dialog({ isOpen, onClose, title, description, children, className }: DialogProps) {
  const ref = React.useRef<HTMLDialogElement>(null);
  React.useEffect(() => {
    const modal = ref.current;
    if (isOpen) modal?.showModal();
    return () => modal?.close();
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <dialog ref={ref} onCancel={onClose}
        onClick={event => {
          if (event.target !== event.currentTarget) return;
          const box = event.currentTarget.getBoundingClientRect();
          if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) onClose();
        }}
        aria-modal="true"
        aria-labelledby={title ? "dialog-title" : undefined}
        aria-describedby={description ? "dialog-description" : undefined}
        className={cn(
          "m-auto max-h-[90dvh] overflow-y-auto w-[92vw] max-w-lg rounded-2xl glass-panel p-6 shadow-glass-lg border border-indigo-500/10 transition-all",
          className
        )}
      >
        <button
          onClick={onClose}
          className="absolute right-4 top-4 rounded-lg p-1 text-slate-500 hover:bg-white/5 hover:text-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-colors"
          aria-label="Close dialog"
        >
          <X className="h-5 w-5" />
        </button>

        {title && (
          <h2 id="dialog-title" className="text-lg font-semibold text-white pr-6 text-depth">
            {title}
          </h2>
        )}
        {description && (
          <p id="dialog-description" className="mt-1 text-sm text-slate-400">
            {description}
          </p>
        )}

        <div className="mt-4">{children}</div>
    </dialog>
  );
}
