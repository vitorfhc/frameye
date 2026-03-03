function getOrigin(url: string): string {
  try {
    return new URL(url).origin
  } catch {
    return ''
  }
}

function isSpecialScheme(url: string): boolean {
  return /^(about:|data:|blob:|javascript:)/i.test(url)
}

function normalizeUrl(url: string): string {
  return url.replace(/\/$/, '')
}

async function handleScanFrames(tabId: number) {
  const [navResult, domResult] = await Promise.allSettled([
    chrome.webNavigation.getAllFrames({ tabId }),
    chrome.tabs.sendMessage(tabId, { type: 'SCAN_FRAMES' }),
  ])

  const nav =
    navResult.status === 'fulfilled' ? navResult.value : null
  const dom =
    domResult.status === 'fulfilled' ? domResult.value : null
  const domFrames: any[] = dom?.frames || []

  if (!nav || nav.length === 0) {
    const pageOrigin = dom?.pageOrigin || ''
    return {
      topUrl: dom?.pageUrl || '',
      frames: domFrames.map((d: any) => {
        const frameOrigin = d.resolvedUrl
          ? getOrigin(d.resolvedUrl)
          : ''
        const special = isSpecialScheme(d.resolvedUrl || d.src || '')
        return {
          frameId: d.index + 1,
          url: d.resolvedUrl || d.src,
          isCrossOrigin:
            !special &&
            !!frameOrigin &&
            !!pageOrigin &&
            frameOrigin !== pageOrigin,
          isSpecialScheme: special,
          framePath: d.framePath,
          children: [],
          domIndex: d.index,
          tagName: d.tagName,
          src: d.src,
          id: d.id,
          name: d.name,
          sandbox: d.sandbox,
          allow: d.allow,
          loading: d.loading,
          title: d.title,
          width: d.width,
          height: d.height,
          hasDomData: true,
        }
      }),
    }
  }

  const topFrame = nav.find((f) => f.parentFrameId === -1)
  const topOrigin = topFrame ? getOrigin(topFrame.url) : ''

  const nodeMap = new Map<number, any>()
  const usedDomIndices = new Set<number>()

  const childFrames = nav.filter((f) => f.parentFrameId !== -1)

  for (const f of childFrames) {
    const origin = getOrigin(f.url)
    const special = isSpecialScheme(f.url)
    const isCrossOrigin =
      !special && !!origin && !!topOrigin && origin !== topOrigin

    let domData: any = null
    let domIndex: number | null = null
    if (f.parentFrameId === 0) {
      const idx = domFrames.findIndex(
        (d: any, i: number) =>
          !usedDomIndices.has(i) &&
          normalizeUrl(d.resolvedUrl || d.src) === normalizeUrl(f.url)
      )
      if (idx >= 0) {
        usedDomIndices.add(idx)
        domData = domFrames[idx]
        domIndex = domData.index
      }
    }

    nodeMap.set(f.frameId, {
      frameId: f.frameId,
      url: f.url,
      isCrossOrigin,
      isSpecialScheme: special,
      framePath: domData?.framePath || '',
      children: [],
      domIndex,
      tagName: domData?.tagName || 'iframe',
      src: domData?.src || '',
      id: domData?.id || '',
      name: domData?.name || '',
      sandbox: domData?.sandbox ?? null,
      allow: domData?.allow ?? null,
      loading: domData?.loading ?? null,
      title: domData?.title || '',
      width: domData?.width || '',
      height: domData?.height || '',
      hasDomData: !!domData,
    })
  }

  for (const f of childFrames) {
    if (f.parentFrameId === 0) continue
    const node = nodeMap.get(f.frameId)
    const parent = nodeMap.get(f.parentFrameId)
    if (node && parent) parent.children.push(node)
  }

  const topChildren = childFrames
    .filter((f) => f.parentFrameId === 0)
    .map((f) => nodeMap.get(f.frameId))
    .filter(Boolean)

  assignFramePaths(topChildren)

  return {
    topUrl: topFrame?.url || '',
    frames: topChildren,
  }
}

function assignFramePaths(nodes: any[], parentPath?: string) {
  let idx = 0
  for (const node of nodes) {
    if (!node.framePath) {
      const prefix = parentPath || 'window'
      node.framePath = `${prefix}.frames[${idx}]`
    }
    if (node.children.length > 0) {
      assignFramePaths(node.children, node.framePath)
    }
    idx++
  }
}

async function handleFetchCsp(url: string) {
  if (isSpecialScheme(url)) return { csp: null, xfo: null }

  try {
    const r = await fetch(url, { method: 'HEAD', credentials: 'omit' })
    return {
      csp: r.headers.get('content-security-policy'),
      xfo: r.headers.get('x-frame-options'),
    }
  } catch {
    try {
      const r = await fetch(url, { credentials: 'omit' })
      return {
        csp: r.headers.get('content-security-policy'),
        xfo: r.headers.get('x-frame-options'),
      }
    } catch {
      return { csp: null, xfo: null }
    }
  }
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === 'UPDATE_BADGE') {
    const tabId = sender.tab?.id
    if (tabId) {
      const text = message.count > 0 ? String(message.count) : ''
      chrome.action.setBadgeText({ text, tabId })
      chrome.action.setBadgeBackgroundColor({ color: '#374151', tabId })
    }
    return
  }

  if (message.type === 'SCAN_FRAMES') {
    handleScanFrames(message.tabId)
      .then(sendResponse)
      .catch(() => sendResponse({ topUrl: '', frames: [] }))
    return true
  }

  if (
    message.type === 'HIGHLIGHT_FRAME' ||
    message.type === 'UNHIGHLIGHT_FRAME'
  ) {
    chrome.tabs.sendMessage(message.tabId, message, (response) => {
      sendResponse(response)
    })
    return true
  }

  if (message.type === 'FETCH_CSP') {
    handleFetchCsp(message.url)
      .then(sendResponse)
      .catch(() => sendResponse({ csp: null, xfo: null }))
    return true
  }

  if (message.type === 'OPEN_TAB') {
    chrome.tabs.create({ url: message.url })
    return
  }

  if (message.type === 'GET_ENABLED') {
    chrome.storage.local.get('enabled', (result) => {
      sendResponse({ enabled: result.enabled !== false })
    })
    return true
  }

  if (message.type === 'SET_ENABLED') {
    chrome.storage.local.set({ enabled: message.enabled }, () => {
      sendResponse({ success: true })
    })
    return true
  }
})
