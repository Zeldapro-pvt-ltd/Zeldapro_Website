import { Mail, MapPin, Smartphone } from 'lucide-react'
import { contactCompanyBox } from '../../data/contactPage'

export function ContactCompanyCard() {
  const { title, email, emailHref, phoneDisplay, phoneHref, addressLines } =
    contactCompanyBox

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
              <a href={emailHref}>{email}</a>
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
