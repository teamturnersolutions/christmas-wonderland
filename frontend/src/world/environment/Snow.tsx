import { useFrame, useThree } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import type { AtmosphereParams } from '../types'

const vertex = /* glsl */ `
uniform float uFall; uniform float uWind; uniform float uTime; uniform float uSize; uniform float uScale; uniform vec3 uCenter;
attribute float aRand;
varying float vAlpha;
const float BOX = 64.0;
const float H = 26.0;
void main() {
  float sp = 0.6 + aRand * 0.8;
  vec3 b = position * vec3(BOX, H, BOX);
  float x = b.x + uWind * sp + sin(uTime * 0.8 + aRand * 40.0) * 0.35;
  float z = b.z + sin(uTime * 0.6 + aRand * 20.0) * 0.35;
  float y = mod(b.y - uFall * sp, H);
  x = uCenter.x + mod(x - uCenter.x, BOX) - BOX * 0.5;
  z = uCenter.z + mod(z - uCenter.z, BOX) - BOX * 0.5;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(x, y, z, 1.0);
  gl_PointSize = uSize * uScale * (0.6 + aRand * 0.7);
  vAlpha = 0.55 + aRand * 0.45;
}`

const fragment = /* glsl */ `
varying float vAlpha;
void main() {
  float d = length(gl_PointCoord - 0.5);
  if (d > 0.5) discard;
  gl_FragColor = vec4(1.0, 1.0, 1.0, smoothstep(0.5, 0.1, d) * vAlpha);
}`

/** GPU snowfall: positions animate entirely in the vertex shader; flakes stay put in world space while panning. */
export function Snow({ count, atmo }: { count: number; atmo: AtmosphereParams }) {
  const controls = useThree((s) => s.controls) as unknown as { target: THREE.Vector3 } | null
  const material = useRef<THREE.ShaderMaterial>(null!)
  const geometry = useMemo(() => {
    const g = new THREE.BufferGeometry()
    const pos = new Float32Array(count * 3)
    const rnd = new Float32Array(count)
    for (let i = 0; i < count; i++) {
      pos[i * 3] = Math.random(); pos[i * 3 + 1] = Math.random(); pos[i * 3 + 2] = Math.random()
      rnd[i] = Math.random()
    }
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    g.setAttribute('aRand', new THREE.BufferAttribute(rnd, 1))
    return g
  }, [count])
  const uniforms = useMemo(() => ({
    uFall: { value: 0 }, uWind: { value: 0 }, uTime: { value: 0 }, uSize: { value: 3 }, uScale: { value: 1 }, uCenter: { value: new THREE.Vector3() },
  }), [])
  const level = useRef(atmo.snowfall_intensity)

  useFrame((state, dt) => {
    const u = uniforms
    level.current += (atmo.snowfall_intensity - level.current) * Math.min(1, dt)
    u.uTime.value += dt
    u.uFall.value += dt * (1.2 + level.current * 1.6)
    u.uWind.value += dt * atmo.wind_intensity * 6
    u.uSize.value = 3.2 * atmo.snow_particle_size
    u.uScale.value = ((state.camera as THREE.OrthographicCamera).zoom / 28) * state.gl.getPixelRatio()
    if (controls) u.uCenter.value.copy(controls.target)
    geometry.setDrawRange(0, Math.floor(count * Math.min(1, level.current)))
  })

  return (
    <points geometry={geometry} frustumCulled={false} renderOrder={10}>
      <shaderMaterial ref={material} args={[{ uniforms, vertexShader: vertex, fragmentShader: fragment }]} transparent depthWrite={false} />
    </points>
  )
}
