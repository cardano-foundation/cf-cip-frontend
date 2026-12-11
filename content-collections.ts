import {
  defineCollection,
  defineConfig,
  defineParser,
} from '@content-collections/core'
import { compileMarkdown } from '@content-collections/markdown'
import { z } from 'zod'
import fs from 'fs'

import rehypeAutolinkHeadings from 'rehype-autolink-headings'
import rehypePrettyCode from 'rehype-pretty-code'
import rehypeSlug from 'rehype-slug'
import remarkGfm from 'remark-gfm'
import remarkMath from 'remark-math'
import remarkStripComments, {
  stripMarkdownComments,
} from './lib/remark-strip-comments'
import remarkGithubAlerts from 'remark-github-alerts'
import rehypeKatex from 'rehype-katex'
import rehypeSanitize from 'rehype-sanitize'
import { sanitizeSchema } from './lib/sanitize-schema'
import rehypeUserContentIds from './lib/rehype-user-content-ids'
import { visit } from 'unist-util-visit'
import type { Root as MdastRoot } from 'mdast'
import remarkRemoveToc from './lib/remark-remove-toc'
import remarkRelativeLinks from './lib/remark-relative-links'
import remarkLinkMentions from './lib/remark-link-mentions'
import rehypeRelativeImages from './lib/rehype-relative-images'
import rehypeUniqueIds from './lib/rehype-unique-ids'
import rehypeCopyCode from './lib/rehype-copy-code'
import rehypeWrapTables from './lib/rehype-wrap-tables'
import rehypeBoxDrawing from './lib/rehype-box-drawing'
import { getHighlighter } from './lib/highlighter'
import type { ShikiTransformer } from 'shiki'
import { normalizeLinkEntries } from './lib/link-entries'
import { annexParam, isMovedStub } from './lib/annex-slug'
import { normalizeMath } from './lib/normalize-math'

// Annex pages only render their markdown. Some annexes carry front matter
// that is not valid YAML (CIP-0113's deprecated/v0.md has 'CIP: ?'), and the
// default parser makes content-collections drop such a file without any build
// error. This parser strips front matter without interpreting it.
const annexParser = defineParser({
  hasContent: true,
  parse: (fileContent: string) => ({
    content: fileContent.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n?/, '').trim(),
  }),
})

// Document numbers are usually plain integers but may be quoted strings
// (e.g. '0381') or '?' placeholders; fall back to the directory name
// (CIP-XXXX / CPS-XXXX), which always carries the assigned number.
const docNumber = (value: number | string, dirName: string) => {
  if (typeof value === 'number') return value
  const source = /^\d+$/.test(value.trim())
    ? value.trim()
    : dirName.split('-')[1]
  return parseInt(source, 10)
}

// Authors may be a 'Name <email>, Name <email>' string in older documents;
// non-string array entries are dropped rather than failing the document.
const normalizeAuthors = (authors: unknown) => {
  if (Array.isArray(authors)) {
    return authors.filter(
      (author): author is string => typeof author === 'string',
    )
  }
  return typeof authors === 'string' ? authors.split(', ') : []
}

// Latest upstream commit date per CIP/CPS directory, written by
// scripts/fetchLastUpdated.mjs; absent when building without a fetch.
const lastUpdated: Record<string, string> = (() => {
  try {
    return JSON.parse(fs.readFileSync('./data/updated.json', 'utf8'))
  } catch {
    return {}
  }
})()

// Explicit frontmatter dates win over the commit date; falls back to Created
// so every document has a sortable date.
const updatedDate = (
  doc: { Created: string; Updated?: string },
  dirName: string,
) => doc.Updated ?? lastUpdated[dirName] ?? doc.Created

// Define types for rehype plugin node parameters
type NodeType = {
  children: any[]
  properties: {
    className: string[]
  }
}

// ```mermaid fences become div.mermaid, with the source both as escaped text
// (shown until the diagram renders, and without JS) and in data-src, which
// components/markdown.tsx renders from and re-renders on theme change.
// remark-mermaid emitted the source as raw HTML, so a '<ip:port>' in a
// diagram was parsed as a tag and dropped from the source.
const remarkMermaidBlocks = () => (tree: MdastRoot) => {
  visit(tree, 'code', (node, index, parent) => {
    if (node.lang !== 'mermaid' || !parent || index === undefined) return
    const source = node.value.trim()
    parent.children[index] = {
      type: 'paragraph',
      children: [],
      data: {
        hName: 'div',
        hProperties: { className: ['mermaid'], dataSrc: source },
        hChildren: [{ type: 'text', value: source }],
      },
    }
  })
}

// Two github-* token colours fall below 4.5:1 on the code surfaces in
// content.css: light orange (variables) on #fff is 3.49:1, dark comments on
// Obsidian are 4.12:1. Replacements are keyed per theme (github-light
// comments pass at 4.82:1) and by lowercase hex, which is how shiki looks
// them up. rehype-pretty-code drops a top-level colorReplacements option, so
// this transformer sets it on each highlight call. The hex values are the
// accepted shiki-theme exception to the token-only rule.
const tokenContrast: ShikiTransformer = {
  name: 'cip-token-contrast',
  preprocess(_code, options) {
    options.colorReplacements = {
      'github-light': { '#e36209': '#b34d00' }, // 5.28:1 on #fff
      'github-dark': { '#6a737d': '#8b949e' }, // 6.45:1 on #000629
    }
  },
}

type CompileContext = Parameters<typeof compileMarkdown>[0]
type CompileDocument = Parameters<typeof compileMarkdown>[1]

// One markdown pipeline for every collection, so CIPs, CPSs and their
// annexes render the same features (alerts, math, mermaid, code defaults).
const renderMarkdown = (
  context: CompileContext,
  doc: CompileDocument & { _meta: { directory: string } },
) =>
  compileMarkdown(
    context,
    { ...doc, content: normalizeMath(doc.content) },
    {
      remarkPlugins: [
        remarkMath,
        remarkGfm,
        remarkStripComments,
        remarkGithubAlerts,
        remarkRemoveToc,
        [remarkRelativeLinks, { sourceDir: doc._meta.directory }],
        [remarkLinkMentions, { sourceDir: doc._meta.directory }],
        remarkMermaidBlocks,
      ],
      rehypePlugins: [
        // First, so it runs straight after rehype-raw (added by
        // compileMarkdown when allowDangerousHtml is set): author HTML is
        // sanitized, the markup the plugins below generate is not.
        [rehypeSanitize, sanitizeSchema],
        rehypeUserContentIds,
        // MathML only: browsers render it natively, and the default
        // HTML+MathML output shows every formula twice without KaTeX's CSS.
        [rehypeKatex, { output: 'mathml', strict: 'ignore' }],
        rehypeSlug,
        rehypeUniqueIds,
        [
          rehypeAutolinkHeadings,
          {
            behavior: 'append',
            properties: {
              className: ['subheading-anchor'],
              ariaLabel: 'Link to section',
              tabIndex: -1,
            },
          },
        ],
        [rehypeRelativeImages, { sourceDir: doc._meta.directory }],
        [
          rehypePrettyCode,
          {
            keepBackground: false,
            getHighlighter,
            theme: {
              dark: 'github-dark',
              light: 'github-light',
            },
            defaultLang: {
              block: 'plaintext',
              inline: 'plaintext',
            },
            onVisitLine(node: NodeType) {
              if (node.children.length === 0) {
                node.children = [{ type: 'text', value: ' ' }]
              }
            },
            onVisitHighlightedLine(node: NodeType) {
              node.properties.className.push('line--highlighted')
            },
            onVisitHighlightedWord(node: NodeType) {
              node.properties.className = ['word--highlighted']
            },
            transformers: [tokenContrast],
          },
        ],
        // Code blocks with box-drawing characters get a mono stack that has them
        rehypeBoxDrawing,
        rehypeCopyCode,
        // Each table in a div.table-wrap scroll container (border, radius)
        rehypeWrapTables,
      ],
      allowDangerousHtml: true,
    },
  )

const cip = defineCollection({
  name: 'cip',
  directory: 'content/cip',
  include: 'CIP-*/page.md',
  exclude: ['**/cip/CIPs/page.md'],
  schema: z.object({
    content: z.string(),
    Title: z.string(),
    CIP: z.union([z.number(), z.string()]),
    Status: z.string(),
    Category: z.string().optional(),
    Authors: z.union([z.array(z.any()), z.string(), z.null()]).optional(),
    Implementors: z.union([z.array(z.any()), z.string(), z.null()]).optional(),
    Type: z.string().optional(),
    Requires: z.union([z.array(z.any()), z.string()]).optional(),
    'Comments-URI': z.union([z.array(z.string()), z.string()]).optional(),
    'Comments-Summary': z.string().optional(),
    'Post-History': z.string().optional(),
    'Discussions-To': z.string().optional(),
    Discussions: z.union([z.array(z.any()), z.string(), z.null()]).optional(),
    'Solution To': z.union([z.array(z.any()), z.string(), z.null()]).optional(),
    // Legacy spelling of 'Solution To', with bare CPS-NNNN references
    'Solution-To': z.union([z.array(z.any()), z.string(), z.null()]).optional(),
    Created: z.string(),
    Updated: z.string().optional(),
    License: z.string().optional(),
  }),
  transform: async (doc, context) => {
    // Extract CIP number from directory path
    const dirParts = doc._meta.directory.split('/')
    const dirName = dirParts[dirParts.length - 1]

    const authors = normalizeAuthors(doc.Authors)

    // Handle Implementors field transformation
    const implementors = Array.isArray(doc.Implementors)
      ? doc.Implementors
      : doc.Implementors
        ? [doc.Implementors]
        : null

    // Handle Comments-URI field transformation
    const commentsUri = doc['Comments-URI']

    const discussions = normalizeLinkEntries(doc.Discussions)
    const solutionTo = normalizeLinkEntries(
      doc['Solution To'] ?? doc['Solution-To'],
    )

    const html = await renderMarkdown(context, doc)

    return {
      ...doc,
      CIP: docNumber(doc.CIP, dirName),
      Authors: authors,
      Implementors: implementors,
      'Comments-URI': commentsUri,
      Discussions: discussions,
      'Solution To': solutionTo,
      Updated: updatedDate(doc, dirName),
      slug: dirName,
      slugAsParams: doc._meta.path,
      html, // Add the compiled HTML
      // Markdown for search and descriptions, without commented-out text
      content: stripMarkdownComments(doc.content),

      // Add compatibility layer for _raw field
      _id: doc._meta.filePath,
      _raw: {
        sourceFilePath: doc._meta.filePath,
        sourceFileName: doc._meta.fileName,
        sourceFileDir: doc._meta.directory,
        flattenedPath: doc._meta.path,
        contentType: 'markdown',
      },
    }
  },
})

const cipAnnex = defineCollection({
  name: 'cipAnnex',
  parser: annexParser,
  directory: 'content/cip',
  include: '**/*.md',
  exclude: ['**/README.md', 'CIP-*/page.md'],
  schema: z.object({
    content: z.string(),
  }),
  transform: async (doc, context) => {
    // Extract directory and file name
    if (isMovedStub(doc.content)) return context.skip('moved to README')

    const dirParts = doc._meta.directory.split('/')
    const cipDirName = dirParts.find((part) => part.startsWith('CIP-'))

    const isSubdirectoryFile = dirParts.length > 1
    // Path of this file inside its document directory, e.g. 'CPD/page.md'
    const relativePath = [...dirParts.slice(1), doc._meta.fileName].join('/')
    const slug = `${cipDirName}-${annexParam(relativePath)}`

    const html = await renderMarkdown(context, doc)

    return {
      ...doc,
      slug,
      slugAsParams: doc._meta.path,
      html, // Add the compiled HTML
      isSubdirectoryFile,
      cipDirName,
      subdirectoryName: isSubdirectoryFile
        ? dirParts[dirParts.length - 1]
        : null,

      // Add compatibility layer for _raw field
      _id: doc._meta.filePath,
      _raw: {
        sourceFilePath: doc._meta.filePath,
        sourceFileName: doc._meta.fileName,
        sourceFileDir: doc._meta.directory,
        flattenedPath: doc._meta.path,
        contentType: 'markdown',
      },
    }
  },
})

const cps = defineCollection({
  name: 'cps',
  directory: 'content/cps',
  include: 'CPS-*/page.md',
  schema: z.object({
    content: z.string(),
    Title: z.string(),
    CPS: z.union([z.number(), z.string()]),
    Status: z.string(),
    Category: z.string().optional(),
    Authors: z.union([z.array(z.any()), z.string(), z.null()]).optional(),
    'Proposed Solutions': z
      .union([z.array(z.any()), z.string(), z.null()])
      .optional(),
    Discussions: z.union([z.array(z.any()), z.string(), z.null()]).optional(),
    Created: z.string(),
    Updated: z.string().optional(),
    License: z.string().optional(),
  }),
  transform: async (doc, context) => {
    // Extract CPS number from directory path
    const dirParts = doc._meta.directory.split('/')
    const dirName = dirParts[dirParts.length - 1]

    const authors = normalizeAuthors(doc.Authors)
    const discussions = normalizeLinkEntries(doc.Discussions)
    const proposedSolutions = normalizeLinkEntries(doc['Proposed Solutions'])

    const html = await renderMarkdown(context, doc)

    return {
      ...doc,
      CPS: docNumber(doc.CPS, dirName),
      Authors: authors,
      Discussions: discussions,
      'Proposed Solutions': proposedSolutions,
      Updated: updatedDate(doc, dirName),
      slug: dirName,
      slugAsParams: doc._meta.path,
      html, // Add the compiled HTML
      // Markdown for search and descriptions, without commented-out text
      content: stripMarkdownComments(doc.content),

      // Add compatibility layer for _raw field
      _id: doc._meta.filePath,
      _raw: {
        sourceFilePath: doc._meta.filePath,
        sourceFileName: doc._meta.fileName,
        sourceFileDir: doc._meta.directory,
        flattenedPath: doc._meta.path,
        contentType: 'markdown',
      },
    }
  },
})

const cpsAnnex = defineCollection({
  name: 'cpsAnnex',
  parser: annexParser,
  directory: 'content/cps',
  include: '**/*.md',
  exclude: ['**/README.md', 'CPS-*/page.md'],
  schema: z.object({
    content: z.string(),
  }),
  transform: async (doc, context) => {
    // Extract directory and file name
    if (isMovedStub(doc.content)) return context.skip('moved to README')

    const dirParts = doc._meta.directory.split('/')
    const cpsDirName = dirParts.find((part) => part.startsWith('CPS-'))

    const isSubdirectoryFile = dirParts.length > 1
    // Path of this file inside its document directory, e.g. 'CPD/page.md'
    const relativePath = [...dirParts.slice(1), doc._meta.fileName].join('/')
    const slug = `${cpsDirName}-${annexParam(relativePath)}`

    const html = await renderMarkdown(context, doc)

    return {
      ...doc,
      slug,
      slugAsParams: doc._meta.path,
      html, // Add the compiled HTML
      isSubdirectoryFile,
      cpsDirName,
      subdirectoryName: isSubdirectoryFile
        ? dirParts[dirParts.length - 1]
        : null,

      // Add compatibility layer for _raw field
      _id: doc._meta.filePath,
      _raw: {
        sourceFilePath: doc._meta.filePath,
        sourceFileName: doc._meta.fileName,
        sourceFileDir: doc._meta.directory,
        flattenedPath: doc._meta.path,
        contentType: 'markdown',
      },
    }
  },
})

export default defineConfig({
  content: [cip, cipAnnex, cps, cpsAnnex],
})
