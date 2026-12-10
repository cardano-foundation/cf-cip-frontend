import { createHighlighter, type LanguageRegistration } from 'shiki'
import type { Options } from 'rehype-pretty-code'

// CDDL (RFC 8610) is used across ledger and metadata CIPs but has no
// grammar in shiki. This covers rules, comments, strings, tags, control
// operators and the standard prelude types.
const IDENT = '[A-Za-z@_$](?:[\\w@$.-]*[\\w@$])?'

const cddl: LanguageRegistration = {
  name: 'cddl',
  scopeName: 'source.cddl',
  repository: {},
  patterns: [
    { match: ';.*$', name: 'comment.line.semicolon.cddl' },
    {
      begin: '"',
      end: '"',
      name: 'string.quoted.double.cddl',
      patterns: [{ match: '\\\\.', name: 'constant.character.escape.cddl' }],
    },
    { match: "(?:h|b64)?'[^']*'", name: 'string.quoted.single.cddl' },
    { match: '#\\d+(?:\\.\\d+)?', name: 'constant.other.tag.cddl' },
    {
      match:
        '\\.(?:size|bits|regexp|pcre|cbor|cborseq|within|and|lt|le|gt|ge|eq|ne|default|feature|abnf|abnfb|cat|det|plus)\\b',
      name: 'keyword.control.cddl',
    },
    {
      // rule definition: 'name =', 'name /=', 'name //=', 'name<T> ='
      match: `^\\s*(${IDENT})(?=\\s*(?:<[^>]*>)?\\s*/{0,2}=(?!>))`,
      captures: { 1: { name: 'entity.name.type.cddl' } },
    },
    {
      match:
        '\\b(?:any|uint|nint|int|bstr|bytes|tstr|text|tdate|time|number|biguint|bignint|bigint|integer|unsigned|decfrac|bigfloat|eb64url|eb64legacy|eb16|encoded-cbor|uri|b64url|b64legacy|regexp|mime-message|cbor-any|float16|float32|float64|float16-32|float32-64|float|false|true|bool|nil|null|undefined)\\b',
      name: 'support.type.primitive.cddl',
    },
    {
      match:
        '-?\\b(?:0x[0-9a-fA-F]+|0b[01]+|\\d+(?:\\.\\d+)?(?:e[+-]?\\d+)?)\\b',
      name: 'constant.numeric.cddl',
    },
    {
      match: `(${IDENT})(?=\\s*:)`,
      captures: { 1: { name: 'variable.other.property.cddl' } },
    },
    {
      match: '//|/|=>|\\.\\.\\.?|\\?|\\*|\\+|&|~|\\^',
      name: 'keyword.operator.cddl',
    },
  ],
}

// rehype-pretty-code's highlighter, with the extra grammar and aliases for
// languages CIPs use that shiki lacks. Unknown languages still render as
// plain text.
export const getHighlighter: NonNullable<Options['getHighlighter']> = (
  options,
) =>
  createHighlighter({
    ...options,
    langs: [...(options.langs ?? []), cddl, 'haskell'],
    // Agda's surface syntax is close enough to Haskell to be readable
    langAlias: { agda: 'haskell' },
  })
