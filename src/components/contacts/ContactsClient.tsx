'use client'

import { useState, type ReactNode } from 'react'
import { useForm } from 'react-hook-form'
import { useTranslations } from 'next-intl'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { motion } from 'framer-motion'
import { ContactsMap } from './ContactsMap'
import { getContactMapSettings } from './mapSettings'

type FormData = {
  name: string
  email: string
  phone?: string
  message: string
}

export function ContactsClient({ title, content, metadata, locale, defaultMessage }: {
  title: string
  content: ReactNode
  metadata: Record<string, unknown>
  locale: string
  defaultMessage?: string
}) {
  const t = useTranslations('contacts')
  const schema = z.object({
    name: z.string().min(2, t('form.validation.nameMin', { min: 2 })).max(100, t('form.validation.maxLength', { max: 100 })),
    email: z.string().email(t('form.validation.email')).max(254, t('form.validation.maxLength', { max: 254 })),
    phone: z.string().max(30, t('form.validation.maxLength', { max: 30 })).optional(),
    message: z.string().min(10, t('form.validation.messageMin', { min: 10 })).max(3000, t('form.validation.maxLength', { max: 3000 })),
  })
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle')
  const mapSettings = getContactMapSettings(metadata)

  const { register, handleSubmit, reset, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: defaultMessage ? { message: defaultMessage } : undefined,
  })

  const onSubmit = async (data: FormData) => {
    setStatus('loading')
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...data, locale }),
      })
      if (res.ok) { setStatus('success'); reset() }
      else setStatus('error')
    } catch {
      setStatus('error')
    }
  }

  return (
    <div className="min-h-screen bg-background pt-20 text-foreground">
      <section className="mx-auto max-w-7xl px-4 pb-16 pt-16 sm:px-6 md:pt-24 lg:px-8">
        <p className="eyebrow">{t('eyebrow')}</p>
        <h1 className="heading-display mt-5 text-5xl text-foreground md:text-7xl">{title}</h1>
        {content && <div className="prose-lux mt-8 max-w-[65ch] text-muted-foreground">{content}</div>}
      </section>

      <div className="mx-auto max-w-7xl px-4 pb-24 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-16 border-t border-gold/20 pt-16 lg:grid-cols-[5fr_7fr] lg:gap-24">
          <div className="flex flex-col gap-8">
            <h2 className="heading-display text-3xl text-foreground md:text-4xl">
              {t('details')}
            </h2>
            <dl className="border-t border-gold/20">
              {(['address', 'phone', 'email', 'working_hours'] as const).map((key) => {
                const text = key === 'email'
                  ? (typeof metadata.email === 'string' && metadata.email.trim() ? metadata.email : 'gbusaxin@gmail.com')
                  : key === 'address' ? metadata.address : key === 'phone' ? metadata.phone : metadata.working_hours
                if (typeof text !== 'string' || !text.trim()) return null
                return (
                  <div key={key} className="grid grid-cols-[7.5rem_1fr] gap-4 border-b border-gold/20 py-5">
                    <dt className="label-caps pt-0.5">{t(key === 'working_hours' ? 'hours' : key)}</dt>
                    <dd className="min-w-0 text-sm leading-relaxed text-foreground">
                      {key === 'email' ? (
                        <a href={`mailto:${text}`} className="link-lux break-all">{text}</a>
                      ) : (
                        <span className="num whitespace-pre-wrap break-words">{text}</span>
                      )}
                    </dd>
                  </div>
                )
              })}
            </dl>
            {mapSettings && <ContactsMap settings={mapSettings} locale={locale} />}
          </div>

          <div>
            <p id="contact-form" className="eyebrow scroll-mt-32">{t('form.eyebrow')}</p>
            <h2 className="heading-display mb-8 mt-4 text-3xl text-foreground md:text-4xl">{t('form.submit')}</h2>

            {status === 'success' ? (
              <motion.div
                role="status"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
                className="border-y border-gold/30 py-10"
              >
                <p className="heading-display text-3xl text-foreground">{t('form.successTitle')}</p>
                <p className="mt-3 text-sm text-muted-foreground">
                  {t('form.success')} {t('form.responseTime')}
                </p>
              </motion.div>
            ) : (
              <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
                {[
                  { key: 'name', label: t('form.name'), type: 'text', autoComplete: 'name' },
                  { key: 'email', label: t('form.email'), type: 'email', autoComplete: 'email' },
                  { key: 'phone', label: t('form.phoneOptional'), type: 'tel', autoComplete: 'tel' },
                ].map(({ key, label, type, autoComplete }) => (
                  <div key={key}>
                    <label htmlFor={`contact-${key}`} className="label-caps mb-2 block">{label}</label>
                    <input
                      id={`contact-${key}`}
                      type={type}
                      autoComplete={autoComplete}
                      aria-invalid={!!errors[key as keyof FormData]}
                      aria-describedby={errors[key as keyof FormData] ? `contact-${key}-error` : undefined}
                      {...register(key as keyof FormData)}
                      className="field-lux !px-4 !py-3"
                    />
                    {errors[key as keyof FormData] && (
                      <p id={`contact-${key}-error`} role="alert" className="mt-1 text-[0.6875rem] text-red-700 dark:text-red-400">{errors[key as keyof FormData]?.message}</p>
                    )}
                  </div>
                ))}

                <div>
                  <label htmlFor="contact-message" className="label-caps mb-2 block">{t('form.message')}</label>
                  <textarea
                    id="contact-message"
                    aria-invalid={!!errors.message}
                    aria-describedby={errors.message ? 'contact-message-error' : undefined}
                    rows={5}
                    {...register('message')}
                    className="field-lux resize-none !px-4 !py-3"
                  />
                  {errors.message && (
                    <p id="contact-message-error" role="alert" className="mt-1 text-[0.6875rem] text-red-700 dark:text-red-400">{errors.message.message}</p>
                  )}
                </div>

                {status === 'error' && (
                  <p role="alert" className="text-[0.6875rem] text-red-700 dark:text-red-400">{t('form.error')}</p>
                )}

                <button
                  type="submit"
                  disabled={status === 'loading'}
                  className="btn-lux w-full"
                >
                  {status === 'loading' ? t('form.sending') : t('form.submit')}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
