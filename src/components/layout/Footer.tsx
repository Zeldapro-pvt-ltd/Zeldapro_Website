import clsx from 'clsx'
import { type MouseEvent } from 'react'
import { Link, useLocation } from 'react-router-dom'
import {
  ScrollRevealGroup,
  ScrollRevealItem,
} from '../../animations/ScrollReveal'
import {
  footerBottomTagline,
  footerConnectLinks,
  footerDiscoverLinks,
  footerExploreLinks,
  footerIntro,
} from '../../data/footer'
import { Container } from '../ui'
import { scrollToTop } from '../../animations/scrollControl'
import { HomeLogoLink } from './HomeLogoLink'
import { Logo } from './Logo'

const DISPLAY_YEAR = 2026

function parseFooterTo(to: string) {
  const url = new URL(to, 'http://local.invalid')
  return {
    pathname: url.pathname,
    search: url.search,
    hash: url.hash,
  }
}

function handleFooterLinkClick(
  event: MouseEvent<HTMLAnchorElement>,
  to: string,
  pathname: string,
  search: string,
) {
  const target = parseFooterTo(to)
  const sameRoute =
    target.pathname === pathname && target.search === search

  if (sameRoute && !target.hash) {
    event.preventDefault()
    scrollToTop({ immediate: false })
    return
  }
  if (sameRoute && target.hash) {
    return
  }
}

function FooterLinkColumn({
  title,
  links,
  activePath,
  pathname,
  search,
}: {
  title: string
  links: ReadonlyArray<{ to: string; label: string }>
  activePath: string
  pathname: string
  search: string
}) {
  return (
    <div>
      <h2 className="site-footer__heading">{title}</h2>
      <ul className="site-footer__links">
        {links.map((link) => (
          <li key={link.to}>
            <Link
              to={link.to}
              className={clsx(activePath === link.to && 'site-footer__link--active')}
              onClick={(event) =>
                handleFooterLinkClick(event, link.to, pathname, search)
              }
            >
              {link.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}

export function Footer() {
  const { pathname, search } = useLocation()

  return (
    <footer className="site-footer print:hidden">
      <Container>
        <ScrollRevealGroup className="site-footer__grid">
          <ScrollRevealItem>
            <HomeLogoLink className="inline-block rounded-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#078BCB]">
              <Logo />
            </HomeLogoLink>
            <p className="site-footer__intro">{footerIntro}</p>
          </ScrollRevealItem>

          <ScrollRevealItem className="site-footer__link-columns">
            <FooterLinkColumn
              title="Explore"
              links={footerExploreLinks}
              activePath={pathname}
              pathname={pathname}
              search={search}
            />
            <FooterLinkColumn
              title="Discover"
              links={footerDiscoverLinks}
              activePath={pathname}
              pathname={pathname}
              search={search}
            />
            <div className="site-footer__connect site-footer__connect--wide">
              <FooterLinkColumn
                title="Connect"
                links={footerConnectLinks}
                activePath={pathname}
                pathname={pathname}
                search={search}
              />
            </div>
          </ScrollRevealItem>
        </ScrollRevealGroup>

        <ScrollRevealGroup className="site-footer__bottom">
          <ScrollRevealItem as="span">© {DISPLAY_YEAR} Zeldapro. All rights reserved.</ScrollRevealItem>
          <ScrollRevealItem as="span">{footerBottomTagline}</ScrollRevealItem>
        </ScrollRevealGroup>
      </Container>
    </footer>
  )
}