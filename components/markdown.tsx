'use client'

import { useEffect, type MouseEvent } from 'react'
import mermaid from 'mermaid'

import 'remark-github-alerts/styles/github-colors-dark-class.css'
import 'remark-github-alerts/styles/github-base.css'

// Copy buttons are part of the static HTML (lib/rehype-copy-code.ts); one
// delegated handler serves all of them.
async function handleCopyClick(event: MouseEvent<HTMLDivElement>) {
  const button = (event.target as HTMLElement).closest<HTMLButtonElement>(
    '[data-copy-code]',
  )
  const code = button?.parentElement?.querySelector('pre code')
  if (!button || !code) return
  try {
    await navigator.clipboard.writeText(code.textContent ?? '')
    button.textContent = 'Copied'
    button.setAttribute('data-copied', '')
  } catch {
    button.textContent = 'Copy failed'
  }
  setTimeout(() => {
    button.textContent = 'Copy'
    button.removeAttribute('data-copied')
  }, 2000)
}

// Links and image paths are resolved at build time (lib/repo-links.ts), so
// the HTML is rendered as is; only Mermaid diagrams need the browser.
const Markdown = ({ content }: { content: string }) => {
  useEffect(() => {
    const diagrams = document.querySelectorAll<HTMLElement>(
      '.mermaid:not([data-processed])',
    )
    if (diagrams.length > 0) mermaid.init(undefined, diagrams)
  }, [content])

  return (
    <div
      onClick={handleCopyClick}
      dangerouslySetInnerHTML={{ __html: content }}
    />
  )
}

export default Markdown
