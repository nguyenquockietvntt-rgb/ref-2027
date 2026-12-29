"use client";

import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full text-sm font-semibold transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0077CE] focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 cursor-pointer",
  {
    variants: {
      variant: {
        primary:
          "bg-[#002B63] text-white hover:bg-[#004A98] shadow-[0_8px_22px_rgba(0,43,99,0.2)] hover:-translate-y-0.5",
        blue:
          "bg-[#0077CE] text-white hover:bg-[#004A98] shadow-[0_8px_22px_rgba(0,119,206,0.22)] hover:-translate-y-0.5",
        emerald:
          "bg-[#00865E] text-white hover:bg-[#00694A] shadow-[0_8px_22px_rgba(0,134,94,0.22)]",
        gold:
          "bg-[#C99A42] text-[#001A3D] hover:bg-[#D8AD5A] font-bold shadow-[0_8px_22px_rgba(201,154,66,0.25)]",
        outline:
          "border border-[#002B63]/20 bg-white text-[#002B63] hover:border-[#002B63] hover:bg-[#F3F8FC]",
        outlineLight:
          "border border-white/35 bg-white/10 text-white hover:bg-white/20",
        ghost:
          "text-[#002B63] hover:bg-[#F3F8FC]",
        danger:
          "bg-[#B42318] text-white hover:bg-[#912018]",
      },
      size: {
        sm: "h-9 px-4 text-xs",
        md: "h-11 px-6 text-sm",
        lg: "h-12 px-7 text-sm sm:text-[15px]",
        icon: "h-10 w-10 rounded-xl",
      },
    },
    defaultVariants: {
      variant: "primary",
      size: "md",
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, ...props }, ref) => (
    <button
      ref={ref}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
);
Button.displayName = "Button";

export function Badge({
  className,
  variant = "navy",
  children,
}: {
  className?: string;
  variant?: "navy" | "blue" | "cyan" | "green" | "gold" | "neutral" | "red" | "amber";
  children: React.ReactNode;
}) {
  const styles: Record<string, string> = {
    navy: "bg-[#002B63]/10 text-[#002B63] border-[#002B63]/15",
    blue: "bg-[#0077CE]/10 text-[#004A98] border-[#0077CE]/20",
    cyan: "bg-[#00C8F0]/12 text-[#005B82] border-[#00C8F0]/30",
    green: "bg-[#00865E]/10 text-[#006B4B] border-[#00865E]/20",
    gold: "bg-[#C99A42]/15 text-[#7B560E] border-[#C99A42]/35",
    neutral: "bg-[#F3F8FC] text-[#4B5E76] border-[#D9E5F1]",
    red: "bg-[#FEF3F2] text-[#B42318] border-[#FECDCA]",
    amber: "bg-[#FFFAEB] text-[#B54708] border-[#FEDF89]",
  };
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold tracking-wide",
        styles[variant],
        className
      )}
    >
      {children}
    </span>
  );
}

export const Input = React.forwardRef<
  HTMLInputElement,
  React.InputHTMLAttributes<HTMLInputElement>
>(({ className, ...props }, ref) => (
  <input
    ref={ref}
    className={cn(
      "flex h-11 w-full rounded-xl border border-[#CBD9E7] bg-white px-3.5 text-sm text-[#0A203D] placeholder:text-[#7E92A8] transition-colors focus:border-[#0077CE] focus:outline-none focus:ring-2 focus:ring-[#0077CE]/20 disabled:cursor-not-allowed disabled:bg-[#F3F8FC]",
      className
    )}
    {...props}
  />
));
Input.displayName = "Input";

export const Select = React.forwardRef<
  HTMLSelectElement,
  React.SelectHTMLAttributes<HTMLSelectElement>
>(({ className, ...props }, ref) => (
  <select
    ref={ref}
    className={cn(
      "flex h-11 w-full rounded-xl border border-[#CBD9E7] bg-white px-3.5 text-sm text-[#0A203D] transition-colors focus:border-[#0077CE] focus:outline-none focus:ring-2 focus:ring-[#0077CE]/20 disabled:cursor-not-allowed disabled:bg-[#F3F8FC]",
      className
    )}
    {...props}
  />
));
Select.displayName = "Select";

export const Textarea = React.forwardRef<
  HTMLTextAreaElement,
  React.TextareaHTMLAttributes<HTMLTextAreaElement>
>(({ className, ...props }, ref) => (
  <textarea
    ref={ref}
    className={cn(
      "flex min-h-[96px] w-full rounded-xl border border-[#CBD9E7] bg-white px-3.5 py-2.5 text-sm text-[#0A203D] placeholder:text-[#7E92A8] transition-colors focus:border-[#0077CE] focus:outline-none focus:ring-2 focus:ring-[#0077CE]/20 disabled:cursor-not-allowed disabled:bg-[#F3F8FC]",
      className
    )}
    {...props}
  />
));
Textarea.displayName = "Textarea";

export function Modal({
  open,
  onClose,
  title,
  subtitle,
  children,
  size = "md",
}: {
  open: boolean;
  onClose: () => void;
  title?: string;
  subtitle?: string;
  children: React.ReactNode;
  size?: "sm" | "md" | "lg" | "xl";
}) {
  React.useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  if (!open) return null;
  const maxW = {
    sm: "max-w-md",
    md: "max-w-xl",
    lg: "max-w-3xl",
    xl: "max-w-5xl",
  }[size];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#001A3D]/60 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <div
        className={cn(
          "relative max-h-[90vh] w-full overflow-y-auto rounded-[20px] bg-white p-6 shadow-2xl border border-[#D9E5F1]",
          maxW
        )}
        onClick={(e) => e.stopPropagation()}
      >
        {(title || subtitle) && (
          <div className="mb-5 flex items-start justify-between gap-4 border-b border-[#E5EEF6] pb-4">
            <div>
              {title && (
                <h3 className="text-xl font-bold text-[#002B63]">{title}</h3>
              )}
              {subtitle && (
                <p className="mt-1 text-sm text-[#4B5E76]">{subtitle}</p>
              )}
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Đóng hộp thoại"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#D9E5F1] text-[#4B5E76] transition-colors hover:bg-[#F3F8FC] hover:text-[#002B63] cursor-pointer"
            >
              ×
            </button>
          </div>
        )}
        {children}
      </div>
    </div>
  );
}
