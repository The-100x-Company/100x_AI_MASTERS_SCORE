import { expect, test } from 'claude-code/testing'
import { b64u, parseLlave, publicaDe, sella, sellaPara } from './cripto'
import type { Llave } from './cripto'
import { construyeEquipo, pasadoDe } from './equipo'
import type { FilaEquipo, RespuestaEquipo } from './equipo'
import { serieDe } from './historia'
import { aadDe } from './sobres'

// Keys made for the test; no real key is in the repo.
const key = (id: string, fill: number): Llave => parseLlave(`${id}.${b64u(new Uint8Array(32).fill(fill))}`)!
const KA = key('k1', 11)
const KB = key('k1', 22)
const KA2 = key('k2', 33)
const EMP_A = '00000000-0000-4000-8000-00000000000a'
const EMP_B = '00000000-0000-4000-8000-00000000000b'
const DIA = '2026-11-29'
const hash = (n: number) => String(n).padStart(64, '0')

type Spec = { n: number; nombre: string; puntaje: number; real?: number; herr?: number; nivel?: number; pot?: number; combinado?: number; yo?: boolean; admin?: string }

// A sealed row the way the mod seals it (hooks/sobres.ts) without going through the mod.
const fila = (llave: Llave, empresa: string, spec: Spec): FilaEquipo => {
  const persona = hash(spec.n)
  const cifrado = {
    nombre: spec.nombre,
    puntaje: spec.puntaje,
    nivel: 'Avanzado',
    categorias: { herramienta: spec.herr ?? null, estructura: null, sistema: null, valor: null },
    metricas: [{ id: 'adopcion', nivel: spec.nivel ?? 3, potencial: spec.pot ?? null }, { id: 'movil', nivel: null, potencial: null }].filter(m => m.nivel !== null),
    potencial: spec.real === undefined ? null : { puntaje: spec.real, nivel: 'Avanzado', categorias: { herramienta: spec.herr === undefined ? null : spec.herr + 5, estructura: null, sistema: null, valor: null }, confianza: 1, crack: false },
    dias: 10,
    licencia: 'premium',
    talento: { listo: false, par: null, top: ['builder', 'data'], puntajes: {} },
    areas: null,
    tendencia: {},
    ...(spec.combinado === undefined ? {} : { combinado: { puntaje: spec.combinado, nivel: 'Transformador', categorias: { herramienta: 90, estructura: null, sistema: null, valor: null }, cuentas: 2 } }),
  }
  return {
    persona,
    yo: spec.yo === true,
    herramienta: 'claude-code',
    dia: DIA,
    enviado: '2026-11-29T10:00:00Z',
    cifrado: sella(llave, aadDe(empresa, persona, 'claude-code', DIA, 'cifrado'), JSON.stringify(cifrado)),
    cifrado_admin: sella(llave, aadDe(empresa, persona, 'claude-code', DIA, 'admin'), JSON.stringify({ resumen: `resumen de ${spec.nombre}`, recomendaciones: [{ categoria: 'valor', texto: 'mide' }], consumo: { entrada: 1, salida: 2, cache_leida: 0, cache_escrita: 0, llamadas: 1, dias: 1 }, rol: 'admin' })),
  }
}

const response = (empresa: string, nombre: string, filas: FilaEquipo[], admin = false): RespuestaEquipo => ({ empresa: nombre, empresa_id: empresa, admin, corte: '2026-11-29T10:00:00Z', filas })

const A: Spec[] = [
  { n: 1, nombre: 'Ana Ruiz', puntaje: 60, real: 70, herr: 60, nivel: 3, pot: 4, yo: true },
  { n: 2, nombre: 'Beto Paz', puntaje: 50, real: 55, herr: 70, nivel: 4, pot: 4 },
  { n: 3, nombre: 'Cora Sol', puntaje: 40, real: 45, herr: 50, nivel: 2, pot: 3 },
]
const B: Spec[] = [
  { n: 11, nombre: 'Dani Lee', puntaje: 80, real: 85, herr: 80 },
  { n: 12, nombre: 'Eli Mar', puntaje: 30, real: 35, herr: 30 },
]

test('two companies with different keys: each one opens only its own rows', () => {
  const rowsA = A.map(spec => fila(KA, EMP_A, spec))
  const rowsB = B.map(spec => fila(KB, EMP_B, spec))
  // The server only returns a company its own rows; mixing them on purpose shows that the key and the row are what decide.
  const mixed = response(EMP_A, 'Empresa A', [...rowsA, ...rowsB])
  const ownA = construyeEquipo(mixed, [KA])
  expect(ownA.team.personas.map(person => person.nombre)).toEqual(['Ana Ruiz', 'Beto Paz', 'Cora Sol'])
  expect([ownA.abiertas, ownA.omitidas]).toEqual([3, 2])
  expect(ownA.team.omitidas).toBe(2)
  // B's key opens B's rows alone, and only under B's company id (the id is part of the sealed row).
  const ownB = construyeEquipo(response(EMP_B, 'Empresa B', [...rowsA, ...rowsB]), [KB])
  expect(ownB.team.personas.map(person => person.nombre)).toEqual(['Dani Lee', 'Eli Mar'])
  expect(ownB.omitidas).toBe(3)
  // A's rows under B's company id do not open even with A's key: the envelope is bound to its row.
  expect(construyeEquipo(response(EMP_B, 'Empresa B', rowsA), [KA]).abiertas).toBe(0)
  // None opens with the wrong key: the ranking says the key does not match, with nobody in it.
  const wrong = construyeEquipo(response(EMP_A, 'Empresa A', rowsA), [KB])
  expect(wrong.team.personas).toEqual([])
  expect(wrong.team.estado).toBe('no-coincide')
  expect(wrong.team.omitidas).toBe(3)
  // An empty company is not a mismatch.
  expect(construyeEquipo(response(EMP_A, 'Empresa A', []), [KA]).team.estado).toBeUndefined()
})

test('the rebuilt team is what the SQL of 0008 returned: order, means and masters', () => {
  const { team } = construyeEquipo(response(EMP_A, 'Empresa A', A.map(spec => fila(KA, EMP_A, spec))), [KA])
  expect(team.ranking).toBe('Ranking Empresa A')
  expect(team.personas.map(person => person.nombre)).toEqual(['Ana Ruiz', 'Beto Paz', 'Cora Sol']) // by real level, then today's
  expect(team.personas[0]?.yo).toBe(true)
  expect(team.personas[0]?.metricas).toEqual({ adopcion: [3, 4] })
  expect(team.personas[2]?.licencia).toBe('premium')
  // adopcion: levels 3, 4, 2 -> mean 3.0; real levels 4, 4, 3 -> the master is the highest real one, ties by the current level (Beto).
  expect(team.metricas.adopcion).toEqual({ media: 3, master: 'Beto Paz', master_nivel: 4 })
  expect(team.metricas.movil).toBeUndefined()
  // herramienta: 60, 70, 50 -> mean 60; real = +5 each, so Beto (75) is the master.
  expect(team.categorias.herramienta).toEqual({ media: 60, master: 'Beto Paz', master_nivel: 75 })
  expect(team.categorias.estructura).toBeUndefined()
  // A mean rounds half up, as Postgres does for positives: 1 decimal for a metric, integer for a category.
  const halves = construyeEquipo(response(EMP_A, 'Empresa A', [fila(KA, EMP_A, { n: 1, nombre: 'Uno', puntaje: 1, nivel: 3, herr: 61 }), fila(KA, EMP_A, { n: 2, nombre: 'Dos', puntaje: 1, nivel: 4, herr: 60 }), fila(KA, EMP_A, { n: 3, nombre: 'Tres', puntaje: 1, nivel: 4, herr: 60 }), fila(KA, EMP_A, { n: 4, nombre: 'Cuatro', puntaje: 1, nivel: 4, herr: 60 })]), [KA])
  expect(halves.team.metricas.adopcion?.media).toBe(3.8)
  expect(halves.team.categorias.herramienta?.media).toBe(60)
})

test('owners and admins get the summary, advice and spend; everyone else only the ranking row', () => {
  const rows = A.map(spec => fila(KA, EMP_A, spec))
  const seen = construyeEquipo(response(EMP_A, 'Empresa A', rows, true), [KA]).team
  expect(seen.admin).toBe(true)
  expect(seen.personas[0]?.resumen).toBe('resumen de Ana Ruiz')
  expect(seen.personas[0]?.recomendaciones).toEqual([{ categoria: 'valor', texto: 'mide' }])
  expect(seen.personas[0]?.consumo?.salida).toBe(2)
  // The server does not send `cifrado_admin` to anyone else; even if it did, a non-admin response ignores it.
  const plain = construyeEquipo(response(EMP_A, 'Empresa A', rows, false), [KA]).team
  expect(plain.admin).toBe(false)
  expect(plain.personas[0]?.resumen).toBeUndefined()
  expect(plain.personas[0]?.consumo).toBeUndefined()
})

test('a person with a combined profile is ordered by it and carries the «varias cuentas» mark', () => {
  const rows = A.map(spec => fila(KA, EMP_A, spec.n === 3 ? { ...spec, combinado: 95 } : spec))
  const { team } = construyeEquipo(response(EMP_A, 'Empresa A', rows), [KA])
  expect(team.personas.map(person => person.nombre)).toEqual(['Cora Sol', 'Ana Ruiz', 'Beto Paz'])
  expect(team.personas[0]?.combinado).toEqual({ puntaje: 95, nivel: 'Transformador', categorias: { herramienta: 90, estructura: null, sistema: null, valor: null }, cuentas: 2 })
  expect(team.personas[1]?.combinado).toBeUndefined()
  // The caller's own combined profile, just opened, wins over the one sealed in their last row.
  const own = construyeEquipo(response(EMP_A, 'Empresa A', rows), [KA], { puntaje: 99, nivel: 'Elon', categorias: { herramienta: 99, estructura: null, sistema: null, valor: null }, cuentas: 3 })
  expect(own.team.personas.map(person => person.nombre)[0]).toBe('Ana Ruiz')
  expect(own.team.personas[0]?.combinado?.cuentas).toBe(3)
})

test('during a rotation the previous key still opens the rows sealed with it', () => {
  const old = fila(KA, EMP_A, A[0] as Spec)
  const fresh = fila(KA2, EMP_A, A[1] as Spec)
  const resp = response(EMP_A, 'Empresa A', [old, fresh])
  expect(construyeEquipo(resp, [KA2]).abiertas).toBe(1)
  expect(construyeEquipo(resp, [KA2, KA]).abiertas).toBe(2)
})

test('a row moved to another day, person or field does not open; a forged or malformed one is counted, not shown', () => {
  const good = fila(KA, EMP_A, A[0] as Spec)
  const moved = { ...good, dia: '2026-11-28' }
  const swapped = { ...good, persona: hash(99) }
  const wrongField = { ...good, cifrado: good.cifrado_admin as string }
  // Sealed with the right key but not a ranking row: no name and no score.
  const junk: FilaEquipo = { ...good, persona: hash(5), cifrado: sella(KA, aadDe(EMP_A, hash(5), 'claude-code', DIA, 'cifrado'), JSON.stringify({ hola: 1 })) }
  const open = construyeEquipo(response(EMP_A, 'Empresa A', [good, moved, swapped, wrongField, junk, { ...good, persona: hash(6), cifrado: 'basura' }]), [KA])
  expect([open.abiertas, open.omitidas]).toEqual([1, 5])
  // A row sealed to a public key (the combined profile's kind) is not a ranking row either.
  const sealedTo = sellaPara(publicaDe(new Uint8Array(32).fill(3)), new Uint8Array(32).fill(4), 'x', '{}')
  expect(construyeEquipo(response(EMP_A, 'Empresa A', [{ ...good, cifrado: sealedTo }]), [KA]).abiertas).toBe(0)
})

test('a partial row of a past day (name and score only) still builds a person', () => {
  const persona = hash(7)
  const past: FilaEquipo = { persona, herramienta: 'claude-code', dia: DIA, cifrado: sella(KA, aadDe(EMP_A, persona, 'claude-code', DIA, 'cifrado'), JSON.stringify({ nombre: 'Fer Gil', puntaje: 42 })) }
  const { team } = construyeEquipo(response(EMP_A, 'Empresa A', [past]), [KA])
  expect(team.personas[0]).toMatchObject({ nombre: 'Fer Gil', puntaje: 42, dias: 0, categorias: { herramienta: null, estructura: null, sistema: null, valor: null }, metricas: {} })
})

test('0.12: the older envelopes of the server become each person\'s line; another key, another company or a row of zero add nothing', () => {
  const de = (llave: Llave, empresa: string, dia: string, cuerpo: Record<string, unknown>): FilaEquipo => ({ persona: hash(7), herramienta: 'claude-code', dia, cifrado: sella(llave, aadDe(empresa, hash(7), 'claude-code', dia, 'cifrado'), JSON.stringify({ nombre: 'Persona', nivel: '', categorias: { herramienta: 40 }, metricas: [{ id: 'adopcion', nivel: 3, potencial: 4 }], potencial: null, dias: 9, licencia: null, talento: null, ...cuerpo })) })
  const areas = (v: string, e: number) => ({ v, listo: true, perfil: 'generalista', fuertes: [], a: { ventas: [100, e] }, s: {}, frases: 50 })
  const filas = [
    de(KA, EMP_A, '2026-12-08', { puntaje: 30, areas: areas('r4.b4', 20) }),
    de(KA, EMP_A, '2026-12-01', { puntaje: 20, areas: areas('r3.b3', 90) }),
    de(KA, EMP_A, '2026-12-15', { puntaje: 0 }),
    de(KB, EMP_A, '2026-12-22', { puntaje: 99 }),
    de(KA, EMP_B, '2026-12-23', { puntaje: 99 }),
  ]
  const gente = pasadoDe({ empresa_id: EMP_A, filas }, [KA])
  expect(Object.keys(gente)).toEqual([hash(7)])
  const h = gente[hash(7)]
  expect(h?.d).toEqual(['2026-12-01', '2026-12-08'])
  expect([serieDe(h, 'n'), serieDe(h, 'm:adopcion'), serieDe(h, 'M:adopcion'), serieDe(h, 'e:ventas')]).toEqual([[20, 30], [3, 3], [4, 4], [null, 20]])
})
