// Shared Modern UI components for MyInternLog

import React from 'react';
import { Loader2, AlertCircle } from 'lucide-react';

// ─── Button ─────────────────────────────────────────────────────────────────

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost' | 'outline' | 'gradient';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
  icon?: React.ReactNode;
}

export function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  icon,
  children,
  className = '',
  disabled,
  ...props
}: ButtonProps) {
  const base =
    'inline-flex items-center justify-center gap-2 font-medium rounded-xl transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed disabled:active:scale-100 shadow-xs select-none';
  const sizes = {
    sm: 'px-3 py-1.5 text-xs font-semibold',
    md: 'px-4 py-2 text-sm',
    lg: 'px-5 py-2.5 text-base font-semibold',
  };
  const variants = {
    primary:
      'bg-blue-600 text-white hover:bg-blue-700 active:bg-blue-800 shadow-sm shadow-blue-600/20 focus-visible:outline-blue-600',
    gradient:
      'bg-blue-600 text-white hover:bg-blue-700 active:bg-blue-800 shadow-sm shadow-blue-600/20 focus-visible:outline-blue-600',
    secondary:
      'bg-slate-100 text-slate-800 hover:bg-slate-200 active:bg-slate-300 border border-slate-200',
    danger:
      'bg-rose-600 text-white hover:bg-rose-700 active:bg-rose-800 shadow-sm shadow-rose-600/20 focus-visible:outline-rose-600',
    ghost:
      'text-slate-700 hover:bg-slate-100 active:bg-slate-200 shadow-none border-transparent',
    outline:
      'border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 hover:text-slate-900 hover:border-slate-400 active:bg-slate-100 shadow-none',
  };

  return (
    <button
      className={`${base} ${sizes[size]} ${variants[variant]} ${className}`}
      disabled={disabled || loading}
      {...props}
    >
      {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : icon}
      {children}
    </button>
  );
}

// ─── Input ───────────────────────────────────────────────────────────────────

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  hint?: string;
  icon?: React.ReactNode;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ label, error, hint, icon, className = '', id, ...props }, ref) => {
    const inputId = id || label?.toLowerCase().replace(/\s+/g, '-');
    return (
      <div className="flex flex-col gap-1.5">
        {label && (
          <label htmlFor={inputId} className="text-xs font-semibold text-slate-700 flex items-center justify-between">
            <span className="flex items-center gap-1.5">
              {label}
              {props.required ? (
                <span className="text-[10px] font-bold text-rose-700 bg-rose-50 px-1.5 py-0.5 rounded border border-rose-200">
                  Required *
                </span>
              ) : (
                <span className="text-[10px] font-normal text-slate-400">
                  (Optional)
                </span>
              )}
            </span>
          </label>
        )}
        <div className="relative flex items-center">
          {icon && (
            <div className="absolute left-3 text-slate-400 pointer-events-none flex items-center">
              {icon}
            </div>
          )}
          <input
            ref={ref}
            id={inputId}
            className={`w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 
              shadow-xs transition-all duration-150 outline-none
              focus:border-blue-600 focus:ring-4 focus:ring-blue-600/10
              disabled:bg-slate-50 disabled:text-slate-400 disabled:cursor-not-allowed
              ${icon ? 'pl-10' : ''}
              ${error ? 'border-rose-500 ring-2 ring-rose-500/10 focus:border-rose-600 focus:ring-rose-500/20' : ''}
              ${className}`}
            {...props}
          />
        </div>
        {hint && !error && <p className="text-xs text-slate-500 font-normal">{hint}</p>}
        {error && (
          <p className="text-xs font-semibold text-rose-700 flex items-center gap-1.5 bg-rose-50 px-2.5 py-1.5 rounded-lg border border-rose-200">
            <AlertCircle className="h-3.5 w-3.5 text-rose-600 shrink-0" />
            <span>{error}</span>
          </p>
        )}
      </div>
    );
  }
);
Input.displayName = 'Input';

// ─── Textarea ────────────────────────────────────────────────────────────────

export interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string;
  hint?: string;
}

export function Textarea({ label, error, hint, className = '', id, ...props }: TextareaProps) {
  const inputId = id || label?.toLowerCase().replace(/\s+/g, '-');
  return (
    <div className="flex flex-col gap-1.5">
      {label && (
        <label htmlFor={inputId} className="text-xs font-semibold text-slate-700 flex items-center justify-between">
          <span className="flex items-center gap-1.5">
            {label}
            {props.required ? (
              <span className="text-[10px] font-bold text-rose-700 bg-rose-50 px-1.5 py-0.5 rounded border border-rose-200">
                Required *
              </span>
            ) : (
              <span className="text-[10px] font-normal text-slate-400">
                (Optional)
              </span>
            )}
          </span>
        </label>
      )}
      <textarea
        id={inputId}
        className={`w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400
          shadow-xs transition-all duration-150 outline-none min-h-[90px]
          focus:border-blue-600 focus:ring-4 focus:ring-blue-600/10
          disabled:bg-slate-50 disabled:text-slate-400 disabled:cursor-not-allowed
          ${error ? 'border-rose-500 ring-2 ring-rose-500/10 focus:border-rose-600 focus:ring-rose-500/20' : ''}
          ${className}`}
        {...props}
      />
      {hint && !error && <p className="text-xs text-slate-500 font-normal">{hint}</p>}
      {error && (
        <p className="text-xs font-semibold text-rose-700 flex items-center gap-1.5 bg-rose-50 px-2.5 py-1.5 rounded-lg border border-rose-200">
          <AlertCircle className="h-3.5 w-3.5 text-rose-600 shrink-0" />
          <span>{error}</span>
        </p>
      )}
    </div>
  );
}

// ─── Card ────────────────────────────────────────────────────────────────────

export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
  className?: string;
  hoverEffect?: boolean;
}

export function Card({ children, className = '', hoverEffect = false, ...props }: CardProps) {
  return (
    <div
      className={`bg-white rounded-2xl border border-slate-200/80 shadow-[0_1px_3px_rgba(0,0,0,0.04),0_1px_2px_rgba(0,0,0,0.02)] ${
        hoverEffect ? 'hover:shadow-md hover:border-slate-300 transition-all duration-200' : ''
      } ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}

// ─── Badge ───────────────────────────────────────────────────────────────────

export type BadgeVariant = 'draft' | 'completed' | 'blue' | 'indigo' | 'default';

export function Badge({
  children,
  variant = 'default',
}: {
  children: React.ReactNode;
  variant?: BadgeVariant;
}) {
  const styles: Record<BadgeVariant, { container: string; dot: string }> = {
    draft: {
      container: 'bg-amber-50 text-amber-900 border-amber-300',
      dot: 'bg-amber-600',
    },
    completed: {
      container: 'bg-emerald-50 text-emerald-900 border-emerald-300',
      dot: 'bg-emerald-600',
    },
    blue: {
      container: 'bg-blue-50 text-blue-900 border-blue-200',
      dot: 'bg-blue-600',
    },
    indigo: {
      container: 'bg-indigo-50 text-indigo-900 border-indigo-200',
      dot: 'bg-indigo-600',
    },
    default: {
      container: 'bg-slate-100 text-slate-800 border-slate-300',
      dot: 'bg-slate-500',
    },
  };

  const current = styles[variant] || styles.default;

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${current.container} shadow-2xs select-none`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${current.dot}`} />
      {children}
    </span>
  );
}

// ─── Section heading ─────────────────────────────────────────────────────────

export function SectionHeading({
  children,
  action,
}: {
  children: React.ReactNode;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex items-center justify-between border-b border-slate-200/80 pb-2.5 mb-4">
      <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wider">
        {children}
      </h2>
      {action && <div>{action}</div>}
    </div>
  );
}

// ─── Spinner ─────────────────────────────────────────────────────────────────

export function Spinner({ size = 'md' }: { size?: 'sm' | 'md' | 'lg' }) {
  const sizes = { sm: 'h-4 w-4', md: 'h-6 w-6', lg: 'h-10 w-10' };
  return <Loader2 className={`${sizes[size]} animate-spin text-blue-600`} />;
}

// ─── Empty state ─────────────────────────────────────────────────────────────

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon?: React.ReactNode;
  title: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center py-12 px-4 text-center">
      {icon && (
        <div className="w-16 h-16 rounded-2xl bg-slate-100 border border-slate-200/70 flex items-center justify-center text-slate-400 mb-4 shadow-2xs">
          {icon}
        </div>
      )}
      <h3 className="font-semibold text-slate-800 text-base">{title}</h3>
      {description && <p className="text-sm text-slate-500 mt-1 max-w-sm">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

// ─── Confirm dialog ──────────────────────────────────────────────────────────

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  dangerous = false,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  description?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  dangerous?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4 animate-in fade-in duration-150">
      <div className="bg-white rounded-2xl shadow-xl border border-slate-200/80 max-w-sm w-full p-6 transition-all">
        <h3 className="font-bold text-slate-900 text-lg leading-snug">{title}</h3>
        {description && <p className="text-sm text-slate-600 mt-2">{description}</p>}
        <div className="flex gap-2.5 mt-6 justify-end">
          <Button variant="ghost" onClick={onCancel}>{cancelLabel}</Button>
          <Button variant={dangerous ? 'danger' : 'primary'} onClick={onConfirm}>
            {confirmLabel}
          </Button>
        </div>
      </div>
    </div>
  );
}

// ─── Progress Bar ────────────────────────────────────────────────────────────

export function ProgressBar({
  value,
  max = 100,
  label,
  showPercentage = true,
  color = 'blue',
}: {
  value: number;
  max?: number;
  label?: string;
  showPercentage?: boolean;
  color?: 'blue' | 'indigo' | 'emerald' | 'amber';
}) {
  const percentage = Math.min(100, Math.max(0, Math.round((value / max) * 100)));
  const colors = {
    blue: 'bg-blue-600',
    indigo: 'bg-indigo-600',
    emerald: 'bg-emerald-500',
    amber: 'bg-amber-500',
  };

  return (
    <div className="w-full space-y-1.5">
      {(label || showPercentage) && (
        <div className="flex justify-between items-center text-xs">
          {label && <span className="font-medium text-slate-600">{label}</span>}
          {showPercentage && (
            <span className="font-semibold text-slate-900 tabular-nums">{percentage}%</span>
          )}
        </div>
      )}
      <div className="h-2.5 w-full bg-slate-100 rounded-full overflow-hidden border border-slate-200/60">
        <div
          className={`h-full ${colors[color]} rounded-full transition-all duration-500 ease-out`}
          style={{ width: `${percentage}%` }}
        />
      </div>
    </div>
  );
}

// ─── Stat Card ───────────────────────────────────────────────────────────────

export function StatCard({
  title,
  value,
  subtitle,
  icon,
  className = '',
}: {
  title: string;
  value: string | number;
  subtitle?: string;
  icon?: React.ReactNode;
  className?: string;
}) {
  return (
    <Card className={`p-4 flex items-start justify-between gap-3 ${className}`}>
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">{title}</p>
        <p className="text-2xl font-extrabold text-slate-900 mt-1 tabular-nums tracking-tight">{value}</p>
        {subtitle && <p className="text-xs text-slate-500 mt-1">{subtitle}</p>}
      </div>
      {icon && (
        <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/60 text-slate-600">
          {icon}
        </div>
      )}
    </Card>
  );
}

// ─── Page wrapper ─────────────────────────────────────────────────────────────

export function PageWrapper({
  children,
  title,
  subtitle,
  action,
  maxWidth = '5xl',
}: {
  children: React.ReactNode;
  title?: string;
  subtitle?: string;
  action?: React.ReactNode;
  maxWidth?: 'sm' | 'md' | 'lg' | 'xl' | '2xl' | '3xl' | '4xl' | '5xl' | '6xl' | 'full';
}) {
  const maxWMap = {
    sm: 'max-w-sm',
    md: 'max-w-md',
    lg: 'max-w-lg',
    xl: 'max-w-xl',
    '2xl': 'max-w-2xl',
    '3xl': 'max-w-3xl',
    '4xl': 'max-w-4xl',
    '5xl': 'max-w-5xl',
    '6xl': 'max-w-6xl',
    full: 'max-w-full',
  };

  return (
    <div className={`w-full ${maxWMap[maxWidth]} mx-auto px-4 sm:px-6 py-6 pb-28 md:pb-12`}>
      {(title || action) && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div>
            {title && <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">{title}</h1>}
            {subtitle && <p className="text-sm text-slate-500 mt-0.5">{subtitle}</p>}
          </div>
          {action && <div className="flex-shrink-0 flex items-center gap-2">{action}</div>}
        </div>
      )}
      {children}
    </div>
  );
}

// ─── Alert box ───────────────────────────────────────────────────────────────

export function AlertBox({
  type = 'info',
  children,
}: {
  type?: 'info' | 'warning' | 'error' | 'success';
  children: React.ReactNode;
}) {
  const styles = {
    info: 'bg-blue-50 border-blue-200 text-blue-950 font-normal',
    warning: 'bg-amber-50 border-amber-300 text-amber-950 font-normal',
    error: 'bg-rose-50 border-rose-300 text-rose-950 font-normal',
    success: 'bg-emerald-50 border-emerald-300 text-emerald-950 font-normal',
  };

  return (
    <div className={`rounded-xl border p-3.5 text-sm shadow-2xs ${styles[type]}`}>
      {children}
    </div>
  );
}
