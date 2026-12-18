import { toTrustedHtml } from './html-policy'

type TrustedHtmlProps = {
  html: string
  className?: string
}

/**
 * The only component that injects HTML. It only ever gets the skills' Markdown, rendered and
 * sanitized at build time (src/core/render), from the site's own static JSON. In the browser the
 * CSP requires Trusted Types, so the HTML passes through the site's single policy and any other
 * write to an HTML sink is refused.
 */
export const TrustedHtml = ({ html, className }: TrustedHtmlProps) => {
  return (
    <div
      className={className}
      // oxlint-disable-next-line react/no-danger -- build-time sanitized HTML, passed through the site's only Trusted Types policy.
      dangerouslySetInnerHTML={{ __html: toTrustedHtml(html) }}
    />
  )
}
