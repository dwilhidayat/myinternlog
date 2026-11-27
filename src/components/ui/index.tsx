// Shared UI primitives for MyInternLog (Archival Paper & Oxford Ink design system)

import React, { useState } from 'react';
import { Loader2, AlertCircle, Eye, EyeOff, Lock } from 'lucide-react';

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
    'inline-flex items-center justify-center gap-2 font-medium rounded-lg transition-all duration-150 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-offset-1 active:scale-[0.985] disabled:opacity-50 disabled:cursor-not-allowed disabled:active:scale-100 select-none cursor-pointer';
  const sizes = {
    sm: 'h-8 px-3 text-xs font-medium',
    md: 'h-9 px-3.5 text-xs font-semibold',
    lg: 'h-11 px-4.5 text-sm font-semibold',
  };
  const variants = {
    primary:
      'bg-[#152232] text-white hover:bg-[#1e3a5f] active:bg-[#0e1722] btn-tactile focus-visible:ring-[#1e3a5f]',
    gradient:
      'bg-[#152232] text-white hover:bg-[#1e3a5f] active:bg-[#0e1722] btn-tactile focus-visible:ring-[#1e3a5f]',
    secondary:
      'bg-[#efece5] text-stone-800 hover:bg-[#e5e0d5] active:bg-[#dcd6c8] border border-[#e2ddd3] focus-visible:ring-stone-400',
    danger:
      'bg-rose-700 text-white hover:bg-rose-800 active:bg-rose-900 btn-tactile focus-visible:ring-rose-600',
    ghost:
      'text-stone-600 hover:bg-[#efece5] hover:text-[#152232] active:bg-[#e5e0d5] shadow-none border-transparent focus-visible:ring-stone-400',
    outline:
      'border border-[#dedad0] bg-white text-stone-700 hover:bg-[#faf8f4] hover:text-[#152232] hover:border-[#cbc5b8] active:bg-[#f2efe8] btn-tactile-white focus-visible:ring-[#1e3a5f]',
  };

  return (
    <button
      className={`${base} ${sizes[size]} ${variants[variant]} ${className}`}
      disabled={disabled || loading}
      {...props}
    >
      {loading ? <Loader2 className="h-4 w-4 animate-spin shrink-0" /> : icon}
      {children}
    </button>
  );
}

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  hint?: string;
  icon?: React.ReactNode;
  action?: React.ReactNode;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ label, error, hint, icon, action, className = '', id, maxLength, value, ...props }, ref) => {
    const inputId = id || label?.toLowerCase().replace(/\s+/g, '-');
    const charCount = typeof value === 'string' ? value.length : undefined;

    return (
      <div className="flex flex-col gap-1.5">
        {(label || maxLength) && (
          <div className="flex items-center justify-between text-xs font-semibold text-stone-700">
            {label && (
              <label htmlFor={inputId}>
                <span>{label}</span>
                {props.required && <span className="text-rose-600 font-bold ml-1">*</span>}
              </label>
            )}
            {maxLength && charCount !== undefined && (
              <span className="text-[11px] font-normal text-stone-400 font-mono tabular-nums">
                {charCount}/{maxLength}
              </span>
            )}
          </div>
        )}
        <div className="relative flex items-center">
          {icon && (
            <div className="absolute left-3.5 text-stone-400 pointer-events-none flex items-center">
              {icon}
            </div>
          )}
          <input
            ref={ref}
            id={inputId}
            maxLength={maxLength}
            value={value}
            className={`w-full rounded-lg border border-[#dedad0] bg-white px-3 py-2 text-sm text-stone-900 placeholder:text-stone-400
              shadow-[0_1px_2px_rgba(28,25,23,0.03)] transition-all duration-150 outline-hidden
              focus:border-[#1e3a5f] focus:ring-2 focus:ring-[#1e3a5f]/15
              disabled:bg-[#f6f4ef] disabled:text-stone-400 disabled:cursor-not-allowed
              ${icon ? 'pl-9' : ''}
              ${action ? 'pr-9' : ''}
              ${error ? 'border-rose-400 ring-2 ring-rose-500/15 focus:border-rose-600 focus:ring-rose-600/20' : ''}
              ${className}`}
            {...props}
          />
          {action && (
            <div className="absolute right-2.5 flex items-center text-stone-400">
              {action}
            </div>
          )}
        </div>
        {hint && !error && <p className="text-xs text-stone-500 font-normal">{hint}</p>}
        {error && (
          <p className="text-xs font-semibold text-rose-700 flex items-center gap-1.5 bg-rose-50 px-2.5 py-1.5 rounded-lg border border-rose-200">
            <AlertCircle className="h-3.5 w-3.5 text-rose-600 shrink-0" />
            <span>{error}</span>
          </p>
        )}
      </div>
    );
  },
);
Input.displayName = 'Input';

export interface PasswordInputProps extends Omit<InputProps, 'type' | 'action'> {
  showToggle?: boolean;
}

export const PasswordInput = React.forwardRef<HTMLInputElement, PasswordInputProps>(
  ({ showToggle = true, icon = <Lock className="h-4 w-4 text-stone-400" />, ...props }, ref) => {
    const [showPassword, setShowPassword] = useState(false);

    return (
      <Input
        ref={ref}
        type={showPassword ? 'text' : 'password'}
        icon={icon}
        action={
          showToggle ? (
            <button
              type="button"
              tabIndex={-1}
              onClick={() => setShowPassword((prev) => !prev)}
              className="p-1 rounded-md text-stone-400 hover:text-stone-700 hover:bg-stone-100 transition-colors cursor-pointer"
              aria-label={showPassword ? 'Hide password' : 'Show password'}
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          ) : undefined
        }
        {...props}
      />
    );
  },
);
PasswordInput.displayName = 'PasswordInput';

export interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string;
  hint?: string;
}

export function Textarea({ label, error, hint, className = '', id, maxLength, value, ...props }: TextareaProps) {
  const inputId = id || label?.toLowerCase().replace(/\s+/g, '-');
  const charCount = typeof value === 'string' ? value.length : undefined;

  return (
    <div className="flex flex-col gap-1.5">
      {(label || maxLength) && (
        <div className="flex items-center justify-between text-xs font-semibold text-stone-700">
          {label && (
            <label htmlFor={inputId}>
              <span>{label}</span>
              {props.required && <span className="text-rose-600 font-bold ml-1">*</span>}
            </label>
          )}
          {maxLength && charCount !== undefined && (
            <span className="text-[11px] font-normal text-stone-400 font-mono tabular-nums">
              {charCount}/{maxLength}
            </span>
          )}
        </div>
      )}
      <textarea
        id={inputId}
        maxLength={maxLength}
        value={value}
        className={`w-full rounded-lg border border-[#dedad0] bg-white px-3.5 py-2.5 text-sm text-stone-900 placeholder:text-stone-400
          shadow-[0_1px_2px_rgba(28,25,23,0.03)] transition-all duration-150 outline-hidden min-h-[90px] leading-relaxed
          focus:border-[#1e3a5f] focus:ring-2 focus:ring-[#1e3a5f]/15
          disabled:bg-[#f6f4ef] disabled:text-stone-400 disabled:cursor-not-allowed
          ${error ? 'border-rose-400 ring-2 ring-rose-500/15 focus:border-rose-600 focus:ring-rose-600/20' : ''}
          ${className}`}
        {...props}
      />
      {hint && !error && <p className="text-xs text-stone-500 font-normal">{hint}</p>}
      {error && (
        <p className="text-xs font-semibold text-rose-700 flex items-center gap-1.5 bg-rose-50 px-2.5 py-1.5 rounded-lg border border-rose-200">
          <AlertCircle className="h-3.5 w-3.5 text-rose-600 shrink-0" />
          <span>{error}</span>
        </p>
      )}
    </div>
  );
}

export function Skeleton({ className = '' }: { className?: string }) {
  return (
    <div
      className={`animate-pulse bg-[#e9e5dc] rounded-xl ${className}`}
      aria-hidden="true"
    />
  );
}

export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
  className?: string;
  hoverEffect?: boolean;
}

export function Card({ children, className = '', hoverEffect = false, ...props }: CardProps) {
  return (
    <div
      className={`paper-card rounded-xl ${
        hoverEffect
          ? 'hover:border-[#cfc9bc] hover:shadow-[0_6px_20px_-6px_rgba(21,34,50,0.09)] transition-all duration-150'
          : ''
      } ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}

export interface SegmentedOption<T extends string> {
  value: T;
  label: React.ReactNode;
  count?: number;
  icon?: React.ReactNode;
}

export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  size = 'md',
  className = '',
}: {
  options: SegmentedOption<T>[];
  value: T;
  onChange: (v: T) => void;
  size?: 'sm' | 'md';
  className?: string;
}) {
  const sizes = {
    sm: 'p-0.5 text-xs',
    md: 'p-1 text-xs',
  };
  const itemSizes = {
    sm: 'px-2.5 py-1',
    md: 'px-3 py-1.5',
  };

  return (
    <div className={`inline-flex items-center bg-[#efece5] rounded-lg border border-[#e3ded4] ${sizes[size]} ${className}`}>
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            onClick={() => onChange(opt.value)}
            className={`flex items-center justify-center gap-1.5 rounded-md font-medium transition-all duration-150 cursor-pointer select-none ${itemSizes[size]} ${
              active
                ? 'bg-white text-[#152232] font-semibold shadow-[0_1px_2px_rgba(28,25,23,0.08)]'
                : 'text-stone-600 hover:text-[#152232] hover:bg-white/50'
            }`}
          >
            {opt.icon}
            {opt.label !== '' && <span>{opt.label}</span>}
            {opt.count !== undefined && (
              <span
                className={`text-[10px] tabular-nums font-mono px-1.5 py-0.5 rounded-full leading-none ${
                  active ? 'bg-[#eef2f7] text-[#1e3a5f] font-semibold' : 'bg-[#e4dfd5] text-stone-600'
                }`}
              >
                {opt.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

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
      container: 'bg-amber-50/90 text-amber-900 border-amber-200/90',
      dot: 'bg-amber-500',
    },
    completed: {
      container: 'bg-emerald-50/90 text-emerald-900 border-emerald-200/90',
      dot: 'bg-emerald-600',
    },
    blue: {
      container: 'bg-[#eef2f7] text-[#1e3a5f] border-[#d5e0ec]',
      dot: 'bg-[#1e3a5f]',
    },
    indigo: {
      container: 'bg-[#eef2f7] text-[#1e3a5f] border-[#d5e0ec]',
      dot: 'bg-[#2b4c73]',
    },
    default: {
      container: 'bg-[#f3f0e9] text-stone-700 border-[#e4dfd5]',
      dot: 'bg-stone-400',
    },
  };

  const current = styles[variant] || styles.default;

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md text-[11px] font-semibold border ${current.container} select-none`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${current.dot}`} />
      {children}
    </span>
  );
}

export function SectionHeading({
  children,
  action,
}: {
  children: React.ReactNode;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex items-center justify-between border-b border-[#ece8df] pb-3 mb-4">
      <h2 className="text-xs font-bold text-[#152232] uppercase tracking-wider font-mono">
        {children}
      </h2>
      {action && <div>{action}</div>}
    </div>
  );
}

export function Spinner({ size = 'md' }: { size?: 'sm' | 'md' | 'lg' }) {
  const sizes = { sm: 'h-4 w-4', md: 'h-6 w-6', lg: 'h-9 w-9' };
  return <Loader2 className={`${sizes[size]} animate-spin text-[#1e3a5f]`} />;
}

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
        <div className="w-14 h-14 rounded-2xl bg-[#f3f0e9] border border-[#e5e0d5] flex items-center justify-center text-stone-500 mb-4">
          {icon}
        </div>
      )}
      <h3 className="font-display font-semibold text-[#152232] text-xl">{title}</h3>
      {description && <p className="text-sm text-stone-500 mt-1.5 max-w-sm leading-relaxed">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0e1722]/50 backdrop-blur-xs p-4">
      <div className="bg-white rounded-2xl shadow-2xl border border-[#e2ddd3] max-w-sm w-full p-6 transition-all">
        <h3 className="font-display font-semibold text-[#152232] text-xl leading-snug">{title}</h3>
        {description && <p className="text-sm text-stone-600 mt-2 leading-relaxed">{description}</p>}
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
    blue: 'bg-[#1e3a5f]',
    indigo: 'bg-[#2b4c73]',
    emerald: 'bg-emerald-600',
    amber: 'bg-amber-600',
  };

  return (
    <div className="w-full space-y-1.5">
      {(label || showPercentage) && (
        <div className="flex justify-between items-center text-xs">
          {label && <span className="font-medium text-stone-600">{label}</span>}
          {showPercentage && (
            <span className="font-semibold text-[#152232] font-mono tabular-nums">{percentage}%</span>
          )}
        </div>
      )}
      <div className="h-2 w-full bg-[#efece5] rounded-full overflow-hidden border border-[#e5e0d5]">
        <div
          className={`h-full ${colors[color]} rounded-full transition-all duration-500 ease-out`}
          style={{ width: `${percentage}%` }}
        />
      </div>
    </div>
  );
}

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
    <Card className={`p-4 sm:p-5 flex items-start justify-between gap-3 ${className}`}>
      <div className="min-w-0">
        <p className="text-[10px] font-semibold uppercase tracking-wider text-stone-500 font-mono">
          {title}
        </p>
        <p className="text-2xl font-bold text-[#152232] mt-1 tabular-nums font-mono tracking-tight">
          {value}
        </p>
        {subtitle && <p className="text-xs text-stone-500 mt-1 truncate">{subtitle}</p>}
      </div>
      {icon && (
        <div className="p-2 rounded-lg bg-[#f6f4ef] border border-[#e7e4dc] text-[#1e3a5f] shrink-0">
          {icon}
        </div>
      )}
    </Card>
  );
}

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
    <div className={`w-full ${maxWMap[maxWidth]} mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-7 pb-28 md:pb-14 print-full`}>
      {(title || action) && (
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6 no-print">
          <div>
            {title && (
              <h1 className="font-display text-2xl sm:text-[28px] font-semibold text-[#152232] tracking-tight leading-tight">
                {title}
              </h1>
            )}
            {subtitle && <p className="text-sm text-stone-500 mt-1">{subtitle}</p>}
          </div>
          {action && <div className="flex-shrink-0 flex flex-wrap items-center gap-2">{action}</div>}
        </div>
      )}
      {children}
    </div>
  );
}

export function AlertBox({
  type = 'info',
  children,
}: {
  type?: 'info' | 'warning' | 'error' | 'success';
  children: React.ReactNode;
}) {
  const styles = {
    info: 'bg-[#eef2f7] border-[#cbd8e8] text-[#152232]',
    warning: 'bg-amber-50/90 border-amber-200/90 text-amber-950',
    error: 'bg-rose-50/90 border-rose-200/90 text-rose-950',
    success: 'bg-emerald-50/90 border-emerald-200/90 text-emerald-950',
  };

  return (
    <div className={`rounded-xl border p-3.5 text-sm shadow-2xs ${styles[type]}`}>
      {children}
    </div>
  );
}
