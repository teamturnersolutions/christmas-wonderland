/** Shared geometries, materials and procedural textures. Everything is cached so meshes share GPU resources. */
import * as THREE from 'three'

const mats = new Map<string, THREE.Material>()
function memo<T extends THREE.Material>(key: string, make: () => T): T {
  let m = mats.get(key) as T | undefined
  if (!m) {
    m = make()
    mats.set(key, m)
  }
  return m
}

export const lambert = (color: string) => memo(`l:${color}`, () => new THREE.MeshLambertMaterial({ color, name: `Paint ${color}` }))
export const basic = (color: string) => memo(`b:${color}`, () => new THREE.MeshBasicMaterial({ color, name: `Light ${color}` }))
export const mapped = (key: string, map: THREE.Texture) => memo(`m:${key}`, () => new THREE.MeshLambertMaterial({ map, name: `Texture ${key}` }))
export const ice = memo('ice', () => new THREE.MeshStandardMaterial({ color: '#bfe3f5', roughness: 0.12, metalness: 0.15, name: 'Ice' }))

export const GEO = {
  box: new THREE.BoxGeometry(1, 1, 1),
  sphere: new THREE.SphereGeometry(1, 16, 12),
  sphereLo: new THREE.SphereGeometry(1, 8, 6),
  cyl: new THREE.CylinderGeometry(1, 1, 1, 16),
  cylLo: new THREE.CylinderGeometry(1, 1, 1, 8),
  cone: new THREE.ConeGeometry(1, 1, 16),
  coneLo: new THREE.ConeGeometry(1, 1, 8),
  torus: new THREE.TorusGeometry(1, 0.25, 8, 24),
  thinTorus: new THREE.TorusGeometry(1, 0.03, 6, 48),
  plane: new THREE.PlaneGeometry(1, 1),
  circle: new THREE.CircleGeometry(1, 48),
  ring: new THREE.RingGeometry(0.86, 1, 48),
  tunic: new THREE.CylinderGeometry(0.15, 0.25, 0.42, 12),
}

const geos = new Map<string, THREE.BufferGeometry>()
/** Triangular roof prism: width w (x), height h, depth d (z); base at y = 0. */
export function prism(w: number, h: number, d: number) {
  const key = `prism:${w}:${h}:${d}`
  let g = geos.get(key)
  if (!g) {
    const s = new THREE.Shape()
    s.moveTo(-w / 2, 0)
    s.lineTo(w / 2, 0)
    s.lineTo(0, h)
    s.closePath()
    g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false })
    g.translate(0, 0, -d / 2)
    geos.set(key, g)
  }
  return g
}

export function starGeometry() {
  let g = geos.get('star')
  if (!g) {
    const s = new THREE.Shape()
    for (let i = 0; i < 10; i++) {
      const r = i % 2 ? 0.26 : 0.6
      const a = (i / 10) * Math.PI * 2 + Math.PI / 2
      if (i === 0) s.moveTo(Math.cos(a) * r, Math.sin(a) * r)
      else s.lineTo(Math.cos(a) * r, Math.sin(a) * r)
    }
    s.closePath()
    g = new THREE.ExtrudeGeometry(s, { depth: 0.14, bevelEnabled: true, bevelSize: 0.04, bevelThickness: 0.04, bevelSegments: 1 })
    g.center()
    geos.set('star', g)
  }
  return g
}

export function candyCaneGeometry() {
  let g = geos.get('cane')
  if (!g) {
    const pts = [new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 1.6, 0)]
    for (let i = 0; i <= 8; i++) {
      const a = (i / 8) * Math.PI
      pts.push(new THREE.Vector3(0.32 - Math.cos(a) * 0.32, 1.6 + Math.sin(a) * 0.32, 0))
    }
    pts.push(new THREE.Vector3(0.64, 1.4, 0))
    g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 48, 0.09, 8, false)
    geos.set('cane', g)
  }
  return g
}

// ---------- Procedural canvas textures (no external assets) ----------
const texs = new Map<string, THREE.CanvasTexture>()
function canvasTexture(key: string, w: number, h: number, draw: (ctx: CanvasRenderingContext2D) => void) {
  let t = texs.get(key)
  if (!t) {
    const c = document.createElement('canvas')
    c.width = w
    c.height = h
    draw(c.getContext('2d')!)
    t = new THREE.CanvasTexture(c)
    t.colorSpace = THREE.SRGBColorSpace
    t.anisotropy = 4
    texs.set(key, t)
  }
  return t
}

export const glowTexture = () =>
  canvasTexture('glow', 128, 128, (ctx) => {
    const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64)
    g.addColorStop(0, 'rgba(255,255,255,1)')
    g.addColorStop(0.2, 'rgba(255,255,255,0.6)')
    g.addColorStop(0.5, 'rgba(255,255,255,0.15)')
    g.addColorStop(1, 'rgba(255,255,255,0)')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, 128, 128)
  })

/** Stripes varying along x (vertical bands), y (horizontal bands) or diagonally. */
export function stripes(a: string, b: string, count: number, dir: 'x' | 'y' | 'diag', repeat: [number, number] = [1, 1]) {
  const t = canvasTexture(`stripes:${a}:${b}:${count}:${dir}:${repeat}`, 128, 128, (ctx) => {
    ctx.fillStyle = a
    ctx.fillRect(0, 0, 128, 128)
    ctx.fillStyle = b
    const w = 128 / count
    for (let i = 0; i < count; i += 2) {
      if (dir === 'x') ctx.fillRect(i * w, 0, w, 128)
      else if (dir === 'y') ctx.fillRect(0, i * w, 128, w)
      else {
        ctx.beginPath()
        for (const off of [-128, 0, 128]) {
          ctx.moveTo(i * w + off, 0); ctx.lineTo(i * w + w + off, 0); ctx.lineTo(i * w + w + 128 + off, 128); ctx.lineTo(i * w + 128 + off, 128)
        }
        ctx.fill()
      }
    }
  })
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.repeat.set(...repeat)
  return t
}

export const signTexture = (text: string, bg = '#7a1e1e', fg = '#f8dc8c') =>
  canvasTexture(`sign:${text}:${bg}:${fg}`, 512, 128, (ctx) => {
    ctx.fillStyle = bg
    ctx.fillRect(0, 0, 512, 128)
    ctx.strokeStyle = fg
    ctx.lineWidth = 6
    ctx.strokeRect(10, 10, 492, 108)
    ctx.fillStyle = fg
    ctx.font = 'bold 60px Georgia, "Times New Roman", serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(text, 256, 68, 460)
  })

// ---------- Lights that respond to atmosphere (time of day, Christmas light intensity) ----------
type TwinkleKind = 'bulb' | 'glow' | 'lamp'
interface Twinkle { mat: THREE.MeshBasicMaterial | THREE.SpriteMaterial; base: THREE.Color; phase: number; kind: TwinkleKind; strength: number }
const twinkles: Twinkle[] = []

export const BULB_COLORS = ['#ff3b4e', '#ffd36b', '#5dff8a', '#6bc8ff', '#fff3d6'] as const

export const bulbMaterial = (color: string, phase = 0) =>
  memo(`bulb:${color}:${phase}`, () => {
    const m = new THREE.MeshBasicMaterial({ color, name: `Bulb ${color}` })
    m.userData.base = color
    twinkles.push({ mat: m, base: new THREE.Color(color), phase, kind: 'bulb', strength: 1 })
    return m
  })

export const glowMaterial = (color: string, kind: 'glow' | 'lamp' = 'glow', phase = 0, strength = 1) =>
  memo(`glow:${color}:${kind}:${phase}:${strength}`, () => {
    const m = new THREE.SpriteMaterial({ map: glowTexture(), color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })
    m.userData = { glow: color, kind, strength }
    twinkles.push({ mat: m, base: new THREE.Color(color), phase, kind, strength })
    return m
  })

export const windowMaterial = new THREE.MeshLambertMaterial({ color: '#4a3418', emissive: '#ffbf5e', emissiveIntensity: 1, name: 'Window' })
export const lanternMaterial = memo('lantern', () => new THREE.MeshBasicMaterial({ color: '#ffd88a', name: 'Lantern' }))

export function updateLights(t: number, night: number, xmas: number) {
  windowMaterial.emissiveIntensity = 0.25 + night * 0.95
  for (const tw of twinkles) {
    const s = tw.kind === 'lamp' ? 1 : 0.75 + 0.25 * Math.sin(t * 2.2 + tw.phase * 2.7)
    if (tw.kind === 'bulb') {
      ;(tw.mat as THREE.MeshBasicMaterial).color.copy(tw.base).multiplyScalar(Math.min(1, (0.4 + 0.6 * night) * xmas * s))
    } else {
      const level = tw.kind === 'lamp' ? 0.1 + 0.9 * night : (0.15 + 0.85 * night) * xmas
      tw.mat.opacity = Math.min(1, level * s * tw.strength)
    }
  }
}
