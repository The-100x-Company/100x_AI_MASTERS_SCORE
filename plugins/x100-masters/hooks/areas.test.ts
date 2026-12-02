import { expect, test } from 'claude-code/testing'
import { AREAS, AREAS_EVERY, AREA_BASELINE, DEEP_CAP, DEEP_RECENT, OCC_MIN, PHRASE_MAX, SUBAREAS, addReadings, applyAreaBaseline, areaScores, areasPayload, cutsFor, deepPick, emptyAreas, expertiseOf, levelOf, occupationOf, parseAnswer, parseReadings, pendingOf, perfilOf, phraseOf, sampleEven, uniquePhrases } from './areas'
import type { AreasStore, Depth, Hist, Reading, Seen } from './areas'
import { AREAS_PREFIX, AREAS_RUBRIC, AREAS_RUBRIC_VERSION, EXPERTISE_VALUES, SUB_INDEX, areasPrompt } from './areas-rubric'
import { dayKey } from './score'
import { AREAS_GOLDEN, GOLDEN_THRESHOLD, goldenDeviation } from './areas-golden'
import { AREAS_JS, areasAssets, areasDist, areasMeta, areasPortalFilter, areasSection, areasTeamSection } from './areas-view'
import { syntheticProfile, syntheticTeam } from './portal.fixture'
import { portalFiles } from './visuals'
import { buildProfile } from './score'
import type { Team } from '../types'

const PERSONAL = /@|https?:|\b\d{4,}\b|[\\/]\w+[\\/]/

test('the taxonomy is the checklist plus the three of 0.8.0: 8 areas and 44 subareas, the same in the rubric', () => {
  expect(AREAS.length).toBe(8)
  expect(SUBAREAS.length).toBe(44)
  expect(new Set(SUBAREAS.map(sub => sub.id)).size).toBe(44)
  for (const id of ['creativo', 'pmo', 'calidad']) expect(SUBAREAS.some(sub => sub.id === id)).toBe(true)
  expect(SUB_INDEX.map(([id]) => id)).toEqual(SUBAREAS.map(sub => sub.id))
  expect(SUB_INDEX.map(([, area, name]) => `${area}|${name}`)).toEqual(SUBAREAS.map(sub => `${AREAS.find(area => area.id === sub.area)?.name}|${sub.name}`))
  expect(AREAS_RUBRIC.map(sub => sub.id)).toEqual(SUBAREAS.map(sub => sub.id))
})

test('every subarea has the 5 seniority anchors with 2 anonymized prompts each', () => {
  for (const sub of AREAS_RUBRIC) {
    expect(sub.hace.length > 20 && sub.piensa.length > 20).toBe(true)
    expect(sub.anclas.length).toBe(4)
    expect(sub.ejemplos.length).toBe(5)
    for (const pair of sub.ejemplos) {
      expect(pair.length).toBe(2)
      for (const text of pair) {
        expect(text.trim().length > 8).toBe(true)
        expect(PERSONAL.test(text)).toBe(false)
      }
    }
  }
})

test('the prompt opens with a stable, cached prefix without dates and ends with the phrases', () => {
  const a = areasPrompt(['uno largo de prueba', 'dos'])
  const b = areasPrompt(['otra frase completamente distinta'])
  expect(a[0]?.text).toBe(b[0]?.text)
  expect(a[0]?.cache).toBe(true)
  expect(a[1]?.cache).toBeUndefined()
  expect(/\b20\d\d\b|\d{1,2}:\d{2}/.test(AREAS_PREFIX)).toBe(false)
  expect(a[1]?.text).toMatch(/1\. uno largo de prueba\n2\. dos/)
})

test('r4 prompt: o and e anchors one level harder (a mention scores nothing), no r2 anchors, output [id, o, e, evidencia]', () => {
  expect(AREAS_RUBRIC_VERSION).toBe('r4')
  expect([...EXPERTISE_VALUES]).toEqual([0, 10, 25, 45, 70, 90, 100])
  for (const text of [
    'e mide lo que la persona demuestra saber, no lo que pide. Pedir una estrategia, un taller o un manual sin aportar criterio es 0 o 1.',
    'Una pregunta puede ser 4 o 5 si revela conocimiento: "¿el lift se sostiene si controlo estacionalidad y efecto novedad?".',
    'Vocabulario sin uso correcto es 0. Una frase larga no sube. El tipo de entregable no sube.',
    'El 6 es excepcional: menos de 1 frase entre 1 000.',
    'o (Ocupación): 1 si la frase ES trabajo concreto de esa subárea (un entregable, un dato, una decisión o un cambio de ese oficio), a cualquier nivel; 0 si solo la menciona, pregunta qué es o la toca de pasada. o y e son independientes: e puede ser > 0 con o = 0.',
    'Construir software es "software" solo si la frase trata del código mismo. Si el qué es de otra área, o = 1 va en esa área.',
    'Pone varios criterios del área: qué comparar, contra qué medir, qué excluir y por qué. O corrige un error de fondo con razón propia',
    'Lo de 5, más un método o modelo propio contrastado con el estado del arte, y cómo se probaría que está mal',
    'Mencionar un tema, un cargo o una herramienta («tengo que ver lo de impuestos», «necesito una campaña») no puntúa, aunque la frase sea larga: e = 0 y o = 0.',
    'La escala es dura: ante la duda, el nivel menor.',
    'Solo menciona o pregunta, no puntúa (o = 0, e = 0): «',
  ]) expect(AREAS_PREFIX.replace(/\n\s*/g, ' ').toLowerCase().includes(text.toLowerCase().replace(/^o \(ocupación\): /, ''))).toBe(true)
  expect(AREAS_PREFIX).not.toMatch(/Anclas de «hace»|casi siempre van juntas|p = h|Ejemplos ancla \d/)
  expect(AREAS_PREFIX).toMatch(/\[id de subárea, o, e, evidencia\]/)
  expect(AREAS_PREFIX).toMatch(/No es de esta subárea: «/)
})

test('the r4 reference set: [o, e] per subarea, deep items over 220 characters, and the deviation rule', () => {
  expect(AREAS_GOLDEN.length >= 44 && AREAS_GOLDEN.length <= 70).toBe(true)
  // r4: at least five phrases that only mention a topic, with nothing expected.
  expect(AREAS_GOLDEN.filter(item => Object.keys(item.expected).length === 0).length >= 8).toBe(true)
  const ids = new Set(SUBAREAS.map(sub => sub.id))
  for (const item of AREAS_GOLDEN) {
    for (const [id, [o, e]] of Object.entries(item.expected)) {
      expect(ids.has(id)).toBe(true)
      expect((o === 0 || o === 1) && e >= 0 && e <= 6).toBe(true)
    }
    // What reaches the model is the anonymized phrase.
    expect(PERSONAL.test(phraseOf(item.text, 600) ?? '')).toBe(false)
  }
  // Items at 4, 5 and 6, some over 220 characters; and at least one o = 0 with e > 0.
  const all = AREAS_GOLDEN.flatMap(item => Object.values(item.expected))
  for (const e of [4, 5, 6]) expect(all.some(([, got]) => got === e)).toBe(true)
  expect(AREAS_GOLDEN.filter(item => item.text.length > 220).length >= 4).toBe(true)
  expect(all.some(([o, e]) => o === 0 && e > 0)).toBe(true)
  const perfect: Reading[][] = AREAS_GOLDEN.map(item => Object.entries(item.expected).map(([s, [o, e]]) => ({ s, o, e })))
  const ok = goldenDeviation(perfect)
  expect(ok.rate).toBe(0)
  expect(ok.deep.units >= 7).toBe(true)
  // e one step off everywhere still passes; o flipped is a deviation; nothing read fails.
  const near: Reading[][] = AREAS_GOLDEN.map(item => Object.entries(item.expected).map(([s, [o, e]]) => ({ s, o, e: (e >= 4 ? e - 1 : e + 1) as Depth })))
  expect(goldenDeviation(near).passed).toBe(true)
  const flipped: Reading[][] = AREAS_GOLDEN.map(item => Object.entries(item.expected).map(([s, [o, e]]) => ({ s, o: o === 1 ? 0 : 1, e })))
  expect(goldenDeviation(flipped).o.rate).toBe(1)
  const missed = goldenDeviation(AREAS_GOLDEN.map(() => []))
  expect(missed.passed).toBe(false)
  expect(missed.rate > GOLDEN_THRESHOLD).toBe(true)
})

const NOW = Date.UTC(2026, 10, 28, 18)
const DAY = 86_400_000
const h = (...n: number[]): Hist => [0, 1, 2, 3, 4, 5].map(i => n[i] ?? 0) as Hist

test('Expertise: the average of the best decile, at least 3 phrases, raw counts', () => {
  expect(expertiseOf(undefined)).toBe(0)
  expect(expertiseOf(h())).toBe(0)
  expect(expertiseOf(h(0, 0, 0, 0, 0, 1))).toBe(25) // one doctoral phrase alone: capped at Junior (0.8.0, was 33)
  expect(expertiseOf(h(0, 0, 0, 0, 2))).toBe(25) // two Referente: capped (0.8.0, was 45)
  expect(expertiseOf(h(0, 0, 0, 0, 3))).toBe(90) // three Referente
  expect(expertiseOf(h(0, 3))).toBe(25) // three «arma el taller de…»
  expect(expertiseOf(h(0, 490, 0, 10))).toBe(34) // 500 basic with 2 % false readings at 70
  // Volume does not climb: touching forever stays at the bottom.
  expect(expertiseOf(h(50_000))).toBe(10)
  let last = -1
  for (const n of [3, 10, 30, 100, 300]) {
    const score = expertiseOf(h(0, n, 0, 3))
    expect(score <= Math.max(last, 70)).toBe(true)
    last = score
  }
})

test('§4 edge case: 6 000 phrases with one deep reading sampled stay at 25 or less (counts are never weighted)', () => {
  const seen: Seen[] = Array.from({ length: 6_000 }, (_, i) => ({ at: NOW - (6_000 - i) * 3_600_000, text: `frase ${i}` }))
  const picked = deepPick(seen, NOW)
  expect(picked.length).toBe(DEEP_CAP)
  // The last 90 days come complete (up to 1 000), weight 1; the rest is an even sample with its weight.
  const from = dayKey(NOW - 89 * DAY)
  const recent = seen.filter(item => dayKey(item.at) >= from)
  expect(picked.filter(item => item.w === 1).length).toBe(Math.min(DEEP_RECENT, recent.length))
  expect(picked.some(item => item.w > 1)).toBe(true)
  let store = emptyAreas()
  for (let at = 0; at < picked.length; at += 30) {
    const batch = picked.slice(at, at + 30)
    const readings: Reading[][] = batch.map((_, i) => [{ s: 'estrategia', o: 1, e: at === 0 && i === 0 ? 5 : 2 }])
    store = addReadings(store, readings, batch.map(item => item.at), NOW, batch.map(item => item.w))
  }
  expect(store.x.estrategia?.reduce((a, b) => a + b, 0)).toBe(DEEP_CAP)
  expect(store.phrases).toBe(DEEP_CAP)
  expect(expertiseOf(store.x.estrategia) <= 25).toBe(true)
})

test('Ocupación: share of the last 90 days, 1/k per phrase, hygiene out, «–» under 30', () => {
  const day = (ms: number) => dayKey(ms)
  const store: Pick<AreasStore, 'occ'> = { occ: { [day(NOW)]: { software: 20, bi: 10 }, [day(NOW - 30 * DAY)]: { fpa: 10 }, [day(NOW - 120 * DAY)]: { cierre: 500 } } }
  const occ = occupationOf(store, NOW)
  expect(occ.ready).toBe(true)
  expect(occ.total).toBe(40)
  expect(occ.subs.software).toBe(50)
  expect(occ.subs.cierre).toBe(0) // older than 90 days: out even if it was not pruned
  expect(occ.areas.ingenieria).toBe(75)
  expect(occ.areas.finanzas).toBe(25)
  // Under 30 phrases: no Ocupación at all.
  const thin = occupationOf({ occ: { [day(NOW)]: { software: OCC_MIN - 1 } } }, NOW)
  expect(thin.ready).toBe(false)
  expect(Object.values(thin.subs).every(v => v === 0)).toBe(true)
  // addReadings: k = subareas with o = 1; the phrase with only e > 0 adds Expertise, not Ocupación.
  const readings: Reading[][] = [[{ s: 'software', o: 1, e: 2 }, { s: 'growth_exp', o: 1, e: 3 }], [{ s: 'legal', o: 0, e: 3, ev: 'riesgo de penalización' }], []]
  const next = addReadings(emptyAreas(), readings, [NOW, NOW, NOW], NOW)
  expect(next.occ[day(NOW)]).toEqual({ software: 0.5, growth_exp: 0.5 })
  expect(next.x.legal).toEqual(h(0, 0, 1))
  expect(next.evidence.legal).toEqual(['riesgo de penalización'])
  expect(next.phrases).toBe(3)
  // Days older than the window are dropped on write.
  const old = addReadings({ ...emptyAreas(), occ: { [day(NOW - 200 * DAY)]: { fpa: 3 } } }, [[{ s: 'fpa', o: 1, e: 1 }]], [NOW - 100 * DAY], NOW)
  expect(old.occ).toEqual({})
  expect(old.x.fpa).toEqual(h(1))
})

test('the cuts are one replaceable object (b4 bands, Doctoral at 95), globally or per subarea', () => {
  expect(AREA_BASELINE.id).toBe('b4')
  expect(cutsFor().bands).toEqual([[0, 10], [10, 40], [40, 62.5], [62.5, 85], [85, 100]])
  expect(levelOf(10)).toBe(1) // a recent graduate reads Junior, not «Sin evidencia»
  expect(levelOf(45)).toBe(2)
  expect(levelOf(70)).toBe(3)
  expect(levelOf(90)).toBe(4)
  const saved = { ...AREA_BASELINE, subareas: { ...AREA_BASELINE.subareas } }
  applyAreaBaseline({ subareas: { fpa: { bands: [[0, 50], [50, 60], [60, 70], [70, 80], [80, 100]] } } })
  expect(levelOf(45, 'fpa')).toBe(0)
  expect(levelOf(45, 'software')).toBe(2)
  applyAreaBaseline({ id: 'b9' })
  expect(areasPayload({ ...emptyAreas(), deep: true }, NOW).v).toBe('r4.b9')
  applyAreaBaseline(saved)
  expect(levelOf(45, 'fpa')).toBe(2)
})

test('the area: Expertise of its best subarea without blending, Ocupación the sum; profile by Ocupación', () => {
  const store = { x: { software: h(0, 0, 0, 30), cloud_devops: h(0, 0, 0, 30) }, occ: { [dayKey(NOW)]: { software: 20, cloud_devops: 20 } } }
  const scores = areaScores(store, NOW)
  expect(scores.areas.ingenieria).toEqual([100, 70]) // two Senior subareas stay Senior (r2 said Referente)
  expect(perfilOf(scores)).toEqual({ perfil: 'especialista', fuertes: ['ingenieria'] })
  const occ = (subs: Record<string, number>) => areaScores({ x: {}, occ: { [dayKey(NOW)]: subs } }, NOW)
  expect(perfilOf(occ({ software: 25, fpa: 25, cierre: 25, bizops: 25 })).perfil).toBe('generalista')
  expect(perfilOf(occ({ software: 10 })).perfil).toBe('en formación') // under 30 phrases
  expect(perfilOf(areaScores({ x: {}, occ: {} }, NOW)).perfil).toBe('en formación')
  // Lots of Expertise without Ocupación still reads «en formación»: the profile is the day to day.
  expect(perfilOf(areaScores({ x: { estrategia: h(0, 0, 0, 0, 10) }, occ: {} }, NOW)).perfil).toBe('en formación')
})

test('phrases reach the model short and anonymized', () => {
  const p = phraseOf('Hola, revisa el contrato que me mandó marta.ruiz@empresa.com en C:\\Users\\ana\\Docs\\contrato.pdf y llama al 55 1234 5678; habla con Juan Pérez sobre https://x.com/a?b=1 y el folio 123456') ?? ''
  expect(p).not.toMatch(/marta|empresa\.com|Users|5678|Juan|Pérez|x\.com|123456/)
  expect(p).toMatch(/\[correo\]/)
  expect(p.length <= PHRASE_MAX).toBe(true)
  expect(phraseOf('<command-name>/masters</command-name>')).toBeNull()
  expect(phraseOf('ok')).toBeNull()
  expect((phraseOf('x '.repeat(400) + 'arma el flujo de caja de trece semanas') ?? '').length <= PHRASE_MAX).toBe(true)
  expect(uniquePhrases([{ at: 2, text: 'b b b' }, { at: 1, text: 'A a a' }, { at: 3, text: 'a A a' }])).toEqual([{ at: 1, text: 'A a a' }, { at: 2, text: 'b b b' }])
  // PHRASE_MAX is 600 since 0.6.2 (golden r3: 4,7 % at 600 vs 8,5–9,9 % at 220); a run can ask for another length.
  const long = 'Diseña el pronóstico de cobranza por cohorte de facturación '.repeat(12)
  expect((phraseOf(long) ?? '').length).toBe(PHRASE_MAX)
  expect((phraseOf(long, 600) ?? '').length).toBe(600)
})

test('the model answer is parsed strictly: o is 0 or 1, e is 0 to 6', () => {
  const got = parseReadings({ r: [{ i: 1, x: [['software', 1, 2, 'corrige error'], ['inventado', 1, 3, 'x'], ['bi', 0, 0, 'nada'], ['fpa', 0, '3', 'flujo'], ['cierre', 2, 9, 'r2 habit'], ['software', 1, 5, 'repetida']] }, { i: 7, x: [['software', 1, 3]] }] }, 2)
  expect(got[0]?.map(r => r.s)).toEqual(['software', 'fpa', 'cierre'])
  expect(got[0]?.[1]).toEqual({ s: 'fpa', o: 0, e: 3, ev: 'flujo' })
  expect(got[0]?.[2]).toEqual({ s: 'cierre', o: 1, e: 0, ev: 'r2 habit' })
  expect(got[1]).toEqual([])
  const store = addReadings(emptyAreas(), got, [NOW, NOW], NOW)
  expect(store.x.software).toEqual(h(0, 1))
  expect(store.x.fpa).toEqual(h(0, 0, 1))
  // Evidence only from e ≥ 3.
  expect(store.evidence.software).toBeUndefined()
  expect(store.evidence.fpa).toEqual(['flujo'])
  expect(store.occ[dayKey(NOW)]).toEqual({ software: 0.5, cierre: 0.5 })
  const { picked, weight } = sampleEven(Array.from({ length: 3_000 }, (_, i) => i), 1_500)
  expect(picked.length).toBe(1_500)
  expect(weight).toBe(2)
  // An r2 queue (bare strings) survives the upgrade with a time.
  expect(pendingOf(['frase vieja', { t: 'nueva', at: 5 }, 3, ''], 9)).toEqual([{ t: 'frase vieja', at: 9 }, { t: 'nueva', at: 5 }])
})

test('a cut answer keeps its complete rows', () => {
  const cut = '{"r":[{"i":1,"x":[["software",2,2,"corrige error"]]},{"i":2,"x":[]},{"i":3,"x":[["fpa",3,3,"flujo de caja"],["bi",2'
  const got = parseAnswer(cut, 3)
  expect(got?.[0]?.[0]?.s).toBe('software')
  expect(got?.[1]).toEqual([])
  expect(got?.[2]).toEqual([])
  expect(parseAnswer('sin json', 2)).toBeUndefined()
})

test('only scores leave the machine: [Ocupación, Expertise], v r4.b4', () => {
  const store: AreasStore = { ...emptyAreas(), deep: true, x: { software: h(0, 4, 2) }, occ: { [dayKey(NOW)]: { software: 40 } }, evidence: { software: ['texto local'] }, pending: [{ t: 'frase local', at: NOW }], phrases: 12 }
  const sent = areasPayload(store, NOW)
  const text = JSON.stringify(sent)
  expect(text).not.toMatch(/texto local|frase local/)
  expect(Object.keys(sent).sort()).toEqual(['a', 'frases', 'fuertes', 'listo', 'perfil', 's', 'v'])
  expect(sent.v).toBe('r4.b4')
  expect(sent.a.ingenieria).toEqual([100, 38])
  expect(sent.s).toEqual({ software: [100, 38] })
  expect(sent.frases).toBe(12)
})

const synthetic = (): Team => {
  const person = (nombre: string, subs: Record<string, [number, number]>) => {
    const store: AreasStore = { ...emptyAreas(), deep: true, x: Object.fromEntries(Object.entries(subs).map(([id, [o, e]]) => [id, h(0, o, Math.round(e / 2))])), occ: { [dayKey(Date.now())]: Object.fromEntries(Object.entries(subs).map(([id, [o]]) => [id, o])) } }
    return { nombre, puntaje: 50, nivel: 'Competente', categorias: { herramienta: 50, estructura: 50, sistema: 50, valor: 50 }, potencial: null, dias: 5, yo: false, areas: areasPayload(store) }
  }
  return {
    empresa: 'Empresa Demo', ranking: 'Ranking Empresa Demo', admin: true, corte: '', metricas: {}, categorias: { herramienta: { media: null, master: null }, estructura: { media: null, master: null }, sistema: { media: null, master: null }, valor: { media: null, master: null } },
    personas: [person('Persona A', { software: [30, 20], datos_ia: [12, 18] }), person('Persona B', { fpa: [25, 30], estrategia: [10, 8] }), person('Persona C', { cierre: [20, 10], prospeccion: [8, 4], cx: [6, 9], bizops: [14, 12] })],
  }
}

test('the bars draw every area, open into subareas and respect reduced motion', () => {
  const html = areasSection(synthetic().personas[0]?.areas ?? null, { software: ['corrige error y agrega prueba'] })
  expect((html.match(/class="ar-row"/g) ?? []).length).toBe(8)
  expect((html.match(/class="ar-sub[ "]/g) ?? []).length).toBe(44)
  expect(html).toMatch(/Especialista/)
  expect(html).toMatch(/corrige error y agrega prueba/)
  expect(areasSection(null)).toMatch(/Calculando/)
  expect(areasAssets().css).toMatch(/prefers-reduced-motion:reduce/)
  expect(areasAssets().head).toMatch(/X100_AREAS/)
  expect((html.match(/<details class="ar-row" open/g) ?? []).length).toBe(8)
  expect(html).toMatch(/Expandir todo/)
  expect(html).toMatch(/Colapsar todo/)
  const team = synthetic()
  expect(areasTeamSection({ ...team, admin: false })).toBe('')
  const consolidated = areasTeamSection(team)
  expect(consolidated).toMatch(/Las áreas de negocio del equipo/)
  expect(consolidated).toMatch(/Master: Persona A/)
})

test('the filter for the portal registry of hilo A: área › subárea options and values only for ready people', () => {
  const options = areasPortalFilter.options()
  expect(options.length).toBe(8)
  expect(options.reduce((n, o) => n + (o.children?.length ?? 0), 0)).toBe(44)
  const person = synthetic().personas[0] ?? { areas: null }
  const values = areasPortalFilter.values(person)
  expect((values.ingenieria ?? 0) > 0).toBe(true)
  expect((values['ingenieria/software'] ?? 0) > 0).toBe(true)
  expect(areasPortalFilter.values({ areas: { ...(person.areas as NonNullable<typeof person.areas>), listo: false } })).toEqual({})
})

test('the portal carries the person bars, the team bars for admins and the plug-in filter', () => {
  const profile = buildProfile('', {}, {}, {}, [], '', Date.now(), {})
  const team = synthetic()
  const files = portalFiles(profile, team, null, 'portal', 1, { view: team.personas[1]?.areas ?? null, evidence: {} })
  const page = files[0]?.content ?? ''
  const all = files.map(file => file.content).join(' ')
  expect(page).toMatch(/id="areas"/)
  expect(page).toMatch(/id="areas-team"/)
  expect(all).toMatch(/Áreas de negocio/)
})

test('every 50 prompts the queue is classified, only after the deep calculation', async ($, on) => {
  const mem = new Map<string, unknown>([['areas', { ...emptyAreas(), deep: true }], ['barrido', 'v3'], ['areasFallo', Date.now()]])
  let calls = 0
  on('store.get', (_$, e) => ({ value: mem.get(e.key) }))
  on('store.set', (_$, e) => {
    mem.set(e.key, e.value)
    return { value: undefined }
  })
  on('fs.read', () => ({ deny: 'no file' }))
  on('http.fetch', () => ({ deny: 'offline' }))
  on('prompt.submit', (_$, e) => ({ text: e.text }) as never)
  on('model.complete', (_$, e) => {
    const usage = { input_tokens: 10, output_tokens: 10, cache_read_input_tokens: 0, cache_creation_input_tokens: 0 }
    if (!e.prompt.includes('## Frases a clasificar')) return { value: { isAnswered: true, text: '{}', usage } } as never
    calls += 1
    const count = (e.prompt.match(/^\d+\. /gm) ?? []).length
    const r = Array.from({ length: count }, (_, i) => ({ i: i + 1, x: [['software', 1, 2, 'código']] }))
    return { value: { isAnswered: true, text: JSON.stringify({ r }), usage } } as never
  })
  const submit = (text: string) => $.prompt.submit({ text, wait: false, origin: { kind: 'composer' } } as never)
  const settle = async (until: () => boolean) => {
    for (let i = 0; i < 20_000 && !until(); i++) await Promise.resolve()
  }
  for (let i = 0; i < AREAS_EVERY - 1; i++) await submit(`corrige el error ${'abcdefghij'[i % 10]} del formulario de registro número ${i}`)
  await settle(() => ((mem.get('areas') as AreasStore).pending ?? []).length >= AREAS_EVERY - 1)
  expect(calls).toBe(0)
  expect((mem.get('areas') as AreasStore).pending.length).toBe(AREAS_EVERY - 1)
  expect((mem.get('areas') as AreasStore).pending.every(item => typeof item.t === 'string' && item.at > 0)).toBe(true)
  await submit('corrige el último error del formulario de registro')
  await settle(() => calls >= 2 && ((mem.get('areas') as AreasStore).x.software?.[1] ?? 0) >= AREAS_EVERY)
  expect(calls).toBe(2)
  const store = mem.get('areas') as AreasStore
  expect(store.pending.length).toBe(0)
  expect(store.x.software?.[1]).toBe(AREAS_EVERY)
  const sent = areasPayload(store)
  expect(sent.a.ingenieria).toEqual([100, 25]) // 50 standard requests: all of the work, Junior in Expertise
  expect(levelOf(sent.a.ingenieria?.[1] ?? 0)).toBe(1)
})

// 0.9.2 (CR9): the Haiku call of the areas counts in the same «consumo» as every other call of the mod, cache reads and writes
// included. Characterization: it already did through `addSpend`; now it goes through the same `ask`.
test('0.9.2: the areas classification counts calls, tokens and cache in consumo', async ($, on) => {
  const mem = new Map<string, unknown>([['areas', { ...emptyAreas(), deep: true }], ['barrido', 'v3'], ['areasFallo', Date.now()], ['consumo', { [dayKey(Date.now())]: { entrada: 5, salida: 5, cache_leida: 1, cache_escrita: 1, llamadas: 1 } }]])
  on('store.get', (_$, e) => ({ value: mem.get(e.key) }))
  on('store.set', (_$, e) => {
    mem.set(e.key, e.value)
    return { value: undefined }
  })
  on('fs.read', () => ({ deny: 'no file' }))
  on('http.fetch', () => ({ deny: 'offline' }))
  on('prompt.submit', (_$, e) => ({ text: e.text }) as never)
  on('model.complete', (_$, e) => {
    // The windows of 10 prompts also go to Haiku (and count): only the areas calls carry tokens here.
    if (!e.prompt.includes('## Frases a clasificar')) return { value: { isAnswered: true, text: '{}', usage: { input_tokens: 0, output_tokens: 0, cache_read_input_tokens: 0, cache_creation_input_tokens: 0 } } } as never
    const usage = { input_tokens: 10, output_tokens: 20, cache_read_input_tokens: 700, cache_creation_input_tokens: 300 }
    const count = (e.prompt.match(/^\d+\. /gm) ?? []).length
    const r = Array.from({ length: count }, (_, i) => ({ i: i + 1, x: [['software', 1, 2, 'código']] }))
    return { value: { isAnswered: true, text: JSON.stringify({ r }), usage } } as never
  })
  const settle = async (until: () => boolean) => {
    for (let i = 0; i < 20_000 && !until(); i++) await Promise.resolve()
  }
  for (let i = 0; i < AREAS_EVERY; i++) await $.prompt.submit({ text: `corrige el error ${'abcdefghij'[i % 10]} del formulario de registro número ${i}`, wait: false, origin: { kind: 'composer' } } as never)
  await settle(() => ((mem.get('consumo') as Record<string, { cache_leida: number }>)[dayKey(Date.now())]?.cache_leida ?? 0) >= 1 + 2 * 700)
  await new Promise(resolve => setTimeout(resolve, 50))
  const bucket = (mem.get('consumo') as Record<string, Record<string, number>>)[dayKey(Date.now())] ?? {}
  expect(bucket.llamadas).toBeGreaterThanOrEqual(3) // the one that was there, the two batches of 25 and the five windows
  expect(bucket.cache_leida).toBe(1 + 2 * 700)
  expect(bucket.cache_escrita).toBe(1 + 2 * 300)
  expect(bucket.entrada).toBe(5 + 2 * 10)
  expect(bucket.salida).toBe(5 + 2 * 20)
})

test('0.6.3: the bar is one solid fill up to Ocupación plus the Expertise marker, with no translucent second bar', () => {
  const css = areasAssets().css
  expect(css).not.toMatch(/\.ar-bar i\.p\b/)
  const html = areasSection(synthetic().personas[0]?.areas ?? null)
  expect(html).not.toMatch(/<span class="ar-bar"[^>]*><i class="p"/)
  expect(html).toMatch(/<span class="ar-bar"[^>]*><i class="h"/)
  expect(AREAS_JS).not.toContain('<i class="p"')
})

test('0.6.1: both bars draw without waiting for an observer, and «Expertise» (0.6.2, before «piensa como esta área») has a ◆ marker, a value and a legend', () => {
  const css = areasAssets().css
  expect(css).not.toMatch(/animation-play-state:paused/)
  expect(css).toMatch(/\.ar-bar i\.t::before/)
  const html = areasSection(synthetic().personas[0]?.areas ?? null)
  const mains = Array.from(html.matchAll(/<summary[\s\S]*?<i class="h" style="width:(\d+(?:\.\d+)?)%"/g)).map(m => Number(m[1]))
  expect(mains.length).toBe(8)
  expect(mains.some(width => width > 0)).toBe(true)
  expect(html).toMatch(/<i class="t" style="left:\d/)
  expect(html).toMatch(/<em data-tip="Expertise"><i class="dm"><\/i>\d+<\/em>/)
  expect(html).toMatch(/<b data-tip="Ocupación">\d+<\/b>/)
  expect(html).toMatch(/class="ar-lg"><span class="lg-h"><i class="h"><\/i>Ocupación<\/span><span class="lg-p">[\s\S]*◆<\/b> Expertise[\s\S]*class="info"/)
  expect(html).toMatch(/aria-label="Ocupación \d+, Expertise \d+"/)
  expect(html).toMatch(/data-tip="Ocupación: [^"]+ \(\d+\)\nExpertise: [^"]+ \(\d+\)/)
  const team = areasTeamSection(synthetic())
  expect(team).toMatch(/<i class="h" style="width:[1-9]/)
  expect(team).toMatch(/class="dm"/)
})

// 0.6.2: the team's rows show the whole population. areasDist is the one renderer: the page script copies its source.
type Ready = { nombre: string; areas: { listo: boolean; a: Record<string, [number, number]>; s: Record<string, [number, number]> } }
const readyOf = (size: number) => (syntheticTeam(size, true).personas as unknown as Ready[]).filter(p => p.areas?.listo === true)
const rowOf = (people: Ready[], get: (p: Ready) => [number, number] | undefined, big: boolean) =>
  areasDist(people.map((p, k) => { const v = get(p) ?? [0, 0]; return { h: v[0], p: v[1], name: p.nombre, k } }), '#7E9ED6', big, 'Ocupación', 'Expertise')
const fills = (svg: string) => Array.from(svg.matchAll(/fill-opacity="([\d.]+)"/g)).map(m => Number(m[1]))

test('0.6.2: every team row draws one Ocupación bar and one Expertise mark per person, plus the means', () => {
  for (const size of [18, 300]) {
    const people = readyOf(size)
    expect(people.length).toBeGreaterThan(size / 2)
    const t0 = Date.now()
    const rows = [...AREAS.map(area => rowOf(people, p => p.areas.a[area.id], true)), ...SUBAREAS.map(sub => rowOf(people, p => p.areas.s[sub.id], false))]
    expect(Date.now() - t0).toBeLessThan(1500)
    AREAS.forEach((area, i) => {
      const svg = rows[i] ?? ''
      // One mark per person with Expertise above 0, at its value; the hover names the person.
      const expected = people.filter(p => Math.round(p.areas.a[area.id]?.[1] ?? 0) > 0).length
      expect([area.id, (svg.match(/class="ar-pk"/g) ?? []).length]).toEqual([area.id, expected])
      // Ocupación: as many steps as distinct values; the first step (everyone) is the most intense.
      const distinct = new Set(people.map(p => Math.round(p.areas.a[area.id]?.[0] ?? 0)).filter(v => v > 0)).size
      expect(fills(svg).length).toBe(distinct)
      const f = fills(svg)
      for (let j = 1; j < f.length; j++) expect((f[j] ?? 0) <= (f[j - 1] ?? 0)).toBe(true)
      expect(svg.match(/class="ar-mean"/g)?.length).toBe(1)
    })
    expect(rows.join('')).toMatch(/class="ar-pk" data-pk="\d+" data-tip="[^"]+\nExpertise \d+ · Ocupación \d+"/)
  }
})

test('0.6.2: the alpha is proportional with 3 and with 300 people, one person still draws, and nobody draws an empty row', () => {
  const people = readyOf(18)
  const top = (n: number) => fills(rowOf(people.slice(0, n).map(p => ({ ...p, areas: { ...p.areas, a: { x: [80, 60] } } })), p => p.areas.a.x, true))[0] ?? 0
  expect(top(1)).toBe(0.6)
  expect(top(3)).toBeGreaterThan(0.85)
  const many = Array.from({ length: 300 }, (_, k) => ({ h: k % 100, p: 50, name: `P${k}`, k }))
  const f = fills(areasDist(many, '#7E9ED6', true, 'Ocupación', 'Expertise'))
  // Proportional: everyone stacked reads ~0.92, the last 3 of 300 read ~0.03.
  expect((f[0] ?? 0) > 0.9 && (f.at(-1) ?? 1) < 0.05).toBe(true)
  const empty = areasDist([], '#7E9ED6', true, 'Ocupación', 'Expertise')
  expect(empty.includes('ar-pk') || empty.includes('ar-mean')).toBe(false)
})

test('0.6.2: the page script carries areasDist as is, with the team legend and the click target', () => {
  expect(AREAS_JS.includes(`const areasDist = ${areasDist.toString()}`)).toBe(true)
  expect(AREAS_JS).not.toMatch(/__name|__defProp/)
  expect(AREAS_JS).toMatch(/const team = \(all, keyOf\) =>/)
  expect(areasMeta().legendTeam.includes('Más intenso = más personas llegan hasta ahí')).toBe(true)
  const team = syntheticTeam(18, true)
  const page = portalFiles(syntheticProfile(team), team, null)[0]?.content ?? ''
  expect(page.includes('window.X100_AREAS.team(people.filter(inScope), p => people.indexOf(p))')).toBe(true)
  expect(page).toMatch(/closest\('\[data-pk\]'\)/)
  expect(areasTeamSection(team)).toMatch(/Más intenso = más personas llegan hasta ahí/)
})
