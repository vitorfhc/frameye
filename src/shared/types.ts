export interface FrameNode {
  frameId: number
  url: string
  isCrossOrigin: boolean
  isSpecialScheme: boolean
  framePath: string
  children: FrameNode[]
  domIndex: number | null
  tagName: string
  src: string
  id: string
  name: string
  sandbox: string | null
  allow: string | null
  loading: string | null
  title: string
  width: string
  height: string
  hasDomData: boolean
}

export interface ScanResult {
  topUrl: string
  frames: FrameNode[]
}
