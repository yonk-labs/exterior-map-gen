// node tools/pack_models.mjs : halves the geometry in public/models by storing it as whole numbers instead of floats.
// Run it after shrink_props.py. Files already packed are left alone. Every browser and three.js reads this
// (KHR_mesh_quantization) without a decoder. The models are 1 unit long, so a step is 1/32767 of a car.
// Source: https://github.com/KhronosGroup/glTF/tree/main/extensions/2.0/Khronos/KHR_mesh_quantization
import { readFileSync, readdirSync, writeFileSync } from 'node:fs'

const FLOAT = 5126, KINDS = { // component type, array, largest whole number, values kept per vertex (padded to 4 bytes)
  POSITION: [5122, Int16Array, 32767, 4], NORMAL: [5120, Int8Array, 127, 4], TEXCOORD_0: [5123, Uint16Array, 65535, 2],
}
let before = 0, after = 0
for (const dir of ['public/models/', 'public/models/low/']) for (const name of readdirSync(dir).filter(f => f.endsWith('.glb'))) {
  const file = readFileSync(dir + name), length = file.readUInt32LE(12), gltf = JSON.parse(file.subarray(20, 20 + length)), bin = file.subarray(28 + length)
  before += file.length
  if (gltf.extensionsUsed?.includes('KHR_mesh_quantization')) { after += file.length; continue }
  const chunks = [], views = []
  let at = 0
  const add = (bytes, more) => {
    chunks.push(bytes, Buffer.alloc(-bytes.length & 3))
    views.push({ buffer: 0, byteOffset: at, byteLength: bytes.length, ...more })
    at += bytes.length + (-bytes.length & 3)
    return views.length - 1
  }
  const slice = i => { const v = gltf.bufferViews[i]; return bin.subarray(v.byteOffset ?? 0, (v.byteOffset ?? 0) + v.byteLength) }
  const done = new Set()
  for (const { attributes, indices } of gltf.meshes.flatMap(m => m.primitives)) {
    for (const [kind, i] of Object.entries(attributes)) {
      const a = gltf.accessors[i], [type, Whole, top, keep] = KINDS[kind] ?? [], n = { VEC2: 2, VEC3: 3 }[a.type]
      if (done.has(i)) continue
      if (!type || a.componentType !== FLOAT || a.byteOffset || gltf.bufferViews[a.bufferView].byteStride) throw Error(`${name}: cannot pack ${kind}`)
      const from = slice(a.bufferView), to = new Whole(a.count * keep), min = Array(n).fill(Infinity), max = Array(n).fill(-Infinity)
      for (let v = 0; v < a.count; v++) for (let k = 0; k < n; k++) {
        const x = from.readFloatLE((v * n + k) * 4), whole = Math.round(x * top)
        if (x > 1.001 || x < (Whole === Uint16Array ? -0.001 : -1.001)) throw Error(`${name}: ${kind} ${x} does not fit`) // .001 is half a pixel of the texture
        to[v * keep + k] = Math.max(Whole === Uint16Array ? 0 : -top, Math.min(top, whole))
        min[k] = Math.min(min[k], to[v * keep + k]); max[k] = Math.max(max[k], to[v * keep + k])
      }
      Object.assign(a, { componentType: type, normalized: true, bufferView: add(Buffer.from(to.buffer), { target: 34962, byteStride: keep * Whole.BYTES_PER_ELEMENT }) })
      if (kind === 'POSITION') Object.assign(a, { min, max })
      done.add(i)
    }
    if (!done.has(indices)) { const a = gltf.accessors[indices]; a.bufferView = add(slice(a.bufferView), { target: 34963 }); done.add(indices) }
  }
  for (const image of gltf.images ?? []) image.bufferView = add(slice(image.bufferView))
  if (done.size !== gltf.accessors.length) throw Error(`${name}: an accessor was left behind`)
  const use = 'KHR_mesh_quantization'
  Object.assign(gltf, { bufferViews: views, buffers: [{ byteLength: at }], extensionsUsed: [...gltf.extensionsUsed ?? [], use], extensionsRequired: [...gltf.extensionsRequired ?? [], use] })
  const json = Buffer.from(JSON.stringify(gltf)), pad = Buffer.alloc(-json.length & 3, ' '), head = Buffer.alloc(20), mark = Buffer.alloc(8)
  const all = 28 + json.length + pad.length + at
  head.write('glTF'); [2, all, json.length + pad.length].forEach((v, i) => head.writeUInt32LE(v, 4 + i * 4)); head.write('JSON', 16)
  mark.writeUInt32LE(at); mark.write('BIN\0', 4)
  writeFileSync(dir + name, Buffer.concat([head, json, pad, mark, ...chunks]))
  after += all
}
console.log(`models: ${(before / 1e6).toFixed(2)} -> ${(after / 1e6).toFixed(2)} MB`)
