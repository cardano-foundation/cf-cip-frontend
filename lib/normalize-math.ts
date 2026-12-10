// remark-math only treats '$$' as a display-math fence when it is alone on its
// line: text after an opening '$$' is read as an info string and dropped, and
// a closing '$$' at the end of a text line is not seen, so the formula runs to
// the end of the document. GitHub renders both forms, and authors use them:
//
//   $$n \cdot \left( ... \right)        <- first line was silently dropped
//   $$
//
//   $$\widetilde m = ...,\qquad         <- never closed: CIP-0201 lost
//   C = \left\lceil L \right\rceil.$$      everything after this formula
//
// This rewrites such blocks so each '$$' fence sits on its own line. Single
// line '$$x$$' formulas already render and are left alone.
//
// It also converts GitHub's inline form $`x`$ (403 formulas upstream), which
// remark-math reads as '$' + code + '$' and renders with stray quote marks,
// into plain $x$ ($$x$$ when the formula itself contains a '$').
export function normalizeMath(markdown: string): string {
  const out: string[] = []
  let fence: string | null = null // open code fence marker
  let mathIndent: string | null = null // indent of an open, rewritten block

  for (const line of markdown.split('\n')) {
    const codeFence = line.match(/^\s*(`{3,}|~{3,})/)
    if (mathIndent === null && codeFence) {
      if (fence === null) fence = codeFence[1]
      else if (codeFence[1].startsWith(fence[0])) fence = null
      out.push(line)
      continue
    }
    if (fence !== null) {
      out.push(line)
      continue
    }

    if (mathIndent !== null) {
      const trimmed = line.trim()
      if (trimmed === '$$') {
        out.push(line)
        mathIndent = null
      } else if (trimmed.endsWith('$$')) {
        out.push(line.replace(/\$\$\s*$/, ''), `${mathIndent}$$`)
        mathIndent = null
      } else {
        out.push(line)
      }
      continue
    }

    const opening = line.match(/^(\s*)\$\$(.*\S.*)$/)
    if (opening) {
      const [, indent, rest] = opening
      if (rest.trimEnd().endsWith('$$')) {
        out.push(line) // single-line formula
      } else {
        out.push(`${indent}$$`, `${indent}${rest}`)
        mathIndent = indent
      }
      continue
    }

    out.push(convertBacktickMath(line))
  }

  return out.join('\n')
}

// Like a code span, the formula may contain backtick runs other than a
// single one (LaTeX ``quotes'').
const BACKTICK_MATH = /\$`((?:[^`\n]|``+)+?)`\$/g

function convertBacktickMath(line: string): string {
  return line.replace(BACKTICK_MATH, (_, tex: string) =>
    tex.includes('$') ? `$$${tex}$$` : `$${tex}$`,
  )
}
