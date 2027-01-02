import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { useLocation } from 'react-router-dom'
import { type ReactNode, useRef } from 'react'
import { easeOutPremium, motionFeatures } from '../../animations/motionConfig'
import { transitionConfig } from '../../animations/transitionConfig'

type PageTransitionProps = {
  children: ReactNode
}

export function PageTransition({ children }: PageTransitionProps) {
  const { pathname } = useLocation()
  const reduceMotion = useReducedMotion()
  const seenPaths = useRef(new Set<string>())

  if (reduceMotion || !motionFeatures.pageTransitions) {
    return <div key={pathname}>{children}</div>
  }

  const { duration } = transitionConfig.route
  const firstPaintForPath = !seenPaths.current.has(pathname)
  if (firstPaintForPath) {
    seenPaths.current.add(pathname)
  }

  return (
    <AnimatePresence>
      <motion.div
        key={pathname}
        className="page-transition-shell min-h-[calc(100svh-var(--nav-h))] flex-1"
        initial={firstPaintForPath ? false : { opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration, ease: easeOutPremium }}
        onAnimationComplete={(definition) => {
          if (
            typeof definition === 'object' &&
            definition !== null &&
            'opacity' in definition &&
            definition.opacity === 1
          ) {
            window.dispatchEvent(new CustomEvent('zp:page-enter'))
          }
        }}
      >
        {children}
      </motion.div>
    </AnimatePresence>
  )
}