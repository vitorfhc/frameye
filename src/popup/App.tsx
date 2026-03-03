import { useState, useEffect } from 'react'

export default function App() {
  const [enabled, setEnabled] = useState(true)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    chrome.runtime.sendMessage({ type: 'GET_ENABLED' }, (r) => {
      if (r) setEnabled(r.enabled)
      setLoading(false)
    })
  }, [])

  const toggle = async () => {
    const next = !enabled
    setEnabled(next)
    await chrome.runtime.sendMessage({ type: 'SET_ENABLED', enabled: next })
  }

  if (loading) return null

  return (
    <div className="w-64 p-4 bg-neutral-50 text-neutral-900">
      <div className="flex items-center gap-2 mb-4">
        <svg
          className="w-5 h-5 text-neutral-700"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
          />
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"
          />
        </svg>
        <h1 className="text-sm font-semibold tracking-tight">Frameye</h1>
      </div>

      <div className="flex items-center justify-between p-3 rounded-lg border border-neutral-200 bg-white">
        <div>
          <p className="text-sm font-medium">Enable</p>
          <p className="text-[11px] text-neutral-400">
            Frame detection & highlights
          </p>
        </div>
        <button
          onClick={toggle}
          className={`relative w-9 h-5 rounded-full transition-colors ${
            enabled ? 'bg-neutral-800' : 'bg-neutral-300'
          }`}
        >
          <span
            className={`absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-white transition-transform shadow-sm ${
              enabled ? 'translate-x-4' : ''
            }`}
          />
        </button>
      </div>

      <p className="text-[11px] text-neutral-400 mt-3 text-center">
        Open DevTools &rarr; Frameye tab
      </p>
    </div>
  )
}
