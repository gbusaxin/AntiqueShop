'use client'

import { useState } from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { CabinetPage } from '@/components/ui/CabinetPage'
import { Link, useRouter } from '@/i18n/navigation'
import { createClient } from '@/lib/supabase'
import { authRedirectUrl } from '@/lib/authRedirect'

export function RegisterClient() {
  const t = useTranslations('auth.register')
  const locale = useLocale()
  const loginT = useTranslations('auth.login')
  const validation = useTranslations('auth.validation')
  const requiredString = z.string({
    required_error: validation('required'),
    invalid_type_error: validation('required'),
  })
  const schema = z.object({
    name: requiredString.min(2, validation('minCharacters', { count: 2 })),
    email: requiredString.email(validation('invalidEmail')),
    password: requiredString.min(8, validation('minCharacters', { count: 8 })),
    terms_accepted: z.literal(true, { errorMap: () => ({ message: t('termsRequired') }) }),
  })
  type FormData = z.infer<typeof schema>
  const router = useRouter()
  const [serverError, setServerError] = useState('')
  const [emailTaken, setEmailTaken] = useState(false)
  const [loading, setLoading] = useState(false)
  const [success, setSuccess] = useState(false)
  const [confirmationRequired, setConfirmationRequired] = useState(false)

  const { register, handleSubmit, watch, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
    mode: 'onTouched',
  })
  const termsAccepted = watch('terms_accepted') === true

  const onSubmit = async (data: FormData) => {
    setLoading(true)
    setServerError('')
    setEmailTaken(false)
    try {
      const emailRedirectTo = authRedirectUrl(locale, 'signup')
      const supabase = createClient()
      const { data: result, error } = await supabase.auth.signUp({
        email: data.email,
        password: data.password,
        options: { data: { full_name: data.name, terms_accepted_at: new Date().toISOString() }, emailRedirectTo },
      })
      if (error) {
        if (error.code === 'user_already_exists' || /already registered/i.test(error.message)) setEmailTaken(true)
        else setServerError(t('error'))
        return
      }
      // With email confirmation on, Supabase answers an existing address with a user that has
      // no identities (and sends no email) instead of an error — treat it as "already registered".
      if (result.user && Array.isArray(result.user.identities) && result.user.identities.length === 0) {
        setEmailTaken(true)
        return
      }
      setConfirmationRequired(!result.session)
      setSuccess(true)
      if (result.session) {
        router.replace('/')
        router.refresh()
      }
    } catch {
      setServerError(t('error'))
    } finally {
      setLoading(false)
    }
  }

  if (success) {
    return (
      <CabinetPage title={t('successTitle')}>
        {confirmationRequired && (
          <>
            <p role="status" className="text-lg leading-snug">{t('successDescription')}</p>
            <Link href="/auth/login" className="btn-lux mt-8">{loginT('submit')}</Link>
          </>
        )}
      </CabinetPage>
    )
  }

  return (
    <CabinetPage title={t('title')}>
      <form noValidate onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
        {(
          [
            { key: 'name', label: t('name'), type: 'text', autocomplete: 'name' },
            { key: 'email', label: t('email'), type: 'email', autocomplete: 'email' },
            { key: 'password', label: t('password'), type: 'password', autocomplete: 'new-password' },
          ] as { key: 'name' | 'email' | 'password'; label: string; type: string; autocomplete: string }[]
        ).map(({ key, label, type, autocomplete }) => {
          const fieldError = key === 'name' ? errors.name : key === 'email' ? errors.email : errors.password
          return (
            <div key={key}>
              <label htmlFor={`register-${key}`} className="label-caps mb-2 block">
                {label}
              </label>
              <input
                id={`register-${key}`}
                aria-invalid={!!fieldError}
                aria-describedby={fieldError ? `register-${key}-error` : undefined}
                type={type}
                autoComplete={autocomplete}
                {...register(key)}
                className="field-lux !px-4 !py-3 !text-sm"
              />
              {fieldError && (
                <p id={`register-${key}-error`} role="alert" className="mt-1 text-sm text-red-700 dark:text-red-400">{fieldError.message}</p>
              )}
            </div>
          )
        })}

        <div>
          <div className="flex items-start gap-3">
            <input
              id="terms-accepted"
              type="checkbox"
              aria-invalid={!!errors.terms_accepted}
              aria-labelledby="terms-label"
              aria-describedby={errors.terms_accepted ? 'terms-error' : undefined}
              {...register('terms_accepted')}
              className="mt-1 h-4 w-4 shrink-0 accent-gold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            />
            <span id="terms-label" className="text-sm text-foreground/80">
              {t.rich('termsConsent', {
                terms: (chunks) => <Link href="/legal/offer" target="_blank" rel="noopener noreferrer" className="text-gold underline underline-offset-2">{chunks}</Link>,
                privacy: (chunks) => <Link href="/legal/privacy" target="_blank" rel="noopener noreferrer" className="text-gold underline underline-offset-2">{chunks}</Link>,
              })}
            </span>
          </div>
          {errors.terms_accepted && <p id="terms-error" role="alert" className="mt-1 text-sm text-red-700 dark:text-red-400">{errors.terms_accepted.message}</p>}
        </div>

        {serverError && <p role="alert" className="text-sm text-red-700 dark:text-red-400">{serverError}</p>}
        {emailTaken && (
          <div role="alert" className="border border-gold/30 bg-card p-4 text-sm text-foreground">
            <p>{t('emailTaken')}</p>
            <div className="mt-3 flex flex-wrap gap-4">
              <Link href="/auth/login" className="link-lux text-gold">{loginT('submit')}</Link>
              <Link href="/auth/forgot-password" className="link-lux text-gold">{loginT('forgotPassword')}</Link>
            </div>
          </div>
        )}

        <button
          type="submit"
          disabled={loading || !termsAccepted}
          className="btn-lux mt-2"
        >
          {loading ? t('submitting') : t('submit')}
        </button>

        <p className="text-base text-foreground/80">
          {t('hasAccount')}{' '}
          <Link href="/auth/login" className="text-foreground underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring transition-colors">
            {loginT('submit')}
          </Link>
        </p>
      </form>
    </CabinetPage>
  )
}
