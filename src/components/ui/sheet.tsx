"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * One accessible primitive that renders as a bottom sheet on mobile and a
 * centred dialog on desktop (spec §87, §88, §94).
 */
export function Sheet({
  open,
  onOpenChange,
  title,
  description,
  children,
  footer,
  className,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  className?: string;
}) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/45 backdrop-blur-sm data-[state=open]:animate-rise" />
        <Dialog.Content
          dir="rtl"
          className={cn(
            "fixed z-50 flex max-h-[92dvh] flex-col overflow-hidden bg-card text-card-foreground shadow-lifted",
            // Mobile: bottom sheet
            "inset-x-0 bottom-0 rounded-t-[var(--radius-card)] pb-[env(safe-area-inset-bottom)]",
            // Desktop: centred dialog
            "sm:inset-auto sm:start-1/2 sm:top-1/2 sm:w-[30rem] sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-[var(--radius-card)] sm:rtl:translate-x-1/2",
            "data-[state=open]:animate-rise",
            className,
          )}
        >
          <div className="mx-auto mt-2 h-1.5 w-10 rounded-full bg-border sm:hidden" aria-hidden />
          <div className="flex items-start justify-between gap-3 px-5 pt-4">
            <div>
              <Dialog.Title className="text-lg font-bold tracking-tight">{title}</Dialog.Title>
              {description ? (
                <Dialog.Description className="mt-1 text-xs text-muted-foreground">
                  {description}
                </Dialog.Description>
              ) : null}
            </div>
            <Dialog.Close
              className="tap-target -me-2 grid place-items-center rounded-[var(--radius-field)] text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              aria-label="بستن"
            >
              <X className="size-5" />
            </Dialog.Close>
          </div>
          <div className="flex-1 overflow-y-auto px-5 py-4">{children}</div>
          {footer ? (
            <div className="safe-bottom border-t border-border bg-surface px-5 py-3">{footer}</div>
          ) : null}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
