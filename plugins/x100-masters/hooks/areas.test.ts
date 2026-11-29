import { expect, test } from 'claude-code/testing'
import { AREAS, AREAS_EVERY, AREA_BASELINE, SUBAREAS, addReadings, applyAreaBaseline, areaScores, areasPayload, emptyAreas, levelOf, parseAnswer, parseReadings, perfilOf, phraseOf, sampleEven, scoreOf, uniquePhrases } from './areas'
import type { AreasStore, Reading, Tally } from './areas'
import { AREAS_PREFIX, AREAS_RUBRIC, SUB_INDEX, areasPrompt } from './areas-rubric'
import { AREAS_GOLDEN, GOLDEN_THRESHOLD, goldenDeviation } from './areas-golden'
import { AREAS_JS, areasAssets, areasDist, areasMeta, areasPortalFilter, areasSection, areasTeamSection } from './areas-view'
import { syntheticProfile, syntheticTeam } from './portal.fixture'
import { portalFiles } from './visuals'
import { buildProfile } from './score'
import type { Team } from '../types'

const PERSONAL = /@|https?:|\b\d{4,}\b|[\\/]\w+[\\/]/

test('the taxonomy is the checklist: 8 areas and 41 subareas, the same in the rubric', () => {
  expect(AREAS.length).toBe(8)
  expect(SUBAREAS.length).toBe(41)
  expect(new Set(SUBAREAS.map(sub => sub.id)).size).toBe(41)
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

test('the reference set is ~40 synthetic phrases on known subareas, and the deviation rule is the D4 one', () => {
  expect(AREAS_GOLDEN.length >= 36 && AREAS_GOLDEN.length <= 44).toBe(true)
  expect(AREAS_GOLDEN.some(item => Object.values(item.expected).some(([h]) => h === 4))).toBe(true)
  const ids = new Set(SUBAREAS.map(sub => sub.id))
  for (const item of AREAS_GOLDEN) {
    for (const id of Object.keys(item.expected)) expect(ids.has(id)).toBe(true)
    expect(PERSONAL.test(item.text)).toBe(false)
  }
  const perfect: Reading[][] = AREAS_GOLDEN.map(item => Object.entries(item.expected).map(([s, [h, p]]) => ({ s, h, p })))
  expect(goldenDeviation(perfect).rate).toBe(0)
  // One anchor off everywhere still passes; two anchors off fails.
  const near: Reading[][] = AREAS_GOLDEN.map(item => Object.entries(item.expected).map(([s, [h, p]]) => ({ s, h: (h >= 3 ? h - 1 : h + 1) as 0 | 1 | 2 | 3 | 4, p })))
  expect(goldenDeviation(near).passed).toBe(true)
  const empty: Reading[][] = AREAS_GOLDEN.map(() => [])
  const missed = goldenDeviation(empty)
  expect(missed.passed).toBe(false)
  expect(missed.rate > GOLDEN_THRESHOLD).toBe(true)
})

test('scores sit in the seniority bands: few phrases do not inflate, many do not explode', () => {
  const t = (one: number, two: number, three: number, four = 0): Tally => [one, two, three, four]
  expect(scoreOf(t(0, 0, 1))).toBe(0) // one phrase is not a pattern
  expect(levelOf(scoreOf(t(5, 0, 0)))).toBe(1) // Junior
  expect(levelOf(scoreOf(t(0, 20, 0)))).toBe(2) // Semi-senior
  expect(levelOf(scoreOf(t(0, 0, 3)))).toBe(3) // Senior
  expect(levelOf(scoreOf(t(0, 0, 0, 3)))).toBe(4) // Referente
  expect(scoreOf(t(5_000, 0, 0))).toBe(35) // touching forever stays at the top of Junior
  expect(scoreOf(t(0, 0, 0, 1_000))).toBe(100)
  // A typical person of each level lands near its anchor (Junior 25, Semi-senior 45, Senior 70, Referente 90).
  const near = (score: number, anchor: number) => Math.abs(score - anchor) <= 8
  expect(near(scoreOf(t(30, 0, 0)), 25)).toBe(true)
  expect(near(scoreOf(t(10, 20, 0)), 45)).toBe(true)
  expect(near(scoreOf(t(10, 20, 6)), 70)).toBe(true)
  expect(near(scoreOf(t(10, 20, 10, 6)), 90)).toBe(true)
  let last = -1
  for (const n of [2, 4, 8, 16, 32, 64]) {
    const s = scoreOf(t(0, n, 0))
    expect(s >= last).toBe(true)
    last = s
  }
})

test('the cuts are one replaceable object, globally or per subarea', () => {
  const saved = { ...AREA_BASELINE, subareas: { ...AREA_BASELINE.subareas } }
  const tally: Tally = [0, 20, 0, 0]
  const before = scoreOf(tally, 'fpa')
  applyAreaBaseline({ subareas: { fpa: { repeat: [2, 50, 3, 3] } } })
  expect(levelOf(scoreOf(tally, 'fpa'))).toBe(1)
  expect(scoreOf(tally, 'software')).toBe(before)
  applyAreaBaseline({ id: 'b9', saturation: 60 })
  expect(scoreOf(tally, 'software') > before).toBe(true)
  expect(areasPayload({ ...emptyAreas(), deep: true }).v).toBe('r2.b9')
  applyAreaBaseline(saved)
  expect(scoreOf(tally, 'fpa')).toBe(before)
})

test('specialist when strong in one or two areas, generalist from three', () => {
  const sub = (h: number) => ({ h: [0, h, 0, 0] as Tally, p: [0, 0, 0, 0] as Tally })
  const spec = perfilOf(areaScores({ software: sub(60), cloud_devops: sub(20) }))
  expect(spec.perfil).toBe('especialista')
  expect(spec.fuertes).toEqual(['ingenieria'])
  const gen = perfilOf(areaScores({ software: sub(60), fpa: sub(60), cierre: sub(60), bizops: sub(60) }))
  expect(gen.perfil).toBe('generalista')
  expect(perfilOf(areaScores({})).perfil).toBe('en formación')
})

test('phrases reach the model short and anonymized', () => {
  const p = phraseOf('Hola, revisa el contrato que me mandó marta.ruiz@empresa.com en C:\\Users\\ana\\Docs\\contrato.pdf y llama al 55 1234 5678; habla con Juan Pérez sobre https://x.com/a?b=1 y el folio 123456') ?? ''
  expect(p).not.toMatch(/marta|empresa\.com|Users|5678|Juan|Pérez|x\.com|123456/)
  expect(p).toMatch(/\[correo\]/)
  expect(p.length <= 220).toBe(true)
  expect(phraseOf('<command-name>/masters</command-name>')).toBeNull()
  expect(phraseOf('ok')).toBeNull()
  expect((phraseOf('x '.repeat(400) + 'arma el flujo de caja de trece semanas') ?? '').length <= 220).toBe(true)
  expect(uniquePhrases([{ at: 2, text: 'b b b' }, { at: 1, text: 'A a a' }, { at: 3, text: 'a A a' }])).toEqual(['A a a', 'b b b'])
})

test('the model answer is parsed strictly and the code keeps the tallies', () => {
  const got = parseReadings({ r: [{ i: 1, x: [['software', 2, 1, 'corrige error'], ['inventado', 3, 3, 'x'], ['bi', 0, 0, 'nada'], ['fpa', 9, '2', 'flujo'], ['cierre', 4, 4, 'enseña a cerrar']] }, { i: 7, x: [['software', 3, 3]] }] }, 2)
  expect(got[0]?.map(r => r.s)).toEqual(['software', 'fpa', 'cierre'])
  expect(got[0]?.[2]?.h).toBe(4)
  expect(got[0]?.[1]).toEqual({ s: 'fpa', h: 0, p: 2, e: 'flujo' })
  expect(got[1]).toEqual([])
  const store = addReadings(emptyAreas(), got, 2, 0)
  expect(store.tallies.software).toEqual({ h: [0, 2, 0, 0], p: [2, 0, 0, 0] })
  expect(store.evidence.software).toEqual(['corrige error'])
  expect(store.tallies.cierre).toEqual({ h: [0, 0, 0, 2], p: [0, 0, 0, 2] })
  expect(store.phrases).toBe(4)
  const { picked, weight } = sampleEven(Array.from({ length: 3_000 }, (_, i) => i), 1_500)
  expect(picked.length).toBe(1_500)
  expect(weight).toBe(2)
})

test('a cut answer keeps its complete rows', () => {
  const cut = '{"r":[{"i":1,"x":[["software",2,2,"corrige error"]]},{"i":2,"x":[]},{"i":3,"x":[["fpa",3,3,"flujo de caja"],["bi",2'
  const got = parseAnswer(cut, 3)
  expect(got?.[0]?.[0]?.s).toBe('software')
  expect(got?.[1]).toEqual([])
  expect(got?.[2]).toEqual([])
  expect(parseAnswer('sin json', 2)).toBeUndefined()
})

test('only scores leave the machine', () => {
  const store: AreasStore = { ...emptyAreas(), deep: true, tallies: { software: { h: [0, 4, 2, 0], p: [1, 3, 0, 0] } }, evidence: { software: ['texto local'] }, pending: ['frase local'], phrases: 12 }
  const sent = areasPayload(store)
  const text = JSON.stringify(sent)
  expect(text).not.toMatch(/texto local|frase local/)
  expect(Object.keys(sent).sort()).toEqual(['a', 'frases', 'fuertes', 'listo', 'perfil', 's', 'v'])
  expect(sent.v).toBe(`r2.${AREA_BASELINE.id}`)
  expect((sent.a.ingenieria?.[0] ?? 0) > 0).toBe(true)
  expect(Object.keys(sent.s)).toEqual(['software'])
})

const synthetic = (): Team => {
  const person = (nombre: string, subs: Record<string, [number, number]>) => {
    const store: AreasStore = { ...emptyAreas(), deep: true, tallies: Object.fromEntries(Object.entries(subs).map(([id, [h, p]]) => [id, { h: [0, h, h / 4, 0], p: [0, p, 0, 0] }])) }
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
  expect((html.match(/class="ar-sub[ "]/g) ?? []).length).toBe(41)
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
  expect(options.reduce((n, o) => n + (o.children?.length ?? 0), 0)).toBe(41)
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
    const r = Array.from({ length: count }, (_, i) => ({ i: i + 1, x: [['software', 2, 2, 'código']] }))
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
  await submit('corrige el último error del formulario de registro')
  await settle(() => calls >= 2 && ((mem.get('areas') as AreasStore).tallies.software?.h[1] ?? 0) >= AREAS_EVERY)
  expect(calls).toBe(2)
  const store = mem.get('areas') as AreasStore
  expect(store.pending.length).toBe(0)
  expect(store.tallies.software?.h[1]).toBe(AREAS_EVERY)
  expect(levelOf(areasPayload(store).a.ingenieria?.[0] ?? 0)).toBe(2) // 50 phrases that execute: Semi-senior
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
