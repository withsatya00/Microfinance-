import {
  forwardRef,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from 'react'
import { cn } from '../../utils/cn'

interface FieldWrapperProps {
  label?: string
  htmlFor?: string
  error?: string
  hint?: string
  required?: boolean
  children: ReactNode
}

function FieldWrapper({
  label,
  htmlFor,
  error,
  hint,
  required,
  children,
}: FieldWrapperProps) {
  return (
    <div className="flex flex-col gap-1.5">
      {label && (
        <label htmlFor={htmlFor} className="text-sm font-medium text-charcoal-700">
          {label}
          {required && <span className="text-danger"> *</span>}
        </label>
      )}
      {children}
      {error ? (
        <p className="text-xs text-danger" role="alert">
          {error}
        </p>
      ) : hint ? (
        <p className="text-xs text-charcoal-500">{hint}</p>
      ) : null}
    </div>
  )
}

const fieldBaseClasses =
  'w-full rounded-lg border bg-white px-3.5 py-2.5 text-sm text-charcoal-900 placeholder:text-charcoal-300 transition-colors focus:outline-none focus:ring-2 focus:ring-primary-200 disabled:bg-charcoal-100/40 disabled:text-charcoal-300'

interface InputFieldProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string
  error?: string
  hint?: string
}

export const Input = forwardRef<HTMLInputElement, InputFieldProps>(
  ({ label, error, hint, required, id, className, ...props }, ref) => {
    return (
      <FieldWrapper
        label={label}
        htmlFor={id}
        error={error}
        hint={hint}
        required={required}
      >
        <input
          ref={ref}
          id={id}
          required={required}
          aria-invalid={Boolean(error)}
          className={cn(
            fieldBaseClasses,
            error ? 'border-danger focus:ring-danger/20' : 'border-charcoal-100',
            className,
          )}
          {...props}
        />
      </FieldWrapper>
    )
  },
)
Input.displayName = 'Input'

interface SelectFieldProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label?: string
  error?: string
  hint?: string
}

export const Select = forwardRef<HTMLSelectElement, SelectFieldProps>(
  ({ label, error, hint, required, id, className, children, ...props }, ref) => {
    return (
      <FieldWrapper
        label={label}
        htmlFor={id}
        error={error}
        hint={hint}
        required={required}
      >
        <select
          ref={ref}
          id={id}
          required={required}
          aria-invalid={Boolean(error)}
          className={cn(
            fieldBaseClasses,
            error ? 'border-danger focus:ring-danger/20' : 'border-charcoal-100',
            className,
          )}
          {...props}
        >
          {children}
        </select>
      </FieldWrapper>
    )
  },
)
Select.displayName = 'Select'

interface TextareaFieldProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string
  error?: string
  hint?: string
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaFieldProps>(
  ({ label, error, hint, required, id, className, ...props }, ref) => {
    return (
      <FieldWrapper
        label={label}
        htmlFor={id}
        error={error}
        hint={hint}
        required={required}
      >
        <textarea
          ref={ref}
          id={id}
          required={required}
          aria-invalid={Boolean(error)}
          rows={4}
          className={cn(
            fieldBaseClasses,
            error ? 'border-danger focus:ring-danger/20' : 'border-charcoal-100',
            className,
          )}
          {...props}
        />
      </FieldWrapper>
    )
  },
)
Textarea.displayName = 'Textarea'
