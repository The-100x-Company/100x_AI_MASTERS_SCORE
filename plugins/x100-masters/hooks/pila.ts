// 0.12 (Tomás, 2026-12-30): the figures behind the stacked areas of «Evolución». One rule: the top edge of a stack is a figure the portal already
// shows (the score, a category, 100 % of the work), and each band is its part of it. Pure, and it reads no outer name: the page copies its source.
export type Linea = { d: string[]; get: (clave: string) => (number | null)[] }
// tope: a figure's key, a fixed total (100 = share of the work, 1 = one person), or «suma» = the points of every band together (Expertise: it grows as areas are learned).
// resta: what a band starts from (a dimension's level goes from 1 to 5). grupo: the bands are the inside of one of these keys, and add up to its part.
export type Tope = { tope: string | number; pesos?: number[]; resta?: number; suma?: boolean; grupo?: string[]; cual?: string }
// v = each band's thickness; top = their sum; raw = each band's own figure; n = people with a figure that day. null: nobody had one yet.
export type Capas = { v: (number[] | null)[]; top: (number | null)[]; raw: (number | null)[][]; n: number[] }

export function capas(gente: readonly Linea[], eje: readonly string[], claves: readonly string[], op: Tope): Capas {
  const v: (number[] | null)[] = eje.map(() => null)
  const n: number[] = eje.map(() => 0)
  const raw: number[][] = eje.map(() => claves.map(() => 0))
  const con: number[][] = eje.map(() => claves.map(() => 0))
  const grupo = op.grupo || []
  const todas = claves.concat(grupo, typeof op.tope === 'string' && op.tope !== 'suma' ? [op.tope] : [])
  gente.forEach(p => {
    const series = todas.map(k => p.get(k))
    const ult: (number | null)[] = todas.map(() => null)
    let j = 0
    eje.forEach((dia, i) => {
      // On each day, the last figure known of each one.
      for (; j < p.d.length && (p.d[j] as string) <= dia; j++) series.forEach((s, k) => { const x = s[j]; if (x !== null && x !== undefined) ult[k] = x })
      const mias = ult.slice(0, claves.length)
      let tope: number | null
      let x = mias.map((y, k) => (y === null ? 0 : Math.max(0, y - (op.resta || 0)) * (op.pesos ? (op.pesos[k] as number) : 1)))
      let suma = x.reduce((a, b) => a + b, 0)
      if (grupo.length > 0) {
        const g = ult.slice(claves.length, claves.length + grupo.length)
        const total = g.reduce((a: number, b) => a + (b || 0), 0)
        // Nothing measured in any area is no data, never a zero.
        tope = total > 0 ? ((op.tope as number) * (g[grupo.indexOf(op.cual || '')] || 0)) / total : null
        // The parts can round to zero while their area does not.
        if (tope !== null && tope > 0 && suma === 0) { x = x.map(() => 1); suma = x.length }
      } else if (mias.every(y => y === null)) tope = null
      else tope = op.tope === 'suma' ? suma : typeof op.tope === 'number' ? op.tope : (ult[todas.length - 1] as number | null)
      if (tope === null || (suma === 0 && tope > 0)) return
      const cada = v[i] || claves.map(() => 0)
      x.forEach((y, k) => { cada[k] = (cada[k] as number) + (suma === 0 ? 0 : (y * (tope as number)) / suma) })
      mias.forEach((y, k) => { if (y !== null) { const r = raw[i] as number[], c = con[i] as number[]; r[k] = (r[k] as number) + y; c[k] = (c[k] as number) + 1 } })
      v[i] = cada
      n[i] = (n[i] as number) + 1
    })
  })
  // A mean starts when at least half of the people have a figure: before that, each arrival would move it more than anybody's progress.
  const pleno = op.suma ? 0 : Math.max(0, ...n) / 2
  const listo = v.map((x, i) => (x === null || (n[i] as number) < pleno ? null : op.suma ? x : x.map(y => y / (n[i] as number))))

  return { v: listo, top: listo.map(x => (x === null ? null : x.reduce((a, b) => a + b, 0))), raw: raw.map((r, i) => r.map((y, k) => ((con[i] as number[])[k] ? y / ((con[i] as number[])[k] as number) : null))), n }
}
