import { defaultSchema, type Options as Schema } from 'rehype-sanitize'

const base = defaultSchema.attributes ?? {}

// Raw HTML in a CIP or CPS is sanitized with GitHub's rules (the default
// schema follows them), so the site publishes what GitHub shows: no scripts,
// event handlers, javascript: URLs or inline styles. Sanitizing runs right
// after rehype-raw, before the site's own rehype plugins, so it only has to
// allow the markup that remark plugins emit: alerts, math and mermaid.
export const sanitizeSchema: Schema = {
  ...defaultSchema,
  attributes: {
    ...base,
    // remark-math: inline and display math, rendered later by rehype-katex
    code: [['className', /^language-./, 'math-inline', 'math-display']],
    div: [
      ...(base.div ?? []),
      // remark-github-alerts
      ['className', 'markdown-alert', /^markdown-alert-[a-z]+$/, 'mermaid'],
      // mermaid source, rendered client-side by components/markdown.tsx
      'dataSrc',
    ],
    p: [...(base.p ?? []), ['className', 'markdown-alert-title']],
    span: [
      ...(base.span ?? []),
      ['className', 'octicon', /^octicon-[a-z]+$/],
      // The alert icon: an SVG data URI in a custom property that
      // .octicon reads; nothing else may be set inline.
      ['style', /^--oct-icon: url\("data:image\/svg\+xml;utf8,[^"\\\r\n]*"\)$/],
    ],
  },
}
