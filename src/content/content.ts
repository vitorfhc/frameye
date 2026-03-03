const HIGHLIGHT_CLASS = 'frameye-highlight'
const HIGHLIGHT_STYLE_ID = 'frameye-styles'

function injectStyles() {
  if (document.getElementById(HIGHLIGHT_STYLE_ID)) return
  const style = document.createElement('style')
  style.id = HIGHLIGHT_STYLE_ID
  style.textContent = `
    .${HIGHLIGHT_CLASS} {
      outline: 3px solid #ef4444 !important;
      outline-offset: -3px !important;
    }
  `
  document.head.appendChild(style)
}

function getFrameElements(): Element[] {
  return Array.from(document.querySelectorAll('iframe, frame, embed, object'))
}

function scanFrames() {
  const elements = getFrameElements()
  const iframeFrameElements = Array.from(
    document.querySelectorAll('iframe, frame')
  )

  return elements.map((el, allIndex) => {
    const tagName = el.tagName.toLowerCase()
    const isWindowFrame = tagName === 'iframe' || tagName === 'frame'

    let framePath: string
    if (isWindowFrame) {
      const frameIndex = iframeFrameElements.indexOf(el)
      framePath = `window.frames[${frameIndex}]`
    } else {
      const sameTagElements = Array.from(document.querySelectorAll(tagName))
      const tagIndex = sameTagElements.indexOf(el)
      framePath = `document.querySelectorAll('${tagName}')[${tagIndex}]`
    }

    const rawSrc = el.getAttribute('src') || ''
    let resolvedUrl = ''
    if (isWindowFrame && (el as HTMLIFrameElement).src) {
      resolvedUrl = (el as HTMLIFrameElement).src
    } else if (rawSrc) {
      try {
        resolvedUrl = new URL(rawSrc, location.href).href
      } catch {
        resolvedUrl = rawSrc
      }
    }

    return {
      index: allIndex,
      tagName,
      src: rawSrc,
      resolvedUrl,
      name: el.getAttribute('name') || '',
      id: el.getAttribute('id') || '',
      width: el.getAttribute('width') || '',
      height: el.getAttribute('height') || '',
      sandbox: el.getAttribute('sandbox'),
      allow: el.getAttribute('allow'),
      loading: el.getAttribute('loading'),
      title: el.getAttribute('title') || '',
      framePath,
    }
  })
}

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  switch (message.type) {
    case 'SCAN_FRAMES': {
      injectStyles()
      sendResponse({
        frames: scanFrames(),
        pageUrl: location.href,
        pageOrigin: location.origin,
      })
      break
    }
    case 'HIGHLIGHT_FRAME': {
      const elements = getFrameElements()
      const el = elements[message.index] as HTMLElement | undefined
      if (el) el.classList.add(HIGHLIGHT_CLASS)
      sendResponse({ success: true })
      break
    }
    case 'UNHIGHLIGHT_FRAME': {
      const elements = getFrameElements()
      const el = elements[message.index] as HTMLElement | undefined
      if (el) el.classList.remove(HIGHLIGHT_CLASS)
      sendResponse({ success: true })
      break
    }
  }
  return true
})

function updateBadge() {
  const count = getFrameElements().length
  chrome.runtime.sendMessage({ type: 'UPDATE_BADGE', count }).catch(() => {})
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', updateBadge)
} else {
  updateBadge()
}

const observer = new MutationObserver(updateBadge)
observer.observe(document.documentElement, { childList: true, subtree: true })
