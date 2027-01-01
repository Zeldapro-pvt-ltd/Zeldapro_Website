import { Mail, MapPin, Smartphone } from 'lucide-react'
import { useSyncExternalStore } from 'react'
import { contactCompanyBox } from '../../data/contactPage'

const FINE_POINTER_MEDIA = '(hover: hover) and (pointer: fine)'
const POINTER_MEDIA_QUERIES = [
  FINE_POINTER_MEDIA,
  '(hover: none)',
  '(hover: hover)',
  '(any-pointer: fine)',
  '(any-pointer: coarse)',
] as const

/** Gmail on fine-pointer desktop; mailto on touch-only (coarse alone also matches touchscreen laptops). */
function readUseGmailCompose() {
  const mq = window.matchMedia.bind(window)
  if (mq(FINE_POINTER_MEDIA).matches) return true
  // Non-touch desktops: primary `(pointer: fine)` is often false on hybrid hardware.
  if (
    typeof navigator !== 'undefined' &&
    navigator.maxTouchPoints === 0 &&
    window.innerWidth >= 768
  ) {
    return true
  }
  const touchOnly =
    mq('(hover: none)').matches ||
    (mq('(any-pointer: coarse)').matches && !mq('(any-pointer: fine)').matches)
  if (touchOnly) return false
  return mq('(hover: hover)').matches && mq('(any-pointer: fine)').matches
}

function subscribeFinePointer(onStoreChange: () => void) {
  const mqs = POINTER_MEDIA_QUERIES.map((query) => window.matchMedia(query))
  mqs.forEach((mq) => mq.addEventListener('change', onStoreChange))
  return () => {
    mqs.forEach((mq) => mq.removeEventListener('change', onStoreChange))
  }
}

function getFinePointerSnapshot() {
  return readUseGmailCompose()
}

function getFinePointerServerSnapshot() {
  return false
}

function useFinePointerDesktop() {
  return useSyncExternalStore(
    subscribeFinePointer,
    getFinePointerSnapshot,
    getFinePointerServerSnapshot,
  )
}

export function ContactCompanyCard() {
  const { title, email, emailHref, phoneDisplay, phoneHref, addressLines } =
    contactCompanyBox
  const useGmailCompose = useFinePointerDesktop()
  const gmailComposeHref = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(email)}`
  const emailLinkHref = useGmailCompose ? gmailComposeHref : emailHref

  return (
    <aside className="contact-company-card" aria-label={title}>
      <dl className="contact-company-card__list">
        <div className="contact-company-card__row">
          <span className="contact-company-card__icon" aria-hidden="true">
            <Mail size={18} strokeWidth={1.75} />
          </span>
          <div className="contact-company-card__copy">
            <dt>Email</dt>
            <dd className="contact-company-card__value--strong">
              <a
                href={emailLinkHref}
                target={useGmailCompose ? '_blank' : undefined}
                rel={useGmailCompose ? 'noopener noreferrer' : undefined}
              >
                {email}
              </a>
            </dd>
          </div>
        </div>
        <div className="contact-company-card__row">
          <span className="contact-company-card__icon" aria-hidden="true">
            <Smartphone size={18} strokeWidth={1.75} />
          </span>
          <div className="contact-company-card__copy">
            <dt>Phone</dt>
            <dd className="contact-company-card__value--strong">
              <a href={phoneHref}>{phoneDisplay}</a>
            </dd>
          </div>
        </div>
        <div className="contact-company-card__row">
          <span className="contact-company-card__icon" aria-hidden="true">
            <MapPin size={18} strokeWidth={1.75} />
          </span>
          <div className="contact-company-card__copy">
            <dt>Address</dt>
            <dd className="contact-company-card__address">
              {addressLines.map((line) => (
                <span key={line}>{line}</span>
              ))}
            </dd>
          </div>
        </div>
      </dl>
    </aside>
  )
}