import { expect, test } from 'claude-code/testing'
import { abre, abreCon, b64u, parDeInstalacion, parseLlave, publicaDe, seudonimo, sellaC1, sellaPara } from './cripto'
import type { Llave } from './cripto'
import { llavesDe } from './llaves'
import { aadCombinado, aadCopia, aadDe, abreCombinado, armaSobre, armaSobreCon, armaSobrePasado, clavePublica, empresaCopia, esVe, veDe } from './sobres'
import type { Contexto, Entrada } from './sobres'
import { isCloudLaunch } from './backfill'
import { ALL_METRICS, CATEGORIES } from './rubric'
import { buildProfile, emptyDay, isAutomationCall, isUnmeasured, toPercent } from './score'
import { PORTAL_NAME, portalFiles } from './visuals'
import { syntheticProfile, syntheticTalent, syntheticTeam } from './portal.fixture'
import type { Usage } from './score'
import { construyeEquipo } from './equipo'
import { deDias, serieDe } from './historia'
import type { AreasPayload } from '../types'

// Keys made for the test: the company key, 100x's pair and a spare. No real key is in the repo.
const K: Llave = parseLlave(`k1.${b64u(new Uint8Array(32).fill(41))}`)!
const X100_PRIVATE = new Uint8Array(32).fill(77)
const EMPRESA = '00000000-0000-4000-8000-0000000000aa'
const PERSONA = 'a'.repeat(64)
const NOMBRE = 'Ximena Quispe'
const DIA = '2026-11-29'

const ctx = (perfil: boolean): Contexto => ({ llave: K, empresaId: EMPRESA, empresa: 'Acme SA', persona: PERSONA, perfil, version: '0.7.0', para: publicaDe(X100_PRIVATE) })

const now = Date.parse('2026-11-29T18:00:00Z')
const usage = (): Usage => {
  const out: Usage = {}
  for (let d = 0; d < 12; d++) {
    const key = new Date(now - d * 86_400_000 - 6 * 3_600_000).toISOString().slice(0, 10)
    out[key] = { ...emptyDay(now), prompts: 20, sessions: 2, tokens: 90_000, first: now - 3_600_000 * 5, last: now, tools: { Read: 4, Skill: 1 } }
  }

  return out
}
const built = () => buildProfile('x@y.com', usage(), {}, {}, [{ category: 'valor', text: 'RECOMENDACION-SECRETA', evaluator: 'sonnet', model: 'sonnet', at: '' }], 'RESUMEN-SECRETO', now)

const entrada = (combinado: Entrada['combinado'] = null): Entrada => ({
  nombre: NOMBRE,
  rol: 'admin',
  licencia: 'premium',
  built: built(),
  talento: { listo: false, par: null, top: ['builder', 'data'], puntajes: {} },
  areas: null,
  consumo: { entrada: 123456, salida: 654321, cache_leida: 0, cache_escrita: 0, llamadas: 9, dias: 3 },
  combinado,
})

test('today\'s envelope: every field opens only with its own AAD, and the server sees no name and no score', () => {
  const sobre = armaSobre(ctx(false), DIA, '2026-11-29T18:00:00Z', entrada())
  expect(sobre).toMatchObject({ esquema: 'x100-masters/6', herramienta: 'claude-code', dia: DIA, llave_id: 'k1', version: '0.7.0' })
  expect(sobre.cifrado).toMatch(/^s1\.k1\./)
  expect(sobre.cifrado_admin).toMatch(/^s1\.k1\./)
  expect(sobre.copia_100x ?? '').toMatch(/^p1\./)
  expect(sobre.aporte_100x).toBeUndefined()
  const plain = JSON.stringify(sobre)
  for (const secret of [NOMBRE, 'Ximena', 'RESUMEN-SECRETO', 'RECOMENDACION-SECRETA', 'puntaje', 'nombre', 'consumo', '654321']) expect(plain.includes(secret)).toBe(false)
  const aad = (campo: string) => aadDe(EMPRESA, PERSONA, 'claude-code', DIA, campo)
  const row = JSON.parse(abre([K], aad('cifrado'), sobre.cifrado) ?? 'null')
  expect(row).toMatchObject({ nombre: NOMBRE, puntaje: built().score, dias: built().days, licencia: 'premium' })
  expect(row.resumen).toBeUndefined()
  expect(row.recomendaciones).toBeUndefined()
  expect(row.consumo).toBeUndefined()
  const admin = JSON.parse(abre([K], aad('admin'), sobre.cifrado_admin ?? '') ?? 'null')
  // 0.10 (D7): only the spend and the role; the summary and the advice stay on the computer.
  expect(Object.keys(admin).sort()).toEqual(['consumo', 'rol'])
  expect(admin.rol).toBe('admin')
  expect(admin.consumo.salida).toBe(654321)
  // Bound to the field: the admin envelope does not open as the ranking row and the reverse.
  expect(abre([K], aad('cifrado'), sobre.cifrado_admin ?? '')).toBeNull()
  expect(abre([K], aad('admin'), sobre.cifrado)).toBeNull()
})

test('100x\'s copy opens with 100x\'s private key and carries no name, summary, advice or spend', () => {
  const sobre = armaSobre(ctx(false), DIA, '2026-11-29T18:00:00Z', entrada())
  const aad = aadCopia(EMPRESA, 'claude-code', DIA)
  const text = abreCon(X100_PRIVATE, aad, sobre.copia_100x ?? '') ?? ''
  const copia = JSON.parse(text)
  expect(Object.keys(copia).sort()).toEqual(['areas', 'categorias', 'dia', 'niveles', 'nivel', 'org', 'potencial', 'puntaje', 'seudo', 'talento'].sort())
  // Not ready (no talent X-ray, no areas): nothing travels of them, and the real level is what the profile has.
  expect(copia.talento).toBeNull()
  expect(copia.areas).toBeNull()
  expect(copia).toMatchObject({ org: 'Acme SA', seudo: seudonimo(K, PERSONA), puntaje: built().score, dia: DIA })
  expect(copia.seudo).toMatch(/^[0-9a-f]{32}$/)
  for (const secret of [NOMBRE, 'Ximena', 'RESUMEN-SECRETO', 'RECOMENDACION-SECRETA', 'resumen', 'recomendaciones', 'cache_leida', 'llamadas', 'nombre', PERSONA, '654321']) expect(text.includes(secret)).toBe(false)
  // Levels per metric are whole numbers and only for the metrics that were measured.
  expect(Object.values(copia.niveles as Record<string, number>).every(level => Number.isInteger(level))).toBe(true)
  expect('movil' in copia.niveles).toBe(false)
  // Only 100x opens it: not the company key's own side, nor another AAD.
  expect(abreCon(new Uint8Array(32).fill(78), aad, sobre.copia_100x ?? '')).toBeNull()
  expect(abreCon(X100_PRIVATE, aadDe(EMPRESA, PERSONA, 'claude-code', DIA, 'aporte'), sobre.copia_100x ?? '')).toBeNull()
})

test('0.12: the envelope brings the history back to the team, in 24 points; 100x\'s copy keeps only the scores, and it still fits', () => {
  const claves = { n: 41, r: 52, a: 13, i: 20, ...Object.fromEntries(CATEGORIES.flatMap(c => [[`c:${c}`, 40], [`C:${c}`, 50]])), ...Object.fromEntries(ALL_METRICS.flatMap(m => [[`m:${m.id}`, 30], [`M:${m.id}`, 40]])), ...Object.fromEntries(Array.from({ length: 52 }, (_, k) => [[`O:s${k}`, 9], [`E:s${k}`, 9]]).flat()) }
  const historia = deDias(Object.fromEntries(Array.from({ length: 90 }, (_, k) => [new Date(now - k * 86_400_000).toISOString().slice(0, 10), claves])))
  const sobre = armaSobre(ctx(false), DIA, '2026-11-29T18:00:00Z', { ...entrada(), historia })
  const { team } = construyeEquipo({ empresa: 'Acme SA', empresa_id: EMPRESA, admin: false, filas: [{ persona: PERSONA, yo: false, herramienta: 'claude-code', dia: DIA, enviado: '2026-11-29T18:00:00Z', cifrado: sobre.cifrado }] } as never, [K])
  const vuelta = team.personas[0]?.historia
  expect([vuelta?.d.length, vuelta?.d[23]]).toEqual([24, DIA])
  expect(serieDe(vuelta, 'm:criterios')[0]).toBe(3)
  const copia = JSON.parse(abreCon(X100_PRIVATE, aadCopia(EMPRESA, 'claude-code', DIA), sobre.copia_100x ?? '') ?? 'null')
  expect(Object.keys(copia.historia.s).sort()).toEqual(['n', 'r', ...CATEGORIES.map(c => `c:${c}`)].sort())
  // The server refuses a field over 120 000 bytes.
  for (const campo of [sobre.cifrado, sobre.copia_100x ?? '']) expect(campo.length).toBeLessThan(40_000)
})

test('copy /6 carries the real level, the DNA column and Expertise levels per area, and nothing free-form', () => {
  const areas: AreasPayload = {
    v: 'r3.b3',
    listo: true,
    perfil: 'especialista',
    fuertes: ['finanzas'],
    a: { finanzas: [70, 96], ventas: [10, 60], rd: [0, 0] },
    s: { fpa: [60, 90], contabilidad: [10, 30], prospeccion: [0, 0] },
    frases: 321,
  }
  const talento = { listo: true, par: 'El constructor estratega', top: ['builder', 'strategist', 'data'], puntajes: { builder: 100, strategist: 80 } }
  const sobre = armaSobre(ctx(false), DIA, '', { ...entrada(), talento, areas })
  const text = abreCon(X100_PRIVATE, aadCopia(EMPRESA, 'claude-code', DIA), sobre.copia_100x ?? '') ?? ''
  const copia = JSON.parse(text)
  expect(copia.talento).toEqual({ listo: true, par: 'El constructor estratega', top: ['builder', 'strategist'] })
  expect(Object.keys(copia.areas).sort()).toEqual(['a', 's', 'v'])
  expect(copia.areas.v).toBe('r3.b3')
  expect(copia.areas.a.finanzas).toBe(5)
  expect(copia.areas.a.rd).toBeUndefined()
  expect(copia.areas.s.fpa).toBeGreaterThan(2)
  expect(Object.values({ ...copia.areas.a, ...copia.areas.s }).every(level => Number.isInteger(level) && (level as number) >= 1 && (level as number) <= 5)).toBe(true)
  // No Ocupación, no phrase counts, no scores of the DNA, no summary.
  for (const leak of ['frases', '321', 'fuertes', 'puntajes', 'especialista', 'RESUMEN-SECRETO']) expect(text.includes(leak)).toBe(false)
  if (built().potential !== null) expect(Object.keys(copia.potencial).sort()).toEqual(['confianza', 'nivel', 'puntaje'])
  // Areas still calculating do not travel.
  const calculando = armaSobre(ctx(false), DIA, '', { ...entrada(), areas: { ...areas, listo: false } })
  expect(JSON.parse(abreCon(X100_PRIVATE, aadCopia(EMPRESA, 'claude-code', DIA), calculando.copia_100x ?? '') ?? 'null').areas).toBeNull()
})

test('0.10: no envelope carries a contribution for 100x, with or without a profile', () => {
  expect(armaSobre(ctx(false), DIA, '', entrada()).aporte_100x).toBeUndefined()
  expect(armaSobre(ctx(true), DIA, '', entrada())).not.toHaveProperty('aporte_100x')
})

const abreCopia = (sobre: { copia_100x?: string }) => JSON.parse(abreCon(X100_PRIVATE, aadCopia(EMPRESA, 'claude-code', DIA), sobre.copia_100x ?? '') ?? 'null')
const combinadoDe = { puntaje: 88, nivel: 'Transformador', categorias: { herramienta: 90, estructura: 80, sistema: null, valor: 70 }, cuentas: 2 }

test('0.10 (D2, D17): `todo` (the default) carries the organization and, after the notice, the name; `organizacion` carries no name', () => {
  const con = (extra: Partial<Contexto>) => armaSobre({ ...ctx(false), ...extra }, DIA, '', entrada())
  // No choice = todo: the organization, and no name until the notice was seen.
  expect(abreCopia(con({})).org).toBe('Acme SA')
  expect(abreCopia(con({}))).not.toHaveProperty('nombre')
  expect(abreCopia(con({ ve: 'todo', avisado: false }))).not.toHaveProperty('nombre')
  expect(abreCopia(con({ avisado: true })).nombre).toBe(NOMBRE)
  expect(abreCopia(con({ ve: 'todo', avisado: true })).nombre).toBe(NOMBRE)
  const org = abreCopia(con({ ve: 'organizacion', avisado: true }))
  expect(org.org).toBe('Acme SA')
  expect(org).not.toHaveProperty('nombre')
  // The past days follow the same rule.
  const pasado = armaSobrePasado({ ...ctx(false), ve: 'todo', avisado: true }, '2026-11-20', 'x', NOMBRE, 55)
  expect(JSON.parse(abreCon(X100_PRIVATE, aadCopia(EMPRESA, 'claude-code', '2026-11-20'), pasado.copia_100x ?? '') ?? 'null').nombre).toBe(NOMBRE)
  expect(JSON.parse(abreCon(X100_PRIVATE, aadCopia(EMPRESA, 'claude-code', '2026-11-20'), armaSobrePasado({ ...ctx(false), ve: 'todo', avisado: false }, '2026-11-20', 'x', NOMBRE, 55).copia_100x ?? '') ?? 'null')).not.toHaveProperty('nombre')
})

test('0.10 (D17): `anonimo` seals the copy with an EMPTY company in the AAD, with no organization and no name; every level sends a copy', () => {
  const { sobre, claro } = armaSobreCon({ ...ctx(false), ve: 'anonimo', avisado: true }, DIA, '', entrada())
  // It does not open with the company id; it opens with an empty one.
  expect(abreCon(X100_PRIVATE, aadCopia(EMPRESA, 'claude-code', DIA), sobre.copia_100x ?? '')).toBeNull()
  const copia = JSON.parse(abreCon(X100_PRIVATE, aadCopia('', 'claude-code', DIA), sobre.copia_100x ?? '') ?? 'null')
  expect(copia.org).toBe('')
  expect(copia).not.toHaveProperty('nombre')
  expect(copia).toEqual(JSON.parse(JSON.stringify(claro.copia_100x)))
  expect(JSON.stringify(copia)).not.toContain('Acme')
  expect(sobre.cifrado).toMatch(/^s1\./)
  expect(sobre.cifrado_admin).toMatch(/^s1\./)
  // The past days too.
  const pasado = armaSobrePasado({ ...ctx(false), ve: 'anonimo', avisado: true }, '2026-11-20', 'x', NOMBRE, 55)
  const pasada = JSON.parse(abreCon(X100_PRIVATE, aadCopia('', 'claude-code', '2026-11-20'), pasado.copia_100x ?? '') ?? 'null')
  expect(pasada.org).toBe('')
  expect(pasada).not.toHaveProperty('nombre')
  // A person on their own is the community's row, which the server hands back with its id: the AAD keeps it.
  const solo = armaSobreCon({ ...ctx(false), ve: 'anonimo', solo: true }, DIA, '', entrada()).sobre
  expect(abreCon(X100_PRIVATE, aadCopia(EMPRESA, 'claude-code', DIA), solo.copia_100x ?? '')).not.toBeNull()
  expect(empresaCopia({ empresaId: EMPRESA, ve: 'anonimo' })).toBe('')
  expect(empresaCopia({ empresaId: EMPRESA, ve: 'organizacion' })).toBe(EMPRESA)
})

test('0.10 (D15): the old stored words read as the new levels', () => {
  expect(veDe('nombres')).toBe('todo')
  expect(veDe('numeros')).toBe('organizacion')
  expect(veDe('nada')).toBe('anonimo')
  expect(veDe('todo')).toBe('todo')
  expect(veDe('anonimo')).toBe('anonimo')
  expect(veDe('toString')).toBeUndefined()
  expect(veDe(undefined)).toBeUndefined()
  expect(esVe('nombres')).toBe(false)
})

test('0.10 (D4): the copy carries the combined profile at hand, and nothing of the accounts', () => {
  const copia = abreCopia(armaSobre(ctx(false), DIA, '', entrada(combinadoDe)))
  expect(copia.combinado).toEqual(combinadoDe)
  expect(abreCopia(armaSobre(ctx(false), DIA, '', entrada()))).not.toHaveProperty('combinado')
})

test('0.10: the plain pieces handed back are exactly what was sealed (what /masters-datos shows)', () => {
  const { sobre, claro } = armaSobreCon({ ...ctx(false), ve: 'todo', avisado: true }, DIA, '2026-11-29T18:00:00Z', entrada(combinadoDe))
  const aad = (campo: string) => aadDe(EMPRESA, PERSONA, 'claude-code', DIA, campo)
  expect(JSON.parse(abre([K], aad('cifrado'), sobre.cifrado) ?? 'null')).toEqual(JSON.parse(JSON.stringify(claro.cifrado)))
  expect(JSON.parse(abre([K], aad('admin'), sobre.cifrado_admin ?? '') ?? 'null')).toEqual(JSON.parse(JSON.stringify(claro.cifrado_admin)))
  expect(abreCopia(sobre)).toEqual(JSON.parse(JSON.stringify(claro.copia_100x)))
})

test('the same input seals to the same envelope; a different input never reuses a nonce', () => {
  const one = armaSobre(ctx(false), DIA, 'x', entrada())
  expect(armaSobre(ctx(false), DIA, 'x', entrada())).toEqual(one)
  const other = armaSobre(ctx(false), DIA, 'x', { ...entrada(), nombre: 'Otra Persona' })
  expect(other.cifrado.split('.')[2]).not.toBe(one.cifrado.split('.')[2])
})

test('a past day carries the name and the score, and the copy the score, nothing else', () => {
  const sobre = armaSobrePasado(ctx(false), '2026-11-20', 'x', NOMBRE, 55)
  expect(sobre.cifrado_admin).toBeUndefined()
  expect(sobre.aporte_100x).toBeUndefined()
  expect(JSON.parse(abre([K], aadDe(EMPRESA, PERSONA, 'claude-code', '2026-11-20', 'cifrado'), sobre.cifrado) ?? 'null')).toEqual({ nombre: NOMBRE, puntaje: 55, enviado: 'x' })
  expect(JSON.parse(abreCon(X100_PRIVATE, aadCopia(EMPRESA, 'claude-code', '2026-11-20'), sobre.copia_100x ?? '') ?? 'null')).toEqual({ org: 'Acme SA', seudo: seudonimo(K, PERSONA), puntaje: 55, dia: '2026-11-20' })
})

test('the combined profile sealed by 100x to the install opens there and nowhere else, and rides in the next envelope', () => {
  const pair = parDeInstalacion(K, PERSONA)
  expect(clavePublica(K, PERSONA)).toBe(b64u(pair.publica))
  const claro = { puntaje: 88, nivel: 'Transformador', categorias: { herramienta: 90, estructura: 80, sistema: null, valor: 70 }, cuentas: 2, calculado: '2026-11-29T00:00:00Z' }
  // 0.8 (S3): an authenticated c1 box; a p1 box (anyone can seal one to the install's public key) is ignored.
  const X100 = publicaDe(X100_PRIVATE)
  const sobre = sellaC1(X100_PRIVATE, pair.publica, aadCombinado(EMPRESA, PERSONA), JSON.stringify(claro))
  expect(sobre).toMatch(/^c1\./)
  expect(abreCombinado(K, EMPRESA, PERSONA, sobre, X100)).toEqual(claro)
  expect(abreCombinado(K, EMPRESA, PERSONA, sobre)).toBeNull() // sealed by a 100x key that is not the real one
  expect(abreCombinado(K, EMPRESA, PERSONA, sobre, publicaDe(new Uint8Array(32).fill(78)))).toBeNull()
  expect(abreCombinado(K, EMPRESA, PERSONA, sellaPara(pair.publica, X100_PRIVATE, aadCombinado(EMPRESA, PERSONA), JSON.stringify(claro)), X100)).toBeNull()
  expect(abreCombinado(K, EMPRESA, 'b'.repeat(64), sobre, X100)).toBeNull()
  expect(abreCombinado(parseLlave(`k1.${b64u(new Uint8Array(32).fill(42))}`)!, EMPRESA, PERSONA, sobre, X100)).toBeNull()
  expect(abreCombinado(K, EMPRESA, PERSONA, null, X100)).toBeNull()
  const combinado = abreCombinado(K, EMPRESA, PERSONA, sobre, X100)!
  const envelope = armaSobre(ctx(false), DIA, '', entrada(combinado))
  const row = JSON.parse(abre([K], aadDe(EMPRESA, PERSONA, 'claude-code', DIA, 'cifrado'), envelope.cifrado) ?? 'null')
  expect(row.combinado).toEqual({ puntaje: 88, nivel: 'Transformador', categorias: claro.categorias, cuentas: 2 })
})

test('the keys of an account: managed settings first, then the file of this computer, then settings.json as the fallback of the first organization', () => {
  const k1 = `k1.${b64u(new Uint8Array(32).fill(1))}`
  const k2 = `k2.${b64u(new Uint8Array(32).fill(2))}`
  const priv = b64u(X100_PRIVATE)
  const org = { org: 'org-a', interna: true }
  const both = llavesDe(JSON.stringify({ env: { X100_SCORE_KEY: k1, X100_SCORE_KEY_PREV: k2 } }), JSON.stringify({ env: { X100_SCORE_KEY: k2, X100_SCORE_PRIVATE: priv } }), {}, org)
  expect(both.actual?.id).toBe('k1')
  expect(both.anterior?.id).toBe('k2')
  expect(both.origen).toBe('managed')
  expect(both.privada100x).toEqual(X100_PRIVATE)
  const local = llavesDe('', JSON.stringify({ env: { X100_SCORE_KEY: k2 } }), {}, { org: 'org-a', interna: false })
  expect(local).toEqual({ actual: parseLlave(k2), anterior: null, privada100x: null, origen: 'settings', org: 'org-a', reclama: 'org-a' })
  const none = { actual: null, anterior: null, privada100x: null, origen: 'ninguna', org: 'org-a' }
  for (const bad of ['', '{', 'null', JSON.stringify({ env: { X100_SCORE_KEY: 'k1.corta', X100_SCORE_PRIVATE: 'xx' } }), JSON.stringify({ env: [] })])
    expect(llavesDe(bad, bad, '', { org: 'org-a', interna: true })).toEqual(none)
})

// ---- Phone and cloud (design section 7)

test('RemoteTrigger counts as a cloud launch only when it launches something', () => {
  expect(isCloudLaunch('RemoteTrigger', { action: 'list' })).toBe(false)
  expect(isCloudLaunch('RemoteTrigger', { action: 'get', trigger_id: 't' })).toBe(false)
  expect(isCloudLaunch('RemoteTrigger', { action: 'create' })).toBe(true)
  expect(isCloudLaunch('RemoteTrigger', { action: 'run', trigger_id: 't' })).toBe(true)
  expect(isCloudLaunch('RemoteTrigger', {})).toBe(true)
  expect(isCloudLaunch('mcp__ccd_session__move_to_cloud', {})).toBe(true)
  expect(isCloudLaunch('Read', {})).toBe(false)
})

test('a phone or cloud metric with no measurable day is «sin medir»: null, out of its category average', () => {
  const none = usage()
  expect(isUnmeasured('movil', none)).toBe(true)
  expect(isUnmeasured('nube', none)).toBe(true)
  expect(isUnmeasured('adopcion', none)).toBe(false)
  const profile = buildProfile('x@y.com', none, {}, {}, [], '', now)
  const level = (id: string) => profile.metrics.find(metric => metric.id === id)
  expect(level('movil')?.level).toBeNull()
  expect(level('nube')?.level).toBeNull()
  expect(level('movil')?.potential).toBeNull()
  expect(level('adopcion')?.level).not.toBeNull()
  // The category is the mean of the metrics that do have a level: the empty ones do not pull it down.
  const tool = profile.metrics.filter(metric => metric.category === 'herramienta' && metric.level !== null).map(metric => metric.level as number)
  expect(tool.length).toBe(ALL_METRICS.filter(metric => metric.category === 'herramienta').length - 2)
  expect(profile.categories.herramienta).toBe(toPercent(tool))
  expect(profile.trend.herramienta.every(value => value !== null)).toBe(true)
  // The same days with a phone prompt on one of them: the metric is measured, at a real level.
  const keys = Object.keys(none).sort()
  const used: Usage = { ...none, [keys[3] as string]: { ...(none[keys[3] as string] as Usage[string]), mobile: 4, cloud: 1 } }
  expect(isUnmeasured('movil', used)).toBe(false)
  const measured = buildProfile('x@y.com', used, {}, {}, [], '', now)
  expect(typeof measured.metrics.find(metric => metric.id === 'movil')?.level).toBe('number')
  expect(typeof measured.metrics.find(metric => metric.id === 'nube')?.level).toBe('number')
  expect(CATEGORIES.length).toBe(4)
})

test('RemoteTrigger counts as automation only when it launches something; the other automation tools and skills stay', () => {
  const call = (name: string, input: Record<string, unknown>) => isAutomationCall(name.startsWith('mcp__') ? `mcp:${name.split('__')[1]}` : name, name, input)
  expect(call('RemoteTrigger', { action: 'list' })).toBe(false)
  expect(call('RemoteTrigger', { action: 'get', trigger_id: 't' })).toBe(false)
  expect(call('RemoteTrigger', { action: 'create' })).toBe(true)
  expect(call('RemoteTrigger', { action: 'run' })).toBe(true)
  expect(call('CronCreate', {})).toBe(true)
  expect(call('mcp__scheduled-tasks__create_scheduled_task', {})).toBe(true)
  expect(call('Skill', { skill: 'loop' })).toBe(true)
  expect(call('Skill', { skill: 'frontend-design' })).toBe(false)
  expect(call('Read', {})).toBe(false)
})

test('the portal is called tu-ai-score, and the ranking title carries a lock counter only when rows did not open', () => {
  expect(PORTAL_NAME).toBe('tu-ai-score')
  const team = syntheticTeam(6, true)
  const page = (t: typeof team) => portalFiles(syntheticProfile(team), t, syntheticTalent())
  expect(page(team)[0]?.name).toBe('tu-ai-score.html')
  const label = 'Filas que no abren con la llave de este equipo'
  const html = (t: typeof team) => page(t)[0]?.content ?? ''
  expect(html(team)).not.toContain(label)
  expect(html({ ...team, omitidas: 0 })).not.toContain(label)
  const marked = html({ ...team, omitidas: 7 })
  expect(marked).toContain(`aria-label="${label}"`)
  expect(marked).toMatch(/<h2>[^<]*<span class="omit"[^>]*><svg[^>]*class="lock"[\s\S]*?<b>7<\/b><\/span><\/h2>/)
})

test('a past day of a person on their own carries no name (0.9.1, CR7)', () => {
  const sobre = armaSobrePasado({ ...ctx(false), solo: true }, '2026-11-20', 'x', NOMBRE, 55)
  expect(JSON.parse(abre([K], aadDe(EMPRESA, PERSONA, 'claude-code', '2026-11-20', 'cifrado'), sobre.cifrado) ?? 'null')).toEqual({ nombre: '', puntaje: 55, enviado: 'x' })
  expect(JSON.stringify(sobre)).not.toContain(NOMBRE)
})
