import { parseContactBody } from '../server/contactPayload.js'
import { mailConfigFromEnv, sendContactEmail } from '../server/mail.js'

type VercelRequest = {
  method?: string
  body?: unknown
}

type VercelResponse = {
  status: (code: number) => VercelResponse
  json: (body: unknown) => void
  end: () => void
  setHeader: (name: string, value: string) => void
}

/**
 * Vercel Serverless Function handler for contact form submissions.
 */
export default async function handler(
  req: VercelRequest,
  res: VercelResponse,
): Promise<void> {
  if (req.method === 'OPTIONS') {
    res.setHeader('Allow', 'POST, OPTIONS')
    res.status(204).end()
    return
  }

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST, OPTIONS')
    res.status(405).json({ error: 'Method not allowed.' })
    return
  }

  let body: unknown = req.body
  if (typeof body === 'string') {
    try {
      body = JSON.parse(body)
    } catch {
      res.status(400).json({ error: 'Invalid JSON request body.' })
      return
    }
  }

  const parsed = parseContactBody(body)
  if (!parsed.ok) {
    res.status(400).json({ error: parsed.message })
    return
  }

  const mailConfig = mailConfigFromEnv()
  if (!mailConfig) {
    res.status(503).json({
      error: 'Contact form is not configured on the server. Try again later.',
    })
    return
  }

  try {
    await sendContactEmail(mailConfig, parsed.data)
    res.status(200).json({ ok: true })
  } catch (err) {
    console.error('[contact-api] Failed to send email:', err)
    res.status(500).json({
      error: 'Something went wrong while sending your request. Please try again.',
    })
  }
}
