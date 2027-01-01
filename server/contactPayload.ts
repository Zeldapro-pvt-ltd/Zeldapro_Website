const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const MAX_ATTACHMENT_BYTES = 3 * 1024 * 1024
const ALLOWED_ATTACHMENT_TYPES = new Set([
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
])
const ALLOWED_ATTACHMENT_EXTS = /\.(pdf|docx?)$/i

export type ContactAttachment = {
  filename: string
  contentType: string
  contentBase64: string
}

export type ContactSubmission = {
  topic: string
  topicTitle: string
  name: string
  company: string
  email: string
  phone?: string
  serviceOfInterest: string
  serviceSlug?: string
  linkedinUrl?: string
  location?: string
  roleArea?: string
  message: string
  marketingOptIn: boolean
  privacyAgreed: boolean
  sourcePath?: string
  attachment?: ContactAttachment
}

export type ContactValidationResult =
  | { ok: true; data: ContactSubmission }
  | { ok: false; message: string }

function asString(value: unknown): string {
  return typeof value === 'string' ? value.trim() : ''
}

function asOptionalString(value: unknown): string | undefined {
  const s = asString(value)
  return s || undefined
}

function asBool(value: unknown): boolean {
  return value === true
}

function base64ByteLength(base64: string): number {
  const cleaned = base64.replace(/\s+/g, '')
  const padding = cleaned.endsWith('==') ? 2 : cleaned.endsWith('=') ? 1 : 0
  return Math.floor((cleaned.length * 3) / 4) - padding
}

function parseAttachment(
  rawAttachment: unknown,
): { ok: true; attachment?: ContactAttachment } | { ok: false; message: string } {
  if (rawAttachment === undefined || rawAttachment === null) {
    return { ok: true }
  }
  if (typeof rawAttachment !== 'object') {
    return { ok: false, message: 'Invalid attachment payload.' }
  }
  const att = rawAttachment as Record<string, unknown>
  const rawName = asString(att.filename)
  const filename = Array.from(rawName, (ch) =>
    ch.charCodeAt(0) < 32 ? '_' : ch,
  )
    .join('')
    .replace(/[/\\<>:"|?*]/g, '_')
    .slice(0, 180)
  const contentType = asString(att.contentType)
  const contentBase64 = asString(att.contentBase64).replace(/\s+/g, '')

  if (!filename || !contentBase64) {
    return { ok: false, message: 'Attachment is missing file data.' }
  }

  const validMime = ALLOWED_ATTACHMENT_TYPES.has(contentType)
  const validExt = ALLOWED_ATTACHMENT_EXTS.test(filename)
  if (!validMime && !validExt) {
    return {
      ok: false,
      message: 'Resume must be a PDF, DOC, or DOCX file.',
    }
  }

  if (!/^[A-Za-z0-9+/]+=*$/.test(contentBase64)) {
    return { ok: false, message: 'Attachment encoding is invalid.' }
  }

  if (base64ByteLength(contentBase64) > MAX_ATTACHMENT_BYTES) {
    return {
      ok: false,
      message: 'Resume file size must be 3 MB or less.',
    }
  }

  return {
    ok: true,
    attachment: {
      filename,
      contentType: validMime ? contentType : 'application/octet-stream',
      contentBase64,
    },
  }
}

export function parseContactBody(
  body: unknown,
): ContactValidationResult {
  if (!body || typeof body !== 'object') {
    return { ok: false, message: 'Invalid request body.' }
  }

  const raw = body as Record<string, unknown>

  const topic = asString(raw.topic)
  const topicTitle = asString(raw.topicTitle)
  const name = asString(raw.name)
  const company = asString(raw.company)
  const email = asString(raw.email)
  const phone = asOptionalString(raw.phone)
  const serviceOfInterest = asString(raw.serviceOfInterest)
  const serviceSlug = asOptionalString(raw.serviceSlug)
  const linkedinUrl = asOptionalString(raw.linkedinUrl)
  const location = asOptionalString(raw.location)
  const roleArea = asOptionalString(raw.roleArea)
  const message = asString(raw.message)
  const marketingOptIn = asBool(raw.marketingOptIn)
  const privacyAgreed = asBool(raw.privacyAgreed)
  const sourcePath = asOptionalString(raw.sourcePath)

  if (!topic || !topicTitle) {
    return { ok: false, message: 'Missing enquiry type.' }
  }
  const isCareers = topic === 'careers'

  if (!name) return { ok: false, message: 'Name is required.' }
  if (!isCareers && !company) {
    return { ok: false, message: 'Company is required.' }
  }
  if (!email) return { ok: false, message: 'Email is required.' }
  if (!EMAIL_PATTERN.test(email)) {
    return { ok: false, message: 'Enter a valid email address.' }
  }
  if (!serviceOfInterest) {
    return {
      ok: false,
      message: isCareers
        ? 'Area of interest is required.'
        : 'Service of interest is required.',
    }
  }
  const minMessage = isCareers ? 20 : 10
  if (!message || message.length < minMessage) {
    return {
      ok: false,
      message: `Message must be at least ${minMessage} characters.`,
    }
  }
  if (!privacyAgreed) {
    return { ok: false, message: 'Privacy Policy agreement is required.' }
  }

  const parsedAttachment = parseAttachment(raw.attachment)
  if (!parsedAttachment.ok) {
    return { ok: false, message: parsedAttachment.message }
  }

  return {
    ok: true,
    data: {
      topic,
      topicTitle,
      name,
      company: company || location || 'Not provided',
      email,
      phone,
      serviceOfInterest,
      serviceSlug,
      linkedinUrl,
      location,
      roleArea: roleArea || serviceOfInterest,
      message,
      marketingOptIn,
      privacyAgreed,
      sourcePath,
      attachment: parsedAttachment.attachment,
    },
  }
}