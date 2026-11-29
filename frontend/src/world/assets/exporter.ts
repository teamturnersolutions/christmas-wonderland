/**
 * Exports parts of the live procedural world as GLB files, as editable starting points for Blender.
 *
 * Conventions written into the files (and understood by the loader in ./ModelSlot.tsx):
 *  - Materials keep their names: "Window", "Lantern", "Bulb #rrggbb", "Paint #rrggbb", "Ice", "Texture …".
 *  - Glow sprites become empties named "Glow_<rrggbb>_<size>_<glow|lamp>".
 *  - Chimney smoke becomes an empty named "Smoke".
 *  - Animated nodes are named "Spin_Y_*", "Spin_Z_*", "Swing_*".
 *  - Instanced meshes (forest, bulbs) are expanded into ordinary objects that share one mesh.
 */
import * as THREE from 'three'
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js'
import { DISTRICTS, districtRotation, entrancePoint } from '../districts/registry'

const toStd = new Map<string, THREE.Material>()

function standardFor(src: THREE.Material): THREE.Material {
  const hit = toStd.get(src.uuid)
  if (hit) return hit
  let out: THREE.Material
  if (src instanceof THREE.MeshStandardMaterial) {
    out = src
  } else {
    const s = src as THREE.MeshLambertMaterial & THREE.MeshBasicMaterial
    const m = new THREE.MeshStandardMaterial({ name: src.name || 'Material', roughness: 0.85, metalness: 0, transparent: s.transparent, opacity: s.opacity })
    if (s.map) m.map = s.map
    if (src instanceof THREE.MeshBasicMaterial) {
      // Unlit lights/bulbs: export as emissive so they glow in Blender too.
      const base = new THREE.Color(src.userData.base ?? src.color)
      m.color.copy(base)
      m.emissive.copy(base)
      m.emissiveIntensity = 1
    } else {
      m.color.copy(s.color)
      if (s.emissive) { m.emissive.copy(s.emissive); m.emissiveIntensity = s.emissiveIntensity ?? 1 }
    }
    out = m
  }
  toStd.set(src.uuid, out)
  return out
}

const hex = (c: THREE.Color) => c.getHexString()

/** Deep-clone and convert an object into an exporter-friendly hierarchy. */
function prepare(src: THREE.Object3D, opts: { resetRoot: boolean; resetPose?: boolean }): THREE.Object3D {
  const root = src.clone(true)
  if (opts.resetRoot) {
    root.position.set(0, 0, 0)
    root.rotation.set(0, 0, 0)
  }
  root.visible = true
  const remove: THREE.Object3D[] = []
  const add: [THREE.Object3D, THREE.Object3D][] = []
  root.traverse((o) => {
    if (o.userData.noExport) { remove.push(o); return }
    if (o.userData.exportAsEmpty) { o.children.slice().forEach((c) => o.remove(c)); return }
    if (opts.resetPose && /^(LegL|LegR|ArmL|ArmR|Head|Body)$/.test(o.name)) o.rotation.x = o.rotation.y = 0
    if (o instanceof THREE.Sprite) {
      const ud = (o.material as THREE.SpriteMaterial).userData
      const e = new THREE.Object3D()
      e.name = `Glow_${new THREE.Color(ud.glow ?? '#ffffff').getHexString()}_${o.scale.x.toFixed(1)}_${ud.kind ?? 'glow'}`
      e.position.copy(o.position)
      add.push([o.parent!, e])
      remove.push(o)
      return
    }
    if (o instanceof THREE.InstancedMesh) {
      const m = new THREE.Matrix4()
      const mat = standardFor(o.material as THREE.Material)
      for (let i = 0; i < o.count; i++) {
        o.getMatrixAt(i, m)
        const mesh = new THREE.Mesh(o.geometry, mat)
        mesh.name = `${mat.name.replace(/[^\w]+/g, '_')}_${i}`
        m.decompose(mesh.position, mesh.quaternion, mesh.scale)
        add.push([o.parent!, mesh])
      }
      remove.push(o)
      return
    }
    if (o instanceof THREE.Mesh) {
      o.material = Array.isArray(o.material) ? o.material.map(standardFor) : standardFor(o.material)
      if (!o.name) o.name = (o.material as THREE.Material).name.replace(/^(Paint|Light) /, '').replace(/[^\w]+/g, '_') || 'Mesh'
    }
  })
  remove.forEach((o) => o.parent?.remove(o))
  add.forEach(([parent, child]) => parent.add(child))
  return root
}

async function toGlb(obj: THREE.Object3D): Promise<ArrayBuffer> {
  const result = await new GLTFExporter().parseAsync(obj, { binary: true, onlyVisible: true })
  return result as ArrayBuffer
}

function b64(buf: ArrayBuffer): string {
  const bytes = new Uint8Array(buf)
  let s = ''
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
  return btoa(s)
}

export interface ExportResult { files: Record<string, string>; errors: string[] }

/** Collect districts, ground and one elf of each kind from the scene and export them. */
export async function exportWorld(scene: THREE.Scene): Promise<ExportResult> {
  const files: Record<string, string> = {}
  const errors: string[] = []
  const run = async (path: string, obj: THREE.Object3D | undefined, opts: { resetRoot: boolean; resetPose?: boolean }) => {
    if (!obj) { errors.push(`not found: ${path}`); return }
    try {
      const wrapper = new THREE.Group()
      wrapper.name = path.split('/').pop()!.replace('.glb', '')
      wrapper.add(prepare(obj, opts))
      files[path] = b64(await toGlb(wrapper))
    } catch (e) {
      errors.push(`${path}: ${(e as Error).message}`)
    }
  }

  for (const d of DISTRICTS) {
    // The named group sits in the district's local frame (+Z faces the entrance); keep its visual "turn".
    await run(`districts/${d.id}.glb`, scene.getObjectByName(`district:${d.id}`), { resetRoot: false })
  }
  await run('environment/ground.glb', scene.getObjectByName('ground'), { resetRoot: false })

  const seen = new Set<string>()
  scene.traverse((o) => {
    if (o.name.startsWith('character:') && !seen.has(o.name)) seen.add(o.name)
  })
  for (const name of seen) {
    const obj = scene.getObjectByName(name)
    await run(`characters/${name.slice('character:'.length)}.glb`, obj, { resetRoot: true, resetPose: true })
  }

  const layout = {
    note: 'District placement in the app. Blender: X = x, Y = -z (glTF/three.js is Y-up, Blender is Z-up).',
    districts: DISTRICTS.map((d) => ({
      id: d.id, name: d.name, position: d.position, rotationY: districtRotation(d), turn: d.turn ?? 0, entrance: entrancePoint(d),
    })),
  }
  files['layout.json'] = btoa(unescape(encodeURIComponent(JSON.stringify(layout, null, 2))))
  return { files, errors }
}

export const hexOf = hex
