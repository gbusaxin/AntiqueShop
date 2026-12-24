'use client'

import { useState } from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Link } from '@/i18n/navigation'
import { CabinetPage } from '@/components/ui/CabinetPage'
import { createClient } from '@/lib/supabase'
import { authRedirectUrl } from '@/lib/authRedirect'

export default function ForgotPasswordPage() {
  const t = useTranslations('auth.forgotPassword')
  const validation = useTranslations('auth.validation')
  const locale = useLocale()
  const schema = z.object({
    email: z.string().min(1, validation('required')).email(validation('invalidEmail')),
  })
  type FormData = z.infer<typeof schema>
  const { register, handleSubmit, formState: { errors } } = useForm<FormData>({ resolver: zodResolver(schema) })
  const [loading, setLoading] = useState(false)
  const [sent, setSent] = useState(false)
  const [error, setError] = useState('')

  async function onSubmit({ email }: FormData) {
    setLoading(true)
    setError('')
    try {
      const redirectTo = authRedirectUrl(locale, 'recovery')
      const { error: failure } = await createClient().auth.resetPasswordForEmail(email, { redirectTo })
      if (failure) setError(t('error'))
      else setSent(true)
    } catch {
      setError(t('error'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <CabinetPage title={t('title')}>
      <div className="space-y-6">
        <p className="text-lg leading-snug">{t('description')}</p>
        {sent ? (
          <p role="status" className="font-medium text-gold">{t('sent')}</p>
        ) : (
          <form noValidate onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
            <div>
              <label htmlFor="recovery-email" className="mb-1.5 block smallcaps text-muted-foreground">{t('email')}</label>
              <input id="recovery-email" aria-invalid={!!errors.email} aria-describedby={errors.email ? 'recovery-email-error' : undefined} type="email" autoComplete="email" {...register('email')} className="field-lux !px-4 !py-3 !text-sm" />
              {errors.email && <p id="recovery-email-error" role="alert" className="mt-1 text-sm text-red-700 dark:text-red-400">{errors.email.message}</p>}
            </div>
            {error && <p role="alert" className="text-sm text-red-700 dark:text-red-400">{error}</p>}
            <button type="submit" disabled={loading} className="btn-lux">{loading ? t('submitting') : t('submit')}</button>
          </form>
        )}
        <p><Link href="/auth/login" className="text-foreground underline underline-offset-2">{t('backToLogin')}</Link></p>
      </div>
    </CabinetPage>
  )
}
