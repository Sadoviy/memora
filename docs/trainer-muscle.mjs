import * as T from './assets/anatomy/three.mjs'
import { AnatomyMeshes } from './assets/anatomy/geometry.mjs'

// Параметры кадра из trainer-art/views.cjs с учётом исправлений ракурсов.
// Мышцы, кости, азимут, наклон, крен, ширина поля, смещение по X и Y.
const shoulder = [58,113,178]
const upperArm = [58,113,178,173,214]
const elbow = [113,173,214]
const forearm = [113,173,214,56,65,69,73,77,81,91,97,103,109,122,131,135,139,143,151,155,159,163,167,171,176,180,198,206,208,210]
const lumbar = [111,175,60,87,221,222,223,224,225,229,284,285,286,287,288,292]
const pelvis = [111,175,60,87]
const thigh = [111,175,60,87,149,204,89]
const lowerLeg = [87,149,204,89,54,61,63,67,71,75,79,93,99,105,118,120,127,129,133,137,141,145,153,157,161,165,169,182,186,194,200]
const views = {
  m1: [[1016,1040,1347], shoulder, -2, 5, -12, 1.43, 0, -0.045],
  m2: [[1415], shoulder, 152, 42, -8, 1.43, 0.04, -0.045],
  m3: [[1163], shoulder, 163, 10, -10, 1.56, 0, -0.03],
  m4: [[1425], shoulder, 153, 12, -4, 1.7, 0.02, -0.04],
  m5: [[1423], shoulder, 161, -8, 3, 1.72, 0, 0.05],
  m6: [[1395], shoulder, -11, 3, -12, 1.5],
  m7: [[1203,1363], upperArm, 18, 15, -9, 1.58, -0.06, 0.02],
  m8: [[1044], upperArm, -24, 10, -10, 1.65, -0.02, 0.04],
  m9: [[1032], elbow, 25, 9, -14, 1.5],
  m10: [[1183,1207,1227], upperArm, 155, 15, 12, 1.64, 0.045, 0.02],
  m11: [[1024], forearm, 173, 8, 7, 1.68, 0.04, 0.01],
  m12: [[1050,1399], forearm, 7, 7, -4, 1.7],
  m13: [[1105], forearm, 12, 12, -9, 1.54, 0.035, -0.04],
  m14: [[1139,1317], forearm, 7, 14, -18, 1.74, 0.01, -0.095],
  m15: [[1137,1448], forearm, -20, 14, -11, 1.6, 0.035, -0.065],
  m16: [[1277], forearm, -8, 20, -7, 1.75, 0.04, -0.075],
  m17: [[1115], forearm, 12, 18, -18, 1.7, 0.02, -0.09],
  m18: [[1119], forearm, 38, 11, 23, 1.71, 0.02, -0.055],
  m19: [[1301], forearm, 2, 16, -14, 2.1],
  m20: [[1034], forearm, 44, 11, 30, 1.57, 0.01, -0.08],
  m21: [[1071], forearm, 129, 12, 16, 1.68, 0.01, -0.055],
  m22: [[1069], forearm, 142, 14, 12, 1.62, 0.01, -0.06],
  m23: [[1079], forearm, 164, 12, 13, 1.57, 0.01, -0.09],
  m24: [[1073], forearm, 199, 7, 15, 1.62, 0.05, -0.08],
  m25: [[1135,1446], forearm, 206, 11, -18, 1.54, 0.01, -0.065],
  m26: [[1413], forearm, 124, 7, 17, 1.62, 0.01, 0.03],
  m27: [[1014], forearm, 144, 9, 17, 1.67, 0.01, -0.05],
  m28: [[1087], forearm, 161, 10, 20, 1.86, 0.03, -0.065],
  m29: [[1089], forearm, 154, 7, 13, 1.7, 0.02, -0.055],
  m30: [[1085], forearm, 171, 16, 10, 1.98, 0.02, -0.065],
  m31: [[1303,1143], lumbar, -12, 9, 7, 1.44, 0.02, 0.005],
  m33: [[1127], pelvis, 144, 5, -11, 1.42, 0.02, 0.025],
  m34: [[1421], pelvis, 68, 6, 9, 1.7, -0.02, -0.03],
  m35: [[1129], pelvis, 104, 10, -7, 1.63],
  m36: [[1131], pelvis, 94, 5, -9, 1.8],
  m37: [[1285], pelvis, 162, 9, 16, 1.97],
  m38: [[1259], pelvis, -56, 31, 8, 2.38],
  m39: [[1153,1403], pelvis, 165, -6, -12, 2.02, 0.04, 0.05],
  m40: [[1311], pelvis, 172, -4, -9, 2.14],
  m41: [[1257], pelvis, 4, -21, -9, 1.93],
  m42: [[1339], thigh, -11, 14, 16, 1.4, 0.02, 0.03],
  m43: [[1323,1450,1452,1454], thigh, 27, 17, 28, 1.29],
  m44: [[1205,1365], thigh, 160, 20, -28, 1.58, 0.01, 0.03],
  m45: [[1355], thigh, 190, 19, -28, 1.64, 0.02, 0.01],
  m46: [[1349], thigh, 201, 14, -30, 1.66, 0.025, 0.02],
  m47: [[1281,1018,1020,1022,1133], thigh, -41, 15, -18, 1.35],
  m48: [[1181,1225,1367], lowerLeg, 163, 9, -22, 1.52, 0, -0.06],
  m49: [[1289], lowerLeg, 169, 6, -18, 1.87, 0, -0.045],
  m50: [[1293], lowerLeg, 192, 13, -21, 1.85],
  m51: [[1113], lowerLeg, 207, 14, -22, 1.53, 0, -0.08],
  m52: [[1433], lowerLeg, 188, 12, -24, 1.47, 0, -0.055],
  m53: [[1117], lowerLeg, 154, 12, -29, 1.61, 0, -0.075],
  m54: [[1101], lowerLeg, 109, 15, -26, 1.56, 0, -0.085],
  m55: [[1099], lowerLeg, 101, 12, -27, 1.62, 0.02, -0.08],
}
const colors = {muscle:0xff4a42, tendon:0xffd2bd, bone:0xe8dfd3, cartilage:0x94bfcd}
const cache = new Map()

// Смена карточки прерывает загрузку. Отменённый запрос нельзя переиспользовать.
async function cached(key, signal, load) {
  signal.throwIfAborted()
  let entry = cache.get(key)
  if (!entry || entry.signal?.aborted) {
    entry = {signal}
    entry.value = load().then(value => {
      delete entry.signal
      return value
    }, error => {
      if (cache.get(key) === entry) cache.delete(key)
      throw error
    })
    cache.set(key, entry)
  }
  const value = await entry.value
  signal.throwIfAborted()
  return value
}

async function catalog(signal) {
  const response = await fetch(new URL('./assets/anatomy/catalog.json', import.meta.url), {signal})
  if (!response.ok) throw Error('Не удалось загрузить каталог анатомического атласа')
  const {parts, terms} = await response.json()
  const wanted = new Set(Object.values(views).flatMap(([muscles, bones]) => [...muscles, ...bones]))
  const result = []
  parts.forEach(({layer, key, parent}, i) => {
    const id = i + 1
    if (!wanted.has(id) && !(layer === 'tendon' && wanted.has(parent))) return
    const name = terms[key.replace(/\.[lr]$/, '')]?.ru
    if (!name || !(layer in colors)) throw Error('Неизвестная структура атласа ' + id)
    result.push({id, layer, name, parent})
  })
  return result
}

// В атласе вершины каждой структуры идут подряд. Копируем только её диапазон,
// чтобы кэш не удерживал исходные буферы полноразмерных слоёв.
function extract(geometry, id) {
  const {first, ranges} = geometry.userData
  const i = id - first
  if (i < 0 || i + 1 >= ranges.length || ranges[i] >= ranges[i+1]) throw Error('В атласе нет геометрии ' + id)
  const indices = geometry.index.array.subarray(ranges[i], ranges[i+1])
  let start = Infinity, end = 0
  for (const index of indices) {
    if (index < start) start = index
    if (index > end) end = index
  }
  const coords = geometry.attributes.position.data.array.slice(start * 4, (end + 1) * 4)
  const shade = geometry.attributes.shade.array.slice(start * 4, (end + 1) * 4)
  const IndexArray = end - start < 65535 ? Uint16Array : Uint32Array
  return {coords, shade, indices:IndexArray.from(indices, v => v - start)}
}

async function layerData(layer, parts, signal) {
  const subset = parts.filter(p => p.layer === layer)
  const atlas = new AnatomyMeshes(new T.Scene(), subset, signal)
  try {
    await atlas.load([layer], false)
    signal.throwIfAborted()
    const source = atlas.objects.get(layer).detail
    return new Map(subset.map(p => [p.id, extract(source, p.id)]))
  } finally {
    atlas.dispose()
  }
}

function makeMesh(part, {coords, shade, indices}, view) {
  const count = coords.length / 4
  const positions = new T.BufferAttribute(new Float32Array(count * 3), 3)
  const normals = new T.BufferAttribute(new Int8Array(count * 3), 3, true)
  const rgb = new T.BufferAttribute(new Uint8Array(count * 3), 3, true)
  const color = new T.Color(colors[part.layer])
  const v = new T.Vector3()
  for (let i=0; i<count; i++) {
    const j = i * 4
    v.set(coords[j]/64, coords[j+1]/64, 860 + coords[j+2]/36).applyMatrix3(view)
    positions.setXYZ(i, v.x, v.y, v.z)
    // Октаэдрическое кодирование нормалей и локальное затенение из material.mjs.
    const x = shade[j]/127.5 - 1, y = shade[j+1]/127.5 - 1
    const z = 1 - Math.abs(x) - Math.abs(y), fold = Math.min(0, z)
    v.set(x + (x < 0 ? -fold : fold), y + (y < 0 ? -fold : fold), z).normalize().applyMatrix3(view)
    normals.setXYZ(i, v.x, v.y, v.z)
    const light = 1 - .55 * shade[j+3] / 255
    rgb.setXYZ(i, color.r * light, color.g * light, color.b * light)
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', positions)
  geometry.setAttribute('normal', normals)
  geometry.setAttribute('color', rgb)
  geometry.setIndex(new T.BufferAttribute(indices, 1))
  geometry.computeBoundingBox()
  const material = new T.MeshStandardMaterial({vertexColors:true, side:T.DoubleSide, roughness:.43, metalness:.035})
  const mesh = new T.Mesh(geometry, material)
  mesh.name = part.name
  mesh.matrixAutoUpdate = false
  return mesh
}

export async function muscleGroup(key, signal = new AbortController().signal) {
  if (!Object.hasOwn(views, key)) throw Error('Неизвестная иллюстрация миологии')
  const [ids, bones, angle, pitch, roll, zoom, dx=0, dy=0] = views[key]
  const parts = await cached('catalog', signal, () => catalog(signal))
  const selected = parts.filter(p => ids.includes(p.id) || ids.includes(p.parent) || bones.includes(p.id))
  const layers = new Map()
  // Последовательная распаковка не держит в памяти три полных слоя одновременно.
  for (const layer of ['muscle','tendon','bone','cartilage']) {
    if (selected.some(p => p.layer === layer)) {
      layers.set(layer, await cached(layer, signal, () => layerData(layer, parts, signal)))
    }
  }

  const rad = Math.PI / 180, a = angle * rad, p = pitch * rad
  const dir = new T.Vector3(Math.sin(a)*Math.cos(p), -Math.cos(a)*Math.cos(p), Math.sin(p))
  const right = new T.Vector3(Math.cos(a), Math.sin(a), 0).applyAxisAngle(dir, roll * rad)
  const up = new T.Vector3().crossVectors(dir, right)
  const view = new T.Matrix3().set(right.x,right.y,right.z, up.x,up.y,up.z, dir.x,dir.y,dir.z)
  const group = new T.Group(), bounds = new T.Box3(), focus = new T.Box3()
  for (const [layer, data] of layers) {
    for (const part of selected) {
      if (part.layer !== layer) continue
      const mesh = makeMesh(part, data.get(part.id), view)
      bounds.union(mesh.geometry.boundingBox)
      if (layer === 'muscle') focus.union(mesh.geometry.boundingBox)
      group.add(mesh)
    }
  }
  const extent = bounds.getSize(new T.Vector3())
  const scale = 1.84 / Math.max(extent.x, extent.y, extent.z)
  const size = focus.getSize(new T.Vector3())
  const span = Math.max(size.x, size.y) * zoom
  const center = focus.getCenter(new T.Vector3())
  center.x += span * dx
  center.y += span * dy
  const normalize = new T.Matrix4().makeScale(scale, scale, scale).setPosition(center.multiplyScalar(-scale))
  for (const mesh of group.children) mesh.geometry.applyMatrix4(normalize)
  // Начальный кадр соответствует постеру. При уменьшении масштаба видны целые кости.
  group.userData.zoom = T.MathUtils.clamp(2/(span*scale), .65, 8)
  return group
}
