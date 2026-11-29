import { useGLTF } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { Component, Suspense, useMemo, type ReactNode } from 'react'
import * as THREE from 'three'
import { bulbMaterial, lanternMaterial, windowMaterial } from '../materials'
import { Glow, Smoke } from '../districts/props'

interface Marker { position: [number, number, number]; color?: string; size?: number; kind?: 'glow' | 'lamp' }

/** Strip Blender's ".001" style suffixes. */
const base = (name: string) => name.replace(/\.\d{3}$/, '')

/**
 * Turns an imported glTF scene into a Wonderland-ready object:
 * named materials are swapped for the app's live materials (window glow, twinkling bulbs),
 * marker empties become glows/smoke, and Spin/Swing nodes are animated.
 */
function adapt(source: THREE.Object3D) {
  const root = source.clone(true)
  root.updateMatrixWorld(true)
  const glows: Marker[] = []
  const smoke: Marker[] = []
  const spinY: THREE.Object3D[] = [], spinZ: THREE.Object3D[] = [], swing: THREE.Object3D[] = []
  const inv = new THREE.Matrix4().copy(root.matrixWorld).invert()
  const local = (o: THREE.Object3D): [number, number, number] => {
    const v = new THREE.Vector3().setFromMatrixPosition(o.matrixWorld).applyMatrix4(inv)
    return [v.x, v.y, v.z]
  }
  root.traverse((o) => {
    const n = base(o.name)
    let m: RegExpMatchArray | null
    if ((m = n.match(/^Glow_([0-9a-f]{6})_([\d.]+)_(glow|lamp)/i))) glows.push({ position: local(o), color: `#${m[1]}`, size: +m[2], kind: m[3] as 'glow' | 'lamp' })
    else if (n.startsWith('Smoke')) smoke.push({ position: local(o) })
    if (n.startsWith('Spin_Y')) spinY.push(o)
    else if (n.startsWith('Spin_Z')) spinZ.push(o)
    else if (n.startsWith('Swing')) swing.push(o)
    if (o instanceof THREE.Mesh) {
      o.castShadow = true
      o.receiveShadow = true
      const mat = o.material as THREE.MeshStandardMaterial
      const mn = base(mat.name ?? '')
      if (mn.startsWith('Window')) o.material = windowMaterial
      else if (mn.startsWith('Lantern')) o.material = lanternMaterial
      else if ((m = mn.match(/^Bulb #?([0-9a-f]{6})/i))) o.material = bulbMaterial(`#${m[1]}`)
    }
  })
  return { root, glows, smoke, spinY, spinZ, swing }
}

function LoadedModel({ url }: { url: string }) {
  // `false` = no Draco decoder (it would otherwise be fetched from a CDN; this app is local-first).
  const gltf = useGLTF(url, false)
  const model = useMemo(() => adapt(gltf.scene), [gltf.scene])
  useFrame((s, dt) => {
    model.spinY.forEach((o) => { o.rotation.y += dt * 0.6 })
    model.spinZ.forEach((o) => { o.rotation.z -= dt * 1.2 })
    model.swing.forEach((o) => { o.rotation.z = Math.sin(s.clock.elapsedTime * 3) * 0.25 })
  })
  return (
    <>
      <primitive object={model.root} />
      {model.glows.map((g, i) => <Glow key={`g${i}`} position={g.position} color={g.color} size={g.size} kind={g.kind} />)}
      {model.smoke.map((g, i) => <Smoke key={`s${i}`} position={g.position} />)}
    </>
  )
}

class Fallback extends Component<{ fallback: ReactNode; url: string; children: ReactNode }, { failed: string | null }> {
  state = { failed: null as string | null }
  static getDerivedStateFromError() { return { failed: 'x' } }
  componentDidCatch(e: unknown) { console.warn(`[models] ${this.props.url} failed to load; using built-in version.`, e) }
  componentDidUpdate(prev: { url: string }) { if (prev.url !== this.props.url && this.state.failed) this.setState({ failed: null }) }
  render() { return this.state.failed ? this.props.fallback : this.props.children }
}

/** Shows the Blender model at `url` if there is one; otherwise (or while loading / on error) the procedural fallback. */
export function ModelSlot({ url, fallback }: { url: string | null; fallback: ReactNode }) {
  if (!url) return <>{fallback}</>
  return (
    <Fallback key={url} url={url} fallback={fallback}>
      <Suspense fallback={fallback}>
        <LoadedModel url={url} />
      </Suspense>
    </Fallback>
  )
}
