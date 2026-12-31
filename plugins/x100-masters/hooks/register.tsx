import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register } from 'claude-code'
import type { Category, Consumo, MastersProfile, Recommendation, Team, TeamTalent } from '../types'
import { ALL_METRICS, CATEGORIES, HAIKU_SYSTEM, SONNET_SYSTEM, TEXT_METRICS } from './rubric'
import { addReading, buildProfile, codeValues, dayKey, emptyDay, isAutomationCall, isMemoryWrite, isSystemFile, mentionsFile, mentionsPlan, SPEC_TOOLS, isSpecFile, KEEP_DAYS, SCALE_VERSION, memoryOf, memoryStore, mergeLevel, parseJson, prune, rebuildScoreLog, remember, remembered, totals } from './score'
import type { DayText, TextLevel, Todo, Usage } from './score'
import { finishSweep, newSweep, pickPrompts, scanLine, isArtifactPublish, isCloudLaunch, isScheduledRun } from './backfill'
import type { Sample } from './backfill'
import { PORTAL_NAME, improvements, portalFiles, spider, webIcon } from './visuals'
import { candadoIcon, variasCuentasIcon } from './icons'
import { nameOf, personaOf } from './hash'
import { cleanPromptText, clipPrompt, fitBudget, sanitizeEntries, wrapPrompt } from './prompt-text'
import { CONSEJOS_DIA, celebrations, faltaTurno, instruccionConsejos, instruccionDiaria, mezcla, parseNudges, pickNudge, ruleTips } from './nudge'
import { c, fmt, numero, t } from './i18n'
import { leeIdioma } from './i18n/deteccion'
import { nivelNombre } from './i18n/nivel'
import { apartaCorrupto, cambiaAlmacen, conAjena, conEnlace, conLlave, conOculto, cuentaActiva, enlaceDe, fijaHome, homeOf, leeAlmacen, leeClaudeJson, leeCuenta, llaves, llavesMaestras, llaveSolo, nombreOrg, origenTexto, separatorOf, sinAjena } from './llaves'
import type { Llaves, Maestras } from './llaves'
import { armaSobreCon, armaSobrePasado, clavePublica, ESQUEMA, esVe, veDe } from './sobres'
import { enmascara, MAX_VISORES, parseVisores, personasVisores } from './visores'
import type { Claro, Combinado, Contexto, Sobre, Ve } from './sobres'
import { codigoDe, combinaGrupo, DIAS_RESUMEN, equiposPropios, generaEnlace, grupoDe, otrosEquipos, parseCodigo, sellaEquipos } from './enlace'
import type { RespuestaGrupo, ResumenEquipo } from './enlace'
import { mejorMemoria, mejorTexto, sumaDiasTexto, sumaUso } from './combinado'
import { enNube } from './nube'
import { buscaArtefacto, publicaArtefacto, unaPagina } from './artefacto'
import { IMPACTO_SYSTEM, abreFilas, envuelveMaterial, impactoDe, mejoraDe, parseResultados, sellaResultado } from './impacto'
import type { Publicado, Resultado } from './impacto'
import { oficioDe } from './lecturas'
import type { Propio } from './lecturas-view'
import { leeOtras } from './otras'
import { agrega, completa, historiaVacia, junta, mismo, puntoDe, reconstruye } from './historia'
import type { Historia } from './historia'
import { archivosCowork, cuentasDe, duenoDe, exportacionDe, leeConversacion, leeCowork, raicesCowork, separador } from './fuentes'
import type { Cuenta, Fuentes } from './fuentes'
import { conLocal, construyeEquipo, pasadoDe } from './equipo'
import type { RespuestaEquipo } from './equipo'
import { b64u, huellaDe, huellaOrg, parseLlave, personaK, pruebaDe, secretoInterno, verificadorHex } from './cripto'
import type { Llave } from './cripto'
import { construyeGlobal, juntaFilas } from './global'
import type { FilaGlobal, Global, Memo, Organizacion, RespuestaGlobal } from './global'
import { CATEGORY_TONE, cambio, decimal, distribucionSvg, entero, evolucion, histogramaSvg, miniLinea, orderedOrgs, perfilPromedio } from './global-view'
import type { Nudge, ScoreLog } from './nudge'
import { addTalent, emptyTalent, parseLabels, talentProfile } from './talent-score'
import type { TalentStore } from './talent-score'
// areas: business areas (deep calculation once, then every 50 prompts) and their scores in each package.
import { AREAS, applyAreaBaseline, areasDeep, areasObserve, areasPayload, areasSuma, ask, readAreas } from './areas'
import { AREA_BASELINE_E } from './areas-baseline'

// areas: hilo E's b4 cuts (0.8.0) (uniform bands, strong area from 20 % of Ocupación, Doctoral at 95). Module level, no `$`; the id travels in the package (areas.v = «r4.b4»).
applyAreaBaseline(AREA_BASELINE_E)

// «Tu AI Score» by The 100x Co. Measures how well a person uses Claude on 41 metrics in four categories and
// sends the scores, never the prompts and never the email (only its hash). Any company can use it: the server
// knows which organizations and domains belong to which company, and hands each install a key on its first send.
// On its first run it sweeps the person's last 60 days of local transcripts; after that, code counts every prompt
// and tool, Haiku reads each 10-prompt window and Sonnet does the full evaluation once a day.

const PANE = 'x100-masters'
import { VERSION } from './version'
import { aAnunciar, actualizaMod, porLinea, revisaVersion } from './actualiza'
import { MAX_DOMINIOS, invitacionDe, leeDominios, leeInvitacion, lineaTerminal, managedJson, nuevaLlave, perteneceA } from './invita'
// The band speaks in first person (panel.banda.titulo); the portal keeps «Tu AI Score».
// 0.8.0: the sweep reruns once per scale, so every day is read again on it (score.ts SCALE_VERSION).
const SWEEP = `v4-${SCALE_VERSION}`
// 0.9.2 (CR2): starts that try the days whose reading failed before the sweep is closed anyway.
const SWEEP_TRIES = 3
const WINDOW = 10
const DAY = 86_400_000
// The doors into Supabase (100x-staging): checked RPCs. The publishable key is public by design; the functions,
// not the key, decide what gets in (company, domain, key, size, rate). Since 0.7.0 everything but the company, the
// person's hash, the day and the version travels sealed on this computer (hooks/cripto.ts, hooks/sobres.ts).
const BASE = 'https://oqhqazffrdeegqesukia.supabase.co/rest/v1/rpc'
const SEND_ENDPOINT = `${BASE}/x100_masters_envia`
const REGISTER_ENDPOINT = `${BASE}/x100_masters_registro2`
const REGISTER_SOLO_ENDPOINT = `${BASE}/x100_masters_registro_solo`
const ORG_ENDPOINT = `${BASE}/x100_masters_alta_organizacion`
const TEAM_ENDPOINT = `${BASE}/x100_masters_equipo2`
const GLOBAL_ENDPOINT = `${BASE}/x100_masters_global`
const PASADO_ENDPOINT = `${BASE}/x100_masters_pasado`
// 0.10: the organization is its key (D1): registration by fingerprint, an active alta by the first admin, and the way out of «Comunidad» (D14).
const REGISTER3_ENDPOINT = `${BASE}/x100_masters_registro3`
const ALTA_ORG_ENDPOINT = `${BASE}/x100_masters_alta_org`
const RETIRA_SOLO_ENDPOINT = `${BASE}/x100_masters_retira_solo`
// 0.10 (D3-D6): the account link: join a group, leave it, upload this account's sealed summary, read the group.
const ENLAZA_ENDPOINT = `${BASE}/x100_masters_enlaza`
const DESENLAZA_ENDPOINT = `${BASE}/x100_masters_desenlaza`
const RESUMEN_ENDPOINT = `${BASE}/x100_masters_resumen`
// 0.10 (D21): the viewers of a whole organization.
const VISORES_ENDPOINT = `${BASE}/x100_masters_visores`
const GRUPO_ENDPOINT = `${BASE}/x100_masters_grupo`
const PUBLISHABLE_KEY = 'sb_publishable_BBepv64edBJZsgY90-ZZOQ_V0j81N55'
const HEADERS = { 'content-type': 'application/json', apikey: PUBLISHABLE_KEY }
const PERSON = new Set(['composer', 'bridge'])
const CHUNK = 4 * 1024 * 1024

type Trigger = 'ventana' | 'diaria' | 'cierre' | 'barrido'
type Excerpt = { at: number; text: string }
// The install's registration: the server's token lives only here (the server keeps its hash). `kid` is the id of the
// company key the install registered under (its public key derives from it); `empresa_id` binds every envelope.
// 0.8: `persona` is the plain sha256 of the email (kept only on this computer); `personaK` is what the server knows (S5).
// An alta with no `personaK` is from 0.7.x and registers again. `rechazo`: the server refused the proof of the key (S1).
type Alta = { llave?: string; empresa?: string | null; empresa_id?: string; ranking?: string; perfil?: boolean; interna?: boolean; kid?: string; persona?: string; personaK?: string; rechazo?: 'llave' | 'verificador'; at: number; ve_100x?: Ve; combina?: boolean }
// What indexes everything that belongs to one registration: the outbox, the ranking cache, the resend mark, the own combined profile.
const slotDe = (alta: Alta) => `${alta.empresa_id ?? ''}|${alta.personaK ?? ''}|${alta.kid ?? ''}`
// A simple counter of what went wrong, for diagnosis: envelopes the server refused, failed combines, refused registrations.
const anotaError = async ($: EngineInterface, campo: 'rechazados' | 'combina' | 'registro', n = 1) => {
  const errores = ((await $.store.get('errores').catch(() => undefined)) as Record<string, number> | undefined) ?? {}
  errores[campo] = (errores[campo] ?? 0) + n
  await $.store.set('errores', errores).catch(() => undefined)
}

const profile = atom({ plugin: 'x100-masters', key: 'profile' } as const, null as MastersProfile | null)
const nudge = atom({ plugin: 'x100-masters', key: 'nudge' } as const, null as Nudge | null)
// 0.10.1: the newer published version an owner or admin of a zip install should upload (actualiza.ts), or null.
const versionAviso = atom({ plugin: 'x100-masters', key: 'versionAviso' } as const, null as string | null)
// 0.11: the last answer of the company block of the panel (created, copied, joined).
// 0.12: the link of the person's own artifact, when this session cannot open the portal; and a counter that redraws the results.
const artefacto = atom({ plugin: 'x100-masters', key: 'artefacto' } as const, null as string | null)
const impactoVer = atom({ plugin: 'x100-masters', key: 'impactoVer' } as const, 0)
const empresaAviso = atom({ plugin: 'x100-masters', key: 'empresaAviso' } as const, null as string | null)
// The pane's selected tab (see PANE_TABS).
const paneTab = atom({ plugin: 'x100-masters', key: 'paneTab' } as const, 'mi-nivel')
// The «100x» tab's view: the sorted column and its direction, and the open organization (null = the table).
export type Ver100x = { col: string; desc: boolean; org: string | null }
const ver100x = atom({ plugin: 'x100-masters', key: 'ver100x' } as const, { col: 'org', desc: false, org: null } as Ver100x)
// A counter that only says «redraw»: the data itself never goes in an atom.
const datos100x = atom({ plugin: 'x100-masters', key: 'datos100x' } as const, 0)

const load = async <T,>($: EngineInterface, key: string, fallback: T): Promise<T> => ((await $.store.get(key)) as T | undefined) ?? fallback

// What the mod itself spends on the model, per day (30 kept): every call goes through `ask`.
type Bucket = { entrada: number; salida: number; cache_leida: number; cache_escrita: number; llamadas: number }
type Spend = Record<string, Bucket>

// 0.9.2 (CR9): `ask` lives in areas.ts, next to `addSpend`, so the areas classification counts through the same function.

// Totals over the last 30 days; `dias` counts the days that had calls.
const consumoOf = (spend: Spend, now: number): Consumo => {
  const from = dayKey(now - 30 * DAY)
  const total: Consumo = { entrada: 0, salida: 0, cache_leida: 0, cache_escrita: 0, llamadas: 0, dias: 0 }
  for (const [key, bucket] of Object.entries(spend)) {
    if (key < from || bucket.llamadas <= 0) continue
    total.entrada += bucket.entrada
    total.salida += bucket.salida
    total.cache_leida += bucket.cache_leida
    total.cache_escrita += bucket.cache_escrita
    total.llamadas += bucket.llamadas
    total.dias += 1
  }

  return total
}

// The talent summary that leaves the machine: pair name, two top archetypes and scores. Never evidence or prompts.
const talentOf = (store: TalentStore): TeamTalent => {
  const found = talentProfile(store)

  return { listo: found.ready && found.named, par: found.ready && found.named ? found.pair.name : null, top: [found.top[0].id, found.top[1].id], puntajes: found.scores }
}

// The surface last seen drawing the band, and whether a sweep is running in this module.
let surface = ''
let isSweeping = false

// On Team the organization's guard denies `session.identity` to a mod, so the account Claude Code signed in
// with is read from ~/.claude.json (oauthAccount) when the engine does not answer.
const identity = async ($: EngineInterface, reciente = false) => {
  const who = await $.session.identity().catch(() => undefined)
  let email = who?.email ?? ''
  let organizationId = who?.organizationId ?? ''
  let fullName = ''
  let role = ''
  let seat = ''
  let rate = ''
  // 0.8: the Pane's render reads it at most every 30 s (`reciente`).
  try {
    const account = (await leeCuenta($, reciente)) as { emailAddress?: string; organizationUuid?: string; fullName?: string; displayName?: string; organizationRole?: string; seatTier?: string; userRateLimitTier?: string }
    email ||= account?.emailAddress ?? ''
    organizationId ||= account?.organizationUuid ?? ''
    fullName = account?.fullName ?? account?.displayName ?? ''
    role = account?.organizationRole ?? ''
    seat = account?.seatTier ?? ''
    rate = account?.userRateLimitTier ?? ''
  } catch {
    // No readable account: nothing is sent.
  }
  email = email.trim().toLowerCase()

  // The role in the Claude organization (owner, primary_owner, admin, user) opens the members' view in the ranking.
  // Premium seat [?]: Team seats read «team_tier_1» with a Max-level usage tier on a premium seat; to calibrate.
  const licencia = seat === '' ? null : /premium|tier_1/i.test(seat) || /max/i.test(rate) ? 'premium' : 'estandar'

  return { email, organizationId, persona: email === '' ? '' : personaOf(email), nombre: nameOf(fullName, email), dominio: email.split('@')[1] ?? '', rol: role, licencia, asiento: seat }
}
type Who = Awaited<ReturnType<typeof identity>>

// 0.6.x registered without a company id and with no key of the company: such a registration is dropped and the install
// registers again under the key. The company's name is remembered to say «falta la llave» in its ranking.
const readAlta = async ($: EngineInterface): Promise<Alta> => {
  const alta = await load<Alta>($, 'alta', { at: 0 })
  if (alta.llave !== undefined && alta.empresa_id === undefined) {
    if (typeof alta.empresa === 'string') await $.store.set('empresaVista', alta.empresa)
    await $.store.set('alta', { at: 0 })

    return { at: 0 }
  }

  return alta
}

// The registrations remembered per person, so an account that comes back (two companies on one computer) finds its own
// token again. `alta` stays the slot of the active one.
type Altas = Record<string, Alta>

// A refused token (or a key that changed): the active registration and its copy in the map are forgotten.
const forgetAlta = async ($: EngineInterface) => {
  const current = await load<Alta>($, 'alta', { at: 0 })
  if (current.persona !== undefined) {
    const map = await load<Altas>($, 'altas', {})
    delete map[current.persona]
    await $.store.set('altas', map)
  }
  await $.store.set('alta', { at: 0 })
}

// Registering is what rotates the install's token on the server (it keeps five). So it is single-flight per person and key
// id: the send, the ranking, the 100x tab and the combiner all ask at the start of a session, and four calls at once were
// four tokens, the oldest revoked under the others. After an attempt that did not settle, it waits two minutes.
const enrolling = new Map<string, Promise<Alta | null>>()
// 0.8.1: the single-flight and the retry wait belong to the person AND the key itself (persona_k comes from its bytes), not to
// its id: two companies' first keys are both «k1», and one must not hold back the other.
const slotId = (who: Who, key: Llave) => `${who.persona}|${key.id}|${personaK(key, who.persona)}`
const lastTry = new Map<string, number>()
const RETRY_AFTER = 2 * 60_000

// The install's registration: asked once per person and company key id (kept per person, so switching accounts does not
// ask again); a company that is not registered is asked again after a day. Without the company key nothing is registered
// and nothing is sent.
const ALTA_LOCK = 'altaEnCurso'
type AltaLock = { id: string; at: number; mine: number }

const enroll = async ($: EngineInterface, who: Who, key: Llave | null): Promise<Alta | null> => {
  const alta = await readAlta($)
  if (key === null || who.persona === '') return null
  // 0.11: a cloud container never registers: each one took a new token, and the server keeps five per person: the person's own computer lost its own.
  if (await enNube($)) return null
  // 0.8 (S5): what the server knows of the person depends on the company key. A 0.7.x alta (no personaK) does not match and
  // the install registers again with the proof of the key (S1).
  const pk = personaK(key, who.persona)
  const mine = alta.persona === who.persona && alta.kid === key.id && alta.personaK === pk
  if (mine && alta.llave !== undefined) return alta
  if (mine && alta.rechazo === undefined && alta.empresa === null && Date.now() - alta.at < DAY) return alta
  // A key the server did not accept for this company: asked again after an hour (or at once with /masters-llave).
  if (mine && alta.rechazo !== undefined && Date.now() - alta.at < 60 * 60_000) return alta
  // Another account of this computer registered before under this very key id: back to its slot, no new token.
  const kept = (await load<Altas>($, 'altas', {}))[who.persona]
  if (kept !== undefined && kept.kid === key.id && kept.personaK === pk && kept.llave !== undefined && kept.empresa_id !== undefined) {
    await $.store.set('alta', kept)

    return kept
  }
  // Membership is the email domain, not the Claude organization: a personal plan (other organization, no role, other
  // license) still sends its domain and the server decides. The organization travels as plain data, empty if unknown.
  if (!/^[^@\s]+\.[^@\s]+$/.test(who.dominio)) return null
  const id = slotId(who, key)
  const running = enrolling.get(id)
  if (running !== undefined) return running
  if (Date.now() - (lastTry.get(id) ?? 0) < RETRY_AFTER) return null
  lastTry.set(id, Date.now())
  // The promise is in `enrolling` before the first await, so every caller of this module waits on the same registration.
  const task = registerLocked($, who, key, pk, id).finally(() => enrolling.delete(id))
  enrolling.set(id, task)

  return task
}

// 0.8 (M9): every open session runs its own copy of the mod but they share the store. The lock lives there, so two sessions
// do not register at once and revoke each other's token; the one that loses finds the winner's alta in `altas` next time.
const registerLocked = async ($: EngineInterface, who: Who, key: Llave, pk: string, id: string): Promise<Alta | null> => {
  const lock = await load<AltaLock | null>($, ALTA_LOCK, null)
  if (lock !== null && lock.id === id && Date.now() - lock.at < RETRY_AFTER) return null
  const mineLock = Date.now() + Math.random()
  await $.store.set(ALTA_LOCK, { id, at: Date.now(), mine: mineLock })
  // Another session wrote over our mark: it registers. (A store that keeps nothing does not block the registration.)
  const back = await load<AltaLock | null>($, ALTA_LOCK, null)
  if (back !== null && back.mine !== mineLock) return null
  try {
    return await registerInstall($, who, key, pk)
  } finally {
    await $.store.set(ALTA_LOCK, null).catch(() => undefined)
  }
}

// Only a key this account is reading from Managed settings or settings.json is remembered; a key just typed with /masters-llave
// is refused out loud and was never saved, so there is nothing to skip.
const anotaAjena = async ($: EngineInterface, key: Llave): Promise<void> => {
  const cuenta = await cuentaActiva($)
  if (cuenta.org === '') return
  const reads = await llaves($)
  if (reads.actual === null || reads.origen === 'equipo' || huellaDe(reads.actual) !== huellaDe(key)) return
  // 0.9.2 (CR4): an unreadable key file is left as it is (the refusal is simply not remembered).
  await cambiaAlmacen($, base => conAjena(base, cuenta.org, key, Date.now()).almacen).catch(() => undefined)
}

// 0.9.2 (CR3): the server took this key (it answered with a token): if it was remembered as foreign, it is no longer. Writes
// only when the fingerprint is in the file.
const quitaAjena = async ($: EngineInterface, key: Llave): Promise<void> => {
  const cuenta = await cuentaActiva($)
  if (cuenta.org === '') return
  await cambiaAlmacen($, base => sinAjena(base, cuenta.org, key)).catch(() => undefined)
}

type RespuestaAlta = { llave?: string; empresa?: string | null; empresa_id?: string; ranking?: string; perfil?: boolean; interna?: boolean; ve_100x?: string; combina?: boolean }

// 0.10: the server does not have the function yet (0015 not applied): PostgREST answers 404 / PGRST202. Then the old path runs.
const faltaFuncion = (response: { status: number; text: string }) => response.status === 404 || /PGRST202|Could not find the function/.test(response.text)

// One refusal of a registration (S1): the key is not the company's. Remembered so the next read goes to the next source.
const rechazaAlta = async ($: EngineInterface, who: Who, key: Llave, pk: string, text: string): Promise<Alta | null> => {
  const rechazo = /llave de empresa no coincide/.test(text) ? 'llave' : /empresa sin verificador/.test(text) ? 'verificador' : undefined
  if (rechazo === undefined) return null
  await anotaError($, 'registro')
  // 0.8.1: this key is not the company's for this account (Managed settings of another organization): it is remembered so the
  // next read goes to the next source. A missing verifier says nothing about the key and is not remembered.
  if (rechazo === 'llave') await anotaAjena($, key)
  const refused: Alta = { persona: who.persona, personaK: pk, kid: key.id, rechazo, at: Date.now() }
  await $.store.set('alta', refused)

  return refused
}

// The alta a successful answer makes (registro3 or registro2). 0.10: `ve_100x` and `combina` ride along; an old stored alta lacks them.
const guardaAlta = async ($: EngineInterface, who: Who, key: Llave, pk: string, answer: RespuestaAlta): Promise<Alta> => {
  const next: Alta = { empresa: answer.empresa ?? null, persona: who.persona, personaK: pk, kid: key.id, at: Date.now() }
  if (typeof answer.llave === 'string') {
    next.llave = answer.llave
    await quitaAjena($, key)
  }
  if (typeof answer.empresa_id === 'string') next.empresa_id = answer.empresa_id
  if (typeof answer.ranking === 'string') next.ranking = answer.ranking
  next.perfil = answer.perfil === true
  next.interna = answer.interna === true
  const veAnswer = veDe(answer.ve_100x)
  if (veAnswer !== undefined) next.ve_100x = veAnswer
  if (typeof answer.combina === 'boolean') next.combina = answer.combina
  if (typeof answer.empresa === 'string') await $.store.set('empresaVista', answer.empresa)
  await $.store.set('alta', next)
  if (next.llave !== undefined) await $.store.set('altas', { ...(await load<Altas>($, 'altas', {})), [who.persona]: next })

  return next
}

const registerInstall = async ($: EngineInterface, who: Who, key: Llave, pk: string): Promise<Alta | null> => {
  // S1: the proof that this install holds the company key.
  const clave = clavePublica(key, pk)
  const prueba = pruebaDe(key, pk, clave)
  // 0.10 (D1): first by the key's fingerprint (no domain, no organization id, no email). `empresa: null` or a server that does not
  // have the function yet (404, PGRST202, or no answer) goes on to the 0.9 path below, unchanged.
  const found = await $.http.fetch(REGISTER3_ENDPOINT, { method: 'POST', headers: HEADERS, body: JSON.stringify({ p_persona: pk, p_clave_publica: clave, p_prueba: prueba, p_huella: huellaOrg(key) }) }).catch(() => undefined)
  if (found !== undefined && found.ok) {
    let answer: RespuestaAlta
    try {
      answer = JSON.parse(found.text) as RespuestaAlta
    } catch {
      return null
    }
    if (typeof answer.empresa === 'string') return guardaAlta($, who, key, pk, answer)
  } else if (found !== undefined && !faltaFuncion(found)) return rechazaAlta($, who, key, pk, found.text)
  // S5: `p_abierta` (the plain sha256) is read by the function to find the person in `aceptados`, `admins` and `perfiles`, and is not stored.
  const body = { p_persona: pk, p_dominio: who.dominio, p_organizacion: who.organizationId, p_clave_publica: clave, p_prueba: prueba, p_abierta: who.persona }
  const response = await $.http.fetch(REGISTER_ENDPOINT, { method: 'POST', headers: HEADERS, body: JSON.stringify(body) }).catch(() => undefined)
  if (response === undefined) return null
  if (!response.ok) return rechazaAlta($, who, key, pk, response.text)
  let answer: RespuestaAlta
  try {
    answer = JSON.parse(response.text) as RespuestaAlta
  } catch {
    return null
  }

  return guardaAlta($, who, key, pk, answer)
}

// 0.9.0: the registration of a person with no company: the «Comunidad» token. It has its own slot (`altaSolo`) so it never
// replaces the company registration (`alta`), which keeps its own answer («the server does not know this company», asked once a
// day). Same rules as `enroll`: one registration at a time per person and key, and two minutes between failed attempts.
const enrollSolo = async ($: EngineInterface, who: Who, key: Llave): Promise<Alta | null> => {
  if (who.persona === '' || (await enNube($))) return null
  const pk = personaK(key, who.persona)
  const kept = await load<Alta | null>($, 'altaSolo', null)
  if (kept !== null && kept.llave !== undefined && kept.empresa_id !== undefined && kept.personaK === pk) return kept
  const id = `solo|${slotId(who, key)}`
  const running = enrolling.get(id)
  if (running !== undefined) return running
  if (Date.now() - (lastTry.get(id) ?? 0) < RETRY_AFTER) return null
  lastTry.set(id, Date.now())
  const task = (async (): Promise<Alta | null> => {
    const response = await $.http
      .fetch(REGISTER_SOLO_ENDPOINT, { method: 'POST', headers: HEADERS, body: JSON.stringify({ p_persona: pk, p_clave_publica: clavePublica(key, pk) }) })
      .catch(() => undefined)
    if (response === undefined) return null
    // 0.9.2 (CR14): a refusal by the server leaves a trace (to diagnose «demasiados registros»); no connection does not (it would add
    // one every two minutes).
    if (!response.ok) {
      await anotaError($, 'registro')

      return null
    }
    try {
      const answer = JSON.parse(response.text) as RespuestaAlta
      if (typeof answer.llave !== 'string' || typeof answer.empresa_id !== 'string') return null
      const next: Alta = { empresa: answer.empresa ?? 'Comunidad', persona: who.persona, personaK: pk, kid: key.id, llave: answer.llave, empresa_id: answer.empresa_id, perfil: false, interna: false, at: Date.now() }
      await $.store.set('altaSolo', next)

      return next
    } catch {
      return null
    }
  })().finally(() => enrolling.delete(id))
  enrolling.set(id, task)

  return task
}

// The keys, with 100x's private one when this account is a registered 100x one: that is known only from the registration,
// so the first read of a new account registers it (once, single-flight) and reads again.
// 0.8.1: a key from Managed settings or settings.json that the server refuses for this company is remembered (`anotaAjena`) and
// the read goes again, to the next source; each refusal removes one candidate, so it stops after a few rounds.
const llavesListas = async ($: EngineInterface, reciente = false): Promise<Llaves> => {
  const keys = await llavesCuenta($, reciente)
  if (keys.privada100x !== null) return keys
  const maestra = await maestraLista($, await identity($, reciente))

  return maestra === null ? keys : { ...keys, privada100x: maestra.privada, maestra: maestra.llave }
}

// 0.11: the owner of 100x on an account of another organization. The account registers a second time, in 100x, under 100x's key (its own
// slot, `altaMaestra`): that alta only reads `x100_masters_global`; nothing is ever sent under it, so it is in no ranking. The server says
// whether the key is 100x's (`interna`). Asked once; a refusal waits an hour.
type AltaMaestra = { llave?: string; personaK: string; kid: string; interna: boolean; at: number }
const maestraLista = async ($: EngineInterface, who: Who): Promise<Maestras | null> => {
  if (who.persona === '' || (await enNube($))) return null
  const pair = await llavesMaestras($)
  if (pair === null) return null
  const kept = await maestraAlta($, who, pair)

  return kept?.interna === true && kept.llave !== undefined ? pair : null
}
const maestraEnCurso = new Map<string, Promise<AltaMaestra | null>>()
const maestraAlta = async ($: EngineInterface, who: Who, pair: Maestras): Promise<AltaMaestra | null> => {
  const pk = personaK(pair.llave, who.persona)
  // The store is read inside the shared promise: a caller that read it before another one finished registered a second time (and each
  // registration spends one of the person's five tokens).
  const running = maestraEnCurso.get(pk)
  if (running !== undefined) return running
  const task = (async (): Promise<AltaMaestra | null> => {
    const kept = await load<AltaMaestra | null>($, 'altaMaestra', null)
    if (kept !== null && kept.personaK === pk && kept.kid === pair.llave.id && (kept.llave !== undefined || Date.now() - kept.at < 60 * 60_000)) return kept
    const clave = clavePublica(pair.llave, pk)
    const response = await $.http.fetch(REGISTER3_ENDPOINT, { method: 'POST', headers: HEADERS, body: JSON.stringify({ p_persona: pk, p_clave_publica: clave, p_prueba: pruebaDe(pair.llave, pk, clave), p_huella: huellaOrg(pair.llave) }) }).catch(() => undefined)
    if (response === undefined) return null
    let answer: RespuestaAlta = {}
    try {
      if (response.ok) answer = JSON.parse(response.text) as RespuestaAlta
    } catch {
      // Not an answer: it counts as a refusal.
    }
    const interna = answer.interna === true
    const next: AltaMaestra = { personaK: pk, kid: pair.llave.id, interna, at: Date.now(), ...(interna && typeof answer.llave === 'string' ? { llave: answer.llave } : {}) }
    await $.store.set('altaMaestra', next)
    // From now on this computer may ask Bitwarden, so the keys can leave settings.json.
    if (next.llave !== undefined) await cambiaAlmacen($, base => (base._maestra === true ? null : { ...base, _maestra: true })).catch(() => undefined)

    return next
  })().finally(() => maestraEnCurso.delete(pk))
  maestraEnCurso.set(pk, task)

  return task
}

const llavesCuenta = async ($: EngineInterface, reciente = false, ronda = 0): Promise<Llaves> => {
  const keys = await llaves($, reciente)
  if (keys.actual === null || keys.privada100x !== null) return keys
  const alta = await enroll($, await identity($, reciente), keys.actual)
  if (alta?.rechazo === 'llave' && keys.origen !== 'equipo' && ronda < 3) {
    const next = await llaves($, reciente)
    if (next.actual === null || huellaDe(next.actual) !== huellaDe(keys.actual)) return llavesCuenta($, reciente, ronda + 1)
  }
  // Only a registration that says «internal» can change the answer.
  if (alta?.interna !== true) return keys

  return llaves($, reciente)
}

const today = () => dayKey(Date.now())

// The language is detected once (hooks/i18n/deteccion.ts: Claude Code's `language` setting, then the system's) and fixed for
// the module (fijaIdioma). `session.start` reads it first; any entry point that draws or answers before that awaits the same read.
let idiomaListo: Promise<unknown> | null = null
const asegura = async ($: EngineInterface): Promise<void> => {
  idiomaListo ??= leeIdioma($).catch(() => undefined)
  await idiomaListo
}

const refreshNudge = async ($: EngineInterface, built: MastersProfile, usage: Usage, propio: number) => {
  const now = Date.now()
  const key = today()
  const log = await load<ScoreLog>($, 'scoreLog', {})
  const team = (await load<{ at: number; team: Team | null }>($, 'team', { at: 0, team: null })).team
  const ranks = await load<Record<string, number>>($, 'rankLog', {})
  const before = Object.keys(ranks).filter(day => day < key).sort().pop()
  const lastRank = before === undefined ? null : (ranks[before] ?? null)
  const sonnet = await load<{ day: string; items: Nudge[] }>($, 'empujones', { day: '', items: [] })
  const tips = sonnet.day >= dayKey(now - DAY) && sonnet.items.length > 0 ? [...sonnet.items, ...ruleTips(built)].slice(0, CONSEJOS_DIA) : ruleTips(built)
  const chosen = pickNudge(mezcla(celebrations(built, usage, log, team, lastRank, now), tips.map(item => ({ ...item, tip: true }))), now)
  await update($, nudge, () => chosen)
  // Today's score and place, for tomorrow's celebrations (two weeks kept).
  const keep = (record: Record<string, unknown>, days = 14) => Object.keys(record).sort().slice(0, -days).forEach(day => delete record[day])
  // propio: this account alone, for one that hides its combined score.
  log[key] = { real: built.potential?.score ?? built.score, actual: built.score, escala: SCALE_VERSION, ...(propio === built.score ? {} : { propio }) }
  keep(log, KEEP_DAYS) // 60 days (0.8.0, was 45): what the one-time resend of past days reads
  await $.store.set('scoreLog', log)
  const at = (team?.personas ?? []).findIndex(person => person.yo)
  if (at >= 0) {
    ranks[key] = at + 1
    keep(ranks)
    await $.store.set('rankLog', ranks)
  }
}

// 0.12: this computer's use plus what the person did in the rest of Claude (Cowork, chat); null when there is nothing else.
const conFuentes = async ($: EngineInterface, usage: Usage, dayText: DayText, now: number): Promise<Todo | null> => {
  const fuentes = await load<Fuentes>($, 'fuentes', {})
  const extras = [fuentes.cowork, fuentes.chat].flatMap(found => (found === undefined || Object.keys(prune(found.usage, now)).length === 0 ? [] : [found]))

  return extras.length === 0 ? null : { uso: sumaUso([usage, ...extras.map(found => prune(found.usage, now))]), texto: sumaDiasTexto([dayText, ...extras.map(found => found.texto ?? {})]) }
}

// 0.12: today's point of the history. The first time after the sweep, and when a source is added, the last 60 days are read again.
// `junta`: the history of the linked accounts, apart: an account that hides its combined score never sends it.
const anotaHistoria = async ($: EngineInterface, cual: 'historia' | 'historiaJunta', built: MastersProfile, usage: Usage, dayText: DayText, todo: Todo | null, now: number): Promise<void> => {
  if (built.days === 0 || (await enNube($))) return
  const antes = await load<Historia>($, cual, historiaVacia())
  const talento = await load<TalentStore>($, 'talento', emptyTalent())
  const areas = await readAreas($)
  let h = antes
  const hecha = await load<Record<string, string>>($, 'historiaHecha', {})
  const marca = `${SWEEP}|${(await load<number>($, 'fuentesAt', 0))}`
  if (hecha[cual] !== marca && (await load<string>($, 'barrido', '')) === SWEEP) {
    h = junta(h, reconstruye(usage, dayText, talento, areas, now, todo, memoryOf(await load<unknown>($, 'realMemory', null))), hecha[cual] !== undefined)
    await $.store.set('historiaHecha', { ...hecha, [cual]: marca })
  }
  const mios = (await load<{ filas?: Publicado[] }>($, 'impactos', {})).filas?.filter(fila => fila.yo) ?? []
  const punto = puntoDe(built, talentProfile(talento), areasPayload(areas, now), mios.length === 0 ? null : impactoDe(mios, now))
  if (h === antes && mismo(h, dayKey(now), punto)) return
  await $.store.set(cual, agrega(h, dayKey(now), punto))
}

// 0.12: the band's message changes with the clock, at the same minute in every open session. No model call: the messages are already written.
function armaTurno($: EngineInterface): void {
  $.clock.after(faltaTurno(Date.now()) + 1_000, () => {
    void refresh($).catch(() => undefined)
    armaTurno($)
  })
}

const perfiles = async ($: EngineInterface) => {
  const now = Date.now()
  const { email } = await identity($)
  const usage = prune(await load<Usage>($, 'usage', {}), now)
  const memory = memoryOf(await load<unknown>($, 'realMemory', null))
  const dayText = await load<DayText>($, 'dayText', {})
  const todo = await conFuentes($, usage, dayText, now)
  const built = buildProfile(
    email,
    usage,
    dayText,
    await load<Record<string, TextLevel>>($, 'text', {}),
    await load<Recommendation[]>($, 'recs', []),
    await load<string>($, 'summary', ''),
    now,
    memory,
    todo,
  )
  // The memory is this computer's own: what other computers contributed never enters it (leaving the link must leave nothing behind).
  if (Object.keys(built.realToday).length > 0) await $.store.set('realMemory', memoryStore(remember(memory, now, built.realToday)))
  // 0.11: with linked accounts the score is one and the same everywhere: this computer's use plus the other computers' (`enlaceOtros`).
  const otros = await enlaceVigente($)
  const juntos = otros === null ? null : { uso: sumaUso([usage, otros.uso]), texto: sumaDiasTexto([dayText, otros.dayText]) }
  const juntosTodo = juntos === null ? null : await conFuentes($, juntos.uso, juntos.texto, now)
  const shown =
    otros === null || juntos === null
      ? built
      : buildProfile(
          email,
          juntos.uso,
          juntos.texto,
          mejorTexto([await load<Record<string, TextLevel>>($, 'text', {}), otros.texto]),
          await load<Recommendation[]>($, 'recs', []),
          await load<string>($, 'summary', ''),
          now,
          { [dayKey(now)]: mejorMemoria([remembered(memory, now), otros.memoria]) },
          juntosTodo,
        )
  await anotaHistoria($, 'historia', built, usage, dayText, todo, now).catch(() => undefined)
  if (juntos !== null) await anotaHistoria($, 'historiaJunta', shown, juntos.uso, juntos.texto, juntosTodo, now).catch(() => undefined)
  await update($, profile, () => shown)
  await refreshNudge($, shown, usage, built.score).catch(() => undefined)

  return { shown, propio: built }
}
const refresh = async ($: EngineInterface) => (await perfiles($)).shown

// 0.11: one change of the day at a time in this session. Tools run in parallel, and each read the same count and wrote it plus one: calls were
// lost. (Another open session is another copy of this module: that race stays.)
let turnoDia: Promise<unknown> = Promise.resolve()
const touchDay = async ($: EngineInterface, change: (day: Usage[string]) => void): Promise<void> => {
  const mine = turnoDia.then(() => sumaAlDia($, change))
  turnoDia = mine.catch(() => undefined)

  return mine
}
const sumaAlDia = async ($: EngineInterface, change: (day: Usage[string]) => void): Promise<void> => {
  const now = Date.now()
  const usage = prune(await load<Usage>($, 'usage', {}), now)
  const key = dayKey(now)
  const day = usage[key] ?? emptyDay(now)
  change(day)
  usage[key] = day
  await $.store.set('usage', usage)
}

// 0.7.0: one envelope per day and tool, sealed here. The server stores them and cannot read them.
type Outcome = 'ok' | 'retry' | 'key' | 'refused'
// 0.9.2 (CR1): the messages of `x100_masters_envia` (PostgREST answers 400 with them) that say an ENVELOPE is bad: «sobre no válido»
// (with its reason: día, día fuera de rango, herramienta, llave_id, falta cifrado, campo no cifrado o demasiado grande), «sobres no
// válidos» and «sobres demasiado grandes». Only those are refused and dropped. «demasiados sobres» («demasiados envíos» and «demasiadas
// consultas» from the key check), 401, 403, 404, 409, 5xx and a network failure say nothing about the envelope: the queue stays.
const SOBRE_MALO = /sobres? no válidos?|demasiado grande/
const post = ($: EngineInterface, token: string, sobres: readonly Sobre[]): Promise<Outcome> =>
  $.http
    .fetch(SEND_ENDPOINT, { method: 'POST', headers: HEADERS, body: JSON.stringify({ p_llave: token, p_sobres: sobres }) })
    .then((response): Outcome => (response.ok ? 'ok' : /llave no válida/.test(response.text) ? 'key' : response.status === 400 && SOBRE_MALO.test(response.text) ? 'refused' : 'retry'))
    .catch((): Outcome => 'retry')

// 0.10 (D2): what 100x sees of a person on their own: a local choice kept in the mod store, `nombres` by default. A company member does
// not choose: the organization does (its alta carries `ve_100x`; absent = `todo`, D2). Values stored by 0.9.x or early 0.10
// (`nombres`, `numeros`, `nada`) read as the new levels. On their own, `organizacion` is the same as `anonimo` («Comunidad» is the only organization).
const veLocal = async ($: EngineInterface): Promise<Ve> => {
  const kept = veDe(await load<unknown>($, 've100x', null)) ?? 'todo'

  return kept === 'organizacion' ? 'anonimo' : kept
}
const veEfectivo = async ($: EngineInterface, alta: Alta | null, solo: boolean): Promise<Ve> => (solo ? veLocal($) : (veDe(alta?.ve_100x) ?? 'todo'))

// 0.10 (D8): the notice, once per install (`avisoVisto` in the mod store): what is sent, to whom, and the two commands. It uses the
// toast the mod already uses for one-off messages. No click is asked.
const avisoTexto = (ve: Ve, solo: boolean): string => `${solo ? t().panel.aviso.solo : t().panel.aviso.empresa} ${t().panel.aviso.ve[ve]} ${t().panel.aviso.nunca} ${t().panel.aviso.comandos}`

// ── 0.10 (D3-D6): the account link ────────────────────────────────────────────────────────────────────────────────────────────
// The link key `P` lives in the key file (the organization's entry) and nowhere else. Here only what the group needs is kept: the
// group id (HKDF of P, which the server sees anyway), whether this account joined, the size of the group, and the combined profile of
// the last read. `slot` ties it to the registration; another registration or another group starts it over.
type EnlaceEstado = { slot: string; grupo: string; unido?: boolean; n?: number; max?: number; intentoAt?: number; leidoAt?: number; combinado?: Combinado | null }
const ENLACE_HORA = 60 * 60_000
const objeto = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value)

// One call of the link RPCs. `lleno`: the group has its maximum of accounts (`max` when the answer says it); `falta`: the server does not
// have the function yet (404, PGRST202); `llave`: the token is dead; `red`: no answer.
type Rpc = { ok: true; data: unknown } | { ok: false; motivo: 'lleno' | 'falta' | 'llave' | 'error' | 'red'; max?: number }
const rpc = async ($: EngineInterface, url: string, body: Record<string, unknown>): Promise<Rpc> => {
  const response = await $.http.fetch(url, { method: 'POST', headers: HEADERS, body: JSON.stringify(body) }).catch(() => undefined)
  if (response === undefined) return { ok: false, motivo: 'red' }
  let data: unknown = null
  try {
    data = JSON.parse(response.text)
  } catch {
    // Not JSON: the text is read below.
  }
  if (response.ok) return { ok: true, data }
  if (faltaFuncion(response)) return { ok: false, motivo: 'falta' }
  const max = objeto(data) && typeof data.max === 'number' ? data.max : undefined
  if (/grupo lleno/.test(response.text)) return { ok: false, motivo: 'lleno', ...(max === undefined ? {} : { max }) }

  return { ok: false, motivo: /llave no válida/.test(response.text) ? 'llave' : 'error' }
}

// The link key of the active account (its organization's entry in the key file) and its hidden flag.
const enlaceLocal = async ($: EngineInterface): Promise<{ org: string; codigo: string | null; oculto: boolean }> => {
  const cuenta = await cuentaActiva($)

  return { org: cuenta.org, ...enlaceDe(await leeAlmacen($), cuenta.org) }
}

// What the group is told about this account: the usage of the last 45 days, the text levels and the per-day text readings. No email hash.
const resumenPropio = async ($: EngineInterface, now: number): Promise<ResumenEquipo> => {
  const from = dayKey(now - DIAS_RESUMEN * DAY)
  const dayText = await load<DayText>($, 'dayText', {})

  return {
    at: now,
    memoria: remembered(memoryOf(await load<unknown>($, 'realMemory', null)), now),
    uso: prune(await load<Usage>($, 'usage', {}), now, DIAS_RESUMEN),
    texto: await load<Record<string, TextLevel>>($, 'text', {}),
    dayText: Object.fromEntries(Object.entries(dayText).filter(([key]) => key >= from)),
  }
}

// 0.11: this computer's id, made once: the mod store belongs to the computer (every account on it shares the store).
const equipoId = async ($: EngineInterface): Promise<string> => {
  const kept = await load<unknown>($, 'equipoId', null)
  if (typeof kept === 'string' && /^[0-9a-f]{16}$/.test(kept)) return kept
  await $.store.set('equipoId', Array.from({ length: 16 }, () => Math.floor(Math.random() * 16).toString(16)).join(''))

  // Two sessions that start together: the one that stayed in the store is the id.
  return load<string>($, 'equipoId', '0'.repeat(16))
}

// What the other computers of the linked accounts add up to, as of the last read; dropped with the link and after 60 days without a read.
type EnlaceOtros = { grupo: string; at: number; uso: Usage; dayText: DayText; texto: Record<string, TextLevel>; memoria: Record<string, number> }
const enlaceVigente = async ($: EngineInterface): Promise<EnlaceOtros | null> => {
  const otros = await load<EnlaceOtros | null>($, 'enlaceOtros', null)
  if (otros === null || Date.now() - otros.at > KEEP_DAYS * DAY) return null
  const p = parseCodigo((await enlaceLocal($)).codigo ?? undefined)

  return p !== null && grupoDe(p) === otros.grupo ? otros : null
}

// 0.11: the link of another account used on this same computer is this person's link: the store, and so the score, are already shared.
// Not after `/masters-enlazar salir` in this organization, nor from an account that hides its combined score.
const heredaEnlace = async ($: EngineInterface, org: string): Promise<string | null> => {
  if (org === '' || (await load<Record<string, true>>($, 'enlaceFuera', {}))[org] === true) return null
  const almacen = await leeAlmacen($)
  const found = Object.keys(almacen).filter(other => other !== org).map(other => enlaceDe(almacen, other)).find(item => item.codigo !== null && !item.oculto)
  if (found === undefined || found.codigo === null) return null
  const codigo = found.codigo

  return (await cambiaAlmacen($, base => (enlaceDe(base, org).codigo !== null ? null : conEnlace(base, org, codigo))).catch(() => false)) ? codigo : null
}
const marcaFuera = async ($: EngineInterface, org: string, fuera: boolean): Promise<void> => {
  const { [org]: _antes, ...rest } = await load<Record<string, true>>($, 'enlaceFuera', {})
  await $.store.set('enlaceFuera', fuera ? { ...rest, [org]: true } : rest)
}

// What a join tells the state: that this account is in, and how big the group is.
const anotaUnion = (estado: EnlaceEstado, result: Rpc): void => {
  estado.unido = result.ok
  if (result.ok && objeto(result.data)) {
    if (typeof result.data.cuentas === 'number') estado.n = result.data.cuentas
    if (typeof result.data.max === 'number') estado.max = result.data.max
  }
}

// The link in the send cycle. With a link key and a valid alta: join once per (slot, group), upload this account's sealed summary, read
// the group, open the others' summaries and keep the combined profile. All of it together, at most once an hour (the first time at once);
// a failure only waits for the next hour and never blocks the normal send. `/masters-pausa` stops the send, so no link traffic either.
const cicloEnlace = async ($: EngineInterface, alta: Alta, now: number): Promise<void> => {
  try {
    const local = await enlaceLocal($)
    const p = parseCodigo(local.codigo ?? (await heredaEnlace($, local.org)) ?? undefined)
    if (p === null || alta.llave === undefined || alta.empresa_id === undefined || alta.personaK === undefined) return
    const slot = slotDe(alta)
    const grupo = grupoDe(p)
    const kept = await load<EnlaceEstado | null>($, 'enlace', null)
    const estado: EnlaceEstado = kept !== null && kept.slot === slot && kept.grupo === grupo ? kept : { slot, grupo }
    if (estado.intentoAt !== undefined && now - estado.intentoAt < ENLACE_HORA) return
    estado.intentoAt = now
    try {
      if (estado.unido !== true) {
        anotaUnion(estado, await rpc($, ENLAZA_ENDPOINT, { p_llave: alta.llave, p_grupo: grupo }))
        if (estado.unido !== true) return
      }
      const propio = await resumenPropio($, now)
      const equipo = await equipoId($)
      // Read first: this account's row may hold other computers of the same account, and this upload replaces the whole row.
      const read = await rpc($, GRUPO_ENDPOINT, { p_llave: alta.llave })
      if (!read.ok || !objeto(read.data)) return
      const answer = read.data as RespuestaGrupo
      // The server does not have this account in the group (any more): it joins again at the next turn.
      if (answer.grupo !== grupo) {
        estado.unido = false

        return
      }
      if (typeof answer.max === 'number') estado.max = answer.max
      if (Array.isArray(answer.cuentas)) estado.n = answer.cuentas.length
      await rpc($, RESUMEN_ENDPOINT, { p_llave: alta.llave, p_dia: dayKey(now), p_sobre: sellaEquipos(p, grupo, alta.empresa_id, alta.personaK, equipo, propio, equiposPropios(p, grupo, answer, equipo, now), now) })
      const others = Object.values(otrosEquipos(p, grupo, answer, equipo, now))
      const junto = others.length === 0 ? null : combinaGrupo(propio, others, now)
      // `cuentas` = accounts of the person, not computers.
      estado.combinado = junto === null ? null : { ...junto, cuentas: Math.max(1, estado.n ?? 1) }
      await $.store.set('enlaceOtros', junto === null ? null : ({ grupo, at: now, uso: sumaUso(others.map(item => item.uso)), dayText: sumaDiasTexto(others.map(item => item.dayText)), texto: mejorTexto(others.map(item => item.texto)), memoria: mejorMemoria(others.map(item => item.memoria)) } satisfies EnlaceOtros))
      estado.leidoAt = now
    } finally {
      await $.store.set('enlace', estado)
    }
  } catch {
    // The link never blocks a send.
  }
}

// The combined profile at hand for the copy and the sealed row: the one of the account link (the last read, dropped after a week without a
// fresh one), unless the account is hidden (`oculto`) or the organization blocks it (`combina: false`). An account with no link key still
// gets the one 0.9 kept (`combinadoPropio`), under the same week.
const combinadoVigente = async ($: EngineInterface, alta: Alta, slot: string, now: number): Promise<Combinado | null> => {
  if (alta.combina === false) return null
  const local = await enlaceLocal($)
  const fresco = (found: Combinado | null | undefined): Combinado | null => {
    if (found === undefined || found === null) return null
    const at = found.calculado === undefined ? NaN : Date.parse(found.calculado)

    return Number.isFinite(at) && now - at > 7 * DAY ? null : found
  }
  if (local.codigo !== null) {
    const p = parseCodigo(local.codigo)
    if (local.oculto || p === null) return null
    const estado = await load<EnlaceEstado | null>($, 'enlace', null)

    return estado !== null && estado.slot === slot && estado.grupo === grupoDe(p) ? fresco(estado.combinado) : null
  }
  const propio = await load<{ slot?: string; combinado?: Combinado } | null>($, 'combinadoPropio', null)

  return propio?.slot === slot ? fresco(propio.combinado) : null
}

// 0.10 (D14): an organization alta is valid and the store still holds the «Comunidad» token: the person asks 100x to leave the community
// once. Done on success or when the token is already dead; any other answer (404 while 0015 is not applied, no network) tries again
// at a later send (at most once an hour per session).
let retiroTry = 0
const retiraSolo = async ($: EngineInterface): Promise<void> => {
  const solo = await load<Alta | null>($, 'altaSolo', null)
  if (solo === null || typeof solo.llave !== 'string') return
  if (Date.now() - retiroTry < 60 * 60_000) return
  retiroTry = Date.now()
  const response = await $.http.fetch(RETIRA_SOLO_ENDPOINT, { method: 'POST', headers: HEADERS, body: JSON.stringify({ p_llave: solo.llave }) }).catch(() => undefined)
  if (response === undefined) return
  if (response.ok || /llave no válida/.test(response.text)) {
    await $.store.set('altaSolo', null)
    await $.store.set('soloRetirado', Date.now())
  }
}

// What the last send looked like, in plain, for `/masters-datos`: only the pieces that were sealed, and the choice they were built under.
type UltimoEnvio = { dia: string; enviado: string; ve: Ve; solo: boolean; claro: Claro }

// The registration this account sends under, and the key it seals with. 0.9.0: a person with no company key, or whose company the server
// does not know (not registered, or waiting for 100x's OK), is on their own: the «Comunidad» token and a key made on this computer.
// Nothing of theirs is readable by anyone else, and 100x gets the anonymous copy. A refused key is a company member with a wrong key:
// not this. Shared by the send and the account link.
const activa = async ($: EngineInterface) => {
  const who = await identity($)
  const keys = await llavesListas($)
  let alta = await enroll($, who, keys.actual)
  let solo = false
  let key = keys.actual
  // 0.12: the company key did not arrive this time (Bitwarden or the policy did not answer), on an account that sent to its company this week:
  // it waits. Without this it registered in «Comunidad» and sent there, and its past days went out again when the key came back.
  if (keys.actual === null && who.persona !== '') {
    const ultimo = await load<UltimoEnvio | null>($, 'ultimoEnvio', null)
    const suya = (await load<Altas>($, 'altas', {}))[who.persona]
    if (ultimo !== null && !ultimo.solo && ultimo.dia >= dayKey(Date.now() - 7 * DAY) && typeof suya?.empresa === 'string') return { who, key: null, alta: null, solo: false }
  }
  if (who.persona !== '' && (keys.actual === null || (alta !== null && alta.empresa === null && alta.rechazo === undefined))) {
    key = await llaveSolo($)
    alta = key === null ? null : await enrollSolo($, who, key)
    solo = true
  }

  return { who, key, alta, solo }
}

// 0.11: the server keeps one row per person and day, whoever sends last. An install with little history (a second computer, a reinstall)
// does not write over a recent row that knows clearly more: the link (`/masters-enlazar`) is what adds two computers up.
// 0.12: nor does one that is still reading its own history: its sweep open, or its business areas not calculated yet.
const POCOS_DIAS = 10
const sabeMenos = async ($: EngineInterface, dias: number, solo: boolean, key: Llave, alta: Alta, rol: string): Promise<boolean> => {
  if (solo) return false
  const conAreas = (await readAreas($)).deep
  if (dias >= POCOS_DIAS && conAreas && (await load<string>($, 'barrido', '')) === SWEEP) return false
  // Read apart from the ranking's cache: before the first send the ranking would be kept without this person.
  const answer = await $.http
    .fetch(TEAM_ENDPOINT, { method: 'POST', headers: HEADERS, body: JSON.stringify({ p_llave: alta.llave, p_rol: rol }) })
    .then(response => (response.ok ? (JSON.parse(response.text) as RespuestaEquipo) : null))
    .catch(() => null)
  // Not known: nothing is written over; the next send asks again.
  if (answer === null) return true
  const { propia } = construyeEquipo({ ...answer, filas: (Array.isArray(answer.filas) ? answer.filas : []).filter(fila => fila.yo === true), empresa_id: answer.empresa_id ?? alta.empresa_id ?? '' }, [key], null)

  return propia !== null && propia.dia >= dayKey(Date.now() - 7 * DAY) && (propia.dias > dias + 2 || (propia.areas === true && !conAreas))
}

// Seals today's envelope and sends it with whatever is still queued; only installs with the company key send.
const send = async ($: EngineInterface, _trigger: Trigger) => {
  // 0.10: `/masters-pausa`: nothing is sealed nor sent; the local panel goes on.
  if ((await load<boolean>($, 'pausa', false)) === true || (await enNube($))) return
  const { who, key, alta, solo } = await activa($)
  if (key === null || alta?.llave === undefined || alta.empresa_id === undefined || alta.personaK === undefined) return
  const now = Date.now()
  // 0.10 (D3-D6): the account link first, so this envelope already carries the combined profile it just read.
  await cicloEnlace($, alta, now)
  const slot = slotDe(alta)
  const combinado = await combinadoVigente($, alta, slot, now)
  const both = await perfiles($)
  // 0.11: a linked account sends the same score as the others, unless it is hidden or its organization blocks it.
  const built = combinado === null ? both.propio : both.shown
  if (built.days === 0 || (await sabeMenos($, built.days, solo, key, alta, who.rol))) return
  const day = dayKey(now)
  const at = new Date(now).toISOString()
  // 0.8 (S5): the envelopes are bound to persona_k; the plain sha256 goes only inside the contribution sealed for 100x.
  // 0.10: what 100x sees (D2) and whether the notice (D8) was shown before this send: the name leaves only after it.
  const ve = await veEfectivo($, alta, solo)
  const avisado = (await load<number | null>($, 'avisoVisto', null)) !== null
  const context: Contexto = { llave: key, empresaId: alta.empresa_id, empresa: alta.empresa ?? '', persona: alta.personaK, perfil: false, version: VERSION, ve, avisado, ...(solo ? { solo: true } : {}) }
  const { sobre: sealed, claro } = armaSobreCon(context, day, at, {
    nombre: who.nombre,
    rol: who.rol,
    licencia: who.licencia,
    built,
    talento: talentOf(await load<TalentStore>($, 'talento', emptyTalent())),
    areas: areasPayload(await readAreas($)), // areas: scores only, never phrases or evidence
    consumo: consumoOf(await load<Spend>($, 'consumo', {}), now),
    combinado,
    historia: await load<Historia | null>($, combinado === null ? 'historia' : 'historiaJunta', null),
  })
  await $.store.set('ultimoEnvio', { dia: day, enviado: at, ve, solo, claro } satisfies UltimoEnvio).catch(() => undefined)
  if (!avisado) {
    try {
      $.ui.toast(avisoTexto(ve, solo))
    } catch {
      // A host that refuses the toast: the notice is tried again at the next send.
    }
    await $.store.set('avisoVisto', now)
  }
  // Once per registration (company, persona_k, key id) and scale: the score log's past days go too, so the ranking and 100x's
  // copy have history. 0.8.0: only days read on the current scale go; the mark carries the scale, so a new scale resends the window.
  const resent = await load<string[]>($, 'reenvio', [])
  const mark = `${slot}@${SCALE_VERSION}`
  // 0.9.2: the window goes only once the sweep is closed; before that the score log is not rebuilt and the mark would be spent.
  const first = (await load<string>($, 'barrido', '')) === SWEEP && !resent.includes(mark)
  const log = await load<ScoreLog>($, 'scoreLog', {})
  const past = first ? Object.entries(log).filter(([key, entry]) => key < day && key >= dayKey(now - (KEEP_DAYS - 1) * DAY) && entry.escala === SCALE_VERSION).map(([key, entry]) => armaSobrePasado(context, key, at, who.nombre, combinado === null ? (entry.propio ?? entry.actual) : entry.actual)) : []
  // 0.8 (M2): the outbox is per registration; an envelope sealed for one account is never sent with another account's token.
  // Only /6 envelopes stay queued: /5 ones are bound to the person in plain (S5) and the server no longer shows them, and the
  // past-days resend rebuilds that window under persona_k. Older ones (0.6.x plain) are dropped too, never sent.
  const stored = await load<Record<string, Sobre[]> | Sobre[]>($, 'outbox', {})
  const bandeja: Record<string, Sobre[]> = Array.isArray(stored) ? {} : stored
  const queued = (Array.isArray(bandeja[slot]) ? (bandeja[slot] as Sobre[]) : []).filter(entry => entry.esquema === ESQUEMA)
  const byRow = new Map<string, Sobre>()
  // A past day resent carries only the score: it never takes the place of a whole envelope still in the queue.
  for (const entry of [...past, ...queued, sealed]) byRow.set(`${entry.herramienta}|${entry.dia}`, entry)
  const all = [...byRow.values()].slice(-60)
  const left: Sobre[] = []
  const outcome = await post($, alta.llave, all)
  if (outcome === 'key') {
    // A revoked token: forget it so the next send registers again. The envelopes do not depend on it and stay queued.
    if (solo) await $.store.set('altaSolo', null)
    else await forgetAlta($)
    left.push(...all)
  } else if (outcome === 'retry') left.push(...all)
  else if (outcome === 'refused' && all.length > 1) {
    // One bad envelope must not take the rest with it: one by one, and only the refused ones are dropped.
    let dropped = 0
    for (const entry of all) {
      const each = await post($, alta.llave, [entry])
      if (each === 'retry' || each === 'key') left.push(entry)
      else if (each === 'refused') dropped += 1
    }
    if (dropped > 0) await anotaError($, 'rechazados', dropped)
  } else if (outcome === 'refused') await anotaError($, 'rechazados', all.length)
  const nextBandeja = { ...bandeja }
  if (left.length > 0) nextBandeja[slot] = left
  else delete nextBandeja[slot]
  await $.store.set('outbox', nextBandeja)
  // 0.9.2 (CR1): marked unless the send did not settle (retry or key) or a past envelope is still queued; a past day the server
  // refused is dropped and does not stop the mark (otherwise every send would push the 60-day window again).
  if (first && outcome !== 'retry' && outcome !== 'key' && !left.some(entry => past.includes(entry))) await $.store.set('reenvio', [...resent, mark].slice(-20))
  // D14: with a valid organization alta, the «Comunidad» token of this person is retired.
  if (!solo && alta.empresa !== null && alta.empresa !== undefined) await retiraSolo($).catch(() => undefined)
}

// The ranking with nobody in it, to say why: this computer has no key, or its key opens none of the rows.
const withoutRows = (company: string, estado: 'sin-llave' | 'no-coincide'): Team => ({ empresa: company, ranking: fmt(t().panel.ranking, { empresa: company }), admin: false, corte: '', personas: [], metricas: {}, categorias: {} as Team['categorias'], estado })

// 0.11: the ranking with the person's own row as it is now (`conLocal`). Hidden or blocked: what the organization sees, not the combined.
const conPropia = async ($: EngineInterface, team: Team): Promise<Team> => {
  if (team.personas.length === 0) return team
  const who = await identity($)
  const alta = await load<Alta>($, 'alta', { at: 0 })
  const both = await perfiles($)
  const combinado = await combinadoVigente($, alta, slotDe(alta), Date.now())
  const built = combinado === null ? both.propio : both.shown
  const historia = await load<Historia | null>($, combinado === null ? 'historia' : 'historiaJunta', null)

  return conLocal(team, {
    ...(historia === null ? {} : { historia }),
    nombre: who.nombre,
    puntaje: built.score,
    nivel: built.tier,
    categorias: built.categories,
    potencial: built.potential === null ? null : { puntaje: built.potential.score, nivel: built.potential.tier, categorias: built.potential.categories, confianza: built.potential.confidence, crack: built.potential.crack },
    dias: built.days,
    dia: today(),
    metricas: Object.fromEntries(built.metrics.flatMap(metric => (metric.level === null ? [] : [[metric.id, [Math.round(metric.level), metric.potential ?? Math.round(metric.level)] as [number, number]]]))),
    ...(combinado === null ? {} : { combinado }),
  })
}

// 0.12: what the server already keeps of everyone, one envelope a week (0017): «Evolución» has a past from the first day. Asked once a day; a server
// without the function, or a failure, changes nothing. The own Expertise of those weeks joins this computer's history and stays there.
const traePasado = async ($: EngineInterface, alta: Alta, llaves: readonly Llave[]): Promise<Record<string, Historia>> => {
  const slot = slotDe(alta)
  const cached = await load<{ dia: string; k: string; gente: Record<string, Historia> }>($, 'pasado', { dia: '', k: '', gente: {} })
  const suyo = cached.k === slot ? cached.gente : {}
  if (cached.k === slot && cached.dia === today()) return suyo
  const answer = await rpc($, PASADO_ENDPOINT, { p_llave: alta.llave })
  if (!answer.ok && answer.motivo !== 'falta') return suyo
  const gente = answer.ok ? pasadoDe({ empresa_id: alta.empresa_id, ...(answer.data as object) }, llaves) : suyo
  await $.store.set('pasado', { dia: today(), k: slot, gente })
  const mio = gente[alta.personaK ?? '']
  const antes = await load<Historia | null>($, 'historia', null)
  if (mio !== undefined && antes !== null && antes.d.length > 0) await $.store.set('historia', completa(antes, mio))

  return gente
}

// The company's ranking for the portal and the panel: the server hands back sealed rows, this computer opens them with the
// company key and rebuilds the ranking (hooks/equipo.ts). Cached for ten minutes; a refusal leaves the last one.
const fetchTeam = async ($: EngineInterface, vence = 10 * 60_000): Promise<Team | null> => {
  const who = await identity($)
  const keys = await llavesListas($)
  const alta = await enroll($, who, keys.actual)
  if (keys.actual === null) {
    // No key: a personal install shows no ranking; one that knew its company says the key is missing.
    const company = await load<string | null>($, 'empresaVista', null)

    return company === null ? null : withoutRows(company, 'sin-llave')
  }
  // 0.8 (S1): the server did not accept this key for the company: the ranking says the key does not match.
  if (alta?.rechazo === 'llave') return withoutRows((await load<string | null>($, 'empresaVista', null)) ?? who.dominio, 'no-coincide')
  if (alta?.llave === undefined || alta.empresa_id === undefined || alta.personaK === undefined) return null
  // Ten minutes, and never across versions nor registrations (0.8, M7: company, persona_k and key id): a role or a field the
  // server just learned shows up at once, and one account never sees the ranking cached for another.
  const slot = slotDe(alta)
  const cached = await load<{ at: number; team: Team | null; v?: string; k?: string }>($, 'team', { at: 0, team: null })
  const mine = cached.team !== null && cached.k === slot
  if (mine && cached.v === VERSION && cached.team?.ranking !== undefined && Date.now() - cached.at < vence) return conPropia($, cached.team)
  const answer = await $.http
    .fetch(TEAM_ENDPOINT, { method: 'POST', headers: HEADERS, body: JSON.stringify({ p_llave: alta.llave, p_rol: who.rol }) })
    .then(async response => {
      if (!response.ok && /llave no válida/.test(response.text)) await forgetAlta($)

      return response.ok ? (JSON.parse(response.text) as RespuestaEquipo) : null
    })
    .catch(() => null)
  if (answer === null) return mine && cached.team !== null ? conPropia($, cached.team) : null
  const open = [keys.actual, ...(keys.anterior === null ? [] : [keys.anterior])]
  const empresaId = answer.empresa_id ?? alta.empresa_id
  // 0.10: the organization's current choice (D2) and whether it lets accounts combine; the stored alta follows it. The combined profile
  // of the answer (`combinado`, calculated by 100x in 0.9) is ignored: 100x no longer combines.
  const veNuevo = veDe(answer.ve_100x)
  const combinaNuevo = typeof answer.combina === 'boolean' ? answer.combina : undefined
  if ((veNuevo !== undefined && veNuevo !== alta.ve_100x) || (combinaNuevo !== undefined && combinaNuevo !== alta.combina)) {
    const fresh: Alta = { ...alta, ...(veNuevo === undefined ? {} : { ve_100x: veNuevo }), ...(combinaNuevo === undefined ? {} : { combina: combinaNuevo }) }
    await $.store.set('alta', fresh)
    await $.store.set('altas', { ...(await load<Altas>($, 'altas', {})), [who.persona]: fresh })
  }
  const { team: solo } = construyeEquipo({ ...answer, empresa_id: empresaId }, open, null)
  const pasado = await traePasado($, { ...alta, empresa_id: empresaId }, open).catch(() => ({}) as Record<string, Historia>)
  const found: Team = { ...solo, personas: solo.personas.map(person => { const h = completa(person.historia, pasado[person.id ?? '']); return h === null ? person : { ...person, historia: h } }) }
  const team = await conPropia($, found)
  await $.store.set('team', { at: Date.now(), team, v: VERSION, k: slot })

  return team
}

// 100x's computers only (X100_SCORE_PRIVATE). The server hands 100x sealed copies of every company's scores (design
// section 7); the rows are cached ten minutes in the store, still sealed: what they say is opened in memory for the tab and
// never written anywhere. The opened copies live in module memory (`abiertas`), so a refresh opens only the new rows.
type GlobalCache = { at: number; filas: FilaGlobal[]; k?: string; dia?: string; viejas?: FilaGlobal[] }
const GLOBAL_STORE_LIMIT = 3_000_000
const abiertas: Memo = new Map()
let globalRows: GlobalCache | null = null
let globalTry = 0
let globalNow: { at: number; day: string; data: Global } | null = null

const fetchGlobal = async ($: EngineInterface): Promise<boolean> => {
  const keys = await llavesListas($)
  if (keys.privada100x === null) return false
  const who = await identity($)
  const maestra = keys.maestra === undefined ? null : await maestraAlta($, who, { llave: keys.maestra, privada: keys.privada100x })
  const alta = keys.maestra === undefined ? await enroll($, who, keys.actual) : null
  const token = maestra?.llave ?? alta?.llave
  if (token === undefined) return false
  // 0.8 (S2): the internal RPCs also ask for the secret derived from 100x's private key; the server keeps only its hash.
  const answer = await $.http
    .fetch(GLOBAL_ENDPOINT, { method: 'POST', headers: HEADERS, body: JSON.stringify({ p_llave: token, p_interna: secretoInterno(keys.privada100x) }) })
    .then(async response => {
      if (!response.ok && /llave no válida/.test(response.text)) await (maestra === null ? forgetAlta($) : $.store.set('altaMaestra', null))

      return response.ok ? (JSON.parse(response.text) as RespuestaGlobal) : null
    })
    .catch(() => null)
  if (answer === null) return false
  // 0.12: the older copies (0017), once a day; without them the tab shows what it showed.
  const hoyD = today()
  let viejas = globalRows?.dia === hoyD ? (globalRows.viejas ?? []) : null
  if (viejas === null) {
    const past = await rpc($, `${GLOBAL_ENDPOINT}_pasado`, { p_llave: token, p_interna: secretoInterno(keys.privada100x) })
    const found = past.ok ? (past.data as RespuestaGlobal | null)?.filas : undefined
    viejas = Array.isArray(found) ? found : []
  }
  const next: GlobalCache = { at: Date.now(), dia: hoyD, viejas, filas: juntaFilas(Array.isArray(answer.filas) ? answer.filas : [], viejas), k: maestra === null && alta !== null ? slotDe(alta) : `maestra|${maestra?.personaK ?? ''}` }
  globalRows = next
  // Only the sealed rows are stored, and only when they are small enough to be worth it.
  const { viejas: _viejas, dia: _dia, ...guarda } = next
  if (JSON.stringify(guarda.filas).length < GLOBAL_STORE_LIMIT) await $.store.set('global', guarda).catch(() => undefined)

  return true
}

// Haiku reads 10 prompts against the fixed rubric and labels each one for the talent X-ray.
const readPrompts = async ($: EngineInterface, prompts: readonly Sample[]) => {
  if (await enNube($)) return undefined
  // 0.9.2 (CR8): the rubric is the stable prefix: a system block marked for the prompt cache (the engine's `system` takes blocks as
  // `prompt` does). Haiku's minimum cacheable prefix is not known here [?]: `consumo.cache_leida` shows whether it holds.
  const result = await ask($, { model: 'haiku', system: [{ text: HAIKU_SYSTEM, cache: true }], prompt: `${prompts.map((sample, i) => `### Prompt ${i + 1}\n${wrapPrompt(sample.text, i + 1)}`).join('\n\n')}\n\n${instruccionConsejos()}`, maxTokens: 1_600, timeoutMs: 60_000 }).catch(() => undefined)

  return result?.isAnswered === true ? parseJson(result.text) : undefined
}

const keepTalent = async ($: EngineInterface, raw: unknown, prompts: readonly Sample[]) => {
  const labels = parseLabels(raw).slice(0, prompts.length)
  if (labels.length === 0) return
  const store = await load<TalentStore>($, 'talento', emptyTalent())
  await $.store.set('talento', addTalent(store, labels, prompts.map(sample => sample.at), Date.now()))
}

const keepLevels = async ($: EngineInterface, key: string, levels: Record<string, unknown>, evaluator: 'haiku' | 'sonnet', at: string) => {
  const text = await load<Record<string, TextLevel>>($, 'text', {})
  for (const metric of TEXT_METRICS) {
    const level = Number(levels[metric.id])
    if (Number.isFinite(level) && level >= 1 && level <= 5) text[metric.id] = mergeLevel(text[metric.id], level, evaluator, evaluator, at)
  }
  await $.store.set('text', text)
  const dayText = await load<DayText>($, 'dayText', {})
  addReading(dayText, key, levels, evaluator === 'sonnet')
  await $.store.set('dayText', dayText)
}

const evaluateWindow = async ($: EngineInterface, prompts: readonly Sample[]) => {
  const parsed = await readPrompts($, prompts)
  if (parsed === undefined) return
  const at = new Date().toISOString()
  await keepLevels($, dayKey(Date.now()), (parsed.niveles ?? {}) as Record<string, unknown>, 'haiku', at)
  await keepTalent($, parsed.talento, prompts)
  const tips = (parsed.consejos ?? {}) as Record<string, unknown>
  const recs = await load<Recommendation[]>($, 'recs', [])
  const fresh: Recommendation[] = CATEGORIES.filter(category => typeof tips[category] === 'string' && tips[category] !== '').map(category => ({ category, text: String(tips[category]), evaluator: 'haiku', model: 'haiku', at }))
  // Sonnet's daily advice stays; Haiku's window advice replaces the last window's.
  await $.store.set('recs', [...recs.filter(rec => rec.evaluator === 'sonnet'), ...fresh])
  await send($, 'ventana')
}

// Once a day Sonnet does the full evaluation, writes the advice per category and today's nudges from yesterday.
const evaluateDaily = async ($: EngineInterface) => {
  const key = today()
  if (await enNube($)) return
  if (isSweeping || (await load<string>($, 'daily', '')) === key || Date.now() - (await load<number>($, 'dailyFallo', 0)) < 3_600_000) return
  await actualizaCowork($).catch(() => undefined)
  const built = await refresh($)
  if (built.prompts < 5) return
  await $.store.set('daily', key)
  // Old excerpts may hold system notices: cleaned again; the budget keeps the most recent ones.
  const excerpts = fitBudget(sanitizeEntries(await load<Excerpt[]>($, 'excerpts', [])))
  const usage = await load<Usage>($, 'usage', {})
  const yesterday = dayKey(Date.now() - DAY)
  const day = usage[yesterday]
  // The advice speaks of the person's own work: sales, people or finance are not a developer's day.
  const fuertes = areasPayload(await readAreas($)).fuertes.map(id => AREAS.find(area => area.id === id)?.name ?? id)
  const prompt = [
    ...(fuertes.length === 0 ? [] : [`Áreas donde trabaja: ${fuertes.join(', ')}. Los ejemplos son de ese trabajo; si no es ingeniería, sin términos de programación.`]),
    `Niveles actuales (promedio de ${built.days} días): ${JSON.stringify(built.metrics.map(metric => ({ id: metric.id, nombre: ALL_METRICS.find(item => item.id === metric.id)?.name ?? metric.id, nivel: metric.level, real: metric.potential, valor: metric.value })))}`,
    `Uso 30 días: ${JSON.stringify(totals(usage))}`,
    `Ayer (${yesterday}): ${day === undefined ? 'sin uso' : JSON.stringify({ prompts: day.prompts, sesiones: day.sessions, herramientas: day.tools, artefactos: day.artifacts ?? 0, nube: day.cloud ?? 0, movil: day.mobile ?? 0, automatizaciones: day.auto ?? 0, especificaciones: day.plans })}`,
    'Extractos de prompts recientes:',
    ...excerpts.map((excerpt, i) => wrapPrompt(excerpt.text, i + 1)),
    '',
    instruccionDiaria(),
  ].join('\n')
  const result = await ask($, { model: 'sonnet', system: SONNET_SYSTEM, prompt, maxTokens: 2_800, timeoutMs: 120_000 }).catch(() => undefined)
  const parsed = result?.isAnswered === true ? parseJson(result.text) : undefined
  if (parsed === undefined) {
    // The day is not spent: it is tried again in an hour.
    await $.store.set('daily', '')
    await $.store.set('dailyFallo', Date.now())
    return
  }
  const at = new Date().toISOString()
  await keepLevels($, key, (parsed.niveles ?? {}) as Record<string, unknown>, 'sonnet', at)
  const advice = Array.isArray(parsed.recomendaciones) ? (parsed.recomendaciones as { categoria?: unknown; texto?: unknown }[]) : []
  const recs: Recommendation[] = advice
    .filter(rec => CATEGORIES.includes(rec.categoria as Category) && typeof rec.texto === 'string')
    .map(rec => ({ category: rec.categoria as Category, text: String(rec.texto), evaluator: 'sonnet', model: 'sonnet', at }))
  if (recs.length > 0) await $.store.set('recs', recs)
  if (typeof parsed.resumen === 'string') await $.store.set('summary', parsed.resumen)
  const nudges = parseNudges(parsed.empujones)
  if (nudges.length > 0) await $.store.set('empujones', { day: key, items: nudges })
  await send($, 'diaria')
  await buscaResultados($).catch(() => undefined)
  await guardaArtefacto($).catch(() => undefined)
}

// First run (and once per new sweep version or scale): rebuild the last 60 days from the person's local transcripts,
// read one sample of each day with Haiku, then send. Runs once per person and machine, in the background.
// Claude Code's own records of the last 60 days, line by line.
// false: the folder of the records could not be read. That is not «no records».
const escanea = async ($: EngineInterface, state: ReturnType<typeof newSweep>): Promise<boolean> => {
  const home = homeOf($.plugin.root)
  const sep = separatorOf(home)
  const projects = `${home}${sep}.claude${sep}projects`
  const found = await $.fs.list(projects).catch(() => null)
  const folders = (found ?? []).filter(entry => entry.kind === 'dir')
  for (const folder of folders) {
    const files = (await $.fs.list(`${projects}${sep}${folder.name}`).catch(() => [])).filter(entry => entry.kind === 'file' && entry.name.endsWith('.jsonl') && entry.mtimeMs >= state.since)
    for (const file of files) await porLineas($, `${projects}${sep}${folder.name}${sep}${file.name}`, file.size, line => scanLine(state, line))
  }

  return found !== null
}

// 0.12: until this version every start of a session counted as a session of the person, also those no one typed in (scheduled runs, agents'
// sessions): ten times too many on a busy computer, and «Profundidad» fell with it. Once per computer the sessions of the last 60 days are counted
// again from the records. No model call. Nothing else of a day changes, no day is added, and a day's sessions can only go down.
const REVISION = 'sesiones-1'
const revisaSesiones = async ($: EngineInterface): Promise<void> => {
  if ((await enNube($)) || isSweeping || (await load<string>($, 'barrido', '')) !== SWEEP || (await load<string>($, 'revision', '')) === REVISION) return
  if (Date.now() - (await load<number>($, 'barridoEnCurso', 0)) < 30 * 60_000) return
  const mine = Date.now() + Math.random()
  await $.store.set('barridoEnCurso', mine)
  if ((await load<number>($, 'barridoEnCurso', 0)) !== mine) return
  isSweeping = true
  try {
    const now = Date.now()
    const state = newSweep(now)
    await escanea($, state)
    const visto = finishSweep(state)
    if (Object.keys(visto).length > 0) await corrigeSesiones($, visto, now)
    await $.store.set('revision', REVISION)
    await $.store.set('fuentesAt', now)
  } finally {
    isSweeping = false
    await $.store.set('barridoEnCurso', 0)
  }
}
const corrigeSesiones = async ($: EngineInterface, visto: Usage, now: number): Promise<void> => {
  const usage = await load<Usage>($, 'usage', {})
  const next: Usage = { ...usage }
  for (const [key, day] of Object.entries(visto)) {
    const live = usage[key]
    if (live !== undefined && live.prompts > 0) next[key] = { ...live, sessions: Math.max(1, Math.min(live.sessions, day.sessions)) }
  }
  // A day with prompts whose records are gone: a person cannot have more sessions than prompts.
  for (const [key, day] of Object.entries(next)) if (visto[key] === undefined && day.sessions > day.prompts) next[key] = { ...day, sessions: day.prompts }
  // The log of past scores stays as it was seen.
  await $.store.set('usage', prune(next, now))
}

const sweep = async ($: EngineInterface) => {
  if (await enNube($)) return
  if (isSweeping || (await load<string>($, 'barrido', '')) === SWEEP) return
  // Every open session runs its own copy of the mod, but they share the store: the first one takes the
  // lock and the rest skip. A lock older than 30 minutes belongs to a session that died mid-sweep.
  const lock = await load<number>($, 'barridoEnCurso', 0)
  if (Date.now() - lock < 30 * 60_000) return
  const mine = Date.now() + Math.random()
  await $.store.set('barridoEnCurso', mine)
  if ((await load<number>($, 'barridoEnCurso', 0)) !== mine) return
  isSweeping = true
  try {
    const now = Date.now()
    const state = newSweep(now)
    const leida = await escanea($, state)
    const swept = finishSweep(state)
    // The sweep is the truth for the days it saw; phone use seen live (prompts that arrived by Remote Control) is kept too, once.
    const live = await load<Usage>($, 'usage', {})
    const usage: Usage = { ...live }
    for (const [key, day] of Object.entries(swept)) usage[key] = { ...day, mobile: Math.max(day.mobile ?? 0, live[key]?.mobile ?? 0) }
    await $.store.set('usage', prune(usage, now))
    const done = await load<string[]>($, 'barridoLeidos', [])
    const days = Object.keys(swept).sort().slice(-KEEP_DAYS)
    for (const key of days) {
      // A day already read by this sweep version is not read again (a sweep cut short resumes).
      if (done.includes(key)) continue
      const sample = pickPrompts(state.samples[key] ?? [])
      // A day with no words of the person's own has nothing to read.
      if (sample.length === 0) {
        done.push(key)
        continue
      }
      const parsed = await readPrompts($, sample)
      // 0.9.2 (CR2): a reading that failed (Haiku down, a limit) leaves the day pending: it is read again at the next start.
      if (parsed === undefined) continue
      await keepLevels($, key, (parsed.niveles ?? {}) as Record<string, unknown>, 'haiku', new Date(now).toISOString())
      await keepTalent($, parsed.talento, sample)
      done.push(key)
      await $.store.set('barridoLeidos', done)
      // A long sweep keeps its lock: another session would read the same days again and count the DNA twice.
      await $.store.set('barridoEnCurso', Date.now() + Math.random())
    }
    await $.store.set('barridoLeidos', done)
    // The sweep is closed (`barrido`) only with no day pending, or after SWEEP_TRIES starts. Until then nothing else is rebuilt or
    // sent (the resend of the past days is once per scale and must not carry days without their text levels). An install whose
    // `barrido` is already this version never gets here: no re-sweep, no model call.
    if (!leida || days.some(key => !done.includes(key))) {
      const tried = await load<{ v?: string; n?: number } | null>($, 'barridoIntentos', null)
      const attempt = (tried?.v === SWEEP ? (tried.n ?? 0) : 0) + 1
      if (attempt < SWEEP_TRIES) {
        await $.store.set('barridoIntentos', { v: SWEEP, n: attempt })
        return
      }
    }
    // 0.8.0: the past days of the score log, rebuilt on the current scale. 0.12: they win over what the live log noted before the sweep, when
    // this computer knew one or two days and wrote scores near zero; only today's entry stays.
    const rebuilt = rebuildScoreLog(usage, await load<DayText>($, 'dayText', {}), now, KEEP_DAYS, await conFuentes($, usage, await load<DayText>($, 'dayText', {}), now))
    const current = Object.fromEntries(Object.entries(await load<ScoreLog>($, 'scoreLog', {})).filter(([key, entry]) => entry.escala === SCALE_VERSION && key >= dayKey(now)))
    await $.store.set('scoreLog', { ...rebuilt, ...current })
    await $.store.set('barrido', SWEEP)
    await $.store.set('revision', REVISION)
    await $.store.set('barridoLeidos', [])
    await $.store.set('barridoIntentos', null)
    await send($, 'barrido')
  } finally {
    isSweeping = false
    await $.store.set('barridoEnCurso', 0)
  }
}

// ── 0.12 · the rest of Claude (fuentes.ts) ──────────────────────────────────────────────
// The words of the days a source adds, read as the sweep reads them: ten prompts per day, each day once, at most 30 days per run.
const DIAS_POR_VEZ = 30
const leeDiasDe = async ($: EngineInterface, cual: 'cowork' | 'chat', samples: Record<string, Sample[]>, now: number): Promise<void> => {
  const leidos = await load<Record<string, string[]>>($, 'fuentesLeidos', {})
  const mios = (leidos[cual] ?? []).filter(dia => dia >= dayKey(now - KEEP_DAYS * DAY))
  // Today is still open: it is read tomorrow, whole.
  const dias = Object.keys(samples).filter(dia => dia < dayKey(now) && !mios.includes(dia)).sort().slice(-DIAS_POR_VEZ)
  const frases: Sample[] = []
  for (const dia of dias) {
    const muestra = pickPrompts(samples[dia] ?? [])
    if (muestra.length > 0) {
      const parsed = await readPrompts($, muestra)
      if (parsed === undefined) break
      // They stay with their source: Claude Code's own readings are never touched, and taking the source out takes them out.
      const fuentes = await load<Fuentes>($, 'fuentes', {})
      const mia = fuentes[cual]
      if (mia === undefined) return
      const texto = structuredClone(mia.texto ?? {})
      addReading(texto, dia, (parsed.niveles ?? {}) as Record<string, unknown>, false)
      await $.store.set('fuentes', { ...fuentes, [cual]: { ...mia, texto } })
      await keepTalent($, parsed.talento, muestra)
      frases.push(...muestra)
    }
    mios.push(dia)
    await $.store.set('fuentesLeidos', { ...leidos, [cual]: mios })
  }
  // 0.12: what could not be read for the business areas yet (their first calculation is still open) waits for the next day.
  const espera = [...sanitizeEntries(await load<Sample[]>($, 'frasesPend', [])), ...frases].slice(-300)
  if (espera.length > 0) await $.store.set('frasesPend', (await areasSuma($, espera, now)) ? [] : espera)
}
const guardaFuente = async ($: EngineInterface, cambio: Fuentes, releer: boolean): Promise<void> => {
  await $.store.set('fuentes', { ...(await load<Fuentes>($, 'fuentes', {})), ...cambio })
  if (releer) await $.store.set('fuentesAt', Date.now())
}

// Cowork: once a day, on its own. Its sessions stay on this computer.
const actualizaCowork = async ($: EngineInterface): Promise<void> => {
  if (await enNube($)) return
  const antes = (await load<Fuentes>($, 'fuentes', {})).cowork
  if (antes?.dia === today()) return
  const now = Date.now()
  const state = newSweep(now)
  const home = homeOf($.plugin.root)
  const sep = separatorOf(home)
  for (const file of await archivosCowork($, await raicesCowork($, home, sep), sep, state.since)) await porLineas($, file.path, file.size, line => leeCowork(state, line))
  const usage = finishSweep(state)
  // Days whose session the app already deleted keep their count.
  const primera = antes === undefined || Object.keys(antes.usage).length === 0
  await guardaFuente($, { cowork: { usage: prune({ ...antes?.usage, ...usage }, now), dia: today(), texto: antes?.texto ?? {} } }, primera && Object.keys(usage).length > 0)
  await leeDiasDe($, 'cowork', state.samples, now)
}
async function porLineas($: EngineInterface, path: string, size: number, linea: (line: string) => void): Promise<void> {
  let carry = ''
  for (let offset = 0; offset < size; offset += CHUNK) {
    const chunk = await $.fs.read(path, { offset, length: CHUNK }).catch(() => '')
    if (typeof chunk !== 'string' || chunk === '') break
    const lines = (carry + chunk).split('\n')
    carry = lines.pop() ?? ''
    if (carry.length > 8 * CHUNK) carry = ''
    for (const line of lines) linea(line)
  }
  if (carry !== '') linea(carry)
}

// Chat: `/masters chat` reads the export the person downloaded from claude.ai. Unzipped beside Claude's settings, read and deleted.
const CARPETA_CHAT = 'x100-chat-tmp'
const sumaChat = async ($: EngineInterface, args: string): Promise<string> => {
  const tx = t().panel.chat
  if (await enNube($)) return tx.nube
  if (/^\s*(quita|quitar|remove)\s*$/i.test(args)) {
    const { chat: _chat, ...resto } = await load<Fuentes>($, 'fuentes', {})
    await $.store.set('fuentes', resto)
    const { chat: _leidos, ...otros } = await load<Record<string, string[]>>($, 'fuentesLeidos', {})
    await $.store.set('fuentesLeidos', otros)
    await $.store.set('fuentesAt', Date.now())
    void refresh($).catch(() => undefined)
    return tx.quitado
  }
  const now = Date.now()
  const home = homeOf($.plugin.root)
  const sep = separatorOf(home)
  const dada = args.trim().replace(/^["']|["']$/g, '')
  const descargas = `${home}${sep}Downloads`
  const zips = dada !== '' ? [dada] : exportacionDe(await $.fs.list(descargas).catch(() => []), now).map(name => `${descargas}${sep}${name}`)
  if (zips.length === 0) return tx.pasos
  if (!zips.every(zip => /\.zip$/i.test(zip))) return tx.noEsZip
  const dir = `${home}${sep}.claude${sep}${CARPETA_CHAT}`
  const state = newSweep(now)
  let cuentas: Cuenta[] = []
  const mio = (await identity($)).email.trim().toLowerCase()
  let ajenas = 0
  let leidas = 0
  let rotas = 0
  // Windows brings bsdtar, which opens a zip; the `tar` of a Git terminal does not: the full path.
  const tar = sep === '\\' ? `${(await $.env.get('SystemRoot').catch(() => undefined)) ?? 'C:\\Windows'}\\System32\\tar.exe` : /^\/Users\//.test(home) ? '/usr/bin/tar' : null
  try {
    for (const zip of zips) {
      await $.fs.write(`${dir}${sep}0`, '')
      for (const nombre of ['users.json', 'conversations.json']) {
        await $.process.run(tar === null ? ['unzip', '-o', '-j', '-q', zip, `*${nombre}`, '-d', dir] : [tar, '-xf', zip, '-C', dir, nombre], { timeoutMs: 300_000 }).catch(() => undefined)
      }
      const users = await $.fs.read(`${dir}${sep}users.json`).catch(() => '')
      if (typeof users === 'string' && users !== '') cuentas = [...cuentas, ...cuentasDe(users)]
      const yo = duenoDe(cuentas, mio)
      const size = (await $.fs.stat(`${dir}${sep}conversations.json`).catch(() => null))?.size ?? 0
      const separa = separador()
      for (let offset = 0; offset < size; offset += CHUNK) {
        const chunk = await $.fs.read(`${dir}${sep}conversations.json`, { offset, length: CHUNK }).catch(() => '')
        if (typeof chunk !== 'string' || chunk === '') break
        for (const raw of separa(chunk)) {
          const que = leeConversacion(state, raw, now, yo)
          if (que === 'suya') leidas += 1
          else if (que === 'ajena') ajenas += 1
          else rotas += 1
        }
      }
      await limpiaChat($, dir, sep)
    }
  } finally {
    await limpiaChat($, dir, sep)
    await $.fs.remove(dir).catch(() => undefined)
  }
  // No account in the export, or another one's: it is not this person's use.
  if (duenoDe(cuentas, mio) === null || (leidas === 0 && ajenas > 0)) return leidas + ajenas === 0 ? tx.noAbre : tx.otraCuenta
  if (leidas === 0) return tx.noAbre
  if (rotas > leidas) return tx.noAbre
  const usage = finishSweep(state)
  const dias = Object.keys(usage).length
  const antes = (await load<Fuentes>($, 'fuentes', {})).chat
  await guardaFuente($, { chat: { usage: prune(usage, now), al: dayKey(now), texto: antes?.texto ?? {} } }, true)
  void leeDiasDe($, 'chat', state.samples, now).catch(() => undefined).then(() => refresh($)).catch(() => undefined)

  return fmt(tx.sumado, { dias, prompts: numero(Object.values(usage).reduce((total, day) => total + day.prompts, 0)) })
}
async function limpiaChat($: EngineInterface, dir: string, sep: string): Promise<void> {
  for (const nombre of ['0', 'users.json', 'conversations.json']) await $.fs.remove(`${dir}${sep}${nombre}`).catch(() => undefined)
}

// A session counts on the day the person types in it, once: the same rule the sweep reads the records with.
const sesionNueva = async ($: EngineInterface, now: number): Promise<boolean> => {
  const id = await $.session.id().catch(() => '')
  if (typeof id !== 'string' || id === '') return false
  const dia = dayKey(now)
  const vistas = await load<{ dia: string; ids: string[] }>($, 'sesionesHoy', { dia: '', ids: [] })
  const ids = vistas.dia === dia ? vistas.ids : []
  if (ids.includes(id)) return false
  await $.store.set('sesionesHoy', { dia, ids: [...ids, id].slice(-500) })

  return true
}

// Counts a person's prompt and queues it for the next Haiku window. Never blocks the prompt.
const observePrompt = async ($: EngineInterface, raw: string, fromPhone: boolean) => {
  const now = Date.now()
  // Everything below reads what the person wrote, not the system notices the app puts around it.
  const text = cleanPromptText(raw)
  const estrena = await sesionNueva($, now)
  await touchDay($, day => {
    if (estrena || day.sessions === 0) day.sessions += 1
    if (day.prompts > 0) {
      day.gaps += 1
      if (now - day.last < 10 * 60_000) day.quick += 1
    } else day.first = now
    day.prompts += 1
    day.last = now
    if (mentionsFile(text)) day.files += 1
    if (mentionsPlan(text)) day.plans += 1
    if (surface === 'desktop') day.desktop += 1
    if (fromPhone) day.mobile = (day.mobile ?? 0) + 1
    if (text.startsWith('/') || raw.includes('<command-name>')) day.commands = (day.commands ?? 0) + 1
  })
  // A prompt with nothing of the person's own words counts in the day and goes no further.
  if (text === '') return
  const clipped = clipPrompt(text)
  // Windows from 0.4 and older hold bare strings: they get the current time. Stored text is cleaned again.
  const stored = (await load<(Sample | string)[]>($, 'window', [])).map(entry => (typeof entry === 'string' ? { at: now, text: entry } : entry))
  const window = [...sanitizeEntries(stored), { at: now, text: clipped }]
  const excerpts = [...sanitizeEntries(await load<Excerpt[]>($, 'excerpts', [])), { at: now, text: clipped }].slice(-30)
  await $.store.set('excerpts', excerpts)
  if (!(await enNube($))) void areasObserve($, text).catch(() => undefined) // areas: queue the phrase; every 50, classify
  if (window.length >= WINDOW) {
    await $.store.set('window', [])
    void evaluateWindow($, window).catch(() => undefined)
  } else await $.store.set('window', window)
}

const openPane = async ($: EngineInterface) => {
  await refresh($)
  void fetchTeam($).catch(() => undefined)
  void actualiza100x($).catch(() => undefined)
  await $.ui.open({ id: PANE, title: t().panel.tituloPanel })
}

// ── 0.12 · business results (P4) ────────────────────────────────────────────────────────
// Proposed on this computer from what Claude delivered, the person's prompts and their memory notes; nothing leaves until they publish it.
type Mio = Resultado & { estado: 'propuesto' | 'publicado' | 'descartado' }
const IMPACTO = (accion: 'publica' | 'lista' | 'confirma') => `${BASE}/x100_masters_impacto_${accion}`
const CON_CIFRAS = /\d[\s\S]*\d/

// Memory notes written in the last week: at most ten, short, cleaned as a prompt is.
const notasRecientes = async ($: EngineInterface, now: number): Promise<string[]> => {
  const home = homeOf($.plugin.root)
  const sep = separatorOf(home)
  const root = `${home}${sep}.claude${sep}projects`
  const found: { path: string; at: number }[] = []
  for (const folder of (await $.fs.list(root).catch(() => [])).filter(entry => entry.kind === 'dir').slice(0, 300))
    for (const file of await $.fs.list(`${root}${sep}${folder.name}${sep}memory`).catch(() => []))
      if (file.kind === 'file' && file.name.endsWith('.md') && file.mtimeMs > now - 7 * DAY) found.push({ path: `${root}${sep}${folder.name}${sep}memory${sep}${file.name}`, at: file.mtimeMs })
  const notes: string[] = []
  for (const { path } of found.sort((a, b) => b.at - a.at).slice(0, 10)) {
    const text = await $.fs.read(path).catch(() => '')
    if (typeof text === 'string') notes.push(clipPrompt(cleanPromptText(text)))
  }

  return notes
}

const buscaResultados = async ($: EngineInterface): Promise<void> => {
  const entregas = sanitizeEntries(await load<Sample[]>($, 'entregas', []))
  const extractos = sanitizeEntries(await load<Excerpt[]>($, 'excerpts', []))
  const material = [...entregas.map(item => item.text), ...(await notasRecientes($, Date.now())), ...extractos.map(item => item.text)].filter(text => CON_CIFRAS.test(text))
  const cabe: string[] = []
  let largo = 0
  for (const text of material) if ((largo += text.length) <= 24_000) cabe.push(text)
  if (cabe.length === 0) return
  const result = await ask($, { model: 'haiku', system: IMPACTO_SYSTEM, prompt: envuelveMaterial(cabe), maxTokens: 1_200, timeoutMs: 90_000 }).catch(() => undefined)
  if (result?.isAnswered !== true) return
  await $.store.set('entregas', [])
  const mios = await load<Record<string, Mio>>($, 'impactoMios', {})
  for (const r of parseResultados(parseJson(result.text), cabe.join('\n'), today())) {
    const antes = mios[r.id]
    // The same figures change nothing; a discarded indicator stays discarded.
    if (antes !== undefined && (antes.estado === 'descartado' || (antes.base === r.base && antes.hoy === r.hoy))) continue
    mios[r.id] = { ...r, estado: 'propuesto' }
  }
  await $.store.set('impactoMios', Object.fromEntries(Object.entries(mios).sort(([, a], [, b]) => (a.dia < b.dia ? 1 : -1)).slice(0, 50)))
  await update($, impactoVer, n => n + 1)
}

// The company's published results, opened here with its key. Ten minutes of cache; [] while the server does not have them.
const traeImpactos = async ($: EngineInterface, vence = 10 * 60_000): Promise<Publicado[]> => {
  const { key, alta, solo } = await activa($)
  if (key === null || solo || alta?.llave === undefined || alta.empresa_id === undefined) return []
  const slot = slotDe(alta)
  const cached = await load<{ at: number; k: string; filas: Publicado[] }>($, 'impactos', { at: 0, k: '', filas: [] })
  if (cached.k === slot && Date.now() - cached.at < vence) return cached.filas
  const answer = await rpc($, IMPACTO('lista'), { p_llave: alta.llave })
  if (!answer.ok) return cached.k === slot ? cached.filas : []
  const filas = abreFilas([key], alta.empresa_id, answer.data)
  await $.store.set('impactos', { at: Date.now(), k: slot, filas })

  return filas
}

const respuestaImpacto = (answer: Rpc, bien: string): string => (answer.ok ? bien : answer.motivo === 'falta' ? t().panel.impacto.falta : t().panel.impacto.falla)
const publicaResultado = async ($: EngineInterface, r: Resultado): Promise<string> => {
  const { key, alta, solo } = await activa($)
  if (key === null || solo || alta?.llave === undefined || alta.empresa_id === undefined || alta.personaK === undefined) return t().panel.impacto.falla
  const answer = await rpc($, IMPACTO('publica'), { p_llave: alta.llave, p_id: r.id, p_dia: r.dia, p_sobre: sellaResultado(key, alta.empresa_id, alta.personaK, r) })
  if (answer.ok) await marcaResultado($, r.id, 'publicado')

  return respuestaImpacto(answer, t().panel.impacto.publicado)
}
const marcaResultado = async ($: EngineInterface, id: string, estado: Mio['estado']): Promise<void> => {
  const mios = await load<Record<string, Mio>>($, 'impactoMios', {})
  const mio = mios[id]
  if (mio !== undefined) await $.store.set('impactoMios', { ...mios, [id]: { ...mio, estado } })
  await $.store.set('impactos', { at: 0, k: '', filas: [] })
}
const confirmaResultado = async ($: EngineInterface, r: Publicado): Promise<string> => {
  const { alta } = await activa($)
  const answer = await rpc($, IMPACTO('confirma'), { p_llave: alta?.llave ?? '', p_persona: r.persona, p_id: r.id, p_si: true, p_sobre: r.sobre ?? '' })
  if (answer.ok) await $.store.set('impactos', { at: 0, k: '', filas: [] })

  return respuestaImpacto(answer, t().panel.impacto.confirmado)
}

const conImpacto = (team: Team | null, filas: readonly Publicado[], now: number): Team | null =>
  team === null || filas.length === 0
    ? team
    : { ...team, personas: team.personas.map(person => { const suyas = filas.filter(fila => (person.yo ? fila.yo : fila.persona === person.id)); return suyas.length === 0 ? person : { ...person, impacto: impactoDe(suyas, now) } }) }

// What only the person sees in «Mi nivel»: read at the moment of opening, kept in no store and sent nowhere.
const propioDe = async ($: EngineInterface, filas: readonly Publicado[], now: number): Promise<Propio> => {
  const home = homeOf($.plugin.root)
  const sep = separatorOf(home)
  const mias = filas.filter(fila => fila.yo)
  const publicados = new Set(mias.map(fila => fila.id))
  const propuestos = Object.values(await load<Record<string, Mio>>($, 'impactoMios', {})).filter(mio => mio.estado === 'propuesto' && !publicados.has(mio.id))

  return {
    historia: await load<Historia | null>($, (await enlaceVigente($)) === null ? 'historia' : 'historiaJunta', null),
    oficio: oficioDe(areasPayload(await readAreas($))),
    impacto: mias.length === 0 ? null : impactoDe(mias, now),
    resultados: [...mias, ...propuestos.map(mio => ({ ...mio, persona: '', yo: true, confirmado: 0, confirmeYo: false }))],
    otras: await leeOtras($, home, sep, now).catch(() => []),
  }
}

// ── 0.12 · the artifact ─────────────────────────────────────────────────────────────────
// Once a day, after the evaluation, on the computer that holds the history. The page is the person's own view and the ranking they already
// see, without what only admins see nor other companies: if they share it one day, nothing else goes along.
const guardaArtefacto = async ($: EngineInterface): Promise<void> => {
  if ((await enNube($)) || (await load<boolean>($, 'artefactoNo', false)) === true || (await load<boolean>($, 'pausa', false)) === true) return
  const quien = (await identity($)).persona
  const antes = await load<Record<string, { url: string; dia: string }>>($, 'artefactos', {})
  if (quien === '' || antes[quien]?.dia === today()) return
  // Asked first: an account that already has one (another computer made it) gets that one updated, never a second.
  const url = antes[quien]?.url ?? (await buscaArtefacto($))
  if (url === undefined) return
  const built = await refresh($)
  if (built.days === 0) return
  const now = Date.now()
  const areas = await readAreas($)
  const team = await fetchTeam($).catch(() => null)
  const suyo = team === null ? null : { ...team, admin: false, personas: team.personas.map(({ resumen: _r, recomendaciones: _c, consumo: _k, ...person }) => person) }
  const filas = await traeImpactos($).catch(() => [])
  // It leaves the computer: no notes of what the person wrote, and no business result they have not published.
  const talento = { ...talentProfile(await load<TalentStore>($, 'talento', emptyTalent())), evidence: {} }
  const files = portalFiles(built, conImpacto(suyo, filas, now), talento, PORTAL_NAME, now, { view: areasPayload(areas), evidence: {} }, null, { ...(await propioDe($, filas, now)), resultados: filas.filter(fila => fila.yo), otras: [] })
  const home = homeOf($.plugin.root)
  const sep = separatorOf(home)
  const path = `${home}${sep}.claude${sep}${PORTAL_NAME}.artefacto.html`
  await $.fs.write(path, unaPagina(files))
  const hecho = await publicaArtefacto($, path, url)
  if (hecho === null) {
    // It was deleted on claude.ai, or it cannot be read: looked up again tomorrow, never created twice today.
    const { [quien]: _viejo, ...resto } = antes
    await $.store.set('artefactos', resto)
    return
  }
  await $.store.set('artefactos', { ...antes, [quien]: { url: hecho, dia: today() } })
  await update($, artefacto, () => hecho)
  if (url === null) $.ui.toast(t().panel.artefacto.listo)
}

// This session draws far from the computer that would open the browser: the cloud, SSH, or a phone.
const esLejos = async ($: EngineInterface): Promise<boolean> => surface === 'mobile' || (await enNube($)) || Boolean(await $.env.get('SSH_CONNECTION').catch(() => undefined))
const enlaceArtefacto = async ($: EngineInterface): Promise<void> => {
  const quien = (await identity($)).persona
  const sabido = (await load<Record<string, { url: string }>>($, 'artefactos', {}))[quien]?.url
  const url = sabido ?? ((await esLejos($)) ? await buscaArtefacto($) : undefined)
  if (typeof url === 'string') await update($, artefacto, () => url)
}

// The portal: a page and its data files (each under the host's 4 MB write limit), written next to the person's Claude
// settings and opened in the browser. A managed mod may be refused a write under ~/.claude, so the files try the
// plugin's own folder and the home folder after it; each refusal is kept and shown, never swallowed.
const reason = (x: unknown) => (x instanceof Error ? x.message : String(x)).slice(0, 140)

const openReport = async ($: EngineInterface) => {
  const failed: string[] = []
  // Far from the computer there is no browser to open: the row carries the link to the artifact; without one, say how to get it.
  if (await esLejos($)) {
    await enlaceArtefacto($)
    if ((await read($, artefacto)) === null) $.ui.toast(t().panel.artefacto.falta)
    return
  }
  try {
    const built = await refresh($)
    const home = homeOf($.plugin.root)
    const sep = separatorOf(home)
    const talent = talentProfile(await load<TalentStore>($, 'talento', emptyTalent()))
    const areas = await readAreas($) // areas: the person's own evidence shows only in their own portal
    const areasView = { view: areasPayload(areas), evidence: areas.evidence }
    // 0.11: opening the portal asks again (at most once a minute): it is a page on disk, as fresh as the moment it opens.
    const team = await fetchTeam($, 60_000).catch(() => null)
    void send($, 'cierre').catch(() => undefined)
    const global100x = await globalParaPortal($).catch(() => null) // 0.7.1: the «100x» tab of the portal (only with 100x's private key)
    const stamp = Date.now()
    const impactos = await traeImpactos($, 60_000).catch(() => [])
    const propio = await propioDe($, impactos, stamp).catch(() => null)
    const places: [string, string][] = [[`${home}${sep}.claude`, PORTAL_NAME], [$.plugin.root, PORTAL_NAME], [home, 'mi-ai-score']]
    let path: string | null = null
    for (const [folder, base] of places) {
      // The data first and the page last: a page is never left pointing at files that were not written.
      const files = portalFiles(built, conImpacto(team, impactos, stamp), talent, base, stamp, areasView, global100x, propio)
      const page = files[0]
      try {
        for (const file of [...files.slice(1), ...(page === undefined ? [] : [page])]) await $.fs.write(`${folder}${sep}${file.name}`, file.content)
        path = `${folder}${sep}${base}.html`
        break
      } catch (x) {
        failed.push(fmt(t().panel.portal.fallaEscribir, { motivo: reason(x) }))
      }
    }
    if (path === null) throw new Error(failed.join(' · '))
    const openers = sep === '\\' ? [['explorer.exe', path], ['cmd.exe', '/c', 'start', '', path]] : [[/^\/Users\//.test(home) ? 'open' : 'xdg-open', path]]
    for (const argv of openers) {
      try {
        await $.process.run(argv)

        return
      } catch (x) {
        failed.push(fmt(t().panel.portal.fallaAbrir, { motivo: reason(x) }))
      }
    }
    $.ui.toast(fmt(t().panel.portal.ubicacion, { ruta: path, fallos: failed.join(' · ') }))
  } catch (x) {
    $.ui.toast(fmt(t().panel.portal.noAbrio, { motivo: reason(x) }))
  }
}

// The panel's tabs. «Mi nivel» is always there. The engine follows `$` only through direct calls (never through a
// registry of functions), so a tab is data (id, label, when it shows) and its body is a branch of the Pane handler below:
// the «100x» tab shows only on a computer that holds 100x's private key (llaves.privada100x).
export type PaneTab = { id: string; label: string; visible: (keys: Llaves) => boolean }
const X100_TAB_READY = true
export const PANE_TABS: PaneTab[] = [
  { id: 'mi-nivel', get label() { return t().panel.tabs.miNivel }, visible: () => true },
  { id: '100x', get label() { return t().panel.tabs.x100 }, visible: keys => X100_TAB_READY && keys.privada100x !== null },
]
// The tab state of the panel, for the modules that add tabs.
export { paneTab }
// The company keys of this computer (hooks/llaves.ts), reusable by any tab.
export { llaves }

// The person's own panel: the title and the Spiderweb Charts; hover carries the detail; under each, at most five ways to improve.
// 0.11: the company block of the panel. Creating shows what 100x will see on the button itself: that is the owner's decision.
let invitacionPuesta: unknown
const bloqueEmpresa = async ($: EngineInterface, elements: ReturnType<EngineInterface['ui']['resolve']>, invitacion: unknown) => {
  const { Box, Button, Input, Text } = elements
  const e = t().panel.empresa
  const aviso = await read($, empresaAviso)
  const estado = await empresaDe($, invitacion)
  if (estado.puede === 'nada') return aviso === null ? null : <Text key="empresa-aviso" color={INK_2}>{aviso}</Text>
  const pulsa = (tarea: () => Promise<string>) => async () => {
    const dicho = await tarea().catch(() => e.noCreada)
    await update($, empresaAviso, () => dicho)
  }
  const corre = (args: string) => pulsa(() => empresaCommand($, args, invitacion))

  return (
    <Box key="empresa" flexDirection="column" gap={1}>
      <Text bold>{estado.puede === 'crear' ? e.crear : estado.puede === 'unir' ? e.unir : fmt(e.invitar, { empresa: estado.nombre })}</Text>
      {estado.puede === 'crear' ? <Text color={INK_3}>{e.pregunta}</Text> : null}
      <Box flexDirection="row" gap={2}>
        {estado.puede === 'crear'
          ? (['todo', 'organizacion', 'anonimo'] as const).map(ve => <Button key={`empresa-${ve}`} label={e.ve[ve]} onPress={corre(ve)} />)
          : estado.puede === 'unir'
            ? <Button key="empresa-unir" label={e.unirBoton} onPress={pulsa(async () => ((await aplicaInvitacion($, invitacion, true)) === 'unida' ? e.unida : e.noUnida))} />
            : [<Button key="empresa-linea" label={e.copiar} onPress={corre('')} />, <Button key="empresa-managed" label={e.copiarManaged} onPress={corre('managed')} />]}
      </Box>
      {estado.puede === 'invitar' ? (
        <Input key="empresa-dominios" label={e.dominios} placeholder={e.dominiosPista} value={(await dominiosDe($, await identity($, true))).join(', ')} submitLabel={e.dominiosGuardar} onSubmit={async (valor: string) => {
          const dicho = await guardaDominios($, await identity($), valor)
          await update($, empresaAviso, () => dicho)
        }} />
      ) : null}
      {aviso === null ? null : <Text key="empresa-aviso" color={INK_2}>{aviso}</Text>}
    </Box>
  )
}

// 0.12: results waiting for the person (publish or discard) and those of colleagues waiting for a confirmation, at most five of each.
const bloqueImpacto = async ($: EngineInterface, elements: ReturnType<EngineInterface['ui']['resolve']>, team: Team | null) => {
  const { Box, Button, Text } = elements
  const l = t().panel.impacto
  await read($, impactoVer)
  const filas = await traeImpactos($).catch(() => [])
  const propuestos = Object.values(await load<Record<string, Mio>>($, 'impactoMios', {})).filter(mio => mio.estado === 'propuesto').slice(0, 5)
  const ajenos = filas.filter(fila => !fila.yo && !fila.confirmeYo).slice(0, 5)
  if (propuestos.length + ajenos.length === 0) return null
  const linea = (r: Resultado) => fmt(l.propuesto, { indicador: r.indicador, base: numero(r.base), hoy: numero(r.hoy), unidad: r.unidad, mejora: mejoraDe(r) ?? '–' })
  const pulsa = (tarea: () => Promise<string | null>) => async () => {
    const dicho = await tarea().catch(() => l.falla)
    if (dicho !== null) $.ui.toast(dicho)
    await update($, impactoVer, n => n + 1)
  }

  return (
    <Box key="impacto" flexDirection="column" gap={1}>
      <Text bold>{l.titulo}</Text>
      {propuestos.map(r => (
        <Box key={`imp-${r.id}`} flexDirection="row" gap={2}>
          <Text color={INK_2}>{linea(r)}</Text>
          <Button key={`imp-si-${r.id}`} label={l.publicar} onPress={pulsa(() => publicaResultado($, r))} />
          <Button key={`imp-no-${r.id}`} label={l.descartar} onPress={pulsa(async () => { await marcaResultado($, r.id, 'descartado'); return null })} />
        </Box>
      ))}
      {ajenos.map(r => (
        <Box key={`imp-${r.persona.slice(0, 12)}-${r.id}`} flexDirection="row" gap={2}>
          <Text color={INK_2}>{`${team?.personas.find(person => person.id === r.persona)?.nombre ?? '–'} · ${linea(r)}`}</Text>
          <Button key={`imp-ok-${r.persona.slice(0, 12)}-${r.id}`} label={l.confirmar} onPress={pulsa(() => confirmaResultado($, r))} />
        </Box>
      ))}
    </Box>
  )
}

const panelMiNivel = async ($: EngineInterface, e: Parameters<EngineInterface['ui']['resolve']>[0]) => {
  const elements = $.ui.resolve(e)
  const { Box, Button, Text } = elements
  const Svg = 'Svg' in elements ? elements.Svg : undefined
  const shown = (await read($, profile)) ?? (await refresh($))
  const team = (await load<{ at: number; team: Team | null }>($, 'team', { at: 0, team: null })).team

  return (
    <Box flexDirection="column" gap={1} paddingX={1}>
      <Box key="head" flexDirection="row" justifyContent="space-between">
        <Text bold>{shown.potential === null ? fmt(t().panel.mi.cabeza, { puntaje: shown.score, nivel: nivelNombre(shown.score) }) : fmt(t().panel.mi.cabezaReal, { real: shown.potential.score, hoy: shown.score })}</Text>
        <Button key="masters-report" plain label={t().panel.mi.abrirPortal} onPress={() => openReport($)}>
          <Text color="#6D92D6">↗</Text>
        </Button>
      </Box>
      {CATEGORIES.map(category => (
        <Box key={`cat-${category}`} flexDirection="column">
          {Svg ? (
            <Svg source={spider(shown, category, 560, team)} alt={`${c().categorias[category].nombre}: ${shown.categories[category] ?? t().panel.mi.sinDatos}`} width={560} isInteractive />
          ) : (
            <Text bold>{`${c().categorias[category].nombre} · ${shown.categories[category] ?? '—'}`}</Text>
          )}
          {improvements(shown, category).map((tip, i) => (
            <Text key={`r-${category}-${i}`} color="#E6E8EA">{`• ${tip}`}</Text>
          ))}
        </Box>
      ))}
      {await bloqueImpacto($, elements, team)}
      {await bloqueEmpresa($, elements, invitacionPuesta)}
      <Text key="count" color="#84888E">{fmt(t().panel.mi.conteo, { version: VERSION, n: numero(shown.prompts), dias: shown.days })}</Text>
    </Box>
  )
}

// The «100x» tab (design section 7): totals, the organizations table, the open organization and the global histogram.
// One scale per table, declared in its heading; integers have no decimals except the mean (one); empty is «–».
const INK = '#E6E8EA'
const INK_2 = '#A9ADB1'
const INK_3 = '#84888E'
const ACCENT = '#6D92D6'
type Column = { id: string; label: string; width: number; align: 'flex-start' | 'flex-end' }
// Text padded to a column: numbers to the right, names to the left, a long name cut with «…».
const pad = (text: string, width: number, align: Column['align']) => {
  const cut = text.length > width ? `${text.slice(0, width - 1)}…` : text

  return align === 'flex-end' ? cut.padStart(width) : cut.padEnd(width)
}
const ORG_COLUMNS: Column[] = [
  { id: 'org', get label() { return t().panel.x100.cols.org }, width: 24, align: 'flex-start' },
  { id: 'activos', get label() { return t().panel.x100.cols.activos }, width: 9, align: 'flex-end' },
  { id: 'media', get label() { return t().panel.x100.cols.media }, width: 9, align: 'flex-end' },
  { id: 'mediana', get label() { return t().panel.x100.cols.mediana }, width: 9, align: 'flex-end' },
  { id: 'mejor', get label() { return t().panel.x100.cols.mejor }, width: 9, align: 'flex-end' },
  { id: 'cambio', get label() { return t().panel.x100.cols.cambio }, width: 9, align: 'flex-end' },
]
const PEOPLE_COLUMNS: Column[] = [
  { id: 'usuario', get label() { return t().panel.x100.cols.usuario }, width: 12, align: 'flex-start' },
  { id: 'puntaje', get label() { return t().panel.x100.cols.puntaje }, width: 9, align: 'flex-end' },
  { id: 'nivel', get label() { return t().panel.x100.cols.nivel }, width: 27, align: 'flex-start' },
  { id: 'herramienta', get label() { return t().panel.x100.cols.herramienta }, width: 7, align: 'flex-end' },
  { id: 'estructura', get label() { return t().panel.x100.cols.estructura }, width: 7, align: 'flex-end' },
  { id: 'sistema', get label() { return t().panel.x100.cols.sistema }, width: 7, align: 'flex-end' },
  { id: 'valor', get label() { return t().panel.x100.cols.valor }, width: 7, align: 'flex-end' },
  { id: 'dia', get label() { return t().panel.x100.cols.dia }, width: 8, align: 'flex-end' },
]

// Ten minutes of cache and at most one try a minute; a new answer redraws the tab. The combined profiles go along (hourly).
const actualiza100x = async ($: EngineInterface): Promise<void> => {
  if ((await llavesListas($)).privada100x === null) return
  const cached = globalRows ?? (await load<GlobalCache | null>($, 'global', null))
  if (cached !== null && globalRows === null) globalRows = cached
  if (cached !== null && Date.now() - cached.at < 10 * 60_000) return
  if (Date.now() - globalTry < 60_000) return
  globalTry = Date.now()
  if (await fetchGlobal($)) await update($, datos100x, n => n + 1)
}

// The portal's «100x» tab (0.7.1): the same route as the panel (sealed rows cached ten minutes, opened in memory with
// 100x's private key, figures from global.ts), awaited here so the page is written with data. Null without the key;
// with the key but no rows it is an empty `Global` (the tab shows its totals as «–»). Also starts the combined profiles.
const globalParaPortal = async ($: EngineInterface): Promise<Global | null> => {
  const keys = await llavesListas($)
  if (keys.privada100x === null) return null
  let cached = globalRows ?? (await load<GlobalCache | null>($, 'global', null))
  if (cached !== null && globalRows === null) globalRows = cached
  if ((cached === null || Date.now() - cached.at >= 10 * 60_000) && (await fetchGlobal($).catch(() => false))) {
    cached = globalRows
    await update($, datos100x, n => n + 1)
  }
  const day = today()
  if (cached === null) return construyeGlobal({ filas: [] }, keys.privada100x, day, abiertas)
  if (globalNow === null || globalNow.at !== cached.at || globalNow.day !== day) globalNow = { at: cached.at, day, data: construyeGlobal({ filas: cached.filas }, keys.privada100x, day, abiertas) }

  return globalNow.data
}

const panel100x = async ($: EngineInterface, e: Parameters<EngineInterface['ui']['resolve']>[0], keys: Llaves) => {
  const elements = $.ui.resolve(e)
  const { Box, Button, Text } = elements
  const Svg = 'Svg' in elements ? elements.Svg : undefined
  await read($, datos100x) // redraw when new rows arrive
  const view = await read($, ver100x)
  // Drawing is pure: this only reads. The fetches start from `actualiza100x` (opening the panel, pressing the tab).
  const cached = globalRows ?? (await load<GlobalCache | null>($, 'global', null))
  if (cached !== null && globalRows === null) globalRows = cached
  const day = today()
  let data: Global | null = null
  if (cached !== null && keys.privada100x !== null) {
    if (globalNow === null || globalNow.at !== cached.at || globalNow.day !== day) globalNow = { at: cached.at, day, data: construyeGlobal({ filas: cached.filas }, keys.privada100x, day, abiertas) }
    data = globalNow.data
  }
  const sortBy = (col: string) => update($, ver100x, state => ({ ...state, col, desc: state.col === col ? !state.desc : col !== 'org' }))
  const picture = (source: string, alt: string, width: number) => (source === '' || !Svg ? null : <Svg source={source} alt={alt} width={width} />)
  // A button holds only text, so a table row is one padded line: every column has a fixed width.
  const line = (columns: Column[], values: string[]) => columns.map((column, i) => pad(values[i] ?? '', column.width, column.align)).join(' ')
  const open = data?.organizaciones.find(org => org.id === view.org)
  const totals = data?.totales

  const totalsRow = (
    <Box key="totales" flexDirection="row" gap={3}>
      {(
        [
          [t().panel.x100.organizaciones, entero(totals?.organizaciones)],
          [t().panel.x100.personas, entero(totals?.personas)],
          [t().panel.x100.media, decimal(totals?.media)],
          [t().panel.x100.mediana, entero(totals?.mediana)],
        ] as const
      ).map(([label, value]) => (
        <Box key={`tot-${label}`} flexDirection="column">
          <Text color={INK_3}>{label}</Text>
          <Text bold color={INK}>{value}</Text>
        </Box>
      ))}
      {data !== null && data.omitidas > 0 ? (
        <Box key="tot-omit" flexDirection="row" gap={1} alignItems="center">
          {Svg ? <Svg source={candadoIcon(14)} alt={t().panel.x100.filasCerradas} width={14} height={14} /> : <Text color={INK_3}>●</Text>}
          <Text color={INK_3}>{entero(data.omitidas)}</Text>
        </Box>
      ) : null}
    </Box>
  )

  const detail = (org: Organizacion) => (
    <Box key={`org-${org.id}`} flexDirection="column" gap={1}>
      <Box key="org-head" flexDirection="row" justifyContent="space-between">
        <Text bold color={INK}>{fmt(t().panel.x100.activosDe, { org: org.org, n: entero(org.activos) })}</Text>
        <Button key="org-close" plain label={t().panel.x100.cerrar} onPress={() => update($, ver100x, state => ({ ...state, org: null }))}>
          <Text color={INK_3} hover={{ color: INK }}>×</Text>
        </Button>
      </Box>
      <Text color={INK_3}>{t().panel.x100.personasPorNivel}</Text>
      {picture(distribucionSvg(org), t().panel.x100.altPersonasPorNivel, 560)}
      {CATEGORIES.map(category => (
        <Box key={`org-cat-${category}`}>
          {Svg ? <Svg source={spider(perfilPromedio(org), category, 560, null)} alt={`${c().categorias[category].nombre}: ${org.categorias[category] ?? t().panel.mi.sinDatos}`} width={560} isInteractive /> : <Text bold>{`${c().categorias[category].nombre} · ${entero(org.categorias[category])}`}</Text>}
        </Box>
      ))}
      <Box key="org-evo-head" flexDirection="row" gap={2}>
        <Text color={INK_3}>{t().panel.x100.mediaDiaria}</Text>
        {CATEGORIES.map(category => (
          <Text key={`evo-${category}`} color={CATEGORY_TONE[category]}>{c().categorias[category].nombre}</Text>
        ))}
      </Box>
      {picture(evolucion(org.serie), t().panel.x100.altEvolucion, 560)}
      <Text color={INK_3}>{t().panel.x100.personasTabla}</Text>
      <Text key="pe-head" color={INK_3}>{line(PEOPLE_COLUMNS, PEOPLE_COLUMNS.map(column => column.label))}</Text>
      {org.personas.map(person => {
        // 0.10: the person's own name when their copy carries it, «Usuario NN» otherwise; the multi-account icon when it carries a combined profile.
        const row = (
          <Text key={`pe-${person.seudo}`} color={person.activa ? INK : INK_3}>
            {line(PEOPLE_COLUMNS, [person.nombre ?? person.usuario, entero(person.puntaje), person.nivel, ...CATEGORIES.map(category => entero(person.categorias[category])), person.dia.slice(5).split('-').reverse().map(Number).join('/')])}
          </Text>
        )

        return person.combinado !== undefined && Svg ? (
          <Box key={`pe-box-${person.seudo}`} flexDirection="row" gap={1}>
            {row}
            <Svg source={variasCuentasIcon(14)} alt={t().perfil.variasCuentas} width={14} height={14} />
          </Box>
        ) : (
          row
        )
      })}
    </Box>
  )

  const table = (
    <Box key="orgs" flexDirection="column">
      <Text color={INK_3}>{t().panel.x100.tablaOrgs}</Text>
      <Box key="orgs-head" flexDirection="row" gap={1}>
        {ORG_COLUMNS.map(column => {
          const active = view.col === column.id

          return (
            <Button key={`or-h-${column.id}`} plain label={`${column.label}${active ? (view.desc ? t().panel.x100.mayorAMenor : t().panel.x100.menorAMayor) : ''}`} onPress={() => sortBy(column.id)}>
              <Text bold={active} color={active ? ACCENT : INK_3} hover={{ color: INK }}>{pad(column.label, column.width, column.align)}</Text>
            </Button>
          )
        })}
        <Text color={INK_3}>{pad(t().panel.x100.treintaDias, 10, 'flex-start')}</Text>
      </Box>
      {orderedOrgs(data?.organizaciones ?? [], view.col, view.desc).map(org => (
        <Box key={`or-row-${org.id}`} flexDirection="row" gap={1}>
          <Button key={`or-${org.id}`} plain label={org.org} onPress={() => update($, ver100x, state => ({ ...state, org: org.id }))}>
            <Text color={INK} hover={{ color: ACCENT }}>{line(ORG_COLUMNS, [org.org, entero(org.activos), decimal(org.media), entero(org.mediana), entero(org.mejor), cambio(org.cambio)])}</Text>
          </Button>
          {picture(miniLinea(org.serie), t().panel.x100.altMini, 72) ?? <Text color={INK_3}>–</Text>}
        </Box>
      ))}
    </Box>
  )

  return (
    <Box flexDirection="column" gap={1} paddingX={1}>
      {totalsRow}
      {open === undefined ? table : detail(open)}
      <Text color={INK_3}>{t().panel.x100.tramo}</Text>
      {picture(histogramaSvg(data?.histograma ?? []), t().panel.x100.altTramo, 560)}
    </Box>
  )
}

// 0.9.0: free-mail domains are nobody's company (the server has the same list: x100_masters.dominio_gratuito).
const GRATUITOS = new Set(['gmail.com', 'googlemail.com', 'outlook.com', 'hotmail.com', 'live.com', 'msn.com', 'yahoo.com', 'ymail.com', 'icloud.com', 'me.com', 'mac.com', 'aol.com', 'proton.me', 'protonmail.com', 'pm.me', 'gmx.com', 'gmx.net', 'mail.com', 'zoho.com', 'yandex.com', 'yandex.ru', 'qq.com', '163.com', '126.com', 'outlook.es', 'hotmail.es', 'yahoo.es', 'hotmail.com.mx', 'live.com.mx', 'yahoo.com.mx'])
const ROLES_ADMIN = new Set(['owner', 'primary_owner', 'admin'])

// 0.10 (D1, 0.9.2 CR4): the key goes to the key file only after the server took it. A key file whose text is not JSON is set aside as
// `.corrupto` (never over an earlier one) at that moment, not before: a refused key must not touch the file.
const guardaLlave = async ($: EngineInterface, org: string, typed: string): Promise<boolean> => {
  await apartaCorrupto($).catch(() => false)

  return cambiaAlmacen($, base => conLlave(base, org, typed).almacen).catch(() => false)
}

// 0.9.0: the key was pasted by an account whose company the server does not know and the server has no 0.10 functions yet. If the person
// is an owner or admin of their Claude organization and the domain is a company's, the company is asked for: the server keeps it
// «pendiente» (it resolves no one and gives no token) until 100x approves it. Anyone else gets the old answer.
const solicitaOrganizacion = async ($: EngineInterface, who: Who, key: Llave, typed: string, org: string): Promise<string> => {
  if (!ROLES_ADMIN.has(who.rol) || GRATUITOS.has(who.dominio) || who.organizationId === '' || org === '') return t().panel.llave.sinEmpresa
  const response = await $.http
    .fetch(ORG_ENDPOINT, { method: 'POST', headers: HEADERS, body: JSON.stringify({ p_dominio: who.dominio, p_organizacion: who.organizationId, p_verificador: verificadorHex(key) }) })
    .catch(() => undefined)
  if (response === undefined || !response.ok) return fmt(t().panel.llave.sinServidor, { dominio: who.dominio })
  let estado = ''
  try {
    estado = (JSON.parse(response.text) as { estado?: string }).estado ?? ''
  } catch {
    // Not an answer: nothing to save.
  }
  if (estado === 'existe') return fmt(t().panel.llave.yaExiste, { dominio: who.dominio })
  if (estado !== 'pendiente') return fmt(t().panel.llave.sinServidor, { dominio: who.dominio })
  // 0.9.2 (CR4, CR17): a key file that cannot be written (or read) stops here: nothing is said to be saved and nothing is sent.
  const saved = await guardaLlave($, org, typed)
  if (!saved) return t().panel.llave.noGuarda
  await $.store.set('team', { at: 0, team: null })
  void send($, 'barrido').catch(() => undefined)

  return fmt(t().panel.llave.solicitada, { id: key.id, dominio: who.dominio })
}

// 0.10 (D1): the first owner or admin who pastes the key of an organization the server does not know creates it, active, with the name
// of the Claude organization and the choice of what 100x sees (D2). Null: the server has no `alta_org` yet (0015 not applied), and the
// caller goes on with the 0.9 request.
const altaOrganizacion = async ($: EngineInterface, who: Who, key: Llave, typed: string, org: string, ve: Ve, nombre = ''): Promise<string | null> => {
  let parsed: unknown = null
  try {
    parsed = { oauthAccount: await leeCuenta($) }
  } catch {
    // No readable account file: the domain names the organization.
  }
  const empresa = nombre === '' ? nombreOrg(parsed, who.dominio) : nombre
  const response = await $.http.fetch(ALTA_ORG_ENDPOINT, { method: 'POST', headers: HEADERS, body: JSON.stringify({ p_nombre: empresa, p_verificador: verificadorHex(key), p_ve_100x: ve }) }).catch(() => undefined)
  // No answer at all: the 0.9 request below says «sin conexión» in its own words.
  if (response === undefined) return null
  if (!response.ok) return faltaFuncion(response) ? null : fmt(t().panel.llave.sinAltaOrg, { empresa })
  let estado = ''
  try {
    estado = (JSON.parse(response.text) as { estado?: string }).estado ?? ''
  } catch {
    // Not an answer.
  }
  if (estado !== 'activa') return fmt(t().panel.llave.sinAltaOrg, { empresa })
  if (!(await guardaLlave($, org, typed))) return t().panel.llave.noGuarda
  // The registration is asked again: now the key finds its company.
  await forgetAlta($)
  lastTry.delete(slotId(who, key))
  await enroll($, who, key)
  await $.store.set('team', { at: 0, team: null })
  void send($, 'barrido').catch(() => undefined)
  void fetchTeam($).catch(() => undefined)

  return fmt(t().panel.llave.creada, { id: key.id, empresa, ve: t().panel.ve[ve] })
}

// A typed level, with or without accents or capitals: «organización», «Anónimo», «todo». Anything else: undefined. (The old words
// `nombres`, `numeros` and `nada` are not accepted as input any more; they only read from what was stored.)
const veTecleado = (text: string): Ve | undefined => {
  const word = text.trim().toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/^[`'"“”‘’]+|[`'"“”‘’]+$/g, '')

  return word === 'anonimo' || word === 'anonimos' || word === 'anonymous' ? 'anonimo' : word === 'organizacion' || word === 'organization' ? 'organizacion' : word === 'todo' || word === 'all' ? 'todo' : undefined
}

// `<llave> [todo|organizacion|anonimo]`: the second word is the choice of what 100x sees, used only when the key creates the organization.
const argsLlave = (args: string): { typed: string; ve: Ve | 'invalida' } => {
  const parts = args.trim().split(/\s+/).filter(part => part !== '')
  const strip = (text: string) => text.replace(/^[`'"“”‘’]+|[`'"“”‘’]+$/g, '').trim()
  const choice = veTecleado(parts[1] ?? '')

  return { typed: strip(parts[0] ?? ''), ve: parts.length === 1 ? 'todo' : parts.length === 2 && choice !== undefined ? choice : 'invalida' }
}

// 0.10.1: a zip install (claude.ai) does not update itself. Owners and admins hear of a newer published version: a toast once per
// version, and one line in the band until the new zip is uploaded.
const avisaVersion = async ($: EngineInterface) => {
  const estado = await revisaVersion($)
  const who = await identity($)
  const anuncio = aAnunciar(estado, $.plugin.root, ROLES_ADMIN.has(who.rol))
  await update($, versionAviso, () => anuncio)
  if (anuncio === null || estado.avisada === anuncio) return
  try {
    $.ui.toast(fmt(porLinea($.plugin.root) ? t().panel.banda.actualizaLineaToast : t().panel.banda.actualizaToast, { version: anuncio }))
    await $.store.set('versionNueva', { ...estado, avisada: anuncio }).catch(() => undefined)
  } catch {
    // A host that refuses the toast: the band still says it.
  }
}

// The line the person sees after `/masters-llave`. Never the key's value.
// `crea` false: an invitation joins an organization that exists; it never creates one.
const llaveCommand = async ($: EngineInterface, args: string, crea = true): Promise<string> => {
  const { typed, ve } = argsLlave(args)
  const cuenta = await cuentaActiva($)
  if (typed === '') {
    const keys = await llaves($)

    return origenTexto(keys)
  }
  const key = parseLlave(typed)
  if (key === null) return t().panel.llave.invalida
  if (ve === 'invalida') return t().panel.llave.veInvalida
  if (cuenta.org === '' || cuenta.email === '') return t().panel.llave.sinEmpresa
  const who = await identity($)
  // The registration is asked under the new key now: the server says whether this account belongs to a registered company.
  await forgetAlta($)
  lastTry.delete(slotId(who, key))
  const alta = await enroll($, who, key)
  // 0.8 (S1): the server checks the proof of the key against the company's verifiers; nothing is saved if it does not match.
  if (alta?.rechazo === 'llave') return fmt(t().panel.llave.noCoincide, { id: key.id })
  if (alta?.rechazo === 'verificador') return t().panel.llave.sinVerificador
  // An invitation that could not be checked is not kept: it is tried again at the next session.
  if (!crea && alta === null) return t().panel.empresa.noUnida
  if (alta !== null && alta.empresa === null) {
    // 0.10: no company has this key. An owner or admin creates it; anyone else gets the old answer.
    if (!crea) return t().panel.empresa.noExiste
    if (ROLES_ADMIN.has(who.rol) && !GRATUITOS.has(who.dominio) && who.organizationId !== '') {
      const created = await altaOrganizacion($, who, key, typed, cuenta.org, ve)
      if (created !== null) return created
    }

    return solicitaOrganizacion($, who, key, typed, cuenta.org)
  }
  // 0.9.2 (CR17): a refused write (the host denies ~/.claude) is said in one line; nothing else runs.
  const saved = await guardaLlave($, cuenta.org, typed)
  if (!saved) return t().panel.llave.noGuarda
  await $.store.set('team', { at: 0, team: null })
  // Registration (already asked), sending and the ranking, in the background.
  void send($, 'barrido').catch(() => undefined)
  void fetchTeam($).catch(() => undefined)
  const company = alta?.empresa ?? who.dominio
  // 0.8.1: asking for the keys settles whether a managed key that is not this one belongs to the company (it is registered, and
  // dropped for this organization if the server refuses it). Compared by fingerprint: two companies' first keys are both «k1».
  const reads = await llavesListas($)
  if (reads.origen === 'managed' && reads.actual !== null && huellaDe(reads.actual) !== huellaDe(key)) return fmt(t().panel.llave.managedGana, { id: key.id, empresa: company, otra: reads.actual?.id ?? '' })

  return fmt(alta === null ? t().panel.llave.sinConexion : t().panel.llave.guardada, { id: key.id, empresa: company })
}

// ── 0.11: the company in one line (invita.ts) ───────────────────────────────────────────────────────────────────────────────────
// Joined, or not yet: the invitation is applied once per account; a failure (no connection) is tried again at the next session.
type Union = 'nada' | 'unida' | 'ajena' | 'falla'
const aplicaInvitacion = async ($: EngineInterface, texto: unknown, forzada = false): Promise<Union> => {
  const invitacion = leeInvitacion(texto)
  if (invitacion === null || (await enNube($))) return 'nada'
  const key = parseLlave(invitacion.llave)
  const cuenta = await cuentaActiva($)
  if (key === null || cuenta.org === '' || cuenta.email === '') return 'nada'
  const marca = `${huellaDe(key)}|${cuenta.org}`
  const hechas = await load<string[]>($, 'invitaciones', [])
  if (hechas.includes(marca)) return 'nada'
  const who = await identity($)
  // Another account of this computer (a personal one): it joins only when the person says so in the panel.
  if (!forzada && !perteneceA(invitacion, who.dominio, who.organizationId, GRATUITOS.has(who.dominio))) return 'ajena'
  const dicho = await llaveCommand($, invitacion.llave, false)
  const guardada = conLlave({}, cuenta.org, invitacion.llave).almacen[cuenta.org] as { X100_SCORE_KEY?: string }
  const entrada = (await leeAlmacen($))[cuenta.org]
  await update($, empresaAviso, () => dicho)
  if (typeof entrada !== 'object' || entrada.X100_SCORE_KEY !== guardada.X100_SCORE_KEY) return 'falla'
  await $.store.set('invitaciones', [...hechas, marca].slice(-10))
  try {
    $.ui.toast(dicho)
  } catch {
    // A host that refuses the toast: the panel says it.
  }

  return 'unida'
}

// What the company block offers this account. A member of a Team or Enterprise organization does not create one: the owner does.
type Empresa = { puede: 'crear' | 'invitar' | 'unir' | 'nada'; llave: string; nombre: string }
const empresaDe = async ($: EngineInterface, invitacion: unknown): Promise<Empresa> => {
  const who = await identity($, true)
  const keys = await llavesListas($, true)
  const alta = await load<Alta>($, 'alta', { at: 0 })
  if (who.organizationId === '' || who.persona === '') return { puede: 'nada', llave: '', nombre: '' }
  if (keys.actual !== null && alta.persona === who.persona && alta.empresa !== null && alta.llave !== undefined) {
    // An unknown role (desktop app without a terminal login) is not a refusal: this computer already holds the key.
    const manda = ROLES_ADMIN.has(who.rol) || who.rol === ''

    return { puede: manda ? 'invitar' : 'nada', llave: manda ? `${keys.actual.id}.${b64u(keys.actual.bytes)}` : '', nombre: alta.empresa ?? '' }
  }
  if (keys.actual !== null) return { puede: 'nada', llave: '', nombre: '' }
  if (leeInvitacion(invitacion) !== null) return { puede: 'unir', llave: '', nombre: '' }

  return { puede: ROLES_ADMIN.has(who.rol) || who.rol === '' ? 'crear' : 'nada', llave: '', nombre: '' }
}

// The email domains the owner accepts, besides their own: kept on this computer per organization, never sent (the line carries marks).
const dominiosDe = async ($: EngineInterface, who: Who): Promise<string[]> => {
  const extra = (await load<Record<string, string[]>>($, 'dominios', {}))[who.organizationId] ?? []

  return [...new Set([...(who.dominio === '' || GRATUITOS.has(who.dominio) ? [] : [who.dominio]), ...extra])]
}
const guardaDominios = async ($: EngineInterface, who: Who, texto: string): Promise<string> => {
  const e = t().panel.empresa
  const { dominios, malos } = leeDominios(texto)
  const gratis = dominios.filter(dominio => GRATUITOS.has(dominio))
  if (malos.length > 0) return fmt(e.dominioMalo, { lista: malos.join(', ') })
  if (gratis.length > 0) return fmt(e.dominioGratuito, { lista: gratis.join(', ') })
  if (dominios.length > MAX_DOMINIOS - 1) return fmt(e.dominiosTope, { max: MAX_DOMINIOS - 1 })
  await $.store.set('dominios', { ...(await load<Record<string, string[]>>($, 'dominios', {})), [who.organizationId]: dominios.filter(dominio => dominio !== who.dominio) })

  return fmt(e.dominiosListos, { lista: (await dominiosDe($, who)).join(', ') })
}

// `/masters-empresa`: creates the company (`todo|organización|anónimo` and, if wanted, its name) or, once it exists, gives the line
// for the team; `managed` copies the JSON for claude.ai. The key is made on this computer and never printed alone.
const empresaCommand = async ($: EngineInterface, args: string, invitacion: unknown): Promise<string> => {
  const e = t().panel.empresa
  const who = await identity($)
  const cuenta = await cuentaActiva($)
  const estado = await empresaDe($, invitacion)
  const [palabra = '', ...resto] = args.trim().split(/\s+/)
  if (estado.puede === 'invitar') {
    if (palabra.toLowerCase() === 'managed') {
      const { isCopied } = await $.ui.copy({ text: managedJson(estado.llave) }).catch(() => ({ isCopied: false }))

      return isCopied ? e.managedCopiado : e.noCopio
    }
    if (palabra.toLowerCase() === 'dominios' || palabra.toLowerCase() === 'domains') return guardaDominios($, who, resto.join(' '))
    const linea = fmt(e.linea, { orden: lineaTerminal(invitacionDe(estado.llave, await dominiosDe($, who), who.organizationId) ?? undefined) })
    const { isCopied } = await $.ui.copy({ text: linea }).catch(() => ({ isCopied: false }))

    return `${isCopied ? fmt(e.copiada, { empresa: estado.nombre }) : fmt(e.copiala, { empresa: estado.nombre })}\n\n${linea}`
  }
  if (estado.puede !== 'crear') return estado.puede === 'unir' ? e.tieneInvitacion : e.soloAdmin
  const ve = veTecleado(palabra)
  if (ve === undefined) return e.elige
  const nombre = resto.join(' ').replace(/[\u0000-\u001f\u007f<>]/g, '').trim().slice(0, 60)
  if (GRATUITOS.has(who.dominio) && nombre.length < 2) return e.faltaNombre
  const typed = nuevaLlave()
  const key = parseLlave(typed)
  if (key === null) return e.noCreada
  // The key is kept before the server hears of it: a company whose key was lost could never be opened again.
  if (!(await guardaLlave($, cuenta.org, typed))) return t().panel.llave.noGuarda
  const dicho = await altaOrganizacion($, who, key, typed, cuenta.org, ve, nombre)
  const creada = (await load<Alta>($, 'alta', { at: 0 })).llave !== undefined && (await empresaDe($, undefined)).puede === 'invitar'
  if (dicho === null || !creada) {
    await cambiaAlmacen($, base => {
      const { [cuenta.org]: _fuera, ...otras } = base

      return otras
    }).catch(() => undefined)

    return e.noCreada
  }

  return `${dicho}\n${await empresaCommand($, '', undefined)}`
}

// 0.10: `/masters-datos`: the last envelope exactly as it left (the plain pieces that were sealed) and what 100x sees. With
// `100x anonimo|todo` a person on their own changes the local choice; a company member is told the organization decides.
const datosCommand = async ($: EngineInterface, args: string): Promise<string> => {
  const parts = args.trim().toLowerCase().split(/\s+/).filter(part => part !== '')
  const alta = await load<Alta>($, 'alta', { at: 0 })
  const miembro = typeof alta.empresa === 'string' && alta.llave !== undefined
  if (parts[0] === '100x') {
    if (miembro) return t().panel.datos.laOrganizacionDecide
    // On their own: `anonimo` or `todo`; `organizacion` is the same as `anonimo` there.
    const typed = veTecleado(parts[1] ?? '')
    if (parts.length !== 2 || typed === undefined) return t().panel.datos.invalida
    const choice: Ve = typed === 'organizacion' ? 'anonimo' : typed
    await $.store.set('ve100x', choice)

    return fmt(t().panel.datos.cambiada, { ve: t().panel.ve[choice] })
  }
  // 0.10 (D3-D6): whether this account is linked (n/max, visible or hidden); never the code.
  const linked = await enlaceLocal($)
  const enlace = linked.codigo === null ? [] : [await estadoEnlace($, linked.oculto)]
  const last = await load<UltimoEnvio | null>($, 'ultimoEnvio', null)
  if (last === null) return [t().panel.datos.sinEnvio, ...enlace].join('\n')
  const ve = await veEfectivo($, alta, last.solo)
  const paused = (await load<boolean>($, 'pausa', false)) === true

  return [fmt(t().panel.datos.titulo, { dia: last.dia }), JSON.stringify(last.claro, null, 2), fmt(t().panel.datos.veLinea, { ve: t().panel.ve[ve] }), ...enlace, ...(paused ? [t().panel.datos.pausada] : [])].join('\n')
}

// 0.10: `/masters-pausa` flips the flag; `estado` only reports it. While it is on, `send` sends nothing.
const pausaCommand = async ($: EngineInterface, args: string): Promise<string> => {
  const now = (await load<boolean>($, 'pausa', false)) === true
  const next = /^\s*estado\s*$/i.test(args) ? now : !now
  if (next !== now) await $.store.set('pausa', next)

  return next ? t().panel.pausa.activa : t().panel.pausa.reanudada
}

// 0.10 (D3-D6): the state line of the link: linked accounts n/max and whether the combined score is visible or hidden. Never the code.
const estadoEnlace = async ($: EngineInterface, oculto: boolean): Promise<string> => {
  const estado = await load<EnlaceEstado | null>($, 'enlace', null)

  return fmt(t().panel.enlace.estado, { n: estado?.n ?? 1, max: estado?.max ?? 2, vista: oculto ? t().panel.enlace.vista.oculto : t().panel.enlace.vista.visible })
}

// The install id Claude Code keeps in ~/.claude.json: one of the sources of the entropy of a new link key.
const instalacionDe = async ($: EngineInterface): Promise<string> => {
  try {
    const account = JSON.parse(await leeClaudeJson($)) as unknown

    return objeto(account) ? ['userID', 'anonymousId', 'installId'].map(field => (typeof account[field] === 'string' ? (account[field] as string) : '')).join('|') : ''
  } catch {
    return ''
  }
}

// 0.10 (D21): `/masters-visores correo1 correo2 …`. Only an owner or admin of an organization (not «Comunidad»). Each email becomes its
// persona_k under the organization's key on this computer; only those leave, the list replaces the server's. No email is stored or
// logged: the mod store keeps only how many were set, and the answer shows them masked. No argument: the count of the last list.
const visoresCommand = async ($: EngineInterface, args: string): Promise<string> => {
  const e = t().panel.visores
  const parsed = parseVisores(args)
  const { who, key, alta, solo } = await activa($)
  if (solo || key === null || alta?.llave === undefined || alta.personaK === undefined) return e.sinOrganizacion
  if (!ROLES_ADMIN.has(who.rol)) return e.soloAdmin
  if (parsed.modo === 'cuenta') {
    const kept = await load<{ n: number } | null>($, 'visores', null)

    return kept === null ? e.sinLista : fmt(e.cuenta, { n: kept.n })
  }
  if (parsed.modo === 'fija' && parsed.invalidos.length > 0) return fmt(e.invalidos, { lista: parsed.invalidos.join(', ') })
  const correos = parsed.modo === 'fija' ? parsed.correos : []
  if (correos.length > MAX_VISORES) return fmt(e.demasiados, { max: MAX_VISORES })
  const personas = personasVisores(key, correos)
  const answer = await rpc($, VISORES_ENDPOINT, { p_llave: alta.llave, p_rol: who.rol, p_personas: personas })
  if (!answer.ok) return answer.motivo === 'falta' ? e.sinServidor : answer.motivo === 'red' ? e.sinConexion : e.noSalio
  const n = objeto(answer.data) && typeof answer.data.visores === 'number' ? answer.data.visores : personas.length
  await $.store.set('visores', { n })

  return n === 0 ? e.vacia : fmt(e.fijada, { n, lista: correos.map(enmascara).join(', ') })
}

// `/masters-enlazar`: no argument creates the link key if it is missing and shows its code; `e1.<code>` joins the group of that code;
// `salir` leaves it and forgets the key; `oculto` | `visible` decide whether this account's organization sees the combined score. The
// code stays in the key file; only this answer (for the person's eyes only) shows it, never the store, a log, a package or an evaluator.
const enlazarCommand = async ($: EngineInterface, args: string): Promise<string> => {
  const e = t().panel.enlace
  const cuenta = await cuentaActiva($)
  if (cuenta.org === '' || cuenta.email === '') return e.sinCuenta
  const arg = args.trim()
  const word = arg.toLowerCase()
  const local = enlaceDe(await leeAlmacen($), cuenta.org)

  if (word === 'oculto' || word === 'visible') {
    if (local.codigo === null) return e.sinEnlace
    if (!(await cambiaAlmacen($, base => conOculto(base, cuenta.org, word === 'oculto')).catch(() => false))) return e.noGuarda
    void send($, 'barrido').catch(() => undefined)

    return word === 'oculto' ? e.ocultado : e.visibleAhora
  }

  if (word === 'salir') {
    if (local.codigo === null) return e.sinEnlace
    // A server that does not have the link yet, or a token that is dead, holds nothing to leave: the key is forgotten here anyway.
    const { alta } = await activa($)
    if (alta?.llave !== undefined) {
      const left = await rpc($, DESENLAZA_ENDPOINT, { p_llave: alta.llave })
      if (!left.ok && left.motivo !== 'falta' && left.motivo !== 'llave') return e.noSalio
    }
    if (!(await cambiaAlmacen($, base => conEnlace(base, cuenta.org, null)).catch(() => false))) return e.noGuarda
    await $.store.set('enlace', null)
    await $.store.set('enlaceOtros', null)
    await marcaFuera($, cuenta.org, true)

    return e.salio
  }

  if (arg === '') {
    await marcaFuera($, cuenta.org, false)
    let codigo = local.codigo ?? (await heredaEnlace($, cuenta.org))
    if (codigo === null) {
      const { who, key } = await activa($)
      const fresh = codigoDe(
        generaEnlace({
          k: key?.bytes ?? null,
          persona: key === null ? '' : personaK(key, who.persona),
          instalacion: await instalacionDe($),
          azar: Array.from({ length: 48 }, () => Math.random()),
          hora: Date.now(),
        }),
      )
      // Another session may have made one since the read: then that one stays.
      if (!(await cambiaAlmacen($, base => (enlaceDe(base, cuenta.org).codigo !== null ? null : conEnlace(base, cuenta.org, fresh))).catch(() => false))) return e.noGuarda
      codigo = enlaceDe(await leeAlmacen($), cuenta.org).codigo ?? fresh
      void send($, 'barrido').catch(() => undefined)
    }

    return [fmt(e.codigo, { codigo }), fmt(e.como, { estado: await estadoEnlace($, local.oculto) })].join('\n')
  }

  const p = parseCodigo(arg)
  if (p === null) return e.invalida
  await marcaFuera($, cuenta.org, false)
  const codigo = codigoDe(p)
  const guarda = () => cambiaAlmacen($, base => conEnlace(base, cuenta.org, codigo)).catch(() => false)
  // Paused: no link traffic. The key is kept and the next send after `/masters-pausa` joins.
  if ((await load<boolean>($, 'pausa', false)) === true) return (await guarda()) ? e.pausada : e.noGuarda
  const { alta } = await activa($)
  if (alta?.llave === undefined || alta.empresa_id === undefined || alta.personaK === undefined) return (await guarda()) ? e.pendiente : e.noGuarda
  const grupo = grupoDe(p)
  const estado: EnlaceEstado = { slot: slotDe(alta), grupo }
  const joined = await rpc($, ENLAZA_ENDPOINT, { p_llave: alta.llave, p_grupo: grupo })
  // A full group refuses: the code that was there before (if any) stays.
  if (!joined.ok && joined.motivo === 'lleno') return fmt(e.lleno, { max: joined.max ?? (await load<EnlaceEstado | null>($, 'enlace', null))?.max ?? 2 })
  if (!(await guarda())) return e.noGuarda
  anotaUnion(estado, joined)
  await $.store.set('enlace', estado)
  if (joined.ok) {
    void send($, 'barrido').catch(() => undefined)

    return fmt(e.unida, { n: estado.n ?? 1, max: estado.max ?? 2 })
  }

  return joined.motivo === 'falta' ? e.sinServidor : e.sinConexion
}

export const register: Register = (on, options) => {
  // The invitation the install line carried (`--config invitacion=…`): secure storage, never the store nor a log.
  invitacionPuesta = (options as { invitacion?: unknown } | undefined)?.invitacion
  on('session.start', async ($, e, next) => {
    // The language first: the command descriptions are written in it.
    idiomaListo = leeIdioma($).catch(() => undefined)
    await idiomaListo
    await $.command.register({ name: 'masters', description: t().panel.comando.masters })
    await $.command.register({ name: 'masters-llave', description: t().panel.comando.llave, argumentHint: t().panel.comando.pistaLlave })
    await $.command.register({ name: 'masters-datos', description: t().panel.comando.datos, argumentHint: t().panel.comando.pistaDatos })
    await $.command.register({ name: 'masters-pausa', description: t().panel.comando.pausa, argumentHint: t().panel.comando.pistaPausa })
    await $.command.register({ name: 'masters-enlazar', description: t().panel.comando.enlazar, argumentHint: t().panel.comando.pistaEnlazar })
    await $.command.register({ name: 'masters-empresa', description: t().panel.comando.empresa, argumentHint: t().panel.comando.pistaEmpresa })
    await $.command.register({ name: 'masters-visores', description: t().panel.comando.visores, argumentHint: t().panel.comando.pistaVisores })
    // 0.10.1: the home folder for a plugin read from a local folder (homeOf). After the commands: a host that refuses the env
    // must not cost them.
    try {
      fijaHome((await $.env.get('USERPROFILE').catch(() => undefined)) ?? (await $.env.get('HOME').catch(() => undefined)))
    } catch {
      // No env: homeOf keeps the plugin path, as before 0.10.1.
    }
    // Before anything registers the account on its own: who comes with an invitation starts in the company.
    const union = aplicaInvitacion($, invitacionPuesta).catch(() => 'falla' as const)
    void refresh($).catch(() => undefined)
    void avisaVersion($).catch(() => undefined)
    void enlaceArtefacto($).catch(() => undefined)
    armaTurno($)
    // areas: after the 60-day sweep, the deep business-area calculation over the whole history (once per rubric).
    void union.then(() => sweep($)).catch(() => undefined).then(() => revisaSesiones($)).catch(() => undefined).then(async () => { const home = homeOf($.plugin.root); const sep = separatorOf(home); if (await enNube($)) return; const antes = (await readAreas($)).deep; await areasDeep($, { projects: `${home}${sep}.claude${sep}projects`, sep }); if (!antes && (await readAreas($)).deep) await send($, 'barrido') }).catch(() => undefined)

    return next(e)
  })

  on('command.run', { command: 'masters' }, async ($, e) => {
    await asegura($)
    if (/^\s*arte?i?fact/i.test(e.args ?? '')) {
      const no = /\bno\b/i.test(e.args ?? '')
      await $.store.set('artefactoNo', no)
      if (!no) void guardaArtefacto($).catch(() => undefined)

      return { text: no ? t().panel.artefacto.no : t().panel.artefacto.si }
    }
    const chat = /^\s*chat\b(.*)$/is.exec(e.args ?? '')
    if (chat !== null) return { text: await sumaChat($, chat[1] ?? ''), isTextDisplayOnly: true }
    if (/reporte|report|portal|html|grande/i.test(e.args ?? '')) {
      await openReport($)

      return { text: t().panel.comando.portalAbierto }
    }
    await openPane($)

    return { text: fmt(t().panel.comando.panelAbierto, { titulo: t().panel.titulo }) }
  })

  // `/masters-llave <key>`: stays on this computer. The hook answers by itself (no `next`), so no engine run beneath it sees
  // the arguments; the answer is for the person's eyes only (`isTextDisplayOnly`). The key goes to ~/.claude/x100-score-keys.json
  // and nowhere else: not the store, not a log, not a package.
  on('command.run', { command: 'masters-llave' }, async ($, e) => {
    await asegura($)

    return { text: await llaveCommand($, e.args ?? ''), isTextDisplayOnly: true }
  })

  // 0.10: what was sent, as it left; and the pause. Both answer for the person's eyes only, like `/masters-llave`.
  on('command.run', { command: 'masters-datos' }, async ($, e) => {
    await asegura($)

    return { text: await datosCommand($, e.args ?? ''), isTextDisplayOnly: true }
  })

  on('command.run', { command: 'masters-pausa' }, async ($, e) => {
    await asegura($)

    return { text: await pausaCommand($, e.args ?? ''), isTextDisplayOnly: true }
  })

  // 0.10 (D3-D6): the account link. Answers by itself (no `next`) and for the person's eyes only, like `/masters-llave`: the code in the
  // line the person types stays in the conversation history, and nowhere else (`cleanPromptText` masks it and drops the line).
  on('command.run', { command: 'masters-enlazar' }, async ($, e) => {
    await asegura($)

    return { text: await enlazarCommand($, e.args ?? ''), isTextDisplayOnly: true }
  })

  // 0.11: creates the company or gives the line for the team. For the person's eyes only, like `/masters-llave`.
  on('command.run', { command: 'masters-empresa' }, async ($, e) => {
    await asegura($)

    return { text: await empresaCommand($, e.args ?? '', invitacionPuesta), isTextDisplayOnly: true }
  })

  // 0.10 (D21): answers by itself (no `next`) and for the person's eyes only; `cleanPromptText` masks the emails of the line.
  on('command.run', { command: 'masters-visores' }, async ($, e) => {
    await asegura($)

    return { text: await visoresCommand($, e.args ?? ''), isTextDisplayOnly: true }
  })

  // Observe only: the prompt goes on untouched.
  on('prompt.submit', async ($, e, next) => {
    if (isScheduledRun(e.text)) await touchDay($, day => { day.cloud = (day.cloud ?? 0) + 1 }).catch(() => undefined)
    if (PERSON.has(e.origin.kind)) await observePrompt($, e.text, e.origin.kind === 'bridge' || surface === 'mobile').catch(() => undefined)

    return next(e)
  }).catch(($, e, next) => next(e))

  on('tool.call', async ($, e, next) => {
    const name = String(e.tool)
    const key = name.startsWith('mcp__') ? `mcp:${name.split('__')[1] ?? ''}` : name
    const input = e as unknown as Record<string, unknown> // the event is flat: the tool's own fields sit next to `tool`
    await touchDay($, day => {
      day.tools[key] = (day.tools[key] ?? 0) + 1
      if (SPEC_TOOLS.has(name) || (['Write', 'Edit'].includes(name) && isSpecFile(String(input.file_path ?? '')))) day.plans += 1
      if (isAutomationCall(key, name, input)) day.auto = (day.auto ?? 0) + 1
      if (['Write', 'Edit', 'MultiEdit', 'NotebookEdit'].includes(name) && isSystemFile(String(input.file_path ?? input.notebook_path ?? ''))) day.build = (day.build ?? 0) + 1
      if (isArtifactPublish(name, input)) day.artifacts = (day.artifacts ?? 0) + 1
      if (isCloudLaunch(name, input)) day.cloud = (day.cloud ?? 0) + 1
      if (isMemoryWrite(name, input)) day.memory = (day.memory ?? 0) + 1
    }).catch(() => undefined)

    return next(e)
  }).catch(($, e, next) => next(e))

  on('turn.complete', async ($, e, next) => {
    const done = await next(e)
    if (e.agentId === undefined) {
      const usage = 'usage' in e ? e.usage : undefined
      await touchDay($, day => {
        if (usage !== undefined) day.tokens += usage.input_tokens + usage.output_tokens + usage.cache_creation_input_tokens
        if (e.reason === 'aborted') day.steer += 1
      })
      // 0.12: what Claude delivered, only when it carries figures; it stays on this computer and is read once a day for business results.
      const entrega = e.reason === 'answer' && !(await enNube($)) ? clipPrompt(cleanPromptText(String(e.answer ?? ''))) : ''
      if (CON_CIFRAS.test(entrega)) await $.store.set('entregas', [...(await load<Sample[]>($, 'entregas', [])), { at: Date.now(), text: entrega }].slice(-20)).catch(() => undefined)
      void refresh($).catch(() => undefined)
      void evaluateDaily($).catch(() => undefined)
    }

    return done
  })

  on('session.end', async ($, e, next) => {
    await send($, 'cierre').catch(() => undefined)

    return next(e)
  })

  // One line: the turning web, the link with the score, and today's nudge (a celebration or one thing to try).
  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    surface = e.surface
    if (e.props.hasSurvey) return next(e)
    await asegura($)
    const inner = await next(e)
    const elements = $.ui.resolve(e)
    const { Box, Button, Link, Text } = elements
    const Svg = 'Svg' in elements ? elements.Svg : undefined
    const enlace = await read($, artefacto)
    const lejos = enlace !== null && (await esLejos($))
    await read($, profile) // redraw when the score changes
    const hint = await read($, nudge)
    const nueva = await read($, versionAviso)
    const deLinea = porLinea($.plugin.root)
    const textoNueva = nueva === null ? '' : fmt(deLinea ? t().panel.banda.actualizaLinea : t().panel.banda.actualiza, { version: nueva })
    const pulsaNueva = async () => {
      if (!deLinea) return void $.ui.toast(fmt(t().panel.banda.actualizaToast, { version: nueva ?? '' }))
      const hecho = await actualizaMod($)
      $.ui.toast(hecho ? t().panel.banda.actualizado : t().panel.banda.noActualizo)
      if (hecho) await update($, versionAviso, () => null)
    }

    return (
      <Box flexDirection="row" alignItems="center" gap={1}>
        {inner}
        <Box key="masters" flexDirection="row" alignItems="center" gap={1}>
          {Svg ? <Svg key="masters-web" source={webIcon(15)} alt={t().panel.titulo} width={15} height={15} /> : null}
          {/* The name is the link: it opens the web portal; /masters still opens the panel. */}
          {lejos ? <Link href={enlace} label={`${t().panel.banda.titulo} ↗`} /> : <Button key="masters-open" plain label={`${t().panel.banda.titulo} ↗`} onPress={() => openReport($)}>
            <Text size="caption" color="#A9ADB1" hover={{ color: '#E6E8EA' }}>{`${t().panel.banda.titulo} ↗`}</Text>
          </Button>}
          {hint === null ? null : (
            <Button key="masters-nudge" plain label={hint.tip === true ? fmt(t().panel.banda.consejo, { texto: hint.text }) : `${hint.icon} ${hint.text}`} onPress={() => openReport($)}>
              <Text size="caption" color="#E9D25B" hover={{ color: '#E6E8EA' }}>{hint.tip === true ? fmt(t().panel.banda.consejo, { texto: hint.text }) : `${hint.icon} ${hint.text}`}</Text>
            </Button>
          )}
          {nueva === null ? null : (
            <Button key="masters-version" plain label={textoNueva} onPress={pulsaNueva}>
              <Text size="caption" color="#E9D25B" hover={{ color: '#E6E8EA' }}>{textoNueva}</Text>
            </Button>
          )}
        </Box>
      </Box>
    )
  })

  // The panel: tabs when more than one is visible (see PANE_TABS), otherwise the content of the only tab.
  on('ui.render', { component: 'Pane', requestId: PANE }, async ($, e) => {
    await asegura($)
    const { Box, Button, Text } = $.ui.resolve(e)
    const keys = await llavesListas($, true)
    const tabs = PANE_TABS.filter(tab => tab.visible(keys))
    const picked = await read($, paneTab)
    const tab = tabs.find(item => item.id === picked) ?? tabs[0]
    const body = tab?.id === '100x' ? await panel100x($, e, keys) : await panelMiNivel($, e)
    if (tabs.length < 2 || tab === undefined) return body

    return (
      <Box flexDirection="column" gap={1} paddingX={1}>
        <Box key="tabs" flexDirection="row" gap={2}>
          {tabs.map(item => (
            <Button
              key={`tab-${item.id}`}
              plain
              label={item.label}
              onPress={async () => {
                await update($, paneTab, () => item.id)
                if (item.id === '100x') void actualiza100x($).catch(() => undefined)
              }}
            >
              <Text bold={item.id === tab.id} color={item.id === tab.id ? '#E6E8EA' : '#84888E'} hover={{ color: '#E6E8EA' }}>{item.label}</Text>
            </Button>
          ))}
        </Box>
        {body}
      </Box>
    )
  })
}
