import type Lenis from 'lenis'
import { lenisConfig } from './motionConfig'

let lenis: Lenis | null = null

/** ScrollTrigger must match Lenis scrollerProxy (lg+ uses documentElement). */
export function getScrollTriggerScroller(): Element | Window {
  if (typeof window === 'undefined') return window
  const usesLenisScroller =
    lenis !== null ||
    window.matchMedia(lenisConfig.desktopQuery).matches
  return usesLenisScroller ? document.documentElement : window
}

export function setLenis(instance: Lenis | null) {
  lenis = instance
}

export function getLenis() {
  return lenis
}

export function getScrollY(): number {
  if (typeof window === 'undefined') return 0
  return (
    window.scrollY ||
    document.documentElement.scrollTop ||
    document.body.scrollTop ||
    0
  )
}

function applyScrollBehaviorAuto() {
  const root = document.documentElement
  const body = document.body
  const prevRoot = root.style.scrollBehavior
  const prevBody = body.style.scrollBehavior
  root.style.scrollBehavior = 'auto'
  body.style.scrollBehavior = 'auto'
  return () => {
    root.style.scrollBehavior = prevRoot
    body.style.scrollBehavior = prevBody
  }
}

/** Set vertical scroll — works with or without Lenis; `immediate` bypasses CSS smooth scrolling. */
export function setScrollY(y: number, options?: { immediate?: boolean }) {
  const immediate = options?.immediate ?? true
  const behavior = immediate ? 'auto' : 'smooth'
  const restoreBehavior = immediate ? applyScrollBehaviorAuto() : undefined

  if (lenis) {
    lenis.scrollTo(y, { immediate })
  }
  window.scrollTo({ top: y, left: 0, behavior })
  document.documentElement.scrollTop = y
  document.body.scrollTop = y
  if (document.scrollingElement) {
    document.scrollingElement.scrollTop = y
  }

  restoreBehavior?.()
}

/** Scroll to top — works with or without Lenis */
export function scrollToTop(options?: { immediate?: boolean }) {
  setScrollY(0, options)
}

/** Instant scroll to a document fragment id (no `#` prefix). */
export function scrollToHashId(id: string, options?: { immediate?: boolean }) {
  if (!id) return false
  const el = document.getElementById(id)
  if (!el) return false
  const immediate = options?.immediate ?? true
  const restoreBehavior = immediate ? applyScrollBehaviorAuto() : undefined
  el.scrollIntoView({
    behavior: immediate ? 'auto' : 'smooth',
    block: 'start',
  })
  restoreBehavior?.()
  return true
}