// Phase-correct interpolation of measured finite-volume traces. x in mm, t in ms.
const clamp = (x, a, b) => Math.max(a, Math.min(b, x))
const fraction = x => clamp(x, 0, 1)
const mix = (a, b, t) => a + (b - a) * t

function lower(values, x) {
  let lo = 0, hi = values.length - 1
  while (hi > lo + 1) {
    const mid = (lo + hi) >>> 1
    if (values[mid] <= x) lo = mid
    else hi = mid
  }
  return lo
}

export function createCable(buffer, mode = 'myelin') {
  if (mode !== 'myelin' && mode !== 'bare') throw new RangeError('Unknown cable mode')
  const bytes = ArrayBuffer.isView(buffer)
    ? new Uint8Array(buffer.buffer, buffer.byteOffset, buffer.byteLength)
    : new Uint8Array(buffer)
  const data = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  if (bytes.length < 8 || data.getUint32(0, false) !== 0x43424c31) throw new Error('Invalid cable data')
  const start = 8 + data.getUint32(4, true)
  if (start > bytes.length || (bytes.length - start) % 16) throw new Error('Incomplete cable data')
  const header = JSON.parse(new TextDecoder().decode(bytes.subarray(8, start)))
  const { columns, x: coords, offset, trace, shift, ...info } = header[mode]
  if (offset.at(-1) * 16 + start > bytes.length || (mode === 'bare' && offset.at(-1) * 16 + start !== bytes.length))
    throw new Error('Missing cable traces')
  const { min, max, length, duration, times, peaks, stations, spacing, nodeLength, baseline, rest } = info
  const bare = mode === 'bare'
  const floor = columns.map(k => min[k])
  const scale = columns.map(k => (max[k] - min[k]) / 65535)
  const A = new Float64Array(6), B = new Float64Array(6)

  // Each record contains one Float32 time and six UInt16 fields. Sampling
  // outside the trace returns its nearest endpoint. No wrap-around at rest.
  function read(index, t, out) {
    const id = trace[index]
    let lo = offset[id], hi = offset[id + 1] - 1
    while (hi > lo + 1) {
      const mid = (lo + hi) >>> 1
      if (data.getFloat32(start + 16 * mid, true) <= t) lo = mid
      else hi = mid
    }
    const a = start + 16 * lo, b = start + 16 * hi
    const t0 = data.getFloat32(a, true), t1 = data.getFloat32(b, true)
    const u = fraction((t - t0) / (t1 - t0))
    for (let k = 0; k < 6; k++) {
      const j = 4 + 2 * k
      out[k] = floor[k] + scale[k] * mix(data.getUint16(a + j, true), data.getUint16(b + j, true), u)
    }
  }

  // At passive positions these are interpolated travel markers, not local
  // threshold crossings. The strictly local membrane voltage is sample().V.
  function travel(at, values) {
    const x = clamp(at, 0, length)
    const j = lower(stations, x)
    return mix(values[j], values[j + 1], (x - stations[j]) / (stations[j + 1] - stations[j]))
  }
  const arrival = x => travel(x, times)
  const peakTime = x => travel(x, peaks)

  function sample(at, ms, out = {}) {
    let x = clamp(at, 0, length)
    const t = clamp(ms, 0, duration)
    const node = bare ? 0 : Math.round(x / spacing) * spacing
    const active = bare || Math.abs(x - node) <= nodeLength * .5 + 1e-10
    if (!bare && active) x = clamp(node, 0, length)
    const j = lower(coords, x)
    const travelTime = bare ? arrival(x) : 0
    const ta = bare ? t + times[j] - travelTime : t + shift[j]
    const tb = bare ? t + times[j + 1] - travelTime : t + shift[j + 1]
    read(j, ta, A)
    read(j + 1, tb, B)
    let left = coords[j], right = coords[j + 1]
    if (!bare && !active) {
      // Preserve the full exposed nodal width and interpolate continuously at its edges.
      if (Math.abs(left - node) < 1e-10) left += nodeLength * .5
      if (Math.abs(right - node) < 1e-10) right -= nodeLength * .5
    }
    const u = fraction((x - left) / (right - left))
    out.active = active
    out.V = mix(A[0], B[0], u)
    out.Vi = bare || active ? out.V : mix(A[1], B[1], u)
    out.Vp = out.Vi - out.V
    out.Na = active ? mix(A[2], B[2], u) : 0
    out.K = active ? mix(A[3], B[3], u) : 0
    out.axial = mix(A[4], B[4], u)
    out.h = active ? mix(A[5], B[5], u) : 0
    out.voltage = fraction((out.V - rest) / (max.V - rest))
    out.core = fraction((out.Vi - rest) / (max.Vi - rest))
    out.sodium = fraction((out.Na - baseline.Na) / (max.Na - baseline.Na))
    out.potassium = fraction((out.K - baseline.K) / (max.K - baseline.K))
    out.available = fraction(out.h / baseline.h)
    return out
  }
  return { ...info, arrival, peakTime, sample }
}
