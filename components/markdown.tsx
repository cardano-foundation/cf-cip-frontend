'use client'

import { useEffect, useRef, type MouseEvent } from 'react'
import { USER_CONTENT_PREFIX } from '@/lib/user-content'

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

// ---------------------------------------------------------------------------
// Mermaid, themed from the design tokens
// ---------------------------------------------------------------------------

type Rgba = [number, number, number, number]

// Resolves a token to sRGB through a probe element, so any CSS colour syntax
// the token uses (hex, rgba(), color-mix()) comes back as rgb()/rgba().
function readToken(probe: HTMLElement, name: string): Rgba | null {
  probe.style.color = `var(${name})`
  const match = /rgba?\(([^)]+)\)/.exec(getComputedStyle(probe).color)
  if (!match) return null
  const [r, g, b, a = 1] = match[1]
    .split(/[\s,/]+/)
    .filter(Boolean)
    .map(Number)
  return [r, g, b, a].some(Number.isNaN) ? null : [r, g, b, a]
}

// Mermaid's theme engine only reads hex, and derives shades from opaque
// colours, so translucent tokens (tints, the Dark border) are flattened over
// the diagram's card surface.
function toHex([r, g, b, a]: Rgba, under: Rgba): string {
  const mix = (top: number, bottom: number) =>
    Math.round(top * a + bottom * (1 - a))
  return `#${[mix(r, under[0]), mix(g, under[1]), mix(b, under[2])]
    .map((channel) => channel.toString(16).padStart(2, '0'))
    .join('')}`
}

// themeVariables for Mermaid's `base` theme, read from the live tokens so
// diagrams follow Light / Dark (05-critic §7.4).
function mermaidTheme(root: HTMLElement) {
  const probe = document.createElement('span')
  probe.hidden = true
  root.appendChild(probe)
  const card = readToken(probe, '--site-surface-card') ?? [255, 255, 255, 1]
  const color = (name: string) => {
    const value = readToken(probe, name)
    return value ? toHex(value, card) : undefined
  }
  const surface = color('--site-surface-card')
  const tint = color('--site-tint-strong')
  // Node fill: raised; in Dark raised equals the card, so use tint-strong
  // over the card instead (the table-header rule in content.css).
  const raisedToken = color('--site-surface-raised')
  const raised = raisedToken !== surface ? raisedToken : tint
  const accent = color('--ifm-color-primary')
  const text = color('--site-text-primary')
  const secondary = color('--site-text-secondary')
  const border = color('--site-border')
  probe.remove()

  // The resolved Chivo stack the content is set in.
  const fontFamily = getComputedStyle(root).fontFamily

  return {
    fontFamily,
    themeVariables: {
      darkMode: document.documentElement.getAttribute('data-theme') === 'dark',
      fontFamily,
      fontSize: '14px',
      background: surface,
      primaryColor: raised,
      primaryBorderColor: accent,
      primaryTextColor: text,
      secondaryColor: tint,
      secondaryBorderColor: accent,
      secondaryTextColor: text,
      tertiaryColor: surface,
      tertiaryBorderColor: border,
      tertiaryTextColor: text,
      mainBkg: raised,
      nodeBorder: accent,
      textColor: text,
      titleColor: text,
      lineColor: secondary,
      edgeLabelBackground: surface,
      clusterBkg: surface,
      clusterBorder: border,
      noteBkgColor: raised,
      noteTextColor: text,
      noteBorderColor: border,
      actorBkg: raised,
      actorBorder: accent,
      actorTextColor: text,
      actorLineColor: secondary,
      signalColor: text,
      signalTextColor: text,
      labelBoxBkgColor: raised,
      labelBoxBorderColor: accent,
      labelTextColor: text,
      loopTextColor: text,
      activationBkgColor: tint,
      activationBorderColor: accent,
    },
  }
}

// Diagram sources may paint their own node fills (`style X fill:PaleGreen`)
// without a text colour, which leaves the themed label colour (Clarity in
// Dark) on a light fill. Give such labels Obsidian or Clarity, whichever
// reads on the fill.
function fixAuthoredNodeContrast(svgRoot: HTMLElement) {
  const nodes = svgRoot.querySelectorAll<SVGGElement>('g.node')
  if (nodes.length === 0) return
  const probe = document.createElement('span')
  probe.hidden = true
  svgRoot.appendChild(probe)
  const dark = readToken(probe, '--site-obsidian')
  const light = readToken(probe, '--site-clarity')
  probe.remove()
  if (!dark || !light) return
  const css = ([r, g, b]: Rgba) => `rgb(${r}, ${g}, ${b})`
  const luminance = ([r, g, b]: Rgba) => {
    const lin = (c: number) => {
      const v = c / 255
      return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
    }
    return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b)
  }
  for (const node of nodes) {
    const shape = node.querySelector<SVGElement>(
      ':is(rect, polygon, circle, ellipse, path)[style*="fill"]',
    )
    if (!shape) continue
    const match = /rgba?\(([^)]+)\)/.exec(getComputedStyle(shape).fill)
    if (!match) continue
    const [r, g, b, a = 1] = match[1]
      .split(/[\s,/]+/)
      .filter(Boolean)
      .map(Number)
    if ([r, g, b, a].some(Number.isNaN) || a < 0.5) continue
    const color = css(luminance([r, g, b, a]) > 0.4 ? dark : light)
    node
      .querySelectorAll<
        HTMLElement | SVGElement
      >('.nodeLabel, .label, text, tspan')
      .forEach((label) => {
        label.style.color = color
        label.style.fill = color
      })
  }
}

// Mermaid labels are 14px (themeVariables.fontSize). useMaxWidth still lets
// a diagram shrink to the card, but never below 12px labels: a wider diagram
// keeps that minimum width and scrolls inside the card (overflow-x: auto).
const MIN_LABEL_SCALE = 12 / 14

function setMinimumWidth(diagram: HTMLElement) {
  const svg = diagram.querySelector('svg')
  const naturalWidth = svg?.viewBox.baseVal?.width
  if (svg && naturalWidth) {
    svg.style.minWidth = `${Math.ceil(naturalWidth * MIN_LABEL_SCALE)}px`
  }
}

// A card whose content overflows is a scroll container; it needs to be
// focusable so keyboard users can scroll it (WCAG 2.1.1). Re-checked when
// the card resizes, since the overflow depends on the column width.
function syncScrollable(diagram: HTMLElement) {
  if (diagram.scrollWidth > diagram.clientWidth) {
    diagram.tabIndex = 0
    diagram.setAttribute('role', 'region')
    diagram.setAttribute(
      'aria-label',
      diagram.hasAttribute('data-processed')
        ? 'Diagram, scrollable'
        : 'Diagram source, scrollable',
    )
  } else {
    diagram.removeAttribute('tabindex')
    diagram.removeAttribute('role')
    diagram.removeAttribute('aria-label')
  }
}

let renderId = 0
// Mermaid's config is global, so renders run one after another.
let renderQueue: Promise<void> = Promise.resolve()

// Renders every div.mermaid in `root` from its source (data-src, written by
// the content pipeline), replacing any earlier SVG. `isCurrent` turns false
// when the content or theme changed again; the stale run then stops.
async function renderDiagrams(root: HTMLElement, isCurrent: () => boolean) {
  const diagrams = root.querySelectorAll<HTMLElement>('.mermaid')
  if (diagrams.length === 0 || !isCurrent()) return

  // Loaded only on pages that have diagrams.
  const { default: mermaid } = await import('mermaid')
  if (!isCurrent()) return
  const { fontFamily, themeVariables } = mermaidTheme(root)
  mermaid.initialize({
    startOnLoad: false,
    securityLevel: 'strict',
    theme: 'base',
    darkMode: themeVariables.darkMode,
    fontFamily,
    themeVariables,
  })

  for (const diagram of diagrams) {
    // HTML built before data-src existed: keep the text source for re-renders.
    const source = diagram.dataset.src ?? diagram.textContent ?? ''
    diagram.dataset.src = source
    const id = `mermaid-${++renderId}`
    try {
      const { svg, bindFunctions } = await mermaid.render(id, source)
      if (!isCurrent()) return
      diagram.innerHTML = svg
      setMinimumWidth(diagram)
      fixAuthoredNodeContrast(diagram)
      bindFunctions?.(diagram)
      diagram.setAttribute('data-processed', '')
      diagram.removeAttribute('data-error')
    } catch {
      // Leave the source readable; drop Mermaid's leftover error element.
      document.getElementById(`d${id}`)?.remove()
      diagram.textContent = source
      diagram.removeAttribute('data-processed')
      diagram.setAttribute('data-error', '')
    }
    syncScrollable(diagram)
  }
}

// Anchors written in a document's HTML (<a id="figure-1">) get the
// 'user-content-' prefix at build time (lib/rehype-user-content-ids.ts),
// which also rewrites links inside the same document. A link from elsewhere
// still says '#figure-1', so scroll to the prefixed anchor, as GitHub does.
function scrollToUserContent() {
  let id = window.location.hash.slice(1)
  try {
    id = decodeURIComponent(id)
  } catch {}
  if (!id || document.getElementById(id)) return
  const target =
    document.getElementById(`${USER_CONTENT_PREFIX}${id}`) ??
    document.getElementsByName(`${USER_CONTENT_PREFIX}${id}`)[0]
  target?.scrollIntoView()
}

// Links and image paths are resolved at build time (lib/repo-links.ts), so
// the HTML is rendered as is; only Mermaid diagrams need the browser. They
// are rendered after mount and again whenever next-themes switches
// data-theme on <html>, since the SVG bakes in the token colours.
const Markdown = ({ content }: { content: string }) => {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    scrollToUserContent()
    window.addEventListener('hashchange', scrollToUserContent)
    return () => window.removeEventListener('hashchange', scrollToUserContent)
  }, [content])

  useEffect(() => {
    const root = ref.current
    if (!root || !root.querySelector('.mermaid')) return

    let generation = 0
    let active = true
    const render = () => {
      const current = ++generation
      const isCurrent = () => active && current === generation
      renderQueue = renderQueue
        .then(() => renderDiagrams(root, isCurrent))
        .catch(() => {})
    }

    render()
    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) syncScrollable(entry.target as HTMLElement)
    })
    root
      .querySelectorAll<HTMLElement>('.mermaid')
      .forEach((diagram) => resizeObserver.observe(diagram))
    const html = document.documentElement
    let theme = html.getAttribute('data-theme')
    const observer = new MutationObserver(() => {
      const next = html.getAttribute('data-theme')
      if (next === theme) return
      theme = next
      render()
    })
    observer.observe(html, {
      attributes: true,
      attributeFilter: ['data-theme'],
    })

    return () => {
      active = false
      observer.disconnect()
      resizeObserver.disconnect()
    }
  }, [content])

  return (
    <div
      ref={ref}
      onClick={handleCopyClick}
      dangerouslySetInnerHTML={{ __html: content }}
    />
  )
}

export default Markdown
