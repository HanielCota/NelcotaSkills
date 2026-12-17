import { useEffect, useRef, useSyncExternalStore } from 'react'

import { safeSetHtml } from './sanitize-html'

type TrustedHtmlProps = {
  html: string
  className?: string
}

const subscribeToNothing = () => () => undefined

/** True on the server and while React hydrates its HTML; false for a render that starts in the browser. */
const useIsHydrating = () => {
  return useSyncExternalStore(
    subscribeToNothing,
    () => false,
    () => true,
  )
}

/**
 * The only component that injects HTML. Build-time Markdown is already sanitized with HTMLRewriter.
 * The prerendered markup is kept as it is when the page hydrates, so the browser does no extra
 * work and the content does not flash; HTML that first arrives in the browser (a client
 * navigation, or new HTML for this element) is sanitized again through the native Sanitizer API
 * (`setHTML`) or a lazy-loaded DOMPurify fallback, as defense in depth.
 */
export const TrustedHtml = ({ html, className }: TrustedHtmlProps) => {
  const ref = useRef<HTMLDivElement>(null)
  const isHydrating = useIsHydrating()
  const hydratedHtml = useRef<string | null>(isHydrating ? html : null)

  useEffect(() => {
    const element = ref.current

    if (element === null) return

    if (html === hydratedHtml.current) return

    hydratedHtml.current = null

    const signal = { isCancelled: false }

    safeSetHtml(element, html, signal).catch(() => {
      if (!signal.isCancelled) element.textContent = ''
    })

    return () => {
      signal.isCancelled = true
    }
  }, [html])

  return (
    <div
      ref={ref}
      className={className}
      // oxlint-disable-next-line react/no-danger -- build-time sanitized HTML; hydration keeps the prerendered DOM, any HTML first set in the browser is re-sanitized in the effect.
      dangerouslySetInnerHTML={{ __html: html }}
    />
  )
}
