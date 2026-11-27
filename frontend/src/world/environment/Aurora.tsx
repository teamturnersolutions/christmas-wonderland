import { useFrame } from '@react-three/fiber'
import { useMemo } from 'react'
import * as THREE from 'three'

const vertex = /* glsl */ `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`
const fragment = /* glsl */ `
varying vec2 vUv; uniform float uTime; uniform float uOpacity; uniform float uSeed;
void main() {
  float wave = sin(vUv.x * 11.0 + uTime * 0.5 + uSeed) * 0.09 + sin(vUv.x * 29.0 - uTime * 0.8) * 0.035;
  float y = vUv.y + wave;
  float band = smoothstep(0.0, 0.3, y) * (1.0 - smoothstep(0.3, 1.0, y));
  vec3 col = mix(vec3(0.15, 1.0, 0.55), vec3(0.55, 0.3, 1.0), clamp(y * 1.2, 0.0, 1.0));
  float rays = 0.65 + 0.35 * sin(vUv.x * 70.0 + uTime * 1.7 + uSeed * 3.0);
  float edge = smoothstep(0.0, 0.12, vUv.x) * (1.0 - smoothstep(0.88, 1.0, vUv.x));
  gl_FragColor = vec4(col, band * rays * edge * uOpacity * 0.75);
}`

function Ribbon({ position, seed, opacity }: { position: [number, number, number]; seed: number; opacity: { value: number } }) {
  const uniforms = useMemo(() => ({ uTime: { value: 0 }, uOpacity: opacity, uSeed: { value: seed } }), [opacity, seed])
  useFrame((_, dt) => { uniforms.uTime.value += dt })
  return (
    <mesh position={position} rotation-y={Math.PI / 4}>
      <planeGeometry args={[80, 14]} />
      <shaderMaterial args={[{ uniforms, vertexShader: vertex, fragmentShader: fragment }]} transparent depthWrite={false}
        blending={THREE.AdditiveBlending} side={THREE.DoubleSide} />
    </mesh>
  )
}

/** Northern lights curtains over the far forest. Fades in/out with the config flag. */
export function Aurora({ enabled }: { enabled: boolean }) {
  const opacity = useMemo(() => ({ value: 0 }), [])
  useFrame((_, dt) => { opacity.value += ((enabled ? 1 : 0) - opacity.value) * Math.min(1, dt * 0.8) })
  return (
    <group>
      <Ribbon position={[-26, 15, -26]} seed={0} opacity={opacity} />
      <Ribbon position={[-31, 19, -22]} seed={2.3} opacity={opacity} />
    </group>
  )
}
