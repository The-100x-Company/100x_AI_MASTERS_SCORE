// End-to-end test of 0017 (the past the server keeps) and 0018 (a poorer envelope never replaces a whole one) against a LOCAL Postgres (pglite + pgcrypto). Nothing touches production.
// The client side is the REAL code of plugins/x100-masters/hooks (cripto, sobres, equipo, global); the server side is deploy/sql/0001..0013,
// 0015, 0017 and 0018 applied to a fresh database (0014 is superseded and never applied).
//   X100_PGLITE_DIR=.../node_modules/@electric-sql/pglite node scripts/x100_e2e_pasado.mts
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
const E: any = await import(hooks('equipo.ts'))
const G: any = await import(hooks('global.ts'))
const HI: any = await import(hooks('historia.ts'))

const SQL = `${root}/deploy/sql/`
const db = new PGlite({ extensions: { pgcrypto } })
await db.exec(`create schema extensions; create extension pgcrypto with schema extensions;
  create role anon nologin; create role authenticated nologin; create role service_role nologin;`)
const files = readdirSync(SQL).filter(f => /^00(0[1-9]|1[01235]|17|18)_x100.*\.sql$/.test(f)).sort()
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
  const call = keys.map((k, i) => `${k} => $${i + 1}::${k === 'p_sobres' ? 'jsonb' : 'text'}`).join(', ')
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
// 100x's pair, made for the test.
const PRIV = new Uint8Array(32).fill(77)
const PARA = C.publicaDe(PRIV)
const SECRETO = C.secretoInterno(PRIV)
const ctx = (p: P, extra = {}) => ({ llave: p.llave, empresaId: p.empresa, empresa: 'Empresa A', persona: p.persona, perfil: false, version: '0.12.0', para: PARA, ve: 'todo', avisado: true, ...extra })
const cats = (n: number) => ({ herramienta: n, estructura: n, sistema: n, valor: n })
const completo = (p: P, d: string, n: number, extra = {}) => S.armaSobreCon(ctx(p, extra), d, `${d}T12:00:00Z`, {
  nombre: 'Persona', rol: 'user', licencia: null, combinado: null, consumo: { entrada: 1, salida: 1, cache_leida: 0, cache_escrita: 0, llamadas: 1, dias: 1 },
  built: { score: n, tier: 'x', categories: cats(n), metrics: ['adopcion', 'criterios', 'contexto', 'skills', 'conectores'].map(id => ({ id, level: 3, potential: 4 })), potential: null, days: 20, trend: {} },
  talento: { listo: false, par: null, top: [], puntajes: {} },
  areas: { v: 'r4.b4', listo: true, perfil: 'generalista', fuertes: [], a: { ventas: [100, n] }, s: { revops: [100, n] }, frases: 90 },
}).sobre
const pobre = (p: P, d: string, n: number) => S.armaSobrePasado(ctx(p), d, `${hoy}T12:00:00Z`, 'Persona', n)
const envia = (p: P, sobres: unknown[]) => rpc('x100_masters_envia', { p_llave: p.token, p_sobres: JSON.stringify(sobres) })
const pasado = (p: P) => rpc('x100_masters_pasado', { p_llave: p.token })

try {
  must(await rpc('x100_masters_alta_org', { p_nombre: 'Empresa A', p_verificador: C.verificadorHex(K_A) }), 'alta A')
  must(await rpc('x100_masters_alta_org', { p_nombre: 'Empresa B', p_verificador: C.verificadorHex(K_B) }), 'alta B')
  const a1 = await persona(K_A, 'uno')
  const a2 = await persona(K_A, 'dos')
  const b1 = await persona(K_B, 'tres')

  // ── 0017: one a week, everybody of the company, nobody else ──
  const dias = Array.from({ length: 22 }, (_, i) => dia(i))
  must(await envia(a1, dias.map((d, i) => completo(a1, d, 60 - i))), 'envia a1')
  must(await envia(a2, [completo(a2, dia(40), 10), completo(a2, dia(0), 30)]), 'envia a2')
  must(await envia(b1, [completo(b1, dia(3), 90)]), 'envia b1')
  let r = await pasado(a1)
  const filas = must(r, 'pasado').filas
  ok('0017 una fila por persona y semana', filas.filter((f: any) => f.yo).length === 4 && filas.filter((f: any) => !f.yo).length === 2, JSON.stringify(filas.map((f: any) => f.dia)))
  ok('0017 de cada semana, la más reciente', JSON.stringify(filas.filter((f: any) => f.yo).map((f: any) => f.dia)) === JSON.stringify([dia(21), dia(14), dia(7), dia(0)]))
  ok('0017 nunca entrega la parte de admins ni la copia de 100x', filas.every((f: any) => !('cifrado_admin' in f) && !('copia_100x' in f)))
  const gente = E.pasadoDe(must(r, 'pasado'), [K_A])
  ok('0017 el cliente real la abre: el Expertise tiene pasado', JSON.stringify(HI.serieDe(gente[a1.persona], 'e:ventas')) === '[39,46,53,60]' && HI.serieDe(gente[a2.persona], 'n').length === 2, JSON.stringify(gente[a1.persona]))
  ok('0017 otra empresa solo ve lo suyo', must(await pasado(b1), 'pasado b').filas.length === 1)
  ok('0017 con la llave de otra empresa no se abre nada', Object.keys(E.pasadoDe(must(r, 'pasado'), [K_B])).length === 0)
  rechaza('0017 un token falso no entra', await rpc('x100_masters_pasado', { p_llave: 'x' }), /llave no válida/)

  // ── 0017: Comunidad, each on their own ──
  const solo = async (n: number): Promise<P> => { const llave = key(n), pk = C.personaK(llave, H.personaOf(`solo${n}`)); const v = must(await rpc('x100_masters_registro_solo', { p_persona: pk, p_clave_publica: S.clavePublica(llave, pk) }), 'solo'); return { token: v.llave, persona: pk, empresa: v.empresa_id, llave } }
  const s1 = await solo(31), s2 = await solo(32)
  must(await envia(s1, [completo(s1, dia(0), 20, { solo: true })]), 'envia s1')
  must(await envia(s2, [completo(s2, dia(0), 25, { solo: true })]), 'envia s2')
  r = await pasado(s1)
  ok('0017 en Comunidad cada quien solo ve lo suyo', r.ok && r.v.filas.length === 1 && r.v.filas[0].yo === true, errTxt(r))

  // ── 0017: 100x ──
  rechaza('0017 global: una empresa cliente no entra', await rpc('x100_masters_global_pasado', { p_llave: a1.token, p_interna: SECRETO }), /no autorizado/)
  await sql(`update x100_masters.empresas set interna = true, interna_hash = encode(extensions.digest($1, 'sha256'), 'hex') where id = $2`, [SECRETO, b1.empresa])
  rechaza('0017 global: sin el secreto interno no entra', await rpc('x100_masters_global_pasado', { p_llave: b1.token, p_interna: 'ab'.repeat(32) }), /no autorizado/)
  const gl = must(await rpc('x100_masters_global_pasado', { p_llave: b1.token, p_interna: SECRETO }), 'global_pasado')
  const D = G.calculaGlobal(G.abreFilas(PRIV, gl.filas).copias, hoy)
  const orgA = D.organizaciones.find((o: any) => o.org === 'Empresa A')
  ok('0017 global: organizaciones y personas llegan con historia', orgA.personas.every((p: any) => p.historia !== undefined) && orgA.historia.d.length >= 2 && orgA.activos === 2, JSON.stringify(orgA.historia))
  await sql(`update x100_masters.empresas set ve_100x = 'anonimo' where id = $1`, [a1.empresa])
  const anon = must(await rpc('x100_masters_global_pasado', { p_llave: b1.token, p_interna: SECRETO }), 'global anonimo').filas.filter((f: any) => f.empresa === null)
  ok('0017 global: una empresa anónima llega sin empresa ni nombre, y sus copias viejas con nombre ya no se abren', anon.length === 6 && anon.every((f: any) => f.nombre === null) && G.abreFilas(PRIV, anon).copias.length === 0)
  await sql(`update x100_masters.empresas set ve_100x = 'todo' where id = $1`, [a1.empresa])

  // ── 0018 ──
  const tam = async (p: P, d: string) => (await sql(`select octet_length(cifrado) c, cifrado_admin is not null a from x100_masters.sobres where persona = $1 and dia = $2::date`, [p.persona, d]))[0]
  const antes = await tam(a1, dia(5))
  r = await envia(a1, [pobre(a1, dia(5), 1), pobre(a1, dia(30), 12)])
  ok('0018 el mod recibe la misma respuesta', r.ok && r.v.guardados === 2, errTxt(r))
  const despues = await tam(a1, dia(5))
  ok('0018 un día pasado solo con puntaje no borra el sobre completo', despues.c === antes.c && despues.a === true, JSON.stringify([antes, despues]))
  ok('0018 un día que no estaba sí entra', (await tam(a1, dia(30))) !== undefined)
  must(await envia(a1, [completo(a1, dia(30), 44)]), 'completo sobre pobre')
  ok('0018 el completo sí reemplaza al que solo tenía puntaje', (await tam(a1, dia(30))).a === true)
  must(await envia(a1, [completo(a1, dia(5), 99)]), 'completo sobre completo')
  ok('0018 un completo reemplaza a otro completo', HI.serieDe(E.pasadoDe({ empresa_id: a1.empresa, filas: await sql(`select persona, herramienta, dia::text dia, cifrado from x100_masters.sobres where persona = $1 and dia = $2::date`, [a1.persona, dia(5)]) }, [K_A])[a1.persona], 'n')[0] === 99)
  must(await envia(s1, [completo(s1, dia(9), 20, { solo: true })]), 's1 completo')
  const copia = async () => (await sql(`select octet_length(copia_100x) c from x100_masters.sobres where persona = $1 and dia = $2::date`, [s1.persona, dia(9)]))[0].c
  const c0 = await copia()
  must(await envia(s1, [S.armaSobrePasado(ctx(s1, { solo: true }), dia(9), `${hoy}T12:00:00Z`, '', 3)]), 's1 pobre')
  ok('0018 en Comunidad la copia completa tampoco se pierde', (await copia()) === c0, `${c0} → ${await copia()}`)
  const ayer = (await tam(a1, dia(1))).c
  must(await envia(a1, [pobre(a1, dia(1), 7)]), 'ayer pobre')
  ok('0018 el día de ayer tampoco se borra', (await tam(a1, dia(1))).c === ayer)
  const leido = async (d: string) => HI.serieDe(E.pasadoDe({ empresa_id: a1.empresa, filas: await sql(`select persona, herramienta, dia::text dia, cifrado from x100_masters.sobres where persona = $1 and dia = $2::date`, [a1.persona, d]) }, [K_A])[a1.persona], 'n')[0]
  must(await envia(a1, [completo(a1, dia(0), 3)]), 'hoy completo')
  ok('0018 el envío del día reemplaza al anterior, aunque el puntaje baje', (await leido(dia(0))) === 3, String(await leido(dia(0))))
} catch (e: any) {
  ok(`sin excepciones: ${e.message}`, false)
}
console.log(fails === 0 ? 'TODO OK' : `${fails} fallas`)
process.exit(fails)
