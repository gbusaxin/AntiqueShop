'use client'

import { useEffect, useState, useRef } from 'react'
import { useRouter } from 'next/navigation'
import Image from 'next/image'
import { cutout } from '@/lib/cutout'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { toast } from 'sonner'
import { z } from 'zod'
import type { Category } from '@/types'
import { RequiredLabel } from './RequiredLabel'
import { CategoryModal } from './CategoryModal'

// Limits mirror productSchema in src/app/api/admin/products/route.ts.
const requiredText = (max: number) => z.string().trim().min(1, 'Это поле обязательно').max(max, `Не больше ${max} символов`)
const optionalText = (max: number) => z.string().max(max, `Не больше ${max} символов`).optional()
const schema = z.object({
  name_ru: requiredText(500),
  name_en: optionalText(500),
  name_de: optionalText(500),
  description_ru: requiredText(5000),
  description_en: optionalText(5000),
  description_de: optionalText(5000),
  provenance_ru: optionalText(2000),
  provenance_en: optionalText(2000),
  provenance_de: optionalText(2000),
  material: requiredText(200),
  size: requiredText(200),
  country_of_origin: optionalText(100),
  year_circa: optionalText(20),
  price_eur: z.coerce.number({ invalid_type_error: 'Это поле обязательно' }).positive('Цена должна быть больше нуля').max(10_000_000, 'Цена слишком большая'),
  category_id: z.string().uuid('Это поле обязательно'),
  sku: z.union([z.string().regex(/^\d{7}$/, 'SKU должен содержать ровно 7 цифр'), z.literal('')]).optional(),
  is_available: z.boolean(),
})

type FormData = z.infer<typeof schema>
type FieldName = keyof FormData

const requiredFields: { name: FieldName; label: string; getValue: (values: FormData) => FormData[FieldName] }[] = [
  { name: 'name_ru', label: 'Name RU', getValue: (values) => values.name_ru },
  { name: 'description_ru', label: 'Description RU', getValue: (values) => values.description_ru },
  { name: 'material', label: 'Material', getValue: (values) => values.material },
  { name: 'size', label: 'Size', getValue: (values) => values.size },
  { name: 'category_id', label: 'Category', getValue: (values) => values.category_id },
  { name: 'price_eur', label: 'Price EUR', getValue: (values) => values.price_eur },
]

interface ProductFormProps {
  categories: Category[]
  initialData?: Partial<FormData> & { id?: string; images?: string[] }
  mode: 'create' | 'edit'
}

function Field({ label, required, error, children }: {
  label: string
  required?: boolean
  error?: string
  children: React.ReactNode
}) {
  return (
    <div>
      <RequiredLabel required={required}>{label}</RequiredLabel>
      {children}
      {error && <p role="alert" className="mt-1 text-[11px] text-red-700 dark:text-red-300">{error}</p>}
    </div>
  )
}

const inputCls = 'admin-input'
const UPLOAD_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/avif']
const UPLOAD_MAX_SIZE = 10 * 1024 * 1024
const MAX_IMAGES = 30
const invalidCls = 'border-red-600 dark:border-red-400'
const withoutBackground = (url: string) => cutout(url)?.src === url

export function ProductForm({ categories, initialData, mode }: ProductFormProps) {
  const router = useRouter()
  const [saving, setSaving] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [uploadedImages, setUploadedImages] = useState<string[]>(initialData?.images ?? [])
  const [uploading, setUploading] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [categoryOptions, setCategoryOptions] = useState(categories)
  const [categoryModalOpen, setCategoryModalOpen] = useState(false)
  const formSchema = schema.refine((values) => mode === 'create' || /^\d{7}$/.test(values.sku ?? ''), {
    path: ['sku'],
    message: 'SKU должен содержать ровно 7 цифр',
  })

  const { register, handleSubmit, watch, setValue, formState: { errors, isDirty } } = useForm<FormData>({
    resolver: zodResolver(formSchema),
    mode: 'onBlur',
    reValidateMode: 'onChange',
    defaultValues: {
      name_ru: initialData?.name_ru ?? '',
      name_en: initialData?.name_en ?? '',
      name_de: initialData?.name_de ?? '',
      description_ru: initialData?.description_ru ?? '',
      description_en: initialData?.description_en ?? '',
      description_de: initialData?.description_de ?? '',
      provenance_ru: initialData?.provenance_ru ?? '',
      provenance_en: initialData?.provenance_en ?? '',
      provenance_de: initialData?.provenance_de ?? '',
      material: initialData?.material ?? '',
      size: initialData?.size ?? '',
      country_of_origin: initialData?.country_of_origin ?? '',
      year_circa: initialData?.year_circa ?? '',
      price_eur: initialData?.price_eur ?? undefined,
      category_id: initialData?.category_id ?? '',
      sku: initialData?.sku ?? undefined,
      is_available: initialData?.is_available ?? true,
    },
  })

  const values = watch()
  const missing = requiredFields.filter(({ name, getValue }) => {
    const value = getValue(values)
    return value === '' || value === null || value === undefined || (name === 'price_eur' && (Number.isNaN(Number(value)) || Number(value) <= 0))
  })
  const hasErrors = Object.keys(errors).length > 0
  const submitDisabled = saving || uploading || missing.length > 0 || hasErrors
  const hasUnsavedChanges = isDirty || uploadedImages.join() !== (initialData?.images ?? []).join()
  const leaving = useRef(false)

  useEffect(() => {
    if (!hasUnsavedChanges) return
    const warn = (event: BeforeUnloadEvent) => { if (!leaving.current) event.preventDefault() }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [hasUnsavedChanges])
  const tooltip = missing.length ? `Заполните: ${missing.map(({ label }) => label).join(', ')}` : hasErrors ? `Исправьте: ${Object.keys(errors).join(', ')}` : ''

  async function handleFileUpload(event: React.ChangeEvent<HTMLInputElement>) {
    if (!event.target.files?.length) return
    setUploading(true)
    const urls: string[] = []
    for (const file of Array.from(event.target.files)) {
      if (uploadedImages.length + urls.length >= MAX_IMAGES) {
        toast.error(`Не больше ${MAX_IMAGES} фото на товар`)
        break
      }
      if (!UPLOAD_TYPES.includes(file.type)) {
        toast.error(`${file.name}: только JPEG, PNG, WEBP или AVIF`)
        continue
      }
      if (file.size > UPLOAD_MAX_SIZE) {
        toast.error(`${file.name}: файл больше 10 МБ`)
        continue
      }
      const form = new FormData()
      form.append('file', file)
      try {
        const response = await fetch('/api/admin/upload', { method: 'POST', body: form })
        const result = await response.json().catch(() => ({}))
        if (!response.ok || typeof result.url !== 'string') throw new Error(typeof result.error === 'string' ? result.error : 'Upload failed')
        urls.push(result.url)
      } catch (failure) {
        toast.error(`Не удалось загрузить ${file.name}: ${failure instanceof Error ? failure.message : 'ошибка сети'}`)
      }
    }
    setUploadedImages((previous) => [...previous, ...urls])
    setUploading(false)
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  async function onSubmit(data: FormData) {
    setSaving(true)
    setError(null)
    try {
      const payload = { ...data, sku: mode === 'create' ? undefined : data.sku, images: uploadedImages }
      const response = await fetch(mode === 'create' ? '/api/admin/products' : `/api/admin/products/${initialData?.id}`, {
        method: mode === 'create' ? 'POST' : 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      if (!response.ok) {
        const result = await response.json().catch(() => ({}))
        const message = typeof result.error === 'string' ? result.error : `Не удалось сохранить товар (${response.status})`
        setError(message)
        toast.error(message)
        return
      }
      leaving.current = true
      toast.success(mode === 'create' ? 'Товар создан' : 'Изменения сохранены')
      router.push('/admin/products')
      router.refresh()
    } catch {
      setError('Ошибка сети')
      toast.error('Ошибка сети')
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete() {
    if (!initialData?.id || !confirm('Delete this product? This cannot be undone.')) return
    setDeleting(true)
    try {
      const response = await fetch(`/api/admin/products/${initialData.id}`, { method: 'DELETE' })
      if (!response.ok) throw new Error('Failed to delete')
      leaving.current = true
      toast.success('Товар удалён')
      router.push('/admin/products')
      router.refresh()
    } catch {
      toast.error('Не удалось удалить товар')
    } finally {
      setDeleting(false)
    }
  }

  return (
    <>
    <form onSubmit={handleSubmit(onSubmit)} className="admin-card space-y-8 p-5 sm:p-8">
      {error && <p role="alert" className="border border-red-700/40 bg-red-500/10 px-4 py-3 text-xs text-red-800 dark:text-red-300">{error}</p>}

      <section>
        <h2 className="admin-section mb-5">Names</h2>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <Field label="Name RU" required error={errors.name_ru?.message}>
            <input {...register('name_ru')} maxLength={500} className={`${inputCls} ${errors.name_ru ? invalidCls : ''}`} aria-invalid={!!errors.name_ru} />
          </Field>
          <Field label="Name EN"><input {...register('name_en')} maxLength={500} className={inputCls} /></Field>
          <Field label="Name DE"><input {...register('name_de')} maxLength={500} className={inputCls} /></Field>
        </div>
      </section>

      <section>
        <h2 className="admin-section mb-5">Descriptions</h2>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {(['ru', 'en', 'de'] as const).map((language) => {
            const field = `description_${language}` as const
            const fieldError = language === 'ru' ? errors.description_ru : language === 'en' ? errors.description_en : errors.description_de
            return (
              <Field key={language} label={`Description ${language.toUpperCase()}`} required={language === 'ru'} error={fieldError?.message}>
                <textarea {...register(field)} maxLength={5000} rows={4} className={`${inputCls} resize-y ${fieldError ? invalidCls : ''}`} aria-invalid={!!fieldError} />
              </Field>
            )
          })}
        </div>
      </section>

      <section>
        <h2 className="admin-section mb-5">Details</h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <Field label="Material" required error={errors.material?.message}>
            <input {...register('material')} maxLength={200} className={`${inputCls} ${errors.material ? invalidCls : ''}`} aria-invalid={!!errors.material} />
          </Field>
          <Field label="Size" required error={errors.size?.message}>
            <input {...register('size')} maxLength={200} className={`${inputCls} ${errors.size ? invalidCls : ''}`} aria-invalid={!!errors.size} />
          </Field>
          <Field label="Category" required error={errors.category_id?.message}>
            <select {...register('category_id')} className={`${inputCls} ${errors.category_id ? invalidCls : ''}`} aria-invalid={!!errors.category_id}>
              <option value="">— Select —</option>
              {categoryOptions.filter((category) => category.is_active || category.id === initialData?.category_id).map((category) => (
                <option key={category.id} value={category.id}>{category.name_en || category.name_ru || category.slug}</option>
              ))}
            </select>
            <button type="button" onClick={() => setCategoryModalOpen(true)} className="mt-2 text-[11px] font-medium text-[var(--admin-accent-text)] underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#8B6F47]">+ Create category</button>
          </Field>
          <Field label="Price EUR" required error={errors.price_eur?.message}>
            <input {...register('price_eur')} type="number" min="0.01" max="10000000" step="0.01" className={`${inputCls} ${errors.price_eur ? invalidCls : ''}`} aria-invalid={!!errors.price_eur} />
          </Field>
          <Field label="Country of Origin"><input {...register('country_of_origin')} maxLength={100} className={inputCls} placeholder="France" /></Field>
          <Field label="Year / Circa"><input {...register('year_circa')} maxLength={20} className={inputCls} placeholder="1920s" /></Field>
          <Field label="SKU" error={errors.sku?.message}>
            {mode === 'create' ? (
              <input disabled value="" className={`${inputCls} font-mono`} placeholder="Будет сгенерирован автоматически" />
            ) : (
              <input {...register('sku')} inputMode="numeric" maxLength={7} className={`${inputCls} font-mono ${errors.sku ? invalidCls : ''}`} placeholder="1234567" aria-invalid={!!errors.sku} />
            )}
          </Field>
          <div className="flex items-end pb-1">
            <label className="flex cursor-pointer items-center gap-2 text-xs text-[var(--fg)]">
              <input {...register('is_available')} type="checkbox" className="h-4 w-4 accent-[#765A37]" />
              Available for sale
            </label>
          </div>
        </div>
      </section>

      <section>
        <h2 className="admin-section mb-5">Provenance</h2>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {(['ru', 'en', 'de'] as const).map((language) => (
            <Field key={language} label={`Provenance ${language.toUpperCase()}`}>
              <textarea {...register(`provenance_${language}`)} maxLength={2000} rows={3} className={`${inputCls} resize-y`} />
            </Field>
          ))}
        </div>
      </section>

      <section>
        <h2 className="admin-section mb-5">Images</h2>
        {uploadedImages.length > 0 && (
          <div className="mb-4 flex flex-wrap gap-3">
            {uploadedImages.map((url, index) => (
              <div key={url} className="relative group">
                <Image src={url} alt="" width={96} height={96} className={`h-24 w-24 border border-[var(--border)] ${withoutBackground(url) ? 'object-contain' : 'object-cover'}`} />
                <button type="button" aria-label="Remove image" onClick={() => setUploadedImages((previous) => previous.filter((image) => image !== url))} className="absolute -right-2 -top-2 flex h-6 w-6 items-center justify-center rounded-full bg-red-800 text-xs text-white hover:bg-red-950">×</button>
                {/* The shop shows the first photo on cards, in the cart and in feeds */}
                <button
                  type="button"
                  aria-pressed={index === 0}
                  aria-label={`${index === 0 ? 'Main photo' : 'Make main'}: photo ${index + 1}`}
                  onClick={() => setUploadedImages((previous) => [url, ...previous.filter((image) => image !== url)])}
                  className={`mt-1 block min-h-6 w-full text-[11px] font-semibold ${index === 0 ? 'text-[var(--fg)]' : 'text-[var(--admin-accent-text)] underline underline-offset-2'}`}
                >
                  {index === 0 ? 'Main photo' : 'Make main'}
                </button>
                {withoutBackground(url) && <p className="text-center text-[11px] text-[var(--fg-muted)]">No background</p>}
              </div>
            ))}
          </div>
        )}
        <input ref={fileInputRef} type="file" multiple accept="image/jpeg,image/png,image/webp,image/avif" onChange={handleFileUpload} className="sr-only peer" id="image-upload" />
        <label htmlFor="image-upload" className={`inline-block cursor-pointer border-2 border-dashed border-[var(--accent)] px-5 py-3 text-[11px] font-semibold uppercase tracking-wider text-[var(--admin-accent-text)] hover:bg-[var(--bg)] peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-[var(--accent)] ${uploading ? 'pointer-events-none opacity-50' : ''}`}>
          {uploading ? 'Uploading…' : '+ Upload Photos'}
        </label>
        <p className="mt-2 text-[11px] text-[var(--fg-muted)]">JPEG, PNG, WEBP, AVIF — max 10 MB each, up to {MAX_IMAGES} photos</p>
        <p className="mt-1 max-w-[65ch] text-[11px] text-[var(--fg-muted)]">
          To stand the piece on the shelf without its background, cut it out on your iPhone or Mac, upload that picture and make it the main photo. It worked if “No background” appears under it.
        </p>
      </section>

      <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[var(--border)] pt-6">
        {mode === 'edit' && <button type="button" onClick={handleDelete} disabled={deleting} className="border border-red-700 px-5 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-red-800 hover:bg-red-500/10 disabled:opacity-50 dark:text-red-300">{deleting ? 'Deleting…' : 'Delete Product'}</button>}
        <div className="ml-auto flex gap-3">
          <button type="button" onClick={() => { if (!hasUnsavedChanges || confirm('Discard unsaved changes?')) router.push('/admin/products') }} className="admin-secondary">Cancel</button>
          <span title={tooltip}>
            <button type="submit" disabled={submitDisabled} className="admin-primary disabled:cursor-not-allowed disabled:opacity-50">{saving ? 'Saving…' : mode === 'create' ? 'Create Product' : 'Save Changes'}</button>
          </span>
        </div>
      </div>
    </form>
    <CategoryModal open={categoryModalOpen} onOpenChange={setCategoryModalOpen} onSaved={(category) => {
      setCategoryOptions((previous) => [...previous, category])
      setValue('category_id', category.id, { shouldValidate: true, shouldDirty: true })
    }} />
    </>
  )
}
