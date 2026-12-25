'use client'

import { useId, type InputHTMLAttributes } from 'react'

export function FieldError({ message, id }: { message?: string; id?: string }) {
  if (!message) return null
  return <p id={id} role="alert" className="mt-1 text-[0.9375rem] text-red-700 dark:text-red-400">{message}</p>
}

export function InputField({
  label,
  error,
  ...props
}: InputHTMLAttributes<HTMLInputElement> & { label: string; error?: string }) {
  const id = useId()
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block smallcaps text-muted-foreground">{label}</label>
      <input
        {...props}
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : undefined}
        className="field-lux !px-4 !py-3 !text-sm"
      />
      <FieldError id={`${id}-error`} message={error} />
    </div>
  )
}
