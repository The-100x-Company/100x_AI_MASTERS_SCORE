// End-to-end test of 0016 (business impact) against a LOCAL Postgres (pglite + pgcrypto). Nothing touches production.
// The client side is the REAL code of plugins/x100-masters/hooks (cripto, sobres, impacto); the server side is deploy/sql/0001..0013,
// 0015 and 0016 applied to a fresh database (0014 is superseded and never applied).
//   X100_PGLITE_DIR=.../node_modules/@electric-sql/pglite node scripts/x100_e2e_impacto.mts
// All keys are generated here for the test; none is real. Exit code = number of failed checks.
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { registerHooks } from 'node:module'
import { fileURLToPath, pathToFileURL } from 'node:url'

// Imports in the mod have no extension (the engine resolves them): resolve .ts/.tsx here.
registerHooks({
  resolve(spec, ctx, next) {
    if (spec.startsWith('.') && !/\.(ts|tsx|js|mjs|json)$/.test(spec)) {
      for (const ext of ['.ts', '.tsx', '/index.ts']) {
        const u = new URL(spec + ext, ctx.parentURL)
        if (existsSync(fileURLToPath(u))) return next(spec + ext, ctx)
      }
    }
    return next(spec, ctx)
  },
})

const root = fileURLToPath(new URL('..', import.meta.url)).replace(/\\/g, '/').replace(/\/$/, '')
const hooks = (f: string) => pathToFileURL(`${root}/plugins/x100-masters/hooks/${f}`).href
const PG = (process.env.X100_PGLITE_DIR ?? 'C:/100x/zScratch/x100-pg-prueba/node_modules/@electric-sql/pglite').replace(/\\/g, '/')
const { PGlite } = await import(pathToFileURL(`${PG}/dist/index.js`).href)
const { pgcrypto } = await import(pathToFileURL(`${PG}/dist/contrib/pgcrypto.js`).href)

const C: any = await import(hooks('cripto.ts'))
const S: any = await import(hooks('sobres.ts'))
const H: any = await import(hooks('hash.ts'))
const I: any = await import(hooks('impacto.ts'))

const SQL = `${root}/deploy/sql/`
const db = new PGlite({ extensions: { pgcrypto } })
await db.exec(`create schema extensions; create extension pgcrypto with schema extensions;
  create role anon nologin; create role authenticated nologin; create role service_role nologin;`)
const files = readdirSync(SQL).filter(f => /^00(0[1-9]|1[01235]|16)_x100.*\.sql$/.test(f)).sort()
for (const f of files) {
  try {
    await db.exec(readFileSync(SQL + f, 'utf8'))
  } catch (e: any) {
    console.log(`FALLA aplicar ${f}: ${e.message}`)
    process.exit(1)
  }
}
console.log(`OK  SQL aplicado: ${files.join(', ')}`)

let fails = 0
const ok = (name: string, cond: boolean, detail = '') => {
  if (cond) console.log(`OK  ${name}`)
  else {
    fails += 1
    console.log(`FALLA ${name}${detail === '' ? '' : ` :: ${detail}`}`)
  }
}

type R = { ok: true; v: any } | { ok: false; err: string }
// Calls public.<fn>(named => $n) as the `anon` role, like PostgREST does.
const rpc = async (fn: string, args: Record<string, unknown>): Promise<R> => {
  const keys = Object.keys(args)
  const call = keys.map((k, i) => `${k} => $${i + 1}::${k === 'p_si' ? 'boolean' : 'text'}`).join(', ')
  await db.exec('set role anon')
  try {
    const r = await db.query(`select public.${fn}(${call}) as r`, keys.map(k => args[k]))
    return { ok: true, v: (r.rows[0] as any).r }
  } catch (e: any) {
    return { ok: false, err: String(e.message) }
  } finally {
    await db.exec('reset role')
  }
}
const sql = async (q: string, p: unknown[] = []) => (await db.query(q, p)).rows as any[]
const errTxt = (r: R) => (r.ok ? `no falló: ${JSON.stringify(r.v).slice(0, 120)}` : r.err)
const rechaza = (name: string, r: R, re: RegExp) => ok(name, !r.ok && re.test(r.err), errTxt(r))
const must = (r: R, what: string) => {
  if (!r.ok) throw new Error(`${what}: ${r.err}`)
  return r.v
}

// ── keys, companies and people (generated here) ────────────────────────────────────────────────────────────
const key = (fill: number) => C.parseLlave(`k1.${C.b64u(new Uint8Array(32).fill(fill))}`)
const K_A = key(21)
const K_B = key(22)
const hoy = new Date().toISOString().slice(0, 10)
const dia = (back: number) => new Date(Date.parse(`${hoy}T00:00:00Z`) - back * 86_400_000).toISOString().slice(0, 10)

type P = { token: string; persona: string; empresa: string; llave: any }
const persona = async (llave: any, alias: string): Promise<P> => {
  const pk = C.personaK(llave, H.personaOf(alias))
  const clave = S.clavePublica(llave, pk)
  const v = must(await rpc('x100_masters_registro3', { p_persona: pk, p_clave_publica: clave, p_prueba: C.pruebaDe(llave, pk, clave), p_huella: C.huellaOrg(llave) }), `registro3 ${alias}`)
  return { token: v.llave, persona: pk, empresa: v.empresa_id, llave }
}

const resultado = (n: number, extra: Record<string, unknown> = {}) => I.parseResultados({ resultados: [{ tipo: 'tiempo', indicador: `Indicador ${n}`, unidad: 'min', base: 40, hoy: 10, mejor: 'menos', medido: true, ...extra }] }, `bajó de 40 a ${(extra.hoy as number) ?? 10}`, (extra.dia as string) ?? hoy)[0]
const publica = (p: P, r: any, over: Record<string, unknown> = {}) => rpc('x100_masters_impacto_publica', { p_llave: p.token, p_id: r.id, p_dia: r.dia, p_sobre: I.sellaResultado(p.llave, p.empresa, p.persona, r), ...over })
const lista = async (p: P) => I.abreFilas([p.llave], p.empresa, must(await rpc('x100_masters_impacto_lista', { p_llave: p.token }), 'lista'))
const sobreDe = async (autor: P, id: string) => ((await sql('select sobre from x100_masters.impactos where persona = $1 and id = $2', [autor.persona, id]))[0])?.sobre ?? ''
const confirma = async (p: P, autor: P, id: string, si = true, sobre?: string) => rpc('x100_masters_impacto_confirma', { p_llave: p.token, p_persona: autor.persona, p_id: id, p_si: si, p_sobre: sobre ?? (await sobreDe(autor, id)) })
const retira = (p: P, id: string) => rpc('x100_masters_impacto_retira', { p_llave: p.token, p_id: id })
const votosEnTabla = async (autor: P, id: string) => (await sql(`select count(*)::int n from x100_masters.impacto_votos where empresa = $1 and autor = $2 and id = $3`, [autor.empresa, autor.persona, id]))[0].n as number

try {
  must(await rpc('x100_masters_alta_org', { p_nombre: 'Empresa A', p_verificador: C.verificadorHex(K_A) }), 'alta A')
  must(await rpc('x100_masters_alta_org', { p_nombre: 'Empresa B', p_verificador: C.verificadorHex(K_B) }), 'alta B')
  const a1 = await persona(K_A, 'uno')
  const a2 = await persona(K_A, 'dos')
  const a3 = await persona(K_A, 'tres')
  const a4 = await persona(K_A, 'cuatro')
  const b1 = await persona(K_B, 'cinco')

  // ── publish, list, open ──
  const r1 = resultado(1)
  let r = await publica(a1, r1)
  ok('publica guarda', r.ok && r.v.guardado === true, errTxt(r))
  const v1 = await lista(a1)
  ok('lista y abreFilas devuelven lo publicado, marcado «yo», sin votos', v1.length === 1 && v1[0].yo === true && v1[0].confirmado === 0 && v1[0].confirmeYo === false && v1[0].indicador === 'Indicador 1' && v1[0].base === 40 && v1[0].hoy === 10, JSON.stringify(v1))
  const v2 = await lista(a2)
  ok('un compañero lo ve y lo abre (yo = false)', v2.length === 1 && v2[0].yo === false && v2[0].persona === a1.persona)
  const filas = await sql(`select to_jsonb(t)::text j from x100_masters.impactos t`)
  ok('el servidor no guarda el indicador ni los números en claro', filas.every((f: any) => !/Indicador|"base"|"hoy"/.test(f.j)))
  await db.exec('set role anon')
  let negadas = 0
  for (const t of ['impactos', 'impacto_votos']) {
    try {
      await db.query(`select * from x100_masters.${t}`)
    } catch (e: any) {
      if (/permission denied/.test(e.message)) negadas += 1
    }
  }
  await db.exec('reset role')
  ok('anon no lee las tablas', negadas === 2)

  // ── confirm ──
  r = await confirma(a2, a1, r1.id)
  ok('un compañero confirma', r.ok && r.v.confirmado === true, errTxt(r))
  must(await confirma(a2, a1, r1.id), 'confirma dos veces')
  let x = await lista(a2)
  ok('confirmar dos veces cuenta una; voto_mio en quien confirmó', x[0].confirmado === 1 && x[0].confirmeYo === true)
  x = await lista(a1)
  ok('el autor ve 1 confirmación', x[0].confirmado === 1 && x[0].confirmeYo === false)
  ok('impactoDe: confirmado y medido sube de 15 a 60', I.impactoDe(x, Date.now()) === 60 && I.impactoDe(v1, Date.now()) === 15, `${I.impactoDe(x, Date.now())} ${I.impactoDe(v1, Date.now())}`)
  must(await confirma(a2, a1, r1.id, false), 'quita')
  ok('p_si = false quita el voto', (await lista(a1))[0].confirmado === 0)
  must(await confirma(a2, a1, r1.id), 'confirma de nuevo')
  rechaza('confirmar una versión que ya cambió', await confirma(a2, a1, r1.id, true, 'otro sobre'), /cambió/)
  rechaza('nadie se confirma a sí mismo', await confirma(a1, a1, r1.id), /no puedes confirmar lo tuyo/)
  rechaza('confirmar un id que no existe', await confirma(a2, a1, 'f'.repeat(16)), /no existe en tu empresa/)

  // ── another company ──
  ok('otra empresa no ve nada', (await lista(b1)).length === 0 && must(await rpc('x100_masters_impacto_lista', { p_llave: b1.token }), 'lista b').filas.length === 0)
  rechaza('otra empresa no puede confirmar', await confirma(b1, a1, r1.id), /no existe en tu empresa/)
  r = await retira(b1, r1.id)
  ok('otra empresa no puede retirar lo ajeno', r.ok && r.v.retirado === false && (await lista(a1)).length === 1, errTxt(r))

  // ── republish ──
  must(await publica(a1, r1), 'republica igual')
  ok('republicar lo mismo conserva los votos', (await lista(a1))[0].confirmado === 1)
  must(await publica(a1, resultado(1, { hoy: 20 })), 'republica cambiado')
  x = await lista(a1)
  ok('cambiar el valor borra los votos y no duplica la fila', x.length === 1 && x[0].hoy === 20 && x[0].confirmado === 0 && (await votosEnTabla(a1, r1.id)) === 0, JSON.stringify(x))

  // ── linked accounts ──
  const G = 'ab'.repeat(16)
  const r3 = resultado(3)
  must(await publica(a3, r3), 'publica a3')
  must(await confirma(a4, a3, r3.id), 'a4 confirma antes de enlazar')
  ok('(control) antes de enlazar el voto cuenta', (await lista(a1)).find((f: any) => f.id === r3.id).confirmado === 1)
  must(await rpc('x100_masters_enlaza', { p_llave: a3.token, p_grupo: G }), 'enlaza a3')
  must(await rpc('x100_masters_enlaza', { p_llave: a4.token, p_grupo: G }), 'enlaza a4')
  x = await lista(a4)
  const f3 = x.find((f: any) => f.id === r3.id)
  ok('al enlazar las dos cuentas el voto deja de contar', f3.confirmado === 0 && f3.confirmeYo === false, JSON.stringify(f3))
  rechaza('la cuenta enlazada no puede confirmar', await confirma(a4, a3, r3.id), /no puedes confirmar lo tuyo/)
  must(await confirma(a2, a3, r3.id), 'a2 confirma a3')
  ok('(control) una tercera persona sí confirma', (await lista(a3)).find((f: any) => f.id === r3.id).confirmado === 1)

  // ── retire ──
  r = await retira(a3, r3.id)
  ok('retirar borra el resultado y sus votos', r.ok && r.v.retirado === true && (await lista(a1)).every((f: any) => f.id !== r3.id) && (await votosEnTabla(a3, r3.id)) === 0, errTxt(r))

  // ── limit 50 (its own person) ──
  const t = await persona(K_A, 'tope')
  for (let i = 0; i < 50; i++) must(await publica(t, resultado(100 + i)), `publica ${i}`)
  ok('50 resultados entran', (await lista(t)).filter((f: any) => f.yo).length === 50)
  rechaza('el 51 no entra', await publica(t, resultado(200)), /demasiados resultados/)
  r = await publica(t, resultado(100, { hoy: 20 }))
  ok('con 50 sí se actualiza uno que ya está', r.ok, errTxt(r))
  must(await retira(t, resultado(101).id), 'retira uno')
  r = await publica(t, resultado(200))
  ok('al retirar uno cabe otro', r.ok, errTxt(r))

  await sql(`update x100_masters.impactos set dia = current_date - 181 where persona = $1`, [t.persona])
  r = await publica(t, resultado(300))
  const quedan = (await sql(`select count(*)::int n from x100_masters.impactos where persona = $1`, [t.persona]))[0].n
  ok('los de más de 180 días se purgan al publicar: el tope es duro', r.ok && quedan === 1, `${errTxt(r)} quedan=${quedan}`)

  // ── bad input ──
  const r9 = resultado(9)
  for (const id of ['', 'xyz', 'A'.repeat(16), 'a'.repeat(15), 'a'.repeat(17)]) rechaza(`id malo «${id}»`, await publica(a2, r9, { p_id: id }), /id no válido/)
  for (const d of ['', 'ayer', '2026-02-30', dia(-3), dia(181)]) rechaza(`día malo «${d}»`, await publica(a2, r9, { p_dia: d }), /día no válido/)
  r = await publica(a2, r9, { p_dia: dia(180) })
  ok('el día 180 entra', r.ok && (await lista(a2)).some((f: any) => f.id === r9.id), errTxt(r))
  await sql(`update x100_masters.impactos set dia = current_date - 181 where id = $1 and persona = $2`, [r9.id, a2.persona])
  ok('con 181 días ya no se lista', (await lista(a2)).every((f: any) => f.id !== r9.id))
  r = await publica(a2, r9, { p_sobre: `s1.${'a'.repeat(3997)}` })
  ok('un sobre de 4000 entra', r.ok, errTxt(r))
  rechaza('un sobre de 4001 no', await publica(a2, r9, { p_sobre: `s1.${'a'.repeat(3998)}` }), /resultado no válido/)
  rechaza('texto en claro no', await publica(a2, r9, { p_sobre: 'de 40 a 10' }), /resultado no válido/)
  rechaza('sobre nulo no', await publica(a2, r9, { p_sobre: null }), /resultado no válido/)
  rechaza('p_si nulo no', await rpc('x100_masters_impacto_confirma', { p_llave: a2.token, p_persona: a1.persona, p_id: r1.id, p_si: null, p_sobre: '' }), /respuesta no válida/)

  // ── revoked token and community ──
  const rev = await persona(K_A, 'revocada')
  await sql(`update x100_masters.llaves set revocada = true where persona = $1`, [rev.persona])
  const cuatro = (p: P) => [
    ['publica', publica(p, r9)],
    ['retira', retira(p, r9.id)],
    ['lista', rpc('x100_masters_impacto_lista', { p_llave: p.token })],
    ['confirma', confirma(p, a1, r1.id, true, 'x')],
  ] as const
  for (const [fn, call] of cuatro(rev)) rechaza(`token revocado: ${fn}`, await call, /llave no válida/)
  const KS = key(23)
  const pkS = C.personaK(KS, H.personaOf('sola'))
  const solo = must(await rpc('x100_masters_registro_solo', { p_persona: pkS, p_clave_publica: S.clavePublica(KS, pkS) }), 'registro_solo')
  const com: P = { token: solo.llave, persona: pkS, empresa: a1.empresa, llave: KS }
  for (const [fn, call] of cuatro(com)) rechaza(`comunidad: ${fn}`, await call, /no es de una organización/)
} catch (e: any) {
  fails += 1
  console.log(`FALLA excepción del script: ${e?.stack ?? e}`)
}

console.log(fails === 0 ? 'TODO OK' : `${fails} FALLAS`)
process.exit(fails)
