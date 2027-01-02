import { useEffect, useLayoutEffect, useRef } from 'react'
import { useLocation, useNavigationType } from 'react-router-dom'
import { ensureGsapPlugins, ScrollTrigger } from './gsap'
import { getScrollY, scrollToHashId, scrollToTop, setScrollY } from './scrollControl'

/**
 * Resets scroll before paint on forward navigation; restores on browser Back/Forward.
 */
export function RouteScrollSync() {
  const location = useLocation()
  const navigationType = useNavigationType()
  const scrollByKey = useRef(new Map<string, number>())

  useLayoutEffect(() => {
    if (typeof window !== 'undefined' && 'scrollRestoration' in window.history) {
      window.history.scrollRestoration = 'manual'
    }
  }, [])

  useEffect(() => {
    const key = location.key
    return () => {
      scrollByKey.current.set(key, getScrollY())
    }
  }, [location.key])

  useLayoutEffect(() => {
    ensureGsapPlugins()

    const hashId = location.hash
      ? decodeURIComponent(location.hash.replace(/^#/, ''))
      : ''

    if (navigationType === 'POP') {
      const saved = scrollByKey.current.get(location.key)
      if (saved != null && saved > 0) {
        setScrollY(saved, { immediate: true })
      } else if (hashId) {
        if (!scrollToHashId(hashId, { immediate: true })) {
          scrollToTop({ immediate: true })
        }
      } else {
        scrollToTop({ immediate: true })
      }
    } else if (hashId) {
      if (!scrollToHashId(hashId, { immediate: true })) {
        requestAnimationFrame(() => {
          if (!scrollToHashId(hashId, { immediate: true })) {
            scrollToTop({ immediate: true })
          }
          ScrollTrigger.refresh()
        })
        return
      }
    } else {
      scrollToTop({ immediate: true })
    }

    const refreshId = requestAnimationFrame(() => {
      ScrollTrigger.refresh()
    })
    return () => cancelAnimationFrame(refreshId)
  }, [
    location.pathname,
    location.search,
    location.hash,
    location.key,
    navigationType,
  ])

  return null
}