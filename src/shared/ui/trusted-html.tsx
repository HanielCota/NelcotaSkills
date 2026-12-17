import { useEffect, useRef } from 'react'

import { safeSetHtml } from './sanitize-html'

type TrustedHtmlProps = {
  html: string
  className?: string
}

/**
 * The only component that injects HTML. Build-time Markdown is already sanitized with HTMLRewriter,
 * and on the client every render is re-sanitized through the native Sanitizer API (`setHTML`) or
 * a lazy-loaded DOMPurify fallback.
 */
export const TrustedHtml = ({ html, className }: TrustedHtmlProps) => {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const element = ref.current

    if (element === null) return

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
      // oxlint-disable-next-line react/no-danger -- SSR HTML sanitized at build time; client re-sanitizes via Sanitizer API / DOMPurify.
      dangerouslySetInnerHTML={{ __html: html }}
    />
  )
}
