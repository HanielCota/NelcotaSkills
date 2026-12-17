type TrustedHtmlProps = {
  html: string
  className?: string
}

/**
 * The only place that injects HTML. It receives Markdown from skills/ in this repository,
 * rendered by renderMarkdown during the build, never text typed by visitors.
 */
export const TrustedHtml = ({ html, className }: TrustedHtmlProps) => {
  return (
    <div
      className={className}
      // oxlint-disable-next-line react/no-danger -- build-time HTML from this repository only.
      dangerouslySetInnerHTML={{ __html: html }}
    />
  )
}
