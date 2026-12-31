// End-to-end test of the 0.8 client<->server contract against a LOCAL Postgres (pglite + pgcrypto). Nothing touches production.
// The client side is the REAL code of plugins/x100-masters/hooks (cripto, sobres, equipo, global, combinado, hash); the server side is
// deploy/sql/0001..0013 (+ 0015 in section 11) applied to a fresh database; the RPC calls use the same parameter names as register.tsx.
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
const files = [...readdirSync(SQL).filter(f => /^00(0[1-9]|10|11)_x100/.test(f)).sort(), '0012_x100_masters_seguridad.sql', '0013_x100_masters_abierta.sql'] // 0014 está sustituida y nunca se aplicó; 0015 se aplica en la sección 11 (con empresas ya existentes, para probar el relleno)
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
  const call = keys.map((k, i) => `${k} => $${i + 1}::${k === 'p_sobres' || k === 'p_filas' || k === 'p_personas' ? 'jsonb' : 'text'}`).join(', ')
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
  ok('3 con p_rol=admin se abre cifrado_admin (consumo; 0.10 D7: ya sin resumen); sin rol no', eqAdmin.team.admin === true && eqAdmin.team.personas.every((p: any) => p.consumo !== null && p.consumo !== undefined) && eq.team.personas.every((p: any) => p.consumo === undefined || p.consumo === null))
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
  const sA = { ...S.armaSobre(ctxA, hoy, AHORA, entradaDe(0, NOMBRES.dualA as string, aporteDe(6))), aporte_100x: S.sellaAporte(ctxA, hoy, { persona: ctxA.abierta ?? ctxA.persona, ...aporteDe(6) }) } // 0.10: el sobre ya no lleva aporte; se sella aparte para el trabajo de combinar que sigue en el servidor
  const sI = { ...S.armaSobre(ctxI, hoy, AHORA, entradaDe(1, NOMBRES.dualI as string, aporteDe(14))), aporte_100x: S.sellaAporte(ctxI, hoy, { persona: ctxI.abierta ?? ctxI.persona, ...aporteDe(14) }) }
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

// ═════ 9. 0.9.0: alta abierta (persona sola y organización por autoservicio) ═══════════════════════════════════════════
await step('9', async () => {
  const KS1 = key(91)
  const KS2 = key(92)
  const solo = async (llave: any, correo: string) => {
    const pk = pkOf(llave, correo)
    return { pk, r: await rpc('x100_masters_registro_solo', { p_persona: pk, p_clave_publica: S.clavePublica(llave, pk) }) }
  }
  const s1 = await solo(KS1, 'solo.uno@gmail.test')
  const t1 = must(s1.r, 'registro_solo 1')
  ok('9 registro_solo entrega un token de la Comunidad sin llave de empresa', t1.empresa === 'Comunidad' && typeof t1.llave === 'string' && t1.solo === true && t1.interna === false)
  let r: R = await rpc('x100_masters_registro_solo', { p_persona: 'no-es-hex', p_clave_publica: 'x' })
  ok('9 registro_solo con persona mal formada -> rechazado', rechazo(r, /persona no válida/), errTxt(r))
  const ctxSolo = (llave: any, pk: string, correo: string, empresa: string) => ({ llave, empresaId: empresa, empresa: 'Comunidad', persona: pk, abierta: sha(correo), perfil: false, version: '0.9.0', solo: true, para: PARA })
  const sobre1 = S.armaSobre(ctxSolo(KS1, s1.pk, 'solo.uno@gmail.test', t1.empresa_id), hoy, AHORA, entradaDe(0, 'Solo Uno'))
  ok('9 el sobre solo no lleva cifrado_admin ni aporte', sobre1.cifrado_admin === undefined && sobre1.aporte_100x === undefined)
  r = await envia(t1.llave, [sobre1])
  ok('9 el token de la Comunidad envía su sobre', r.ok && r.v.guardados === 1, errTxt(r))
  const fila = await sql(`select persona, cifrado, cifrado_admin, copia_100x from x100_masters.sobres where empresa = $1`, [t1.empresa_id])
  ok('9 la base guarda persona_k (no el sha256 ni el correo) y nada en cifrado_admin', fila.length === 1 && fila[0].persona === s1.pk && fila[0].persona !== sha('solo.uno@gmail.test') && fila[0].cifrado_admin === null)
  ok('9 nada legible: ni el nombre ni el correo aparecen en la fila', !JSON.stringify(fila).includes('Solo Uno') && !JSON.stringify(fila).includes('solo.uno'))
  const s2 = await solo(KS2, 'solo.dos@gmail.test')
  const t2 = must(s2.r, 'registro_solo 2')
  r = await envia(t2.llave, [S.armaSobre(ctxSolo(KS2, s2.pk, 'solo.dos@gmail.test', t2.empresa_id), hoy, AHORA, entradaDe(1, 'Solo Dos'))])
  ok('9 una segunda persona sola envía', r.ok && r.v.guardados === 1, errTxt(r))
  const eq = must(await rpc('x100_masters_equipo2', { p_llave: t1.llave, p_rol: 'owner' }), 'equipo2 solo')
  ok('9 equipo2 a una persona sola: solo su fila, y nunca admin aunque declare owner', eq.filas.length === 1 && eq.filas[0].yo === true && eq.admin === false && eq.filas[0].cifrado_admin === undefined, JSON.stringify(eq).slice(0, 160))
  r = await rpc('x100_masters_global', { p_llave: t1.llave, p_interna: SECRETO })
  ok('9 la persona sola no abre global', rechazo(r, /no autorizado/), errTxt(r))
  const gl = must(await rpc('x100_masters_global', { p_llave: tokens.i1 as string, p_interna: SECRETO }), 'global interna')
  const deComunidad = (gl.filas as any[]).filter(f => f.empresa === t1.empresa_id)
  ok('9 100x ve a la Comunidad como una empresa más, con su nombre del servidor', deComunidad.length === 2 && deComunidad.every(f => f.nombre === 'Comunidad' && !('persona' in f)), JSON.stringify(deComunidad).slice(0, 120))
  const copiaAbre = deComunidad.map(f => C.abreCon(PRIV, S.aadCopia(f.empresa, f.herramienta, f.dia), f.copia_100x))
  ok('9 100x abre la copia anónima de la Comunidad con su llave privada', copiaAbre.every(c => c !== null && JSON.parse(c).puntaje !== undefined && !('nombre' in JSON.parse(c)) && !('correo' in JSON.parse(c))))
  // Five tokens per person: the sixth retires the oldest.
  for (let i = 0; i < 5; i++) await solo(KS1, 'solo.uno@gmail.test')
  const vivos = await sql(`select count(*)::int n from x100_masters.llaves where persona = $1 and not revocada`, [s1.pk])
  ok('9 hasta cinco tokens vivos por persona sola', vivos[0].n === 5, JSON.stringify(vivos))

  // Organization by self-service.
  const KN = key(33)
  const org = (dom: string, o: string, ver: string) => rpc('x100_masters_alta_organizacion', { p_dominio: dom, p_organizacion: o, p_verificador: ver })
  const VN = C.verificadorHex(KN)
  r = await org('nueva.test', 'org-nueva-0001', VN)
  const pend = must(r, 'alta_organizacion')
  ok('9 alta_organizacion deja la empresa pendiente', pend.estado === 'pendiente' && typeof pend.empresa_id === 'string')
  const fe = await sql(`select nombre, estado, dominios, verificadores from x100_masters.empresas where id = $1`, [pend.empresa_id])
  ok('9 la fila pendiente lleva dominio, nombre y verificador (no la llave)', fe[0].estado === 'pendiente' && fe[0].dominios[0] === 'nueva.test' && fe[0].nombre === 'Nueva' && fe[0].verificadores[0] === VN)
  const antes = await registra(KN, 'jefa@nueva.test', 'nueva.test', 'org-nueva-0001')
  ok('9 una empresa pendiente no resuelve por dominio: registro2 responde empresa null y no da token', antes.ok && antes.v.empresa === null && antes.v.llave === undefined, errTxt(antes))
  r = await org('nueva.test', 'org-nueva-0001', VN)
  ok('9 repetir la solicitud de la misma organización no crea otra fila', r.ok && r.v.empresa_id === pend.empresa_id, errTxt(r))
  r = await org('a.test', 'org-otra-xxxx1', VN)
  ok('9 un dominio que ya es de una empresa activa responde «existe»', r.ok && r.v.estado === 'existe', errTxt(r))
  r = await org('gmail.com', 'org-gratis-01', VN)
  ok('9 un correo gratuito no se registra como empresa', rechazo(r, /gratuito/), errTxt(r))
  r = await org('nueva.test', 'corta', VN)
  ok('9 organización demasiado corta -> rechazada', rechazo(r, /organización no válida/), errTxt(r))
  r = await org('nueva.test', 'org-nueva-0002', 'xyz')
  ok('9 verificador mal formado -> rechazado', rechazo(r, /verificador no válido/), errTxt(r))
  r = await org('no es dominio', 'org-nueva-0003', VN)
  ok('9 dominio mal formado -> rechazado', rechazo(r, /dominio no válido/), errTxt(r))
  r = await org('nueva.test', 'x100-comunidad', VN)
  ok('9 no se puede pedir la organización de la Comunidad', rechazo(r, /organización no válida/) || (r.ok && r.v.estado === 'existe'), errTxt(r))
  // Approval by 100x (by hand), then the company works like any other.
  await sql(`update x100_masters.empresas set estado = 'activa' where id = $1`, [pend.empresa_id])
  const despues = await registra(KN, 'jefa@nueva.test', 'nueva.test', 'org-nueva-0001')
  ok('9 aprobada, el dominio resuelve y la llave de empresa abre el alta', despues.ok && despues.v.empresa === 'Nueva' && typeof despues.v.llave === 'string', errTxt(despues))
  const falsa = await registra(key(34), 'otra@nueva.test', 'nueva.test', 'org-nueva-0001')
  ok('9 aprobada, otra llave sigue sin entrar', rechazo(falsa, /llave de empresa no coincide/), errTxt(falsa))
  // Squatting: asking for a domain with a made-up organization leaves it pending and takes nothing from anyone.
  for (let i = 0; i < 29; i++) await org(`ajena${i}.test`, `org-ajena-${String(i).padStart(4, '0')}`, VN)
  r = await org('ajena-extra.test', 'org-ajena-9999', VN)
  ok('9 más de 30 solicitudes por hora (global) -> «demasiadas solicitudes»',rechazo(r, /demasiadas solicitudes/), errTxt(r))
  const ajenaReg = await registra(KN, 'gente@ajena3.test', 'ajena3.test', 'org-ajena-0003')
  ok('9 un dominio pedido por un tercero queda sin efecto hasta que 100x lo apruebe', ajenaReg.ok && ajenaReg.v.empresa === null, errTxt(ajenaReg))
})

// ═════ 11. 0.10.0 (0015): Score abierto (AFD D1–D16). Se aplica AQUÍ, con las empresas de 1–9 ya existentes ═══════════
await step('11', async () => {
  const { createHash } = await import('node:crypto')
  const huellaDe = (k: any): string => createHash('sha256').update(C.verificadorHex(k), 'utf8').digest('hex')
  const org = (dom: string, o: string, ver: string) => rpc('x100_masters_alta_organizacion', { p_dominio: dom, p_organizacion: o, p_verificador: ver })

  // Antes de 0015: una organización pendiente por el camino de 0013 (llave propia, para no chocar con las de la sección 9).
  const KP = key(120)
  await sql(`update x100_masters.empresas set solicitada = now() - interval '2 hours' where estado = 'pendiente'`)
  const pend = must(await org('pend.test', 'org-pend-00001', C.verificadorHex(KP)), 'alta_organizacion 0013')
  const cuentaTablas = async () => (await sql(`select (select count(*) from x100_masters.sobres)::int s, (select count(*) from x100_masters.llaves)::int l, (select count(*) from x100_masters.instalaciones)::int i, (select count(*) from x100_masters.empresas)::int e`))[0]
  const antes = await cuentaTablas()
  try {
    await db.exec(readFileSync(`${SQL}0015_x100_masters_abierto.sql`, 'utf8'))
  } catch (e: any) {
    ok('11 aplicar 0015_x100_masters_abierto.sql', false, e.message)
    return
  }
  ok('11 0015 se aplica sobre 0001-0013 con datos existentes', true)
  const despues = await cuentaTablas()
  ok('11 D15: la migración no borra ni cambia el número de sobres, llaves, instalaciones ni empresas', JSON.stringify(antes) === JSON.stringify(despues), `${JSON.stringify(antes)} vs ${JSON.stringify(despues)}`)

  // ── Relleno de las empresas que ya existían (D1, D2) ──
  const emp = await sql(`select id, nombre, interna, comunidad, verificadores, huellas, ve_100x, bloquea_combinado from x100_masters.empresas`)
  const conVer = emp.filter((e: any) => e.verificadores.length > 0)
  ok('11 toda empresa con verificador queda con una huella por verificador = sha256(utf8(verificador en hex))', conVer.length >= 5 && conVer.every((e: any) => e.huellas.length === e.verificadores.length && e.huellas.every((h: string, i: number) => h === createHash('sha256').update(e.verificadores[i], 'utf8').digest('hex'))), `${conVer.length}`)
  ok('11 la huella de A, B, la interna y la pendiente coincide con la calculada en el cliente', [['A', K_A], ['B', K_B], ['I', K_I]].every(([c, k]: any) => emp.find((e: any) => e.id === empresaId[c])?.huellas[0] === huellaDe(k)) && emp.find((e: any) => e.id === pend.empresa_id)?.huellas[0] === huellaDe(KP))
  ok('11 una empresa sin verificador queda sin huellas', emp.find((e: any) => e.id === empresaId.C)?.huellas.length === 0)
  const previas = emp.filter((e: any) => !e.interna && !e.comunidad)
  ok('11 D17: toda empresa previa (también la interna y la comunidad) queda en ve_100x = todo', previas.length >= 4 && emp.every((e: any) => e.ve_100x === 'todo'), emp.map((e: any) => e.ve_100x).join())
  ok('11 ninguna empresa previa bloquea el combinado', emp.every((e: any) => e.bloquea_combinado === false))

  // ── registro3 ──
  const reg3 = (llave: any, correo: string, over: Record<string, unknown> = {}) => {
    const pk = pkOf(llave, correo)
    const clave = S.clavePublica(llave, pk)
    return rpc('x100_masters_registro3', { p_persona: pk, p_clave_publica: clave, p_prueba: C.pruebaDe(llave, pk, clave), p_huella: huellaDe(llave), ...over })
  }
  const r3a = await reg3(K_A, 'r3.uno@a.test')
  ok('11 registro3 con la prueba y la huella buenas -> token, empresa_id, ve_100x y combina', r3a.ok && /^[0-9a-f]{64}$/.test(r3a.v.llave) && r3a.v.empresa_id === empresaId.A && r3a.v.empresa === 'Cliente A' && r3a.v.ve_100x === 'todo' && r3a.v.combina === true && r3a.v.perfil === false && r3a.v.interna === false, errTxt(r3a))
  const r3i = await reg3(K_I, 'r3.interna@x.test')
  ok('11 registro3 en la interna -> interna=true', r3i.ok && r3i.v.interna === true && r3i.v.ve_100x === 'todo', errTxt(r3i))
  const pkD = pkOf(K_A, 'r3.dos@a.test')
  let r: R = await reg3(K_A, 'r3.dos@a.test', { p_prueba: C.pruebaDe(K_B, pkD, S.clavePublica(K_A, pkD)) })
  ok('11 registro3 con prueba de otra llave -> «llave de empresa no coincide»', rechazo(r, /llave de empresa no coincide/), errTxt(r))
  r = await reg3(K_A, 'r3.dos@a.test', { p_prueba: '' })
  ok('11 registro3 sin prueba -> «llave de empresa no coincide»', rechazo(r, /llave de empresa no coincide/), errTxt(r))
  r = await reg3(key(121), 'r3.dos@a.test')
  ok('11 registro3 con una huella desconocida -> empresa null y sin token', r.ok && r.v.empresa === null && r.v.llave === undefined, errTxt(r))
  r = await reg3(K_A, 'r3.dos@a.test', { p_huella: 'xyz' })
  ok('11 registro3 con huella mal formada -> «huella no válida»', rechazo(r, /huella no válida/), errTxt(r))
  const r3p = await reg3(KP, 'jefa@pend.test')
  ok('11 registro3 funciona con una empresa que 0013 dejó «pendiente» (la llave es la prueba)', r3p.ok && r3p.v.empresa_id === pend.empresa_id && /^[0-9a-f]{64}$/.test(r3p.v.llave) && r3p.v.ve_100x === 'todo', errTxt(r3p))
  const r3r = await reg3(K_A, 'r3.uno@a.test')
  ok('11 registro3 repetido de la misma persona da otro token y no duplica la instalación', r3r.ok && r3r.v.llave !== r3a.v.llave && (await sql(`select count(*)::int n from x100_masters.instalaciones where empresa = $1 and persona = $2`, [empresaId.A, pkOf(K_A, 'r3.uno@a.test')]))[0].n === 1, errTxt(r3r))
  for (let i = 0; i < 6; i++) await reg3(K_A, 'r3.uno@a.test')
  const nVivos = (await sql(`select count(*)::int n from x100_masters.llaves where empresa = $1 and persona = $2 and not revocada`, [empresaId.A, pkOf(K_A, 'r3.uno@a.test')]))[0].n
  ok('11 registro3: hasta cinco tokens vivos por persona y empresa', nVivos === 5, String(nVivos))
  // el token de r3a se retiró con los reintentos: uno vivo nuevo para lo que sigue
  const tokA = must(await reg3(K_A, 'r3.uno@a.test'), 'registro3 A token').llave as string

  // ── alta_org ──
  const KO = key(122)
  const KO2 = key(123)
  const KN0 = key(124)
  const alta = (nombre: string, ver: string, ve?: string) => rpc('x100_masters_alta_org', { p_nombre: nombre, p_verificador: ver, ...(ve === undefined ? {} : { p_ve_100x: ve }) })
  const ao = must(await alta('Org Abierta', C.verificadorHex(KO)), 'alta_org')
  ok('11 alta_org crea una empresa activa', ao.estado === 'activa' && typeof ao.empresa_id === 'string')
  const fo = (await sql(`select nombre, estado, dominios, verificadores, huellas, ve_100x, interna, comunidad from x100_masters.empresas where id = $1`, [ao.empresa_id]))[0]
  ok('11 la fila de alta_org: sin dominio, ve_100x por defecto = todo, huella y verificador de la llave, ni interna ni comunidad', fo.nombre === 'Org Abierta' && fo.estado === 'activa' && fo.dominios.length === 0 && fo.ve_100x === 'todo' && fo.huellas[0] === huellaDe(KO) && fo.verificadores[0] === C.verificadorHex(KO) && !fo.interna && !fo.comunidad, JSON.stringify(fo))
  r = await alta('Otro Nombre', C.verificadorHex(KO))
  ok('11 una segunda alta_org con el mismo verificador responde «existe» y no crea otra fila', r.ok && r.v.estado === 'existe' && r.v.empresa_id === ao.empresa_id && (await sql(`select count(*)::int n from x100_masters.empresas where huellas @> array[$1::text]`, [huellaDe(KO)]))[0].n === 1, errTxt(r))
  r = await alta('x', C.verificadorHex(KO2))
  ok('11 alta_org con nombre demasiado corto -> «nombre no válido»', rechazo(r, /nombre no válido/), errTxt(r))
  r = await alta('N'.repeat(61), C.verificadorHex(KO2))
  ok('11 alta_org con nombre de más de 60 caracteres -> «nombre no válido»', rechazo(r, /nombre no válido/), errTxt(r))
  for (const malo of ['nada', 'numeros', 'nombres', 'TODO', '']) {
    r = await alta('Org Dos', C.verificadorHex(KO2), malo)
    ok(`11 alta_org con ve_100x «${malo}» (valor viejo o fuera de lista) -> «ve_100x no válido»`, rechazo(r, /ve_100x no válido/), errTxt(r))
  }
  r = await alta('Org Dos', C.verificadorHex(KO2), 'basura')
  ok('11 alta_org con ve_100x fuera de lista -> «ve_100x no válido»', rechazo(r, /ve_100x no válido/), errTxt(r))
  r = await alta('Org Dos', 'xyz')
  ok('11 alta_org con verificador mal formado -> «verificador no válido»', rechazo(r, /verificador no válido/), errTxt(r))
  const ao2 = must(await alta('Org Organizacion', C.verificadorHex(KO2), 'organizacion'), 'alta_org organizacion')
  const aoN = must(await alta('Org Anonima', C.verificadorHex(KN0), 'anonimo'), 'alta_org anonimo')
  const ves = await sql(`select id, ve_100x from x100_masters.empresas where id in ($1, $2)`, [ao2.empresa_id, aoN.empresa_id])
  ok('11 alta_org respeta ve_100x pedido (organizacion, anonimo)', ves.find((x: any) => x.id === ao2.empresa_id)?.ve_100x === 'organizacion' && ves.find((x: any) => x.id === aoN.empresa_id)?.ve_100x === 'anonimo')
  const r3o = must(await reg3(KO, 'persona.uno@org.test'), 'registro3 org')
  ok('11 registro3 en la empresa creada por alta_org (ve_100x = todo)', r3o.empresa_id === ao.empresa_id && r3o.empresa === 'Org Abierta' && r3o.ve_100x === 'todo')
  const r3n = must(await reg3(KN0, 'persona.nada@org.test'), 'registro3 nada')
  ok('11 registro3 en la empresa con ve_100x = anonimo lo devuelve', r3n.ve_100x === 'anonimo')

  // ── envia: copia_100x según ve_100x (D2) ──
  const sobreDe = (llave: any, t: any, correo: string, nombre: string, k: number, ve?: string) => S.armaSobre({ ...ctxDe(llave, t.empresa_id, t.empresa, correo, false), ...(ve === undefined ? {} : { ve }) }, hoy, AHORA, entradaDe(k, nombre))
  // D17: the `anonimo` organization's copy is sealed by the client with an EMPTY company in the AAD (the server's `global` returns empresa = null).
  const sN = sobreDe(KN0, r3n, 'persona.nada@org.test', 'Persona Nada', 0, 'anonimo')
  ok('11 (control) el sobre que arma el cliente trae copia_100x', typeof sN.copia_100x === 'string')
  r = await envia(r3n.llave, [sN])
  ok('11 envia en una empresa con ve_100x = anonimo guarda el sobre', r.ok && r.v.guardados === 1, errTxt(r))
  const cN = (await sql(`select copia_100x, cifrado from x100_masters.sobres where empresa = $1`, [aoN.empresa_id]))[0]
  ok('11 envia ya no descarta copia_100x en ningún nivel (anonimo): se guarda p1. y el cifrado de la empresa también', cN.copia_100x?.startsWith('p1.') && cN.cifrado.startsWith('s1.'), String(cN.copia_100x).slice(0, 8))
  const sO = sobreDe(KO, r3o, 'persona.uno@org.test', 'Persona Uno', 1)
  r = await envia(r3o.llave, [sO])
  const cO = (await sql(`select copia_100x from x100_masters.sobres where empresa = $1`, [ao.empresa_id]))[0]
  ok('11 con ve_100x = todo copia_100x se guarda (p1.)', r.ok && cO.copia_100x.startsWith('p1.'), errTxt(r))
  const sNum = sobreDe(K_A, r3a.v, 'r3.uno@a.test', 'Persona R3', 2)
  r = await envia(tokA, [sNum])
  const cNum = (await sql(`select copia_100x from x100_masters.sobres where empresa = $1 and persona = $2`, [empresaId.A, pkOf(K_A, 'r3.uno@a.test')]))[0]
  ok('11 con ve_100x = todo copia_100x se guarda (lo que lleva la copia lo decide el cliente)', r.ok && cNum.copia_100x.startsWith('p1.'), errTxt(r))
  const gl = must(await rpc('x100_masters_global', { p_llave: tokens.i1 as string, p_interna: SECRETO }), 'global')
  const fs = gl.filas as any[]
  const anon = fs.filter(f => f.empresa === null)
  ok('11 global: la empresa con ve_100x = anonimo llega con empresa=null y nombre=null (con su copia); la de todo conserva empresa y nombre', anon.length === 1 && anon[0].nombre === null && anon[0].copia_100x === cN.copia_100x && !fs.some(f => f.empresa === aoN.empresa_id) && fs.some(f => f.empresa === ao.empresa_id && f.nombre === 'Org Abierta') && fs.filter(f => f.empresa !== null).every(f => typeof f.nombre === 'string'), JSON.stringify(anon).slice(0, 160))
  const filaAnon = { ...anon[0], copia_100x: C.sellaPara(PARA, new Uint8Array(32).fill(9), S.aadCopia('', 'claude-code', anon[0].dia), JSON.stringify({ org: '', seudo: 'anon-1', puntaje: 50, nivel: 'x', categorias: {}, niveles: {}, dia: anon[0].dia })) }
  ok('11 global: la copia anonima que arma el cliente (AAD vacío) se abre tal como la entrega el servidor, sin organización ni nombre', G.abreFilas(PRIV, anon).copias.length === 1 && G.abreFilas(PRIV, anon).omitidas === 0 && G.abreFilas(PRIV, anon).copias[0].org === '' && G.abreFilas(PRIV, anon).copias[0].nombre === undefined)
  ok('11 global: una copia anonima sellada con el id de la empresa en el AAD no se abre', G.abreFilas(PRIV, [{ ...anon[0], copia_100x: C.sellaPara(PARA, new Uint8Array(32).fill(9), S.aadCopia(aoN.empresa_id, 'claude-code', anon[0].dia), '{}') }]).omitidas === 1)
  ok('11 global: una fila anonima sellada a mano con AAD vacío también se abre', G.abreFilas(PRIV, [filaAnon]).copias.length === 1)
  ok('11 global: el nombre de la empresa anonima no aparece en ningún campo', !JSON.stringify(fs).includes('Org Anonima'))

  // ── equipo2 ──
  let eq = must(await rpc('x100_masters_equipo2', { p_llave: r3o.llave }), 'equipo2')
  ok('11 equipo2 devuelve ve_100x y combina', eq.ve_100x === 'todo' && eq.combina === true && eq.filas.length === 1 && E.construyeEquipo(eq, [KO]).abiertas === 1, JSON.stringify([eq.ve_100x, eq.combina]))
  await sql(`update x100_masters.empresas set bloquea_combinado = true, ve_100x = 'anonimo' where id = $1`, [ao.empresa_id])
  eq = must(await rpc('x100_masters_equipo2', { p_llave: r3o.llave }), 'equipo2 b')
  const rr = must(await reg3(KO, 'persona.uno@org.test'), 'registro3 b')
  ok('11 equipo2 y registro3 siguen el cambio de 100x (bloquea_combinado, ve_100x)', eq.combina === false && eq.ve_100x === 'anonimo' && rr.combina === false && rr.ve_100x === 'anonimo', JSON.stringify([eq.ve_100x, eq.combina, rr.ve_100x, rr.combina]))
  await sql(`update x100_masters.empresas set bloquea_combinado = false, ve_100x = 'todo' where id = $1`, [ao.empresa_id])


  // ── D21: visores (lista de personas con la vista de admin de toda la organización) ──
  const tokVis = r3o.llave as string
  const vp = (n: string) => pkOf(KO, `${n}@org.test`)
  const regO = async (n: string) => must(await reg3(KO, `${n}@org.test`), `registro3 ${n}`)
  const visDos = await regO('visor.dos')
  const visTres = await regO('visor.tres')
  for (const [t, n, k] of [[visDos, 'visor.dos', 5], [visTres, 'visor.tres', 6]] as [any, string, number][]) {
    must(await envia(t.llave, [sobreDe(KO, t, `${n}@org.test`, n, k)]), `envia ${n}`)
  }
  const visores = (t: string, rol: string | null, lista: unknown) => rpc('x100_masters_visores', { p_llave: t, p_rol: rol, p_personas: lista })
  const listaDb = async () => (await sql(`select persona from x100_masters.visores where empresa = $1 order by persona`, [ao.empresa_id])).map((x: any) => x.persona as string)
  const H64 = (c: string) => c.repeat(64)
  r = await visores(tokVis, null, [H64('a')])
  ok('11 visores sin rol -> «solo owner o admin»', rechazo(r, /solo owner o admin/), errTxt(r))
  r = await visores(tokVis, 'member', [H64('a')])
  ok('11 visores con un rol que no es owner/admin -> «solo owner o admin»', rechazo(r, /solo owner o admin/), errTxt(r))
  ok('11 visores rechazado no cambia nada', (await listaDb()).length === 0)
  r = await visores('ff'.repeat(32), 'owner', [])
  ok('11 visores con un token desconocido -> «llave no válida»', rechazo(r, /llave no válida/), errTxt(r))
  const malas: [string, unknown][] = [['no es un arreglo', { a: 1 }], ['cadena suelta', JSON.stringify(H64('a'))], ['null', null], ['elemento corto', ['abc']], ['elemento en mayúsculas', [H64('A')]], ['elemento no hex', [H64('g')]], ['elemento de 65', [H64('a') + 'a']], ['elemento número', [123]], ['elemento nulo', [null]], ['una buena y una mala', [H64('a'), 'xyz']], ['201 entradas', Array.from({ length: 201 }, (_, i) => i.toString(16).padStart(64, '0'))]]
  for (const [que, l] of malas) {
    r = await visores(tokVis, 'owner', l)
    ok(`11 visores con lista mala (${que}) -> «lista no válida»`, rechazo(r, /lista no válida/), errTxt(r))
  }
  ok('11 ninguna lista mala dejó rastro (la tabla sigue vacía)', (await listaDb()).length === 0)
  r = await visores(tokVis, 'owner', Array.from({ length: 200 }, (_, i) => i.toString(16).padStart(64, '0')))
  ok('11 visores acepta exactamente 200 entradas', r.ok && r.v.visores === 200, errTxt(r))
  const KV = key(134)
  const pkV = pkOf(KV, 'visor.comunidad@gmail.test')
  const rsV = must(await rpc('x100_masters_registro_solo', { p_persona: pkV, p_clave_publica: S.clavePublica(KV, pkV) }), 'registro_solo visores')
  r = await visores(rsV.llave, 'owner', [H64('a')])
  ok('11 visores desde la empresa comunidad -> «no es de una organización»', rechazo(r, /no es de una organización/), errTxt(r))
  ok('11 visores de la comunidad no guarda nada', (await sql(`select count(*)::int n from x100_masters.visores where empresa = $1`, [rsV.empresa_id]))[0].n === 0)
  const adminDe = async (t: string) => { const e = must(await rpc('x100_masters_equipo2', { p_llave: t }), 'equipo2 visor'); return { admin: e.admin, con: e.filas.filter((f: any) => f.cifrado_admin !== undefined).length, n: e.filas.length } }
  const a0 = await adminDe(visDos.llave)
  ok('11 antes de listarlo, un miembro sin rol no es admin ni recibe cifrado_admin', a0.admin === false && a0.con === 0 && a0.n >= 3, JSON.stringify(a0))
  r = await visores(tokVis, 'owner', [vp('visor.dos'), vp('visor.dos'), H64('b')])
  ok('11 visores reemplaza la lista y quita duplicados (2 distintos de 3 enviados)', r.ok && r.v.visores === 2, errTxt(r))
  ok('11 la lista quedó en la tabla (sustituyó a las 200)', JSON.stringify(await listaDb()) === JSON.stringify([vp('visor.dos'), H64('b')].sort()), String((await listaDb()).length))
  const aD = await adminDe(visDos.llave)
  ok('11 equipo2: la persona listada es admin y todas sus filas traen cifrado_admin', aD.admin === true && aD.con === aD.n && aD.n >= 3, JSON.stringify(aD))
  const aT = await adminDe(visTres.llave)
  ok('11 equipo2: otra persona de la misma organización (no listada) no es admin', aT.admin === false && aT.con === 0, JSON.stringify(aT))
  const aO = await adminDe(tokVis)
  ok('11 equipo2: quien fijó la lista no es admin por haberla fijado (sin rol ni estar listado)', aO.admin === false && aO.con === 0, JSON.stringify(aO))
  const eqCom = must(await rpc('x100_masters_equipo2', { p_llave: rsV.llave }), 'equipo2 comunidad')
  ok('11 equipo2 de la comunidad nunca es admin', eqCom.admin === false)
  r = await visores(tokVis, 'admin', [vp('visor.tres')])
  ok('11 visores con rol admin reemplaza otra vez (1 entrada)', r.ok && r.v.visores === 1, errTxt(r))
  ok('11 tras reemplazar: el visor anterior pierde el admin y el nuevo lo gana', (await adminDe(visDos.llave)).admin === false && (await adminDe(visTres.llave)).admin === true)
  const otraOrg = must(await reg3(K_A, 'visor.ajeno@a.test'), 'registro3 A visor')
  must(await visores(tokVis, 'primary_owner', [pkOf(K_A, 'visor.ajeno@a.test')]), 'visores primary_owner')
  ok('11 visores con primary_owner funciona; un persona_k listado en la organización O no da admin en la A', (await adminDe(visTres.llave)).admin === false && (await adminDe(otraOrg.llave)).admin === false && (await sql(`select count(*)::int n from x100_masters.visores where empresa = $1`, [ao.empresa_id]))[0].n === 1)
  r = await visores(tokVis, 'owner', [])
  ok('11 visores con lista vacía la borra y responde 0', r.ok && r.v.visores === 0 && (await listaDb()).length === 0, errTxt(r))
  ok('11 con la lista vacía nadie es admin por visores', (await adminDe(visTres.llave)).admin === false)
  r = await rpc('x100_masters_equipo2', { p_llave: visTres.llave, p_rol: 'owner' })
  ok('11 (control) el rol owner declarado en equipo2 sigue dando admin sin lista', r.ok && r.v.admin === true, errTxt(r))

  // ── D12: tope de personas ──
  const cuenta = async () => (await sql(`select count(*)::int n from (select distinct empresa, persona from x100_masters.llaves where not revocada) u`))[0].n as number
  const tope = await cuenta()
  await sql(`update x100_masters.parametros set valor = $1::jsonb where clave = 'tope_personas'`, [JSON.stringify(tope)])
  r = await reg3(K_A, 'tope.nuevo@a.test')
  ok('11 D12: con el tope lleno, registro3 de una persona nueva -> «cupo lleno»', rechazo(r, /cupo lleno/), errTxt(r))
  const KT = key(130)
  const pkT = pkOf(KT, 'tope.solo@gmail.test')
  r = await rpc('x100_masters_registro_solo', { p_persona: pkT, p_clave_publica: S.clavePublica(KT, pkT) })
  ok('11 D12: registro_solo de una persona nueva -> «cupo lleno»', rechazo(r, /cupo lleno/), errTxt(r))
  r = await registra(K_A, 'tope.dos@a.test', 'a.test', 'org-a')
  ok('11 D12: registro2 de una persona nueva -> «cupo lleno»', rechazo(r, /cupo lleno/), errTxt(r))
  r = await reg3(K_A, 'r3.uno@a.test')
  ok('11 D12: una persona que ya tiene alta sigue pudiendo registrarse (registro3)', r.ok && typeof r.v.llave === 'string', errTxt(r))
  r = await registra(K_A, emails.a1, 'a.test', 'org-a')
  ok('11 D12: una persona que ya tiene alta sigue pudiendo registrarse (registro2)', r.ok && typeof r.v.llave === 'string', errTxt(r))
  await sql(`update x100_masters.parametros set valor = '30000'::jsonb where clave = 'tope_personas'`)
  r = await reg3(K_A, 'tope.nuevo@a.test')
  ok('11 D12: restaurado el tope, la persona nueva entra', r.ok && typeof r.v.llave === 'string', errTxt(r))
  const nEmp = (await sql(`select count(*)::int n from x100_masters.empresas`))[0].n as number
  await sql(`update x100_masters.parametros set valor = $1::jsonb where clave = 'tope_personas'`, [JSON.stringify(nEmp)])
  r = await alta('Org Sin Cupo', C.verificadorHex(key(131)))
  ok('11 D12: con el tope lleno de empresas, alta_org de una nueva -> «cupo lleno»', rechazo(r, /cupo lleno/), errTxt(r))
  r = await alta('Org Abierta', C.verificadorHex(KO))
  ok('11 D12: alta_org de una llave que ya existe sigue respondiendo «existe»', r.ok && r.v.estado === 'existe', errTxt(r))
  await sql(`update x100_masters.parametros set valor = '30000'::jsonb where clave = 'tope_personas'`)

  // ── D14: la persona retira su alta de «Comunidad» ──
  const KR = key(132)
  const pkR = pkOf(KR, 'retira@gmail.test')
  const comId = (await sql(`select id from x100_masters.empresas where comunidad`))[0].id
  const filasCom = async () => ((must(await rpc('x100_masters_global', { p_llave: tokens.i1 as string, p_interna: SECRETO }), 'global')).filas as any[]).filter(f => f.empresa === comId).length
  const solo = () => rpc('x100_masters_registro_solo', { p_persona: pkR, p_clave_publica: S.clavePublica(KR, pkR) })
  const rs = must(await solo(), 'registro_solo retira')
  const sR = S.armaSobre({ llave: KR, empresaId: rs.empresa_id, empresa: 'Comunidad', persona: pkR, abierta: sha('retira@gmail.test'), perfil: false, version: '0.10.0', solo: true, para: PARA }, hoy, AHORA, entradaDe(3, 'Retira Persona'))
  must(await envia(rs.llave, [sR]), 'envia retira')
  const antesCom = await filasCom()
  r = await rpc('x100_masters_retira_solo', { p_llave: tokens.a1 as string })
  ok('11 D14: retira_solo con un token de empresa -> «no es de la comunidad»', rechazo(r, /no es de la comunidad/), errTxt(r))
  r = await rpc('x100_masters_retira_solo', { p_llave: rs.llave })
  ok('11 D14: retira_solo responde retirada', r.ok && r.v.retirada === true, errTxt(r))
  const trasRetiro = await filasCom()
  ok('11 D14: global ya no devuelve las filas de esa persona (una menos)', trasRetiro === antesCom - 1, `${antesCom} -> ${trasRetiro}`)
  ok('11 D14: sus tokens quedan revocados y el sobre sigue guardado (no se borra nada)', (await sql(`select count(*)::int n from x100_masters.llaves where empresa = $1 and persona = $2 and not revocada`, [comId, pkR]))[0].n === 0 && (await sql(`select count(*)::int n from x100_masters.sobres where empresa = $1 and persona = $2`, [comId, pkR]))[0].n === 1)
  r = await envia(rs.llave, [sR])
  ok('11 D14: el token retirado ya no envía -> «llave no válida»', rechazo(r, /llave no válida/), errTxt(r))
  ok('11 D14: queda en retiradas', (await sql(`select count(*)::int n from x100_masters.retiradas where empresa = $1 and persona = $2`, [comId, pkR]))[0].n === 1)
  const rs2 = must(await solo(), 'registro_solo otra vez')
  ok('11 D14: registro_solo otra vez la saca de retiradas y reaparece en global', (await sql(`select count(*)::int n from x100_masters.retiradas where empresa = $1 and persona = $2`, [comId, pkR]))[0].n === 0 && (await filasCom()) === antesCom && typeof rs2.llave === 'string')

  // ── Enlace de cuentas (D3–D6) ──
  const G1 = 'ab'.repeat(16)
  const G2 = 'cd'.repeat(16)
  const rB = must(await reg3(K_B, 'enlaza@b.test'), 'registro3 B')
  const tA = tokA // empresa A
  const tB = rB.llave as string // empresa B
  const tC = r3n.llave as string // otra empresa
  const miembro = async (t: string) => (await sql(`select empresa, persona from x100_masters.llaves where llave = encode(extensions.digest($1::text, 'sha256'), 'hex')`, [t]))[0]
  const mA = await miembro(tA)
  const mB = await miembro(tB)
  const mC = await miembro(tC)
  ok('11 (control) las tres cuentas a enlazar son de empresas distintas', new Set([mA.empresa, mB.empresa, mC.empresa]).size === 3)
  r = await rpc('x100_masters_enlaza', { p_llave: tA, p_grupo: 'xyz' })
  ok('11 enlaza con grupo mal formado -> «grupo no válido»', rechazo(r, /grupo no válido/), errTxt(r))
  r = await rpc('x100_masters_enlaza', { p_llave: tA, p_grupo: 'AB'.repeat(16) })
  ok('11 enlaza con grupo en mayúsculas -> «grupo no válido»', rechazo(r, /grupo no válido/), errTxt(r))
  r = await rpc('x100_masters_enlaza', { p_llave: tA, p_grupo: G1 })
  ok('11 enlaza la primera cuenta a un grupo de 32 hex', r.ok && r.v.grupo === G1 && r.v.cuentas === 1 && r.v.max === 2, errTxt(r))
  r = await rpc('x100_masters_enlaza', { p_llave: tA, p_grupo: G1 })
  ok('11 enlazar dos veces la misma cuenta no la cuenta dos veces', r.ok && r.v.cuentas === 1, errTxt(r))
  r = await rpc('x100_masters_enlaza', { p_llave: tB, p_grupo: G1 })
  ok('11 enlaza la segunda cuenta (otra empresa) al mismo grupo', r.ok && r.v.cuentas === 2, errTxt(r))
  r = await rpc('x100_masters_enlaza', { p_llave: tC, p_grupo: G1 })
  ok('11 una tercera cuenta -> «grupo lleno»', rechazo(r, /grupo lleno/), errTxt(r))
  await sql(`update x100_masters.parametros set valor = '3'::jsonb where clave = 'max_cuentas'`)
  r = await rpc('x100_masters_enlaza', { p_llave: tC, p_grupo: G1 })
  ok('11 con max_cuentas = 3 la tercera cuenta entra', r.ok && r.v.cuentas === 3 && r.v.max === 3, errTxt(r))
  await sql(`update x100_masters.parametros set valor = '2'::jsonb where clave = 'max_cuentas'`)
  const SOB = (c: string) => `s1.${C.b64u(new Uint8Array(24).fill(c.charCodeAt(0)))}`
  const sinGrupo = must(await reg3(K_A, 'singrupo@a.test'), 'registro3 sin grupo')
  r = await rpc('x100_masters_resumen', { p_llave: sinGrupo.llave, p_dia: hoy, p_sobre: SOB('q') })
  ok('11 resumen exige pertenecer a un grupo -> «sin grupo»', rechazo(r, /sin grupo/), errTxt(r))
  r = await rpc('x100_masters_resumen', { p_llave: tA, p_dia: hoy, p_sobre: 'texto en claro' })
  ok('11 resumen rechaza un sobre que no empieza por s1.', rechazo(r, /resumen no válido/), errTxt(r))
  r = await rpc('x100_masters_resumen', { p_llave: tA, p_dia: hoy, p_sobre: `s1.${'A'.repeat(200_001)}` })
  ok('11 resumen rechaza un sobre de más de 200 kB', rechazo(r, /resumen no válido/), errTxt(r))
  r = await rpc('x100_masters_resumen', { p_llave: tA, p_dia: dia(5), p_sobre: SOB('a') })
  ok('11 resumen rechaza un día fuera de rango (hace 5 días)', rechazo(r, /día no válido/), errTxt(r))
  r = await rpc('x100_masters_resumen', { p_llave: tA, p_dia: 'mañana', p_sobre: SOB('a') })
  ok('11 resumen rechaza un día mal formado', rechazo(r, /día no válido/), errTxt(r))
  const dMas2 = new Date(Date.parse(`${hoy}T00:00:00Z`) + 2 * 86_400_000).toISOString().slice(0, 10)
  r = await rpc('x100_masters_resumen', { p_llave: tA, p_dia: dMas2, p_sobre: SOB('a') })
  ok('11 resumen rechaza un día futuro fuera de rango', rechazo(r, /día no válido/), errTxt(r))
  for (const [t, c] of [[tA, 'a'], [tB, 'b'], [tC, 'c']] as [string, string][]) {
    r = await rpc('x100_masters_resumen', { p_llave: t, p_dia: hoy, p_sobre: SOB(c) })
    if (!r.ok) ok('11 resumen de una cuenta enlazada', false, errTxt(r))
  }
  r = await rpc('x100_masters_resumen', { p_llave: tA, p_dia: dia(1), p_sobre: SOB('z') })
  ok('11 el resumen se reemplaza (una fila por cuenta) y acepta el día de ayer', r.ok && (await sql(`select count(*)::int n from x100_masters.resumenes where grupo = $1`, [G1]))[0].n === 3, errTxt(r))
  let g = must(await rpc('x100_masters_grupo', { p_llave: tB }), 'grupo B')
  ok('11 grupo() devuelve las 3 cuentas con una sola marca «yo» (la que consulta) y sus sobres', g.grupo === G1 && g.max === 2 && g.cuentas.length === 3 && g.cuentas.filter((c: any) => c.yo).length === 1 && g.cuentas.find((c: any) => c.yo)?.empresa === mB.empresa && g.cuentas.every((c: any) => typeof c.sobre === 'string' && c.sobre.startsWith('s1.')), JSON.stringify(g).slice(0, 200))
  const gSin = must(await rpc('x100_masters_grupo', { p_llave: sinGrupo.llave }), 'grupo sin grupo')
  ok('11 grupo() de una cuenta sin grupo -> grupo null', gSin.grupo === null && gSin.cuentas === undefined)
  r = await rpc('x100_masters_grupo', { p_llave: 'ff'.repeat(32) })
  ok('11 grupo() con un token desconocido -> «llave no válida»', rechazo(r, /llave no válida/), errTxt(r))
  r = await rpc('x100_masters_desenlaza', { p_llave: tC })
  g = must(await rpc('x100_masters_grupo', { p_llave: tA }), 'grupo A')
  ok('11 desenlaza quita la pertenencia y el resumen de esa cuenta', r.ok && r.v.desenlazada === true && g.cuentas.length === 2 && !g.cuentas.some((c: any) => c.empresa === mC.empresa) && (await sql(`select count(*)::int n from x100_masters.resumenes where empresa = $1 and persona = $2`, [mC.empresa, mC.persona]))[0].n === 0 && (await sql(`select count(*)::int n from x100_masters.enlaces where empresa = $1 and persona = $2`, [mC.empresa, mC.persona]))[0].n === 0)
  r = await rpc('x100_masters_resumen', { p_llave: tC, p_dia: hoy, p_sobre: SOB('c') })
  ok('11 tras desenlazar, la cuenta ya no puede subir resumen -> «sin grupo»', rechazo(r, /sin grupo/), errTxt(r))
  r = await rpc('x100_masters_enlaza', { p_llave: tA, p_grupo: G2 })
  ok('11 enlazar a otro grupo mueve la cuenta', r.ok && r.v.grupo === G2 && r.v.cuentas === 1, errTxt(r))
  ok('11 al cambiar de grupo se borra el resumen del grupo viejo (una cuenta no queda en dos)', (await sql(`select count(*)::int n from x100_masters.resumenes where empresa = $1 and persona = $2`, [mA.empresa, mA.persona]))[0].n === 0 && (await sql(`select count(*)::int n from x100_masters.enlaces where empresa = $1 and persona = $2`, [mA.empresa, mA.persona]))[0].n === 1)
  g = must(await rpc('x100_masters_grupo', { p_llave: tB }), 'grupo B 2')
  ok('11 el grupo viejo queda solo con la otra cuenta', g.cuentas.length === 1 && g.cuentas[0].yo === true)
  await db.exec('set role anon')
  const leidas: string[] = []
  for (const t of ['parametros', 'enlaces', 'resumenes', 'retiradas', 'visores']) {
    try {
      await db.query(`select * from x100_masters.${t} limit 1`)
      leidas.push(t)
    } catch {}
  }
  await db.exec('reset role')
  ok('11 anon no lee las tablas nuevas (parametros, enlaces, resumenes, retiradas, visores)', leidas.length === 0, leidas.join())

  // ── Las firmas 0.9.x siguen igual ──
  const f9 = must(await registra(K_A, 'v9.compat@a.test', 'a.test', 'org-a'), 'registro2 0.9')
  ok('11 0.9.x: registro2 (6 argumentos) sigue funcionando y devuelve el contrato de siempre', f9.empresa === 'Cliente A' && typeof f9.llave === 'string' && f9.interna === false && f9.perfil === false)
  const KS = key(133)
  const pkS = pkOf(KS, 'v9.solo@gmail.test')
  const s9 = await rpc('x100_masters_registro_solo', { p_persona: pkS, p_clave_publica: S.clavePublica(KS, pkS) })
  ok('11 0.9.x: registro_solo sigue funcionando (solo=true, Comunidad)', s9.ok && s9.v.solo === true && s9.v.empresa === 'Comunidad' && s9.v.ranking === null, errTxt(s9))
  r = await envia(f9.llave, [S.armaSobre(ctxDe(K_A, f9.empresa_id, f9.empresa, 'v9.compat@a.test', false), hoy, AHORA, entradaDe(0, 'V Nueve'))])
  ok('11 0.9.x: envia sigue guardando sobres', r.ok && r.v.guardados === 1, errTxt(r))
  const e9 = must(await rpc('x100_masters_equipo2', { p_llave: f9.llave }), 'equipo2 0.9')
  ok('11 0.9.x: equipo2 sigue abriendo con K de la empresa', E.construyeEquipo(e9, [K_A]).abiertas >= 1 && e9.empresa === 'Cliente A')
  const g9 = must(await rpc('x100_masters_global', { p_llave: tokens.i1 as string, p_interna: SECRETO }), 'global 0.9')
  ok('11 0.9.x: global sigue abriéndose con la privada de 100x', g9.filas.length > 0 && G.abreFilas(PRIV, g9.filas.filter((f: any) => f.empresa !== null)).omitidas === 0 && G.abreFilas(PRIV, g9.filas.filter((f: any) => f.empresa === null)).omitidas === 0)
  const eqViejo = E.construyeEquipo(must(await rpc('x100_masters_equipo2', { p_llave: tokens.a2 as string }), 'equipo2 a2'), [K_A])
  ok('11 0.9.x: los sobres enviados antes de 0015 se siguen abriendo', eqViejo.abiertas >= 3, String(eqViejo.abiertas))
  r = await rpc('x100_masters_registro3', { p_persona: pkS })
  ok('11 (control) una firma incompleta de registro3 no existe', !r.ok && /does not exist|no function/i.test(r.err), errTxt(r))
})

// 0.12: every script of the page parses: two functions with the same name left the whole page blank and nothing said so.
{
  const { Script } = await import('node:vm')
  const V: any = await import(hooks('visuals.ts'))
  const AF: any = await import(hooks('artefacto.ts'))
  const team = F.syntheticTeam(12, true)
  const page: string = AF.unaPagina(V.portalFiles(F.syntheticProfile(team), team, F.syntheticTalent()))
  const malos = [...page.matchAll(/<script(?![^>]*(?:src=|application\/json))[^>]*>([\s\S]*?)<\/script>/g)].flatMap(m => { try { new Script(m[1] as string); return [] } catch (x) { return [String(x)] } })
  ok('12 todos los scripts del portal compilan', malos.length === 0, malos.join(' | '))
}

console.log(fails === 0 ? '\nTODO OK' : `\n${fails} FALLA(S)`)
process.exit(fails === 0 ? 0 : 1)
