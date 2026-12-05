import { memo, useState } from 'react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { PrismLight as SyntaxHighlighter } from 'react-syntax-highlighter'
import tsx from 'react-syntax-highlighter/dist/esm/languages/prism/tsx'
import ts from 'react-syntax-highlighter/dist/esm/languages/prism/typescript'
import js from 'react-syntax-highlighter/dist/esm/languages/prism/javascript'
import py from 'react-syntax-highlighter/dist/esm/languages/prism/python'
import sql from 'react-syntax-highlighter/dist/esm/languages/prism/sql'
import bash from 'react-syntax-highlighter/dist/esm/languages/prism/bash'
import json from 'react-syntax-highlighter/dist/esm/languages/prism/json'
import css from 'react-syntax-highlighter/dist/esm/languages/prism/css'
import oneDark from 'react-syntax-highlighter/dist/esm/styles/prism/one-dark'
import oneLight from 'react-syntax-highlighter/dist/esm/styles/prism/one-light'
import { Check, Copy, WrapText } from 'lucide-react'
import { copyText, cn } from '@/lib/utils'
import { useMode } from './scope'

SyntaxHighlighter.registerLanguage('tsx', tsx)
SyntaxHighlighter.registerLanguage('ts', ts)
SyntaxHighlighter.registerLanguage('typescript', ts)
SyntaxHighlighter.registerLanguage('js', js)
SyntaxHighlighter.registerLanguage('javascript', js)
SyntaxHighlighter.registerLanguage('python', py)
SyntaxHighlighter.registerLanguage('py', py)
SyntaxHighlighter.registerLanguage('sql', sql)
SyntaxHighlighter.registerLanguage('bash', bash)
SyntaxHighlighter.registerLanguage('sh', bash)
SyntaxHighlighter.registerLanguage('json', json)
SyntaxHighlighter.registerLanguage('css', css)

function CodeBlock({ lang, code }: { lang: string; code: string }) {
  const mode = useMode()
  const [copied, setCopied] = useState(false)
  const [wrap, setWrap] = useState(false)
  const theme = mode === 'dark' ? oneDark : oneLight
  return (
    <div className="not-prose group/code overflow-hidden rounded-ui border border-line bg-code">
      <div className="flex h-9 items-center justify-between border-b border-line pr-1.5 pl-3.5">
        <span className="font-mono text-[0.7188rem] font-medium tracking-wide text-muted lowercase">{lang || 'text'}</span>
        <div className="flex items-center gap-0.5">
          <button
            onClick={() => setWrap((w) => !w)}
            aria-pressed={wrap}
            className={cn(
              'inline-flex h-6 items-center gap-1 rounded-md px-1.5 text-[0.7188rem] text-muted hover:bg-hover hover:text-fg',
              wrap && 'text-fg',
            )}
          >
            <WrapText className="size-3.5" /> Wrap
          </button>
          <button
            onClick={async () => {
              await copyText(code)
              setCopied(true)
              setTimeout(() => setCopied(false), 1500)
            }}
            className="inline-flex h-6 items-center gap-1 rounded-md px-1.5 text-[0.7188rem] text-muted hover:bg-hover hover:text-fg"
          >
            {copied ? <Check className="size-3.5 text-success" /> : <Copy className="size-3.5" />}
            {copied ? 'Copied' : 'Copy'}
          </button>
        </div>
      </div>
      <SyntaxHighlighter
        language={lang || 'text'}
        style={theme}
        wrapLongLines={wrap}
        customStyle={{
          margin: 0,
          padding: '14px 16px',
          background: 'transparent',
          fontSize: '0.82em',
          lineHeight: 1.65,
        }}
        codeTagProps={{ style: { fontFamily: 'var(--f-mono)', background: 'transparent' } }}
        className="scroll-thin"
      >
        {code}
      </SyntaxHighlighter>
    </div>
  )
}

export const Markdown = memo(function Markdown({ text, className }: { text: string; className?: string }) {
  return (
    <div className={cn('md', className)}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          code({ className: cls, children, ...rest }) {
            const m = /language-(\w+)/.exec(cls || '')
            const raw = String(children ?? '')
            if (m || raw.includes('\n')) return <CodeBlock lang={m?.[1] ?? ''} code={raw.replace(/\n$/, '')} />
            return (
              <code className={cls} {...rest}>
                {children}
              </code>
            )
          },
          pre: ({ children }) => <>{children}</>,
          table: ({ children }) => (
            <div className="scroll-thin overflow-x-auto rounded-ui border border-line">
              <table>{children}</table>
            </div>
          ),
          a: ({ children, href }) => (
            <a href={href} target="_blank" rel="noreferrer" onClick={(e) => href === '#' && e.preventDefault()}>
              {children}
            </a>
          ),
        }}
      >
        {text}
      </ReactMarkdown>
    </div>
  )
})
