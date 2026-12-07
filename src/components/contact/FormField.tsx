import type { ComponentProps, ReactNode } from "react";

import { cn } from "@/lib/utils/cn";

/*
 * Shared styles for the floating-label fields.
 * Floating labels are pure CSS: the input has placeholder=" ", and while
 * that invisible placeholder is shown (= field empty, not focused) the
 * label sits inside the field. On focus or with content it moves up.
 */

export const fieldBase =
  "peer block w-full rounded-md border bg-canvas/85 px-4 text-fg transition-[border-color,box-shadow,background-color] duration-200 " +
  "placeholder:text-transparent hover:border-line-strong focus-visible:outline-none " +
  "focus:border-accent focus:bg-canvas focus:shadow-[0_0_0_4px_rgb(57_120_255/0.16)]";

export const fieldState = (hasError: boolean) =>
  hasError
    ? "border-danger/70 focus:border-danger focus:shadow-[0_0_0_4px_rgb(255_138_138/0.14)]"
    : "border-line";

export const floatingLabel =
  "pointer-events-none absolute left-4 top-2.5 text-xs text-fg-subtle transition-all duration-200 " +
  "peer-placeholder-shown:top-[1.05rem] peer-placeholder-shown:text-base " +
  "peer-focus:top-2.5 peer-focus:text-xs peer-focus:text-accent-soft";

export function RequiredMark() {
  return (
    <span aria-hidden="true" className="text-accent-soft">
      {" *"}
    </span>
  );
}

export function FieldError({ id, message }: { id: string; message?: string }) {
  return (
    <p id={id} role={message ? "alert" : undefined} className="mt-1.5 min-h-5 text-sm text-danger">
      {message}
    </p>
  );
}

type FieldShellProps = {
  id: string;
  label: string;
  required?: boolean;
  error?: string;
  hint?: ReactNode;
  children: ReactNode;
  className?: string;
};

/** Wraps a control with its floating label, error message and optional hint */
export function FieldShell({
  id,
  label,
  required,
  error,
  hint,
  children,
  className,
}: FieldShellProps) {
  return (
    <div className={className}>
      <div className="relative">
        {children}
        <label htmlFor={id} className={floatingLabel}>
          {label}
          {required ? <RequiredMark /> : <span className="text-fg-subtle"> (optional)</span>}
        </label>
      </div>
      <div className="flex items-start justify-between gap-4">
        <FieldError id={`${id}-error`} message={error} />
        {hint}
      </div>
    </div>
  );
}

// ComponentProps (with ref): React Hook Form passes a ref via register()
type TextFieldProps = ComponentProps<"input"> & {
  id: string;
  label: string;
  error?: string;
};

export function TextField({ id, label, error, required, className, ...props }: TextFieldProps) {
  return (
    <FieldShell id={id} label={label} required={required} error={error} className={className}>
      <input
        id={id}
        placeholder=" "
        aria-required={required}
        aria-invalid={error ? true : undefined}
        aria-describedby={`${id}-error`}
        className={cn(fieldBase, fieldState(Boolean(error)), "h-14 pt-5")}
        {...props}
      />
    </FieldShell>
  );
}
