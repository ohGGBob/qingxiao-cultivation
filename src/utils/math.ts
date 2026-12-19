export const PI = Math.PI, TAU = Math.PI * 2
export const clamp = (v: number, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v))
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t
export function smooth(a: number, b: number, x: number) {
  const t = clamp((x - a) / (b - a))
  return t * t * (3 - 2 * t)
}
export const damp = (a: number, b: number, rate: number, dt: number) => lerp(a, b, 1 - Math.exp(-rate * dt))
export const angleDiff = (a: number, b: number) => Math.atan2(Math.sin(b-a), Math.cos(b-a))
export const steer = (a: number, b: number, rate: number, dt: number) => a + angleDiff(a,b)*(1-Math.exp(-rate*dt))
export function rng(seed: number) {
  let s = seed | 0
  return () => {
    s = (s + 0x6d2b79f5) | 0
    let n = Math.imul(s ^ s >>> 15, 1 | s)
    n ^= n + Math.imul(n ^ n >>> 7, 61 | n)
    return ((n ^ n >>> 14) >>> 0) / 4294967296
  }
}
export interface XZ { x: number, z: number }
export const dist = (a: XZ, b: XZ) => Math.hypot(a.x-b.x, a.z-b.z)
export const yawTo = (a: XZ, b: XZ) => Math.atan2(b.x-a.x, a.z-b.z)
export const sq = (v: number) => v*v
export function segmentDist(x: number, z: number, ax: number, az: number, bx: number, bz: number) {
  const dx = bx-ax, dz=bz-az
  const t = clamp(((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz || 1))
  return Math.hypot(x-ax-t*dx,z-az-t*dz)
}
