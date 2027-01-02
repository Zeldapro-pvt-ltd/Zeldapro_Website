import clsx from 'clsx'
import { ArrowRight, FileText, Loader2, Upload, X } from 'lucide-react'
import { type ChangeEvent, type FormEvent, useEffect, useId, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { careerRoleAreas } from '../../data/careersForm'
import type { ContactTopic } from '../../data/contactTopics'
import {
  contactFieldClass,
  contactFieldInvalidClass,
  contactHubFieldClass,
  ContactFieldShell,
  ContactHubSelectWrap,
  ContactToggleSwitch,
} from './contactFormShared'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const MAX_RESUME_BYTES = 3 * 1024 * 1024
const ALLOWED_RESUME_EXTS = /\.(pdf|docx?)$/i
const ALLOWED_RESUME_TYPES = new Set([
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
])

type ResumeFileData = {
  filename: string
  contentType: string
  contentBase64: string
  size: number
}

function readFileAsBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : ''
      const commaIdx = result.indexOf(',')
      resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result)
    }
    reader.onerror = () => reject(new Error('Could not read file'))
    reader.readAsDataURL(file)
  })
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

function isValidPhone(value: string): boolean {
  const digits = value.replace(/\D/g, '')
  return digits.length >= 7 && digits.length <= 15
}

type CareersFieldKey =
  | 'name'
  | 'email'
  | 'phone'
  | 'linkedinUrl'
  | 'roleArea'
  | 'location'
  | 'message'
  | 'privacyAgreed'

type CareersContactFormProps = {
  topic: ContactTopic
  variant?: 'default' | 'elevated' | 'hub'
}

export function CareersContactForm({
  topic,
  variant = 'default',
}: CareersContactFormProps) {
  const hub = variant === 'hub'
  const elevated = variant === 'elevated'
  const fieldClass = hub ? contactHubFieldClass : contactFieldClass
  const fieldLayout = hub ? 'stacked' : 'floating'
  const shellClass = clsx(
    hub
      ? 'contact-hub-form__inner relative'
      : 'rounded-2xl border border-line bg-white p-6 sm:p-8',
    !hub &&
      (elevated
        ? 'w-full max-w-none border-t-4 border-t-[var(--zp-red)] shadow-xl shadow-brand-950/10 ring-1 ring-brand-950/5 sm:p-10'
        : 'max-w-3xl shadow-md sm:shadow-lg'),
  )
  const formId = useId()
  const statusId = `${formId}-status`
  const roleOptions = useMemo(() => careerRoleAreas, [])

  const [values, setValues] = useState({
    name: '',
    email: '',
    phone: '',
    linkedinUrl: '',
    roleArea: '',
    location: '',
    message: '',
    privacyAgreed: false,
  })
  const [touched, setTouched] = useState(false)
  const [blurred, setBlurred] = useState<Partial<Record<CareersFieldKey, boolean>>>(
    {},
  )
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [submitted, setSubmitted] = useState(false)
  const [honeypot, setHoneypot] = useState('')
  const [resumeFile, setResumeFile] = useState<ResumeFileData | null>(null)
  const [resumeError, setResumeError] = useState<string | null>(null)
  const resumeInputRef = useRef<HTMLInputElement>(null)
  const formRef = useRef<HTMLFormElement>(null)

  useEffect(() => {
    const form = formRef.current
    if (!form) return
    const mq = window.matchMedia('(max-width: 1023px)')
    const onFocusIn = (event: FocusEvent) => {
      if (!mq.matches) return
      const target = event.target
      if (!(target instanceof HTMLElement)) return
      if (!target.matches('input, textarea, select')) return
      window.requestAnimationFrame(() => {
        target.scrollIntoView({ block: 'center', behavior: 'smooth' })
      })
    }
    form.addEventListener('focusin', onFocusIn)
    return () => form.removeEventListener('focusin', onFocusIn)
  }, [submitted])

  const errors = useMemo(() => {
    const next: Partial<Record<CareersFieldKey, string>> = {}
    if (!values.name.trim()) next.name = 'Enter your full name.'
    if (!values.email.trim()) next.email = 'Enter your email address.'
    else if (!EMAIL_PATTERN.test(values.email.trim()))
      next.email = 'Enter a valid email address.'
    if (!values.phone.trim()) next.phone = 'Enter your phone number.'
    else if (!isValidPhone(values.phone.trim()))
      next.phone = 'Enter a valid phone number (at least 7 digits).'
    if (!values.location.trim()) next.location = 'Enter your city or region.'
    if (!values.roleArea) next.roleArea = 'Select the area you are interested in.'
    if (!values.message.trim()) next.message = 'Tell us about your experience and interests.'
    else if (values.message.trim().length < 20)
      next.message = 'Share a bit more detail (at least 20 characters).'
    if (
      values.linkedinUrl.trim() &&
      !/^https?:\/\//i.test(values.linkedinUrl.trim())
    ) {
      next.linkedinUrl = 'Enter a full URL (starting with https://).'
    }
    if (!values.privacyAgreed)
      next.privacyAgreed = 'You must agree to the Privacy Policy.'
    return next
  }, [values])

  const hasErrors = Object.keys(errors).length > 0

  function showFieldError(key: CareersFieldKey): string | undefined {
    if (!touched && !blurred[key]) return undefined
    return errors[key]
  }

  function markBlurred(key: CareersFieldKey) {
    setBlurred((prev) => ({ ...prev, [key]: true }))
  }

  async function handleResumeChange(e: ChangeEvent<HTMLInputElement>) {
    setResumeError(null)
    const file = e.target.files?.[0]
    if (!file) return

    const validType =
      ALLOWED_RESUME_TYPES.has(file.type) || ALLOWED_RESUME_EXTS.test(file.name)
    if (!validType) {
      setResumeFile(null)
      setResumeError('Upload a PDF, DOC, or DOCX file.')
      if (resumeInputRef.current) resumeInputRef.current.value = ''
      return
    }

    if (file.size > MAX_RESUME_BYTES) {
      setResumeFile(null)
      setResumeError('Resume file size must be 3 MB or less.')
      if (resumeInputRef.current) resumeInputRef.current.value = ''
      return
    }

    try {
      const contentBase64 = await readFileAsBase64(file)
      setResumeFile({
        filename: file.name,
        contentType: file.type || 'application/octet-stream',
        contentBase64,
        size: file.size,
      })
    } catch {
      setResumeFile(null)
      setResumeError('Could not read the selected file. Please try another.')
    }
  }

  function clearResume() {
    setResumeFile(null)
    setResumeError(null)
    if (resumeInputRef.current) resumeInputRef.current.value = ''
  }

  async function submitPayload() {
    setSubmitError(null)

    if (honeypot.trim()) {
      setSubmitted(true)
      return
    }

    if (hasErrors || resumeError) return

    const endpoint = import.meta.env.VITE_FORM_ENDPOINT as string | undefined
    if (!endpoint?.trim()) {
      setSubmitError(
        'We could not send your application right now. Please try again shortly.',
      )
      return
    }

    const roleLabel =
      roleOptions.find((o) => o.value === values.roleArea)?.label ??
      values.roleArea

    const payload = {
      topic: topic.slug,
      topicTitle: topic.title,
      name: values.name.trim(),
      company: values.location.trim(),
      email: values.email.trim(),
      phone: values.phone.trim(),
      serviceOfInterest: roleLabel,
      serviceSlug: values.roleArea,
      linkedinUrl: values.linkedinUrl.trim() || undefined,
      location: values.location.trim(),
      roleArea: roleLabel,
      message: values.message.trim(),
      marketingOptIn: false,
      privacyAgreed: values.privacyAgreed,
      sourcePath: window.location.pathname,
      attachment: resumeFile
        ? {
            filename: resumeFile.filename,
            contentType: resumeFile.contentType,
            contentBase64: resumeFile.contentBase64,
          }
        : undefined,
    }

    setSubmitting(true)
    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      })
      if (!res.ok) {
        const body = (await res.json().catch(() => null)) as {
          error?: string
        } | null
        throw new Error(body?.error || 'Request failed')
      }
      setSubmitted(true)
    } catch (err) {
      setSubmitError(
        err instanceof Error && err.message !== 'Request failed'
          ? err.message
          : 'Something went wrong while sending your application. Please try again.',
      )
    } finally {
      setSubmitting(false)
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setTouched(true)
    if (hasErrors && !honeypot.trim()) return
    await submitPayload()
  }

  function resetForm() {
    setSubmitted(false)
    setSubmitError(null)
    setTouched(false)
    setBlurred({})
    setHoneypot('')
    setValues({
      name: '',
      email: '',
      phone: '',
      linkedinUrl: '',
      roleArea: '',
      location: '',
      message: '',
      privacyAgreed: false,
    })
    window.requestAnimationFrame(() => {
      const first = formRef.current?.querySelector<HTMLElement>(
        'input:not([type="hidden"]):not([disabled]), select:not([disabled]), textarea:not([disabled])',
      )
      first?.focus({ preventScroll: true })
    })
  }

  if (submitted) {
    return (
      <div
        className={clsx(shellClass, 'bg-surface-0')}
        role="status"
        aria-live="polite"
      >
        <h2 className="font-heading text-2xl text-brand-950 sm:text-3xl">
          Thank you for your interest
        </h2>
        <p className="mt-3 max-w-xl text-sm leading-relaxed text-ink-muted sm:text-base">
          We received your careers enquiry. Our team will review your details and
          reach out if there is a suitable match.
        </p>
        <button
          type="button"
          onClick={resetForm}
          className="mt-8 inline-flex cursor-pointer items-center gap-2 border-0 bg-transparent p-0 text-sm font-semibold text-electric-600 underline decoration-electric-500/40 underline-offset-4 hover:text-electric-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-electric-600"
        >
          Submit another application
          <ArrowRight size={16} aria-hidden />
        </button>
      </div>
    )
  }

  return (
    <form
      ref={formRef}
      className={clsx(shellClass, 'careers-contact-form')}
      onSubmit={handleSubmit}
      noValidate
      aria-describedby={submitError ? statusId : undefined}
    >
      {elevated ? (
        <header className="mb-8 border-b border-line pb-6">
          <h2 className="font-heading text-xl text-brand-950 sm:text-2xl">
            Application form
          </h2>
          <p className="mt-2 text-xs text-ink-subtle sm:text-sm">
            All fields marked with{' '}
            <span className="text-[#e11d2e]" aria-hidden>
              *
            </span>{' '}
            are required.
          </p>
        </header>
      ) : null}
      <CareersHoneypot value={honeypot} onChange={setHoneypot} />

      <div
        className={clsx(
          hub
            ? 'contact-hub-form__grid contact-hub-form__grid--2'
            : 'grid gap-5 sm:grid-cols-2',
        )}
      >
        <ContactFieldShell
          id={`${formId}-name`}
          label="Full name"
          required
          layout={fieldLayout}
          error={showFieldError('name')}
        >
          <input
            id={`${formId}-name`}
            name="name"
            type="text"
            autoComplete="name"
            required
            value={values.name}
            onChange={(e) => setValues((v) => ({ ...v, name: e.target.value }))}
            onBlur={() => markBlurred('name')}
            className={clsx(
              fieldClass,
              showFieldError('name') && contactFieldInvalidClass,
            )}
            aria-invalid={!!showFieldError('name')}
          />
        </ContactFieldShell>

        <ContactFieldShell
          id={`${formId}-email`}
          label="Email"
          required
          layout={fieldLayout}
          error={showFieldError('email')}
        >
          <input
            id={`${formId}-email`}
            name="email"
            type="email"
            autoComplete="email"
            required
            value={values.email}
            onChange={(e) => setValues((v) => ({ ...v, email: e.target.value }))}
            onBlur={() => markBlurred('email')}
            className={clsx(
              fieldClass,
              showFieldError('email') && contactFieldInvalidClass,
            )}
            aria-invalid={!!showFieldError('email')}
          />
        </ContactFieldShell>

        <ContactFieldShell
          id={`${formId}-phone`}
          label="Phone"
          required
          layout={fieldLayout}
          error={showFieldError('phone')}
        >
          <input
            id={`${formId}-phone`}
            name="phone"
            type="tel"
            autoComplete="tel"
            required
            value={values.phone}
            onChange={(e) => setValues((v) => ({ ...v, phone: e.target.value }))}
            onBlur={() => markBlurred('phone')}
            className={clsx(
              fieldClass,
              showFieldError('phone') && contactFieldInvalidClass,
            )}
            aria-invalid={!!showFieldError('phone')}
          />
        </ContactFieldShell>

        <ContactFieldShell
          id={`${formId}-location`}
          label="Location (city or region)"
          required
          layout={fieldLayout}
          error={showFieldError('location')}
        >
          <input
            id={`${formId}-location`}
            name="location"
            type="text"
            autoComplete="address-level2"
            required
            value={values.location}
            onChange={(e) =>
              setValues((v) => ({ ...v, location: e.target.value }))
            }
            onBlur={() => markBlurred('location')}
            className={clsx(
              fieldClass,
              showFieldError('location') && contactFieldInvalidClass,
            )}
            aria-invalid={!!showFieldError('location')}
          />
        </ContactFieldShell>
      </div>

      <div
        className={clsx(
          hub ? 'contact-hub-form__grid contact-hub-form__grid--2' : undefined,
        )}
      >
        <div className={clsx(hub && 'contact-hub-form__span-2', !hub && 'mt-5')}>
          <ContactFieldShell
            id={`${formId}-role`}
            label="Area of interest"
            required
            layout={fieldLayout}
            error={touched ? errors.roleArea : undefined}
          >
            {hub ? (
              <ContactHubSelectWrap>
                <select
                  id={`${formId}-role`}
                  name="roleArea"
                  required
                  value={values.roleArea}
                  onChange={(e) =>
                    setValues((v) => ({ ...v, roleArea: e.target.value }))
                  }
                  className={clsx(fieldClass, 'contact-hub-field--select')}
                  aria-invalid={touched && !!errors.roleArea}
                >
                  <option value="" disabled>
                    Select…
                  </option>
                  {roleOptions.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </ContactHubSelectWrap>
            ) : (
              <select
                id={`${formId}-role`}
                name="roleArea"
                required
                value={values.roleArea}
                onChange={(e) =>
                  setValues((v) => ({ ...v, roleArea: e.target.value }))
                }
                className={clsx(fieldClass, 'appearance-none pr-10')}
                aria-invalid={touched && !!errors.roleArea}
              >
                <option value="" disabled>
                  Select…
                </option>
                {roleOptions.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            )}
          </ContactFieldShell>
        </div>

        <div className={clsx(hub && 'contact-hub-form__span-2', !hub && 'mt-5')}>
          <ContactFieldShell
            id={`${formId}-linkedin`}
            label="LinkedIn, portfolio, or résumé link"
            layout={fieldLayout}
            error={touched ? errors.linkedinUrl : undefined}
            hint={
              hub
                ? 'Share a link to your profile or a résumé stored in the cloud (optional but recommended).'
                : undefined
            }
          >
            <input
              id={`${formId}-linkedin`}
              name="linkedinUrl"
              type="url"
              inputMode="url"
              placeholder="https://"
              value={values.linkedinUrl}
              onChange={(e) =>
                setValues((v) => ({ ...v, linkedinUrl: e.target.value }))
              }
              className={fieldClass}
              aria-invalid={touched && !!errors.linkedinUrl}
            />
          </ContactFieldShell>
          {!hub ? (
            <p className="mt-2 text-xs text-ink-subtle">
              Share a link to your profile or a résumé stored in the cloud (optional but
              recommended).
            </p>
          ) : null}
        </div>

        <div className={clsx(hub && 'contact-hub-form__span-2', !hub && 'mt-5')}>
          <label
            htmlFor={`${formId}-resume`}
            className={clsx(
              'block text-xs font-medium tracking-wide uppercase',
              hub ? 'text-on-dark/80' : 'text-ink-subtle',
            )}
          >
            Upload résumé (PDF, DOC, DOCX — max 3 MB)
          </label>
          <div className="mt-2">
            <input
              ref={resumeInputRef}
              id={`${formId}-resume`}
              name="resume"
              type="file"
              accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
              onChange={handleResumeChange}
              className="sr-only"
            />
            {resumeFile ? (
              <div
                className={clsx(
                  'flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm',
                  hub
                    ? 'border-white/20 bg-white/5 text-on-dark'
                    : 'border-line bg-surface-0 text-brand-950',
                )}
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <FileText size={18} className="shrink-0 text-electric-500" aria-hidden />
                  <span className="truncate font-medium">{resumeFile.filename}</span>
                  <span
                    className={clsx(
                      'shrink-0 text-xs',
                      hub ? 'text-on-dark/65' : 'text-ink-subtle',
                    )}
                  >
                    ({formatFileSize(resumeFile.size)})
                  </span>
                </div>
                <button
                  type="button"
                  onClick={clearResume}
                  className={clsx(
                    'inline-flex shrink-0 items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium transition-colors',
                    hub
                      ? 'text-on-dark/80 hover:bg-white/10 hover:text-on-dark'
                      : 'text-ink-muted hover:bg-black/5 hover:text-brand-950',
                  )}
                  aria-label="Remove uploaded résumé"
                >
                  <X size={14} aria-hidden />
                  Remove
                </button>
              </div>
            ) : (
              <label
                htmlFor={`${formId}-resume`}
                className={clsx(
                  'flex cursor-pointer items-center justify-center gap-2.5 rounded-xl border border-dashed px-4 py-4 text-sm font-medium transition-colors',
                  hub
                    ? 'border-white/25 bg-white/5 text-on-dark/90 hover:border-white/45 hover:bg-white/10'
                    : 'border-line bg-surface-0 text-brand-950 hover:border-electric-500/60 hover:bg-electric-500/5',
                )}
              >
                <Upload size={17} aria-hidden />
                <span>Choose résumé file</span>
              </label>
            )}
          </div>
          {resumeError ? (
            <p
              className={clsx(
                hub ? 'contact-hub-error' : 'mt-2 text-xs text-red-700',
              )}
              role="alert"
            >
              {resumeError}
            </p>
          ) : null}
        </div>

        <div className={clsx(hub && 'contact-hub-form__span-2', !hub && 'mt-5')}>
          <ContactFieldShell
            id={`${formId}-message`}
            label="About you"
            required
            layout={fieldLayout}
            error={touched ? errors.message : undefined}
          >
            <textarea
              id={`${formId}-message`}
              name="message"
              rows={5}
              required
              value={values.message}
              onChange={(e) =>
                setValues((v) => ({ ...v, message: e.target.value }))
              }
              className={clsx(
                fieldClass,
                hub ? 'contact-hub-field--area' : 'min-h-[8rem] resize-y',
              )}
              aria-invalid={touched && !!errors.message}
            />
          </ContactFieldShell>
        </div>
      </div>

      <div className={clsx(hub ? 'contact-hub-form__footer' : 'mt-8')}>
        <ContactToggleSwitch
          id={`${formId}-privacy`}
          required
          checked={values.privacyAgreed}
          onChange={(privacyAgreed) =>
            setValues((v) => ({ ...v, privacyAgreed }))
          }
          tone={hub ? 'hub' : 'default'}
          label={
            <>
              I agree to the{' '}
              <Link
                to="/privacy"
                className={
                  hub
                    ? undefined
                    : 'font-medium text-electric-600 underline decoration-electric-500/40 underline-offset-2 hover:text-electric-500'
                }
              >
                Privacy Policy
              </Link>
            </>
          }
        />
        {touched && errors.privacyAgreed ? (
          <p
            className={clsx(
              hub ? 'contact-hub-error' : 'mt-2 text-xs text-red-700',
            )}
            role="alert"
          >
            {errors.privacyAgreed}
          </p>
        ) : null}

        {submitError ? (
          <div
            id={statusId}
            role="alert"
            className={clsx(
              hub
                ? 'contact-hub-form__alert'
                : 'mt-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900',
            )}
          >
            {submitError}{' '}
            <button
              type="submit"
              className="font-semibold underline underline-offset-2"
            >
              Try again
            </button>
          </div>
        ) : null}

        <button
          type="submit"
          disabled={submitting}
          className={clsx(
            hub
              ? 'contact-hub-form__submit'
              : 'mt-8 inline-flex items-center gap-2 rounded-full bg-brand-950 px-8 py-3.5 text-sm font-semibold text-on-dark shadow-lg shadow-brand-950/25 transition-colors hover:bg-brand-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-electric-600 disabled:opacity-60',
          )}
        >
          {submitting ? (
            <>
              <Loader2 size={18} className="animate-spin" aria-hidden />
              Sending…
            </>
          ) : (
            <>
              Submit application
              {!hub ? <ArrowRight size={18} aria-hidden /> : null}
            </>
          )}
        </button>
      </div>
    </form>
  )
}

function CareersHoneypot({
  value,
  onChange,
}: {
  value: string
  onChange: (v: string) => void
}) {
  return (
    <div className="absolute -left-[9999px] h-px w-px overflow-hidden" aria-hidden>
      <label htmlFor="careers-website-url">Company website</label>
      <input
        id="careers-website-url"
        name="website-url"
        tabIndex={-1}
        autoComplete="off"
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  )
}