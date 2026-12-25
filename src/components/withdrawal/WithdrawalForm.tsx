'use client'

import { useState, type ReactNode } from 'react'
import { useForm } from 'react-hook-form'
import { useLocale, useTranslations } from 'next-intl'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { FieldError, InputField } from '@/components/ui/InputField'

type Statement = { name: string; order: string; email: string }

// The receipt takes the form's place: without this, focus and scroll stay where the button was
const focusReceipt = (heading: HTMLElement | null) => heading?.focus()

/** Asks only what the law allows: a question about the reason would make withdrawing harder. `children` introduce the form and leave with it. */
export function WithdrawalForm({ children }: { children: ReactNode }) {
  const t = useTranslations('withdrawal')
  const formT = useTranslations('contacts.form')
  const ordersT = useTranslations('account.orders')
  const locale = useLocale()
  const [receipt, setReceipt] = useState<Statement & { received: string; emailed: boolean }>()
  const text = (max: number, required: string) => z.string().trim().min(1, required).max(max, formT('validation.maxLength', { max }))
  const { register, handleSubmit, setError, formState: { errors, isSubmitting } } = useForm<Statement>({
    resolver: zodResolver(
      z.object({
        name: text(100, t('nameRequired')),
        order: text(500, t('orderRequired')),
        email: text(254, formT('validation.email')).email(formT('validation.email')),
      })
    ),
  })

  async function onSubmit(statement: Statement) {
    const res = await fetch('/api/withdrawal', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...statement, locale }),
    }).catch(() => null)
    if (res?.ok) setReceipt({ ...statement, ...(await res.json()) })
    else setError('root', { message: t('error') })
  }

  if (receipt) {
    return (
      <div>
        <h2 ref={focusReceipt} tabIndex={-1} className="heading-display text-3xl focus:outline-none">{t('receivedTitle')}</h2>
        <dl className="my-6 border-t border-gold/20">
          {[
            [formT('name'), receipt.name],
            [ordersT('orderNumber'), receipt.order],
            [formT('email'), receipt.email],
            [t('received'), receipt.received],
          ].map(([term, value]) => (
            <div key={term} className="grid gap-x-4 gap-y-1 border-b border-gold/20 py-4 sm:grid-cols-[10rem_1fr]">
              <dt className="label-caps pt-0.5">{term}</dt>
              <dd className="min-w-0 break-words">{value}</dd>
            </div>
          ))}
        </dl>
        <p className="leading-snug">{receipt.emailed ? t('emailed') : t('notEmailed')}</p>
        <p className="mt-3 leading-snug text-muted-foreground">{t('note')}</p>
      </div>
    )
  }

  return (
    <>
      {children}
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-4">
        <InputField label={formT('name')} autoComplete="name" error={errors.name?.message} {...register('name')} />
        <InputField label={t('order')} error={errors.order?.message} {...register('order')} />
        <InputField label={formT('email')} type="email" autoComplete="email" error={errors.email?.message} {...register('email')} />
        <FieldError message={errors.root?.message} />
        <button type="submit" disabled={isSubmitting} className="btn-lux mt-2 w-full">
          {isSubmitting ? formT('sending') : t('confirm')}
        </button>
      </form>
    </>
  )
}
