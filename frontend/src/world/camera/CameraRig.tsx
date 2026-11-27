import { MapControls, OrthographicCamera } from '@react-three/drei'
import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import type { MapControls as MapControlsImpl } from 'three-stdlib'
import { WORLD_BOUNDS } from '../districts/registry'

/** Isometric offset from the look-at target. Rotation is disabled so this stays constant. */
const OFFSET = new THREE.Vector3(30, 30, 30)

export interface Focus { x: number; z: number; view: number; n: number }

const zoomFor = (view: number, size: { width: number; height: number }) => Math.min(size.width, size.height) / view

export function CameraRig({ focus }: { focus: Focus }) {
  const controls = useRef<MapControlsImpl>(null!)
  const camera = useThree((s) => s.camera) as THREE.OrthographicCamera
  const size = useThree((s) => s.size)
  const animating = useRef(true)
  const minDim = Math.min(size.width, size.height)

  useEffect(() => { animating.current = true }, [focus.n])

  useEffect(() => {
    const c = controls.current
    if (!c) return
    const stop = () => { animating.current = false }
    c.addEventListener('start', stop)
    c.listenToKeyEvents(window as unknown as HTMLElement)
    c.keyPanSpeed = 20
    return () => {
      c.removeEventListener('start', stop)
      c.stopListenToKeyEvents()
    }
  }, [])

  useFrame((_, dt) => {
    const c = controls.current
    if (!c) return
    if (animating.current) {
      const k = 1 - Math.exp(-dt * 4)
      const targetZoom = zoomFor(focus.view, size)
      c.target.x += (focus.x - c.target.x) * k
      c.target.z += (focus.z - c.target.z) * k
      camera.zoom += (targetZoom - camera.zoom) * k
      camera.updateProjectionMatrix()
      if (Math.hypot(focus.x - c.target.x, focus.z - c.target.z) < 0.02 && Math.abs(targetZoom - camera.zoom) < 0.05) animating.current = false
    }
    c.target.set(
      THREE.MathUtils.clamp(c.target.x, -WORLD_BOUNDS, WORLD_BOUNDS), 0,
      THREE.MathUtils.clamp(c.target.z, -WORLD_BOUNDS, WORLD_BOUNDS),
    )
    camera.position.copy(c.target).add(OFFSET)
  })

  return (
    <>
      <OrthographicCamera makeDefault position={OFFSET.toArray()} zoom={zoomFor(focus.view, size)} near={-200} far={400} />
      <MapControls
        ref={controls}
        makeDefault
        enableRotate={false}
        enableDamping
        dampingFactor={0.12}
        minZoom={minDim / 75}
        maxZoom={minDim / 6}
        zoomToCursor
      />
    </>
  )
}
