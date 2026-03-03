import { useState } from 'react'
import type { FrameNode } from '../../shared/types'

interface Props {
  frame: FrameNode
  depth: number
  isHighlighted: boolean
  onToggleHighlight: () => void
  onCopyPath: () => void
  disabled: boolean
}

export function FrameItem({
  frame,
  depth,
  isHighlighted,
  onToggleHighlight,
  onCopyPath,
  disabled,
}: Props) {
  const [expanded, setExpanded] = useState(false)
  const [copied, setCopied] = useState(false)
  const [showCsp, setShowCsp] = useState(false)
  const [cspData, setCspData] = useState<{
    csp: string | null
    xfo: string | null
  } | null>(null)
  const [cspLoading, setCspLoading] = useState(false)

  const handleCopy = () => {
    onCopyPath()
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }

  const handleCsp = async () => {
    if (cspData !== null) {
      setShowCsp(!showCsp)
      return
    }
    setCspLoading(true)
    setShowCsp(true)
    try {
      const r = await chrome.runtime.sendMessage({
        type: 'FETCH_CSP',
        url: frame.url,
      })
      setCspData(r || { csp: null, xfo: null })
    } catch {
      setCspData({ csp: null, xfo: null })
    } finally {
      setCspLoading(false)
    }
  }

  const handleOpenTab = () => {
    if (frame.url && !frame.url.startsWith('about:')) {
      chrome.runtime.sendMessage({ type: 'OPEN_TAB', url: frame.url })
    }
  }

  const canHighlight = frame.domIndex !== null
  const hasSandbox = frame.sandbox !== null
  const sandboxTokens = hasSandbox
    ? frame.sandbox!.toLowerCase().split(/\s+/).filter(Boolean)
    : []
  const weakSandbox =
    hasSandbox &&
    sandboxTokens.includes('allow-same-origin') &&
    sandboxTokens.includes('allow-scripts')

  const displayUrl = frame.url || frame.src || '(no src)'
  const canOpenTab =
    frame.url &&
    !frame.url.startsWith('about:') &&
    !frame.url.startsWith('javascript:')

  const attributes = [
    { key: 'src', value: frame.src },
    { key: 'name', value: frame.name },
    { key: 'id', value: frame.id },
    { key: 'width', value: frame.width },
    { key: 'height', value: frame.height },
    { key: 'allow', value: frame.allow },
    { key: 'loading', value: frame.loading },
    { key: 'title', value: frame.title },
  ].filter((a) => a.value)

  const cspDirectives = cspData?.csp
    ? cspData.csp.split(';').map((d) => d.trim()).filter(Boolean)
    : null

  return (
    <div style={{ marginLeft: depth * 20 }}>
      <div
        className={`rounded-lg border transition-colors ${
          isHighlighted
            ? 'border-red-300 bg-red-50'
            : frame.hasDomData
              ? 'border-neutral-200 bg-white'
              : 'border-dashed border-neutral-200 bg-white/70'
        }`}
      >
        {/* Header row */}
        <div className="flex items-center gap-1.5 p-2.5">
          <button
            onClick={() => setExpanded(!expanded)}
            className="text-neutral-400 hover:text-neutral-600 transition-colors shrink-0"
          >
            <svg
              className={`w-3.5 h-3.5 transition-transform ${expanded ? 'rotate-90' : ''}`}
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2.5}
                d="M9 5l7 7-7 7"
              />
            </svg>
          </button>

          <span className="text-[11px] font-mono px-1.5 py-0.5 rounded bg-neutral-100 text-neutral-500 shrink-0">
            {frame.tagName}
          </span>

          {/* Origin badge */}
          {frame.isSpecialScheme ? (
            <span
              className="text-[10px] px-1.5 py-0.5 rounded bg-purple-100 text-purple-700 shrink-0"
              title={frame.url}
            >
              {frame.url.split(':')[0]}:
            </span>
          ) : frame.isCrossOrigin ? (
            <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-100 text-amber-700 shrink-0">
              cross-origin
            </span>
          ) : (
            <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-600 shrink-0">
              same-origin
            </span>
          )}

          {/* Name badge */}
          {frame.name && (
            <span
              className="text-[10px] px-1.5 py-0.5 rounded bg-blue-50 text-blue-600 shrink-0"
              title={`name="${frame.name}"`}
            >
              {frame.name}
            </span>
          )}

          {/* Sandbox badge */}
          {hasSandbox && (
            <span
              className={`text-[10px] px-1.5 py-0.5 rounded shrink-0 ${
                weakSandbox
                  ? 'bg-amber-100 text-amber-700'
                  : 'bg-emerald-100 text-emerald-700'
              }`}
              title={
                weakSandbox
                  ? 'allow-scripts + allow-same-origin can remove its own sandbox'
                  : `sandbox="${frame.sandbox}"`
              }
            >
              {weakSandbox ? 'sandbox!' : 'sandbox'}
            </span>
          )}

          <span
            className="text-[12px] text-neutral-700 truncate flex-1 font-mono"
            title={displayUrl}
          >
            {displayUrl}
          </span>

          {/* Action buttons */}
          <button
            onClick={handleCopy}
            className="text-[10px] px-1.5 py-0.5 rounded bg-neutral-100 hover:bg-neutral-200 text-neutral-500 transition-colors whitespace-nowrap shrink-0"
            title={frame.framePath}
          >
            {copied ? 'Copied!' : 'Copy'}
          </button>

          {canHighlight && (
            <button
              onClick={onToggleHighlight}
              disabled={disabled}
              className={`text-[10px] px-1.5 py-0.5 rounded transition-colors whitespace-nowrap shrink-0 ${
                isHighlighted
                  ? 'bg-red-100 text-red-700 hover:bg-red-200'
                  : 'bg-neutral-100 text-neutral-500 hover:bg-neutral-200'
              } ${disabled ? 'opacity-40 cursor-not-allowed' : ''}`}
            >
              {isHighlighted ? 'Unhighlight' : 'Highlight'}
            </button>
          )}

          {!frame.isSpecialScheme && (
            <button
              onClick={handleCsp}
              className={`text-[10px] px-1.5 py-0.5 rounded transition-colors whitespace-nowrap shrink-0 ${
                showCsp
                  ? 'bg-blue-100 text-blue-700'
                  : 'bg-neutral-100 text-neutral-500 hover:bg-neutral-200'
              }`}
            >
              CSP
            </button>
          )}

          {canOpenTab && (
            <button
              onClick={handleOpenTab}
              className="text-[10px] px-1.5 py-0.5 rounded bg-neutral-100 hover:bg-neutral-200 text-neutral-500 transition-colors shrink-0"
              title="Open in new tab"
            >
              <svg
                className="w-3 h-3"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14"
                />
              </svg>
            </button>
          )}
        </div>

        {/* CSP section */}
        {showCsp && (
          <div className="px-2.5 pb-2.5 pt-1 border-t border-neutral-100">
            {cspLoading ? (
              <div className="text-[11px] text-neutral-400 py-1">
                Fetching headers...
              </div>
            ) : (
              <div className="space-y-2">
                <div>
                  <div className="text-[10px] font-semibold text-neutral-500 uppercase tracking-wider mb-1">
                    Content-Security-Policy
                  </div>
                  {cspDirectives ? (
                    <div className="space-y-0.5">
                      {cspDirectives.map((d, i) => (
                        <div
                          key={i}
                          className="text-[11px] font-mono text-neutral-700 bg-neutral-50 px-2 py-0.5 rounded"
                        >
                          {d}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-[11px] text-neutral-400 italic">
                      No CSP header
                    </div>
                  )}
                </div>
                {cspData?.xfo && (
                  <div>
                    <div className="text-[10px] font-semibold text-neutral-500 uppercase tracking-wider mb-1">
                      X-Frame-Options
                    </div>
                    <div className="text-[11px] font-mono text-neutral-700 bg-neutral-50 px-2 py-0.5 rounded">
                      {cspData.xfo}
                    </div>
                  </div>
                )}
                {!cspData?.xfo && !cspDirectives && (
                  <div className="text-[11px] text-amber-600 italic">
                    No security headers found — frame may be embeddable anywhere
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* Attributes section */}
        {expanded && (
          <div className="px-2.5 pb-2.5 pt-1 border-t border-neutral-100">
            <div className="space-y-1">
              {frame.framePath && (
                <div className="flex items-center gap-2">
                  <span className="text-[11px] text-neutral-400 w-14 shrink-0">
                    path
                  </span>
                  <code className="text-[11px] font-mono text-neutral-700 bg-neutral-50 px-1.5 py-0.5 rounded">
                    {frame.framePath}
                  </code>
                </div>
              )}
              {hasSandbox && (
                <div className="flex items-start gap-2">
                  <span className="text-[11px] text-neutral-400 w-14 shrink-0">
                    sandbox
                  </span>
                  <span className="text-[11px] text-neutral-700 break-all">
                    {frame.sandbox || '(empty — fully restricted)'}
                  </span>
                </div>
              )}
              {weakSandbox && (
                <div className="mt-1 p-2 rounded bg-amber-50 border border-amber-200 text-[11px] text-amber-800 leading-relaxed">
                  <span className="font-semibold">Weak sandbox:</span>{' '}
                  <code className="bg-amber-100 px-1 rounded">
                    allow-scripts
                  </code>
                  {' + '}
                  <code className="bg-amber-100 px-1 rounded">
                    allow-same-origin
                  </code>{' '}
                  lets the frame remove its own sandbox attribute, making it
                  effectively not isolated.
                </div>
              )}
              {attributes.map((attr) => (
                <div key={attr.key} className="flex items-start gap-2">
                  <span className="text-[11px] text-neutral-400 w-14 shrink-0">
                    {attr.key}
                  </span>
                  <span className="text-[11px] text-neutral-700 break-all">
                    {attr.value}
                  </span>
                </div>
              ))}
              {!frame.hasDomData && (
                <div className="text-[11px] text-neutral-400 italic mt-1">
                  Nested frame — limited attribute data
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
