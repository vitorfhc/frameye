import { useState, useEffect, useCallback } from 'react'
import { FrameItem } from './components/FrameItem'
import type { FrameNode, ScanResult } from '../shared/types'

interface FlatEntry {
  node: FrameNode
  depth: number
}

function flatten(nodes: FrameNode[], depth = 0): FlatEntry[] {
  return nodes.flatMap((node) => [
    { node, depth },
    ...flatten(node.children, depth + 1),
  ])
}

function countCrossOrigin(entries: FlatEntry[]): number {
  return entries.filter((e) => e.node.isCrossOrigin).length
}

export default function App() {
  const [result, setResult] = useState<ScanResult | null>(null)
  const [highlighted, setHighlighted] = useState<Set<number>>(new Set())
  const [loading, setLoading] = useState(true)
  const [enabled, setEnabled] = useState(true)

  const tabId = chrome.devtools.inspectedWindow.tabId

  const scan = useCallback(async () => {
    setLoading(true)
    try {
      const response = await chrome.runtime.sendMessage({
        type: 'SCAN_FRAMES',
        tabId,
      })
      if (response?.frames) {
        setResult(response)
        setHighlighted(new Set())
      }
    } catch {
      setResult({ topUrl: '', frames: [] })
    } finally {
      setLoading(false)
    }
  }, [tabId])

  useEffect(() => {
    scan()
    chrome.devtools.network.onNavigated.addListener(scan)
    return () => chrome.devtools.network.onNavigated.removeListener(scan)
  }, [scan])

  useEffect(() => {
    chrome.runtime.sendMessage({ type: 'GET_ENABLED' }, (r) => {
      if (r) setEnabled(r.enabled)
    })
  }, [])

  const toggleHighlight = async (frame: FrameNode) => {
    if (!enabled || frame.domIndex === null) return
    const isOn = highlighted.has(frame.frameId)
    await chrome.runtime.sendMessage({
      type: isOn ? 'UNHIGHLIGHT_FRAME' : 'HIGHLIGHT_FRAME',
      tabId,
      index: frame.domIndex,
    })
    setHighlighted((prev) => {
      const next = new Set(prev)
      isOn ? next.delete(frame.frameId) : next.add(frame.frameId)
      return next
    })
  }

  const copyPath = (path: string) => {
    navigator.clipboard.writeText(path)
  }

  const entries = result ? flatten(result.frames) : []
  const crossOriginCount = countCrossOrigin(entries)

  return (
    <div className="min-h-screen bg-neutral-50 text-neutral-900 p-4">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <h1 className="text-base font-semibold tracking-tight">Frameye</h1>
          {!loading && entries.length > 0 && (
            <span className="text-xs text-neutral-400">
              {entries.length} frame{entries.length !== 1 && 's'}
              {crossOriginCount > 0 && (
                <span className="text-amber-500">
                  {' '}
                  ({crossOriginCount} cross-origin)
                </span>
              )}
            </span>
          )}
        </div>
        <button
          onClick={scan}
          className="text-xs px-2.5 py-1.5 rounded-md bg-neutral-200 hover:bg-neutral-300 transition-colors"
        >
          Refresh
        </button>
      </div>

      {result?.topUrl && !loading && (
        <div className="mb-3 text-[11px] text-neutral-400 font-mono truncate">
          {result.topUrl}
        </div>
      )}

      {!enabled && (
        <div className="mb-4 p-3 rounded-md bg-amber-50 text-amber-800 text-sm border border-amber-200">
          Extension is disabled. Enable it in the popup.
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center py-16 text-neutral-400 text-sm">
          Scanning...
        </div>
      ) : entries.length === 0 ? (
        <div className="flex items-center justify-center py-16 text-neutral-400 text-sm">
          No frames found on this page
        </div>
      ) : (
        <div className="space-y-1.5">
          {entries.map(({ node, depth }) => (
            <FrameItem
              key={node.frameId}
              frame={node}
              depth={depth}
              isHighlighted={highlighted.has(node.frameId)}
              onToggleHighlight={() => toggleHighlight(node)}
              onCopyPath={() => copyPath(node.framePath)}
              disabled={!enabled}
            />
          ))}
        </div>
      )}
    </div>
  )
}
