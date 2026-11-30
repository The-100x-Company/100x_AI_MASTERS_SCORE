// End-to-end test of the 0.8 client<->server contract against a LOCAL Postgres (pglite + pgcrypto). Nothing touches production.
// The client side is the REAL code of plugins/x100-masters/hooks (cripto, sobres, equipo, global, combinado, hash); the server side is
// deploy/sql/0001..0010 + 0012 applied to a fresh database; the RPC calls use the same parameter names as register.tsx.
//   node scripts/x100_e2e_local.mts            (pglite is read from C:/100x/zScratch/x100-pg-prueba/node_modules, or $X100_PGLITE_DIR)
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
const E: any = await import(hooks('equipo.ts'))
const G: any = await import(hooks('global.ts'))
const M: any = await import(hooks('combinado.ts'))
const H: any = await import(hooks('hash.ts'))
const F: any = await import(hooks('portal.fixture.ts'))
const SC: any = await import(hooks('score.ts'))
const AR: any = await import(hooks('areas.ts'))

// ── database ───────────────────────────────────────────────────────────────────────────────────────────────
const SQL = `${root}/deploy/sql/`
const db = new PGlite({ extensions: { pgcrypto } })
await db.exec(`create schema extensions; create extension pgcrypto with schema extensions;
  create role anon nologin; create role authenticated nologin; create role service_role nologin;`)
const files = [...readdirSync(SQL).filter(f => /^00(0[1-9]|10|11)_x100/.test(f)).sort(), '0012_x100_masters_seguridad.sql']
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
const step = async (name: string, fn: () => Promise<void>) => {
  try {
    await fn()
  } catch (e: any) {
    fails += 1
    console.log(`FALLA ${name} (excepción del script): ${e?.stack ?? e}`)
  }
}

type R = { ok: true; v: any } | { ok: false; err: string }
// Calls public.<fn>(named => $n) as the `anon` role, like PostgREST does.
const rpc = async (fn: string, args: Record<string, unknown>): Promise<R> => {
  const keys = Object.keys(args)
  const call = keys.map((k, i) => `${k} => $${i + 1}::${k === 'p_sobres' || k === 'p_filas' ? 'jsonb' : 'text'}`).join(', ')
  const params = keys.map(k => (args[k] === null || args[k] === undefined || typeof args[k] === 'string' ? args[k] : JSON.stringify(args[k])))
  await db.exec('set role anon')
  try {
    const r = await db.query(`select public.${fn}(${call}) as r`, params)
    return { ok: true, v: (r.rows[0] as any).r }
  } catch (e: any) {
    return { ok: false, err: String(e.message) }
  } finally {
    await db.exec('reset role')
  }
}
const sql = async (q: string, p: unknown[] = []) => (await db.query(q, p)).rows as any[]
const rechazo = (r: R, re: RegExp) => !r.ok && re.test(r.err)
const errTxt = (r: R) => (r.ok ? `no falló: ${JSON.stringify(r.v).slice(0, 120)}` : r.err)

// ── keys and companies (generated here) ────────────────────────────────────────────────────────────────────
const key = (fill: number, id = 'k1') => C.parseLlave(`${id}.${C.b64u(new Uint8Array(32).fill(fill))}`)
const K_A = key(41)
const K_B = key(52)
const K_I = key(63)
const PRIV = new Uint8Array(32).fill(77) // 100x private key of the test
const PRIV_3RD = new Uint8Array(32).fill(88) // a third party
const PARA = C.publicaDe(PRIV)
const SECRETO = C.secretoInterno(PRIV)
const hoy = new Date().toISOString().slice(0, 10)
const dia = (back: number) => new Date(Date.parse(`${hoy}T00:00:00Z`) - back * 86_400_000).toISOString().slice(0, 10)
const AHORA = new Date().toISOString() // not midnight in general: checks the truncation to the day

const emails = {
  a1: 'ximena.quispe@a.test', a2: 'bruno.lara@a.test', a3: 'carla.rojas@a.test',
  dualA: 'dual.persona@a.test', dualI: 'dual.persona@x.test', i1: 'interna.uno@x.test',
  shared: 'consultor.compartido@gmail.test', rnd: 'viejo.token@a.test',
}
const NOMBRES: Record<string, string> = { a1: 'Ximena Quispe', a2: 'Bruno Lara', a3: 'Carla Rojas', dualA: 'Dual Persona', dualI: 'Dual Interna', i1: 'Interna Uno', sharedA: 'Consultor Aaa', sharedB: 'Consultor Bbb' }
const sha = (correo: string) => H.personaOf(correo)
const pkOf = (llave: any, correo: string) => C.personaK(llave, sha(correo))

const empresaId: Record<string, string> = {}
const nuevaEmpresa = async (code: string, nombre: string, org: string, dominio: string, llave: any | null, interna = false) => {
  const r = await sql(
    `insert into x100_masters.empresas (nombre, organizacion, dominios, interna, verificadores, interna_hash)
     values ($1, $2, array[$3::text], $4, ${llave === null ? `'{}'::text[]` : 'array[$5::text]'}, ${interna ? '$6::text' : 'null'}) returning id`,
    llave === null ? (interna ? [nombre, org, dominio, interna, H.internaHashDe(SECRETO)] : [nombre, org, dominio, interna]) : interna ? [nombre, org, dominio, interna, C.verificadorHex(llave), H.internaHashDe(SECRETO)] : [nombre, org, dominio, interna, C.verificadorHex(llave)],
  )
  empresaId[code] = r[0].id
}

// Same body as register.tsx `registerInstall`.
const registra = (llave: any, correo: string, dominio: string, org: string, over: Record<string, unknown> = {}) => {
  const pk = pkOf(llave, correo)
  const clave = S.clavePublica(llave, pk)
  return rpc('x100_masters_registro2', { p_persona: pk, p_dominio: dominio, p_organizacion: org, p_clave_publica: clave, p_prueba: C.pruebaDe(llave, pk, clave), p_abierta: sha(correo), ...over })
}
const must = (r: R, what: string) => {
  if (!r.ok) throw new Error(`${what}: ${r.err}`)
  return r.v
}

// Synthetic profiles of portal.fixture.ts (one per person) + our own areas payload (the fixture's is random and may not be «listo»).
const AREAS_OK = (() => {
  const sub = AR.SUBAREAS.slice(0, 2)
  const a: Record<string, [number, number]> = {}
  const s: Record<string, [number, number]> = {}
  for (const x of sub) {
    a[x.area] = [55, 65]
    s[x.id] = [55, 65]
  }
  return { v: 'r4.b4', listo: true, perfil: 'especialista', fuertes: Object.keys(a), a, s, frases: 321 }
})()
// As register.tsx `talentOf`: the summary that leaves the machine.
const talento = (() => {
  const found = F.syntheticTalent()
  return { listo: found.ready && found.named, par: found.ready && found.named ? found.pair.name : null, top: [found.top[0].id, found.top[1].id], puntajes: found.scores }
})()
const entradaDe = (k: number, nombre: string, aporte: any = null) => {
  const team = F.syntheticTeam(3, true, k)
  return { nombre, rol: 'user', licencia: 'premium', built: F.syntheticProfile(team), talento, areas: AREAS_OK, consumo: { entrada: 1, salida: 2, cache_leida: 0, cache_escrita: 0, llamadas: 3, dias: 4 }, combinado: null, aporte }
}
const ctxDe = (llave: any, emp: string, nombreEmp: string, correo: string, perfil: boolean) => ({ llave, empresaId: emp, empresa: nombreEmp, persona: pkOf(llave, correo), abierta: sha(correo), perfil, version: '0.8.0', para: PARA })
const envia = (token: string, sobres: any[]) => rpc('x100_masters_envia', { p_llave: token, p_sobres: sobres })

// Contribution of one account (combinado.test.ts shapes).
const usoDe = (prompts: number): any => {
  const now = Date.now()
  return Object.fromEntries([0, 1, 2, 3, 4, 5, 6, 7].map(d => [dia(d), { ...SC.emptyDay(now), prompts, sessions: 2, quick: 3, gaps: 5, tokens: 40_000 * prompts, files: 2, plans: 1, first: now - 8 * 3_600_000, last: now - 2 * 3_600_000, tools: { Read: 3, Agent: 1 } }]))
}
const nivelTexto = (level: number) => ({ level, evaluator: 'haiku', model: 'haiku', at: '', v: SC.SCALE_VERSION })
const aporteDe = (prompts: number) => ({
  uso: usoDe(prompts),
  texto: { criterios: nivelTexto(2 + (prompts % 3)), contexto: nivelTexto(3) },
  dayText: Object.fromEntries([0, 1, 2, 3, 4, 5, 6, 7].map(d => [dia(d), { criterios: { sum: 3 * prompts, n: prompts, v: SC.SCALE_VERSION } }])),
})

const tokens: Record<string, string> = {}
const sobresEnviados: Record<string, any> = {}

// ═════ 1. Dos empresas ═══════════════════════════════════════════════════════════════════════════════════════
await step('1', async () => {
  await nuevaEmpresa('A', 'Cliente A', 'org-a', 'a.test', K_A)
  await nuevaEmpresa('I', '100x interna', 'org-i', 'x.test', K_I, true)
  await nuevaEmpresa('B', 'Cliente B', 'org-b', 'b.test', K_B)
  await nuevaEmpresa('C', 'Cliente C sin verificador', 'org-c', 'c.test', null)
  const rows = await sql(`select nombre, interna, cardinality(verificadores) n, interna_hash from x100_masters.empresas where nombre in ('Cliente A','100x interna') order by nombre`)
  ok('1 empresas A (a.test) e interna (x.test) con verificador cargado', rows.length === 2 && rows.every((r: any) => r.n === 1))
  ok('1 la interna tiene interna_hash = sha256(secreto derivado de la privada de prueba)', rows.find((r: any) => r.interna)?.interna_hash === H.internaHashDe(SECRETO))
})

// ═════ 2. Alta ═══════════════════════════════════════════════════════════════════════════════════════════════
await step('2', async () => {
  const pk = pkOf(K_A, emails.rnd)
  const clave = S.clavePublica(K_A, pk)
  const base = { p_persona: pk, p_dominio: 'a.test', p_organizacion: 'org-a', p_clave_publica: clave, p_abierta: sha(emails.rnd) }
  let r = await rpc('x100_masters_registro2', { ...base, p_prueba: '' })
  ok('2 alta sin prueba -> «llave de empresa no coincide»', rechazo(r, /llave de empresa no coincide/), errTxt(r))
  r = await rpc('x100_masters_registro2', { ...base, p_prueba: null })
  ok('2 alta con prueba nula -> «llave de empresa no coincide»', rechazo(r, /llave de empresa no coincide/), errTxt(r))
  r = await rpc('x100_masters_registro2', { ...base, p_prueba: C.pruebaDe(K_B, pk, clave) })
  ok('2 alta con prueba de OTRA llave -> «llave de empresa no coincide»', rechazo(r, /llave de empresa no coincide/), errTxt(r))
  r = await rpc('x100_masters_registro2', { ...base, p_prueba: C.pruebaDe(K_A, pk, S.clavePublica(K_B, pk)) })
  ok('2 prueba con la llave buena pero sobre OTRA clave pública -> rechazo', rechazo(r, /llave de empresa no coincide/), errTxt(r))
  const pkC = pkOf(K_A, 'sin.verificador@c.test')
  const claveC = S.clavePublica(K_A, pkC)
  r = await rpc('x100_masters_registro2', { p_persona: pkC, p_dominio: 'c.test', p_organizacion: 'org-c', p_clave_publica: claveC, p_prueba: C.pruebaDe(K_A, pkC, claveC), p_abierta: sha('sin.verificador@c.test') })
  ok('2 empresa sin verificador -> «empresa sin verificador»', rechazo(r, /empresa sin verificador/), errTxt(r))
  r = await rpc('x100_masters_registro2', { ...base, p_persona: sha(emails.rnd), p_prueba: C.pruebaDe(K_A, sha(emails.rnd), clave) })
  ok('2 p_persona = sha256 en claro (cliente viejo) -> «persona no válida»', rechazo(r, /persona no válida/), errTxt(r))
  const token = await registra(K_A, emails.rnd, 'a.test', 'org-a')
  ok('2 alta correcta -> token de 64 hex y empresa «Cliente A»', token.ok && /^[0-9a-f]{64}$/.test(token.v.llave) && token.v.empresa === 'Cliente A', errTxt(token))
  const viejo = await rpc('x100_masters_registro2', { p_persona: pk, p_dominio: 'a.test', p_organizacion: 'org-a', p_clave_publica: clave })
  const n4 = await sql(`select count(*)::int n from pg_proc p join pg_namespace s on s.oid = p.pronamespace where s.nspname='public' and p.proname='x100_masters_registro2' and p.pronargs=4`)
  ok('2 la firma vieja de 4 argumentos de registro2 no existe', !viejo.ok && /does not exist|no function/i.test(viejo.err) && n4[0].n === 0, errTxt(viejo))
  // the token of this «rnd» person is used in step 8 (0.7-style token inserted by hand is separate)
})

// ═════ 3. Tres personas de A, sobres y equipo2 ═══════════════════════════════════════════════════════════════
const A_PERSONAS: [string, string, number][] = [['a1', emails.a1, 0], ['a2', emails.a2, 1], ['a3', emails.a3, 2]]
await step('3', async () => {
  for (const [code, correo, k] of A_PERSONAS) {
    const alta = must(await registra(K_A, correo, 'a.test', 'org-a'), `alta ${code}`)
    tokens[code] = alta.llave
    const ctx = ctxDe(K_A, alta.empresa_id, alta.empresa, correo, alta.perfil === true)
    const lista = [
      S.armaSobre(ctx, hoy, AHORA, entradaDe(k, NOMBRES[code] as string)),
      S.armaSobrePasado(ctx, dia(3), `${dia(3)}T10:00:00Z`, NOMBRES[code] as string, 40 + k),
      S.armaSobrePasado(ctx, dia(10), `${dia(10)}T10:00:00Z`, NOMBRES[code] as string, 30 + k),
    ]
    if (code === 'a1') lista.push(S.armaSobrePasado(ctx, dia(35), `${dia(35)}T10:00:00Z`, NOMBRES[code] as string, 20))
    sobresEnviados[code] = lista
    const r = await envia(alta.llave, lista)
    ok(`3 ${code} envía ${lista.length} sobres /6 (hoy y pasados)`, r.ok && r.v.guardados === lista.length, errTxt(r))
  }
  const eqA = must(await rpc('x100_masters_equipo2', { p_llave: tokens.a2 as string }), 'equipo2 a2')
  ok('3 equipo2 devuelve una fila por persona de A (el último día), todas /6', eqA.filas.length === 3 && eqA.empresa === 'Cliente A', `filas=${eqA.filas?.length}`)
  const eq = E.construyeEquipo(eqA, [K_A])
  const nombres = eq.team.personas.map((p: any) => p.nombre).sort()
  ok('3 desde otra persona de A: construyeEquipo abre las 3 filas con K', eq.abiertas === 3 && eq.omitidas === 0 && JSON.stringify(nombres) === JSON.stringify(['Bruno Lara', 'Carla Rojas', 'Ximena Quispe']), `abiertas=${eq.abiertas} omitidas=${eq.omitidas} ${nombres}`)
  ok('3 «yo» marca solo a la persona que consulta (a2)', eq.team.personas.filter((p: any) => p.yo).map((p: any) => p.nombre).join() === 'Bruno Lara')
  ok('3 el cifrado trae puntaje real de la persona (no el día pasado)', eq.team.personas.every((p: any) => p.puntaje > 0 && p.metricas && Object.keys(p.metricas).length > 0))
  const admin = must(await rpc('x100_masters_equipo2', { p_llave: tokens.a2 as string, p_rol: 'admin' }), 'equipo2 admin')
  const eqAdmin = E.construyeEquipo(admin, [K_A])
  ok('3 con p_rol=admin se abre cifrado_admin (resumen/consumo); sin rol no', eqAdmin.team.admin === true && eqAdmin.team.personas.every((p: any) => typeof p.resumen === 'string') && eq.team.personas.every((p: any) => p.resumen === undefined))
  const otra = E.construyeEquipo(eqA, [K_B])
  ok('3 una persona con la llave de OTRA empresa (K_B) no abre nada de A', otra.abiertas === 0 && otra.omitidas === 3 && otra.team.estado === 'no-coincide', `abiertas=${otra.abiertas} omitidas=${otra.omitidas}`)
  const otraI = E.construyeEquipo(eqA, [K_I])
  ok('3 tampoco la llave de la interna', otraI.abiertas === 0)
  const mal = E.construyeEquipo({ ...eqA, empresa_id: empresaId.B }, [K_A])
  ok('3 con empresa_id de otra empresa (AAD distinta) no abre', mal.abiertas === 0)
})

// ═════ 5 (alta de la interna antes del paso 4: lo necesita 5) ═════════════════════════════════════════════════
await step('3b', async () => {
  const alta = must(await registra(K_I, emails.i1, 'x.test', 'org-i'), 'alta interna')
  tokens.i1 = alta.llave
  ok('3b alta de la persona interna (token, interna=true)', alta.interna === true && /^[0-9a-f]{64}$/.test(alta.llave))
})

// ═════ 4. Consulta directa a las tablas ══════════════════════════════════════════════════════════════════════
const TABLAS = ['sobres', 'instalaciones', 'llaves', 'combinados']
const barrido = async (etiqueta: string) => {
  const correos = Object.values(emails)
  const shas = correos.map(sha)
  const nombres = Object.values(NOMBRES)
  let total = 0
  const hallazgos: string[] = []
  for (const t of TABLAS) {
    const rows = await sql(`select to_jsonb(t)::text as j from x100_masters.${t} t`)
    total += rows.length
    for (const r of rows) {
      for (const h of shas) if (r.j.includes(h)) hallazgos.push(`${t}: sha256 de correo ${h.slice(0, 12)}…`)
      for (const n of nombres) if (r.j.includes(n) || r.j.toLowerCase().includes(n.split(' ')[0]!.toLowerCase() + ' ' + n.split(' ')[1]!.toLowerCase())) hallazgos.push(`${t}: nombre ${n}`)
      if (/"(puntaje|nombre|correo|nivel|score)"/.test(r.j)) hallazgos.push(`${t}: columna/clave de puntaje o nombre`)
    }
    const cols = await sql(`select column_name from information_schema.columns where table_schema='x100_masters' and table_name=$1`, [t])
    for (const c of cols) if (/^(nombre|puntaje|correo|email|nivel|score)$/.test(c.column_name)) hallazgos.push(`${t}: columna ${c.column_name}`)
  }
  ok(`${etiqueta} sobres/instalaciones/llaves/combinados (${total} filas): sin sha256 de correo, nombres ni puntajes`, hallazgos.length === 0 && total > 0, [...new Set(hallazgos)].slice(0, 5).join('; '))
}
await step('4', async () => {
  await barrido('4')
  const s = await sql(`select cifrado, cifrado_admin, copia_100x, aporte_100x, enviado, recibido, persona, esquema from x100_masters.sobres`)
  ok('4 cifrado empieza por s1.', s.length > 0 && s.every((r: any) => r.cifrado.startsWith('s1.')))
  ok('4 cifrado_admin empieza por s1. (cuando existe)', s.every((r: any) => r.cifrado_admin === null || r.cifrado_admin.startsWith('s1.')) && s.some((r: any) => r.cifrado_admin !== null))
  ok('4 copia_100x empieza por p1.', s.every((r: any) => r.copia_100x.startsWith('p1.')))
  ok('4 todos los sobres son esquema x100-masters/6 y persona = persona_k (64 hex distinto del sha256 del correo)', s.every((r: any) => r.esquema === 'x100-masters/6' && /^[0-9a-f]{64}$/.test(r.persona)))
  const t = await sql(`select count(*)::int n, count(*) filter (where enviado <> date_trunc('day', enviado) or recibido <> date_trunc('day', recibido))::int malos from x100_masters.sobres`)
  ok('4 enviado y recibido truncados al día en todas las filas', t[0].n > 0 && t[0].malos === 0, JSON.stringify(t[0]))
  const hoyRow = await sql(`select enviado::text e, recibido::text r from x100_masters.sobres where dia = $1::date limit 1`, [hoy])
  ok('4 (control) el instante real no está en claro: enviado enviado a las hh:mm queda a 00:00:00', /00:00:00/.test(hoyRow[0].e) && !AHORA.slice(11, 19).startsWith('00:00:00') ? true : /00:00:00/.test(hoyRow[0].e), hoyRow[0].e)
  await db.exec('set role anon')
  let denegado = false
  try {
    await db.query('select * from x100_masters.sobres limit 1')
  } catch (e: any) {
    denegado = /permission denied/.test(e.message)
  }
  await db.exec('reset role')
  ok('4 (control) anon no puede leer las tablas directamente', denegado)
})

// ═════ 5. global ═════════════════════════════════════════════════════════════════════════════════════════════
await step('5', async () => {
  const r = must(await rpc('x100_masters_global', { p_llave: tokens.i1 as string, p_interna: SECRETO }), 'global interna')
  ok('5 global con token interno y p_interna correcto devuelve filas de A (3 personas + el sobre de hace 35 días de a1)', r.filas.length === 4 && r.filas.every((f: any) => f.nombre === 'Cliente A' && f.empresa === empresaId.A), `filas=${r.filas.length}`)
  ok('5 la respuesta no lleva persona', r.filas.every((f: any) => !('persona' in f)))
  const { copias, omitidas } = G.abreFilas(PRIV, r.filas)
  ok('5 con la privada de prueba se abren todas las copias', copias.length === 4 && omitidas === 0, `copias=${copias.length} omitidas=${omitidas}`)
  ok('5 `org` es el nombre del servidor («Cliente A»), no el de la copia', copias.every((c: any) => c.org === 'Cliente A'))
  const hoyes = copias.filter((c: any) => c.dia === hoy)
  const c0 = hoyes[0]
  ok('5 la copia de hoy trae nivel real (potencial), ADN (talento) y áreas', hoyes.length === 3 && hoyes.every((c: any) => c.potencial !== null && typeof c.potencial.puntaje === 'number' && typeof c.potencial.nivel === 'string' && c.talento?.listo === true && c.talento.top.length === 2 && c.areas !== null && Object.keys(c.areas.a).length > 0), JSON.stringify(c0?.potencial) + JSON.stringify(c0?.talento) + JSON.stringify(c0?.areas)?.slice(0, 80))
  const planos = r.filas.map((f: any) => C.abreCon(PRIV, S.aadCopia(f.empresa, f.herramienta, String(f.dia).slice(0, 10)), f.copia_100x) as string)
  const correos = Object.values(emails)
  const toda = planos.join('\n')
  ok('5 la copia abierta (texto plano) no trae nombre ni correo ni su sha256', !Object.values(NOMBRES).some(n => toda.includes(n.split(' ')[0] as string)) && !correos.some(c => toda.includes(c) || toda.includes(sha(c))) && planos.every((p: string) => !/"nombre"/.test(p)))
  ok('5 la copia tiene seudo de 32 hex, sin persona', planos.every((p: string) => /^[0-9a-f]{32}$/.test(JSON.parse(p).seudo) && !('persona' in JSON.parse(p))))
  const cons = G.construyeGlobal(r, PRIV, hoy)
  ok('5 construyeGlobal arma el agregado sin omitidas', cons.omitidas === 0 || cons.omitidas === undefined, JSON.stringify(Object.keys(cons)).slice(0, 100))
  let x = await rpc('x100_masters_global', { p_llave: tokens.i1 as string, p_interna: 'ab'.repeat(32) })
  ok('5 p_interna incorrecto -> «no autorizado»', rechazo(x, /no autorizado/), errTxt(x))
  x = await rpc('x100_masters_global', { p_llave: tokens.i1 as string, p_interna: null })
  ok('5 p_interna nulo -> «no autorizado»', rechazo(x, /no autorizado/), errTxt(x))
  x = await rpc('x100_masters_global', { p_llave: tokens.a1 as string, p_interna: SECRETO })
  ok('5 token de A con el p_interna correcto -> «no autorizado»', rechazo(x, /no autorizado/), errTxt(x))
  x = await rpc('x100_masters_aportes', { p_llave: tokens.a1 as string, p_interna: SECRETO })
  ok('5 aportes con token de A -> «no autorizado»', rechazo(x, /no autorizado/), errTxt(x))
  x = await rpc('x100_masters_combina', { p_llave: tokens.a1 as string, p_interna: SECRETO, p_filas: [] })
  ok('5 combina con token de A -> «no autorizado»', rechazo(x, /no autorizado/), errTxt(x))
  x = await rpc('x100_masters_global', { p_llave: tokens.i1 as string })
  ok('5 la firma vieja global(p_llave) ya no existe', !x.ok && /does not exist|no function/i.test(x.err), errTxt(x))
})

// ═════ 6. Perfil combinado ═══════════════════════════════════════════════════════════════════════════════════
const dual: Record<string, any> = {}
await step('6', async () => {
  // The profile is inserted BEFORE the accounts register (the install reads it at registration).
  await sql(`insert into x100_masters.perfiles (perfil, persona) values ('11111111-1111-4111-8111-111111111111', $1), ('11111111-1111-4111-8111-111111111111', $2)`, [sha(emails.dualA), sha(emails.dualI)])
  const altaA = must(await registra(K_A, emails.dualA, 'a.test', 'org-a'), 'alta dual A')
  const altaI = must(await registra(K_I, emails.dualI, 'x.test', 'org-i'), 'alta dual I')
  ok('6 las dos cuentas se registran DESPUÉS del perfil y la respuesta dice perfil=true', altaA.perfil === true && altaI.perfil === true)
  const inst = await sql(`select count(*)::int n from x100_masters.instalaciones where perfil = '11111111-1111-4111-8111-111111111111'`)
  ok('6 las dos instalaciones quedan con el perfil fijado en el alta', inst[0].n === 2, JSON.stringify(inst[0]))
  const ctxA = ctxDe(K_A, altaA.empresa_id, altaA.empresa, emails.dualA, true)
  const ctxI = ctxDe(K_I, altaI.empresa_id, altaI.empresa, emails.dualI, true)
  const sA = S.armaSobre(ctxA, hoy, AHORA, entradaDe(0, NOMBRES.dualA as string, aporteDe(6)))
  const sI = S.armaSobre(ctxI, hoy, AHORA, entradaDe(1, NOMBRES.dualI as string, aporteDe(14)))
  ok('6 el sobre trae aporte_100x (perfil=true)', typeof sA.aporte_100x === 'string' && typeof sI.aporte_100x === 'string')
  must(await envia(altaA.llave, [sA]), 'envia dual A')
  must(await envia(altaI.llave, [sI]), 'envia dual I')
  const guardados = await sql(`select count(*)::int n from x100_masters.sobres where aporte_100x is not null`)
  ok('6 el servidor guarda aporte_100x de las dos cuentas con perfil', guardados[0].n === 2, JSON.stringify(guardados[0]))
  const sinPerfil = await sql(`select count(*)::int n from x100_masters.sobres s join x100_masters.instalaciones i using (empresa, persona) where i.perfil is null and s.aporte_100x is not null`)
  ok('6 ninguna cuenta sin perfil tiene aporte_100x', sinPerfil[0].n === 0)
  const ap = must(await rpc('x100_masters_aportes', { p_llave: tokens.i1 as string, p_interna: SECRETO }), 'aportes')
  ok('6 aportes devuelve 1 perfil con 2 cuentas, cada una con su aporte', ap.perfiles.length === 1 && ap.perfiles[0].cuentas.length === 2 && ap.perfiles[0].cuentas.every((c: any) => c.aportes.length === 1), JSON.stringify(ap).slice(0, 200))
  const { filas, perfiles, cuentas, omitidas } = M.calculaCombinados(ap, PRIV, Date.now())
  ok('6 calculaCombinados abre los 2 aportes y sella 2 filas c1.', perfiles === 1 && cuentas === 2 && omitidas === 0 && filas.length === 2 && filas.every((f: any) => f.cifrado.startsWith('c1.')), `perfiles=${perfiles} cuentas=${cuentas} omitidas=${omitidas}`)
  const cb = must(await rpc('x100_masters_combina', { p_llave: tokens.i1 as string, p_interna: SECRETO, p_filas: filas }), 'combina')
  ok('6 combina guarda 2 filas', cb.guardados === 2, JSON.stringify(cb))
  const eqA = must(await rpc('x100_masters_equipo2', { p_llave: altaA.llave }), 'equipo2 dual A')
  const eqI = must(await rpc('x100_masters_equipo2', { p_llave: altaI.llave }), 'equipo2 dual I')
  const pkA = pkOf(K_A, emails.dualA)
  const pkI = pkOf(K_I, emails.dualI)
  const cA = S.abreCombinado(K_A, altaA.empresa_id, pkA, eqA.combinado, PARA)
  const cI = S.abreCombinado(K_I, altaI.empresa_id, pkI, eqI.combinado, PARA)
  ok('6 la instalación de A abre el combinado c1. con abreCombinado (2 cuentas)', cA !== null && cA.cuentas === 2 && typeof cA.puntaje === 'number', JSON.stringify(cA))
  ok('6 la instalación interna también abre el suyo y es el mismo puntaje', cI !== null && cI.puntaje === cA?.puntaje, JSON.stringify(cI))
  ok('6 el combinado de una cuenta no abre en la otra (AAD de empresa/persona)', S.abreCombinado(K_I, altaA.empresa_id, pkA, eqA.combinado, PARA) === null && S.abreCombinado(K_A, altaI.empresa_id, pkI, eqI.combinado, PARA) === null)
  const propio = E.construyeEquipo({ ...eqA }, [K_A], cA)
  ok('6 construyeEquipo con el combinado propio marca «combinado» en la fila yo', propio.team.personas.find((p: any) => p.yo)?.combinado?.cuentas === 2)
  // Negative cases.
  const par = C.parDeInstalacion(K_A, pkA)
  const aadC = S.aadCombinado(altaA.empresa_id, pkA)
  const claro = JSON.stringify({ puntaje: 99, nivel: 'x', categorias: {}, cuentas: 2 })
  const p1 = C.sellaPara(par.publica, C.semillaDe(K_A), aadC, claro)
  ok('6 un combinado p1. (sellable por cualquiera con la pública) NO abre', S.abreCombinado(K_A, altaA.empresa_id, pkA, p1, PARA) === null)
  const tercero = C.sellaC1(PRIV_3RD, par.publica, aadC, claro)
  ok('6 un c1. sellado por un tercero (otra privada) NO abre', S.abreCombinado(K_A, altaA.empresa_id, pkA, tercero, PARA) === null)
  ok('6 (control) el c1. sellado por 100x con ese AAD sí abre', S.abreCombinado(K_A, altaA.empresa_id, pkA, C.sellaC1(PRIV, par.publica, aadC, claro), PARA)?.puntaje === 99)
  ok('6 un c1. con AAD de otra persona NO abre', S.abreCombinado(K_A, altaA.empresa_id, pkA, C.sellaC1(PRIV, par.publica, S.aadCombinado(altaA.empresa_id, 'f'.repeat(64)), claro), PARA) === null)
  const rp1 = await rpc('x100_masters_combina', { p_llave: tokens.i1 as string, p_interna: SECRETO, p_filas: [{ empresa: altaA.empresa_id, persona: pkA, cifrado: p1 }] })
  ok('6 combina rechaza un cifrado p1. en el servidor («fila no válida: cifrado»)', rechazo(rp1, /fila no válida: cifrado/), errTxt(rp1))
  const rx = await rpc('x100_masters_combina', { p_llave: tokens.i1 as string, p_interna: SECRETO, p_filas: [{ empresa: altaA.empresa_id, persona: 'e'.repeat(64), cifrado: tercero }] })
  ok('6 combina rechaza una instalación desconocida', rechazo(rx, /instalación desconocida/), errTxt(rx))
  // A third party's c1. does pass the server (it cannot verify it) but the install ignores it: the end-to-end defence is the client's.
  const a2 = must(await rpc('x100_masters_equipo2', { p_llave: tokens.a2 as string }), 'equipo2 a2')
  const pkA2 = pkOf(K_A, emails.a2)
  const t3 = C.sellaC1(PRIV_3RD, C.parDeInstalacion(K_A, pkA2).publica, S.aadCombinado(empresaId.A, pkA2), claro)
  const ins = await rpc('x100_masters_combina', { p_llave: tokens.i1 as string, p_interna: SECRETO, p_filas: [{ empresa: empresaId.A, persona: pkA2, cifrado: t3 }] })
  const a2b = must(await rpc('x100_masters_equipo2', { p_llave: tokens.a2 as string }), 'equipo2 a2 b')
  ok('6 un c1. de un tercero que el servidor deja pasar, la instalación lo ignora', ins.ok && S.abreCombinado(K_A, empresaId.A, pkA2, a2b.combinado, PARA) === null && a2.combinado === null, errTxt(ins))
  Object.assign(dual, { altaA, altaI })
})

// ═════ 7. Dos organizaciones en un mismo equipo ══════════════════════════════════════════════════════════════
await step('7', async () => {
  const h = sha(emails.shared)
  await sql(`insert into x100_masters.aceptados (empresa, persona) values ($1, $3), ($2, $3)`, [empresaId.A, empresaId.B, h])
  const altaA = must(await registra(K_A, emails.shared, 'gmail.test', 'org-a'), 'alta shared A')
  const altaB = must(await registra(K_B, emails.shared, 'gmail.test', 'org-b'), 'alta shared B')
  ok('7 la misma persona/correo cae en cada empresa según organización', altaA.empresa_id === empresaId.A && altaB.empresa_id === empresaId.B, `${altaA.empresa} / ${altaB.empresa}`)
  const pkA = pkOf(K_A, emails.shared)
  const pkB = pkOf(K_B, emails.shared)
  ok('7 persona_k distintas con llaves distintas (mismo correo)', pkA !== pkB && /^[0-9a-f]{64}$/.test(pkA) && /^[0-9a-f]{64}$/.test(pkB))
  const sA = S.armaSobre(ctxDe(K_A, altaA.empresa_id, altaA.empresa, emails.shared, false), hoy, AHORA, entradaDe(0, NOMBRES.sharedA as string))
  const sB = S.armaSobre(ctxDe(K_B, altaB.empresa_id, altaB.empresa, emails.shared, false), hoy, AHORA, entradaDe(1, NOMBRES.sharedB as string))
  must(await envia(altaA.llave, [sA]), 'envia shared A')
  must(await envia(altaB.llave, [sB]), 'envia shared B')
  const aadA = S.aadDe(altaA.empresa_id, pkA, 'claude-code', hoy, 'cifrado')
  const aadB = S.aadDe(altaB.empresa_id, pkB, 'claude-code', hoy, 'cifrado')
  ok('7 cada llave abre lo suyo', C.abre([K_A], aadA, sA.cifrado) !== null && C.abre([K_B], aadB, sB.cifrado) !== null)
  ok('7 ninguna abre lo de la otra (ni con el AAD de la otra)', C.abre([K_B], aadA, sA.cifrado) === null && C.abre([K_A], aadB, sB.cifrado) === null && C.abre([K_A], aadA, sB.cifrado) === null && C.abre([K_B], aadB, sA.cifrado) === null)
  const eqB = must(await rpc('x100_masters_equipo2', { p_llave: altaB.llave }), 'equipo2 B')
  const eqA = must(await rpc('x100_masters_equipo2', { p_llave: altaA.llave }), 'equipo2 A')
  ok('7 equipo2 de B solo trae filas de B (1 persona), el de A trae las 6 de A', eqB.filas.length === 1 && eqB.empresa === 'Cliente B' && eqA.filas.length === 5, `B=${eqB.filas.length} A=${eqA.filas.length}`)
  ok('7 el equipo de B no abre con K_A y sí con K_B', E.construyeEquipo(eqB, [K_A]).abiertas === 0 && E.construyeEquipo(eqB, [K_B]).abiertas === 1)
  ok('7 el equipo de A (5 personas de A: a1-a3, dualA, shared) abre con K_A y no con K_B', E.construyeEquipo(eqA, [K_A]).abiertas === 5 && E.construyeEquipo(eqA, [K_B]).abiertas === 0, `abiertas=${E.construyeEquipo(eqA, [K_A]).abiertas}`)
  await barrido('4b (tras pasos 6 y 7, ya con combinados)')
  const cm = await sql(`select cifrado from x100_masters.combinados`)
  ok('4b combinados.cifrado empieza por c1.', cm.length >= 2 && cm.every((r: any) => r.cifrado.startsWith('c1.')))
})

// ═════ 8. Límites ════════════════════════════════════════════════════════════════════════════════════════════
await step('8', async () => {
  const ctx = ctxDe(K_A, empresaId.A as string, 'Cliente A', emails.a1, false)
  const s = S.armaSobre(ctx, hoy, AHORA, entradaDe(0, 'Ximena Quispe'))
  let r = await envia(tokens.a1 as string, [{ ...s, herramienta: 'otra-herramienta' }])
  ok('8 herramienta distinta de claude-code -> rechazada', rechazo(r, /herramienta/), errTxt(r))
  r = await envia(tokens.a1 as string, [{ ...s, cifrado: `s1.${'A'.repeat(120_001)}` }])
  ok('8 campo cifrado > 120 kB -> rechazado', rechazo(r, /campo no cifrado o demasiado grande/), errTxt(r))
  r = await envia(tokens.a1 as string, [{ ...s, copia_100x: `p1.${'A'.repeat(120_001)}` }])
  ok('8 copia_100x > 120 kB -> rechazado', rechazo(r, /campo no cifrado o demasiado grande/), errTxt(r))
  r = await envia(tokens.a1 as string, [{ ...s, cifrado: 'texto en claro {"nombre":"X"}' }])
  ok('8 campo sin prefijo s1./p1. -> rechazado', rechazo(r, /campo no cifrado/), errTxt(r))
  r = await envia(tokens.a1 as string, [{ ...s, dia: dia(61) }])
  ok('8 día de hace 61 días -> «día fuera de rango»', rechazo(r, /fuera de rango/), errTxt(r))
  r = await envia(tokens.a1 as string, [s])
  ok('8 (control) el mismo sobre sin alterar sí pasa', r.ok && r.v.guardados === 1, errTxt(r))
  // A 0.7 token: inserted by hand in `llaves` without `verificada`.
  const tok = 'c0ffee'.repeat(10) + 'abcd'
  await sql(`insert into x100_masters.llaves (llave, persona, empresa) values (encode(extensions.digest($1::text, 'sha256'), 'hex'), $2, $3)`, [tok, pkOf(K_A, emails.rnd), empresaId.A])
  const v = await sql(`select verificada from x100_masters.llaves where llave = encode(extensions.digest($1::text, 'sha256'), 'hex')`, [tok])
  ok('8 (control) el token insertado a mano queda con verificada=false', v[0].verificada === false)
  for (const [fn, args] of [
    ['x100_masters_envia', { p_llave: tok, p_sobres: [s] }],
    ['x100_masters_equipo2', { p_llave: tok }],
    ['x100_masters_global', { p_llave: tok, p_interna: SECRETO }],
    ['x100_masters_aportes', { p_llave: tok, p_interna: SECRETO }],
    ['x100_masters_combina', { p_llave: tok, p_interna: SECRETO, p_filas: [] }],
  ] as [string, Record<string, unknown>][]) {
    const x = await rpc(fn, args)
    ok(`8 token 0.7 (sin verificada) en ${fn} -> «llave no válida»`, rechazo(x, /llave no válida/), errTxt(x))
  }
})

console.log(fails === 0 ? '\nTODO OK' : `\n${fails} FALLA(S)`)
process.exit(fails === 0 ? 0 : 1)
