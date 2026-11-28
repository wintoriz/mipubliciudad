import * as React from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

interface BottomSheetModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  children: React.ReactNode;
  className?: string;
}

export function BottomSheetModal({
  open,
  onOpenChange,
  title,
  description,
  children,
  className,
}: BottomSheetModalProps) {
  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-navy/70 backdrop-blur-[2px] data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0" />
        <DialogPrimitive.Content
          className={cn(
            "fixed z-50 flex w-full flex-col bg-card text-card-foreground outline-hidden",
            "inset-x-0 bottom-0 max-h-[90dvh] rounded-t-[24px] border-t border-border app-sheet-shadow animate-sheet-up",
            "md:inset-x-auto md:bottom-auto md:left-1/2 md:top-1/2 md:max-h-[86vh] md:max-w-xl md:-translate-x-1/2 md:-translate-y-1/2 md:rounded-2xl md:border md:animate-none md:data-[state=open]:animate-in md:data-[state=open]:fade-in-0 md:data-[state=open]:zoom-in-95",
            className,
          )}
        >
          <div className="flex shrink-0 flex-col items-center px-5 pt-3 pb-2 border-b border-border/70">
            <span
              aria-hidden="true"
              className="mb-2.5 h-1.5 w-11 rounded-full bg-border md:hidden"
            />
            <div className="flex w-full items-start justify-between gap-3">
              <div className="min-w-0 text-left">
                <DialogPrimitive.Title className="font-display text-lg font-bold tracking-tight text-foreground leading-snug">
                  {title}
                </DialogPrimitive.Title>
                {description ? (
                  <DialogPrimitive.Description className="mt-0.5 text-xs text-muted-foreground">
                    {description}
                  </DialogPrimitive.Description>
                ) : null}
              </div>
              <DialogPrimitive.Close
                aria-label="Cerrar"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-secondary text-secondary-foreground cursor-pointer transition-colors hover:bg-accent"
              >
                <X className="h-4 w-4" />
              </DialogPrimitive.Close>
            </div>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">{children}</div>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}