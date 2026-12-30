import { expect, test } from 'claude-code/testing'
import { PORTAL_FILTERS, STRONG_FILTER, categoryRings, dimensionRings, portalFiles, registerPortalFilter, utf8Bytes } from './visuals'
import { ALL_METRICS, CATEGORIES, CATEGORY_ABOUT } from './rubric'
import { GUIDE, MEASURE_THEM } from './guide'
import { areasAbout, areasLegendTip, areasLegendTipThem } from './areas-view'
import { ARCHETYPES } from './talent'
import { syntheticProfile, syntheticTalent, syntheticTeam } from './portal.fixture'
import { conIdioma, registrados } from './i18n'
import { idiomaDeTexto, idiomasConDeteccion, idiomasDeTextos } from './i18n/texto'
import { VERSION } from './version'

// The host refuses writes over 4 194 304 bytes; the portal keeps every file well under it.
const LIMIT = 3.5 * 1024 * 1024
const people = (files: { content: string }[]) => files.reduce((t, file) => t + (file.content.match(/"nombre":/g) ?? []).length, 0)

test('with 300 people no portal file passes 3.5 MB, for admins and for members', () => {
  for (const admin of [true, false]) {
    const team = syntheticTeam(300, admin)
    const files = portalFiles(syntheticProfile(team), team, syntheticTalent())
    for (const file of files) expect(utf8Bytes(file.content)).toBeLessThan(LIMIT)
    expect(people(files.slice(1))).toBe(300)
  }
})

test('a very large team splits into several data files, all under the limit and all loaded by the page', () => {
  const team = syntheticTeam(3000, true)
  const files = portalFiles(syntheticProfile(team), team, null, 'tu-claude-score', 7)
  expect(files.length).toBeGreaterThan(2)
  for (const file of files) expect(utf8Bytes(file.content)).toBeLessThan(LIMIT)
  const page = files[0]?.content ?? ''
  const data = files.filter(file => file.name.endsWith('.js'))
  expect(data.length).toBeGreaterThan(1)
  for (const file of data) expect(page.includes(`src="${file.name}?v=7"`)).toBe(true)
  expect(people(data)).toBe(3000)
})

test('a personal install has no tabs and no ranking', () => {
  const files = portalFiles(syntheticProfile(null), null, syntheticTalent())
  // One page per registered language: the main one and its siblings (`tu-ai-score.en.html`); no data files.
  expect(files.filter(file => !/\.[a-z]{2}\.html$/.test(file.name)).length).toBe(1)
  const page = files[0]?.content ?? ''
  expect(page.includes('class="tabs"')).toBe(false)
  expect(page.includes('id="pane-rank"')).toBe(false)
  expect(page.includes('Tu ADN de talento')).toBe(true)
})

test('the charts carry their new titles and the talent box its superpower and kryptonite', () => {
  const team = syntheticTeam(17, true)
  const page = portalFiles(syntheticProfile(team), team, syntheticTalent())[0]?.content ?? ''
  for (const title of ['CUÁNTO Y CÓMO USAS CLAUDE', 'CÓMO ESTRUCTURAS Y ELABORAS', 'SISTEMATIZACIÓN, AUTOMATIZACIÓN Y RECURSIVIDAD', '¿SABES ENCONTRAR VALOR DE NEGOCIO?']) expect(page.includes(title)).toBe(true)
  expect(page.includes('SPIDERWEB CHART ·')).toBe(false)
  expect(page.includes('Tu superpoder')).toBe(true)
  expect(page.includes('Tu kriptonita')).toBe(true)
  expect(page.includes('Radiografía de talento <i')).toBe(false)
})

test('a registered filter reaches the page and each person with its hierarchy', () => {
  registerPortalFilter({
    id: 'prueba',
    label: 'Área de prueba',
    all: 'Todas las áreas',
    measure: true,
    options: () => [{ id: 'a', label: 'Área A', children: [{ id: 'a1', label: 'Subárea A1' }] }],
    values: (person): Record<string, number> => (person.yo ? { a1: 80 } : {}),
  })
  try {
    const team = syntheticTeam(17, true)
    const files = portalFiles(syntheticProfile(team), team, null)
    expect(files[0]?.content.includes('"label":"Subárea A1"')).toBe(true)
    expect(files[1]?.content.includes('"prueba":{"a1":80}')).toBe(true)
  } finally {
    PORTAL_FILTERS.splice(PORTAL_FILTERS.findIndex(filter => filter.id === 'prueba'), 1)
  }
})

test('bytes are counted in UTF-8', () => {
  expect(utf8Bytes('a')).toBe(1)
  expect(utf8Bytes('ñ')).toBe(2)
  expect(utf8Bytes('—')).toBe(3)
  expect(utf8Bytes('👑')).toBe(4)
})

// 0.6.1: everyone opens everyone's full sheet; only summary and advice stay with owners and admins.
test('a member opens any sheet: webs, talent DNA, partners and areas of that person, without summary or advice', () => {
  const team = syntheticTeam(18, false)
  const files = portalFiles(syntheticProfile(team), team, syntheticTalent())
  const page = files[0]?.content ?? ''
  expect(page).toMatch(/const hasMember = k => !!team && k >= 0 && k < people\.length/)
  expect(page).not.toMatch(/team\.admin && k >= 0/)
  for (const piece of ['talentHtml(p) + memberBuddies(k) + memberAreas(p)', 'buddiesOf({ k, name: p.nombre, own: false', 'X100_AREAS.person(p.areas']) expect(page.includes(piece)).toBe(true)
  // The archetypes' fixed texts travel once in the page; per person only { listo, par, top, puntajes }.
  const arch = JSON.parse(page.match(/<script type="application\/json" id="arch">([\s\S]*?)<\/script>/)?.[1] ?? '{}')
  expect(Object.values(arch).every(item => Array.isArray(item) && item.length === 10 && Array.isArray((item as unknown[])[8]))).toBe(true)
  const data = files.filter(file => file.name.endsWith('.js')).map(file => file.content).join('')
  expect(data.includes('"talento":{"listo":true')).toBe(true)
  expect(data.includes('"areas":{')).toBe(true)
  expect(data.includes('Recomendación sintética')).toBe(false)
  expect(data.includes('Resumen sintético')).toBe(false)
  expect(data.includes('evidence')).toBe(false)
  // The inline detail row is gone: a row opens the sheet.
  expect(page.includes("tr.insertAdjacentHTML('afterend', detail(")).toBe(false)
})

test('the ranking starts at 10 rows with Mostrar más / todo / menos and no #team-web link', () => {
  const team = syntheticTeam(18, true)
  const page = portalFiles(syntheticProfile(team), team, null)[0]?.content ?? ''
  expect(page).toMatch(/const STEP = 10/)
  expect(page).not.toMatch(/limit = 50|limit \+ 50/)
  for (const label of ['Mostrar más', 'Mostrar todo', 'Mostrar menos']) expect(page.includes(label)).toBe(true)
  expect(page.includes('href="#team-web"')).toBe(false)
  expect(page.includes('class="dcue"')).toBe(false)
})

// 0.6.1: owners and admins slice the team by every family: scope, measure and color.
test('every family is a scope, a measure and a color: categories, dimensions, archetypes, areas and subareas', () => {
  const team = syntheticTeam(18, true)
  const files = portalFiles(syntheticProfile(team), team, null)
  const page = files[0]?.content ?? ''
  const filters = JSON.parse(page.match(/<script type="application\/json" id="filters">([\s\S]*?)<\/script>/)?.[1] ?? '[]') as { id: string; measure: boolean; options: { id: string; children?: unknown[] }[] }[]
  const byId = Object.fromEntries(filters.map(filter => [filter.id, filter]))
  // Scopes: archetype (11), area › subárea (8 › 44) and «Fuerte en» categoría › dimensión (4 › 41).
  expect(byId.arquetipo?.options.length).toBe(11)
  expect(byId.area?.options.length).toBe(8)
  expect(byId.area?.options.reduce((n, o) => n + (o.children?.length ?? 0), 0)).toBe(44)
  expect(byId.fuerte?.options.length).toBe(4)
  expect(byId.fuerte?.options.reduce((n, o) => n + (o.children?.length ?? 0), 0)).toBe(ALL_METRICS.length)
  expect(byId.fuerte?.measure).toBe(false)
  // Measures: total + 4 categories + every dimension + 11 archetypes + 8 areas + 41 subareas (the page builds them from these lists).
  const names = JSON.parse(page.match(/<script type="application\/json" id="names">([\s\S]*?)<\/script>/)?.[1] ?? '{}')
  expect(Object.keys(names).sort()).toEqual(ALL_METRICS.map(metric => metric.id).sort())
  const measurable = filters.filter(filter => filter.measure).reduce((n, filter) => n + filter.options.length + filter.options.reduce((m, o) => m + (o.children?.length ?? 0), 0), 0)
  expect(1 + 4 + Object.keys(names).length + measurable).toBe(1 + 4 + ALL_METRICS.length + 11 + 8 + 44)
  // The archetype measure reads every intensity, not only the top two.
  const data = files.slice(1).map(file => file.content).join('')
  expect(data).toMatch(/"mx":\{"arquetipo":\{("[a-z]+":\d+,){10}"[a-z]+":\d+\}\}/)
  // Colors and axes: every grouping on the team's web and on the bell, four kinds of axes, clickable axes.
  for (const pf of ['person', 'arch', 'area', 'seg', 'cat', 'dim', 'sub']) expect(page.includes(`data-pf="${pf}"`) || page.includes(`value="${pf}"`)).toBe(true)
  for (const ax of ['cat', 'dim', 'arch', 'area']) expect(page.includes(`data-ax="${ax}"`)).toBe(true)
  expect(page).toMatch(/class="tw-ax" data-axk=/)
  // The team's business areas follow the scope.
  expect(page.includes('window.X100_AREAS.team(people.filter(inScope), p => people.indexOf(p))')).toBe(true)
})

test('«Fuerte en» keeps only the real level at or above the Senior ring', () => {
  const team = syntheticTeam(18, true)
  const person = team.personas[0]!
  const values = STRONG_FILTER.values(person)
  for (const category of CATEGORIES) {
    const v = person.potencial?.categorias?.[category] ?? person.categorias[category] ?? 0
    expect(category in values).toBe(v >= (categoryRings(category)?.[1] ?? 101))
  }
  for (const metric of ALL_METRICS) {
    const pair = person.metricas?.[metric.id]
    const level = pair?.[1] ?? pair?.[0] ?? 0
    expect(`${metric.category}/${metric.id}` in values).toBe(level >= (dimensionRings(metric.id)?.[1] ?? 6))
  }
})

// 0.6.1: every hover of the portal is a short list. One line = one bullet, never longer than ~110 characters.
const TIP_MAX = 110
const unescape = (text: string) => text.replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&')
const bubbleLines = (html: string) => Array.from(html.matchAll(/<li[^>]*>([\s\S]*?)<\/li>/g)).map(m => unescape((m[1] ?? '').replace(/<[^>]+>/g, '')))

test('every hover is a list of short bullets: no line over 110 characters, every ⓘ bubble a real list', () => {
  const lines: string[] = []
  const bubbles: string[] = []
  for (const admin of [true, false]) {
    const team = syntheticTeam(40, admin)
    for (const files of [portalFiles(syntheticProfile(team), team, syntheticTalent()), portalFiles(syntheticProfile(null), null, syntheticTalent())]) {
      const all = files.map(file => file.content).join('\n')
      // Static tips only: a tip built by the page script (with ' + ...) is checked by its source texts below.
      for (const m of all.matchAll(/data-tip="([^"]*)"/g)) if (!(m[1] ?? '').includes("' +")) lines.push(...unescape(m[1] ?? '').split('\n'))
      for (const m of all.matchAll(/class="info"[^>]*>i<em[^>]*>([\s\S]*?)<\/em>/g)) if (!(m[1] ?? '').includes("' +") && (m[1] ?? '') !== '') bubbles.push(m[1] ?? '')
      // Text bubbles written in the page script: their lines are joined by a literal backslash-n.
      for (const m of all.matchAll(/(?:infoT\(|info: )'((?:[^'\\]|\\.)*)'/g)) lines.push(...(m[1] ?? '').split('\\n'))
    }
  }
  expect(bubbles.length).toBeGreaterThan(10)
  for (const bubble of bubbles) {
    expect(bubble).toMatch(/<ul class="tb">/)
    lines.push(...bubbleLines(bubble))
  }
  for (const metric of ALL_METRICS) lines.push(`${metric.name}: ${GUIDE[metric.id]?.how[0] ?? ''}`)
  for (const guide of Object.values(GUIDE)) lines.push(guide.measure, ...guide.how, ...guide.examples.map(example => `«${example}»`))
  for (const item of ARCHETYPES) lines.push(item.xray, item.talent, item.signal, item.genius, item.kryptonite, item.them.xray, item.them.talent, item.them.genius, item.them.kryptonite)
  lines.push(...Object.values(MEASURE_THEM), ...areasLegendTip().split('\n'), ...areasLegendTipThem().split('\n'), ...areasAbout().split('\n'))
  for (const about of Object.values(CATEGORY_ABOUT)) lines.push(...about.split('\n'))
  for (const filter of PORTAL_FILTERS) lines.push(...(filter.info ?? '').split('\n'))
  const long = lines.filter(line => line.length > TIP_MAX)
  expect(long).toEqual([])
})

// 0.6.2: another person's sheet never says «tú / tu / te» about that person. The page script only draws other
// people's sheets, so every fixed text it carries (arch, heads, titles, the guide's «measure») is in the third person.
// `how` and `examples` are advice to the reader and stay as they are.
const SECOND = /(^|[^\p{L}])(tú|tu|tus|te|ti|contigo|usted)(?=$|[^\p{L}])/iu
test('0.6.2: the archetypes, headlines, titles and dimension texts of another person are in the third person', () => {
  for (const item of ARCHETYPES) {
    for (const text of [item.them.talent, item.them.genius, item.them.kryptonite, item.them.xray]) {
      expect(text.length > 20 && text.length <= TIP_MAX).toBe(true)
      expect(SECOND.test(text)).toBe(false)
    }
    // A real variant, not the second person copied over.
    expect(item.them.genius === item.genius || item.them.xray === item.xray).toBe(false)
  }
  for (const metric of ALL_METRICS) {
    const text = MEASURE_THEM[metric.id] ?? ''
    expect(text.length > 10).toBe(true)
    expect(SECOND.test(text)).toBe(false)
  }
  const team = syntheticTeam(18, false)
  const page = portalFiles(syntheticProfile(team), team, syntheticTalent())[0]?.content ?? ''
  const tag = (id: string) => JSON.parse(page.match(new RegExp(`<script type="application/json" id="${id}">([\\s\\S]*?)</script>`))?.[1] ?? 'null')
  const arch = tag('arch') as Record<string, unknown[]>
  for (const item of ARCHETYPES) {
    const a = arch[item.id] ?? []
    expect([a[4], a[5], a[6], a[9]]).toEqual([item.them.talent, item.them.genius, item.them.kryptonite, item.them.xray])
  }
  for (const text of [...Object.values(tag('heads') as Record<string, string[]>).flat(), ...Object.values(tag('titles') as Record<string, string>)]) expect(SECOND.test(text)).toBe(false)
  for (const [id, g] of Object.entries(tag('guide') as Record<string, [string]>)) expect([id, SECOND.test(g[0])]).toEqual([id, false])
  // The sheet's own fixed texts: ADN, partners and areas.
  const sheet = page.slice(page.indexOf('const talentHtml = p =>'), page.indexOf('const show = () =>'))
  expect(sheet.length).toBeGreaterThan(1000)
  for (const m of sheet.matchAll(/'((?:[^'\\]|\\.)*)'/g)) expect([m[1], SECOND.test(m[1] ?? '')]).toEqual([m[1], false])
  // «Mi nivel» keeps the second person.
  expect(page).toMatch(/Tu superpoder/)
})

test('0.6.2: the two area measures read «Ocupación» and «Expertise» everywhere, with their definitions and scale', () => {
  for (const admin of [true, false]) {
    const team = syntheticTeam(18, admin)
    const all = portalFiles(syntheticProfile(team), team, syntheticTalent()).map(file => file.content).join('\n')
    expect(/hace este trabajo|piensa como esta área|piensa como alguien/i.test(all)).toBe(false)
    expect(all.includes('Ocupación') && all.includes('Expertise')).toBe(true)
    expect(all.includes('Escala: 10 recién egresado · 100 senior doctoral laureado')).toBe(true)
  }
  expect(areasLegendTip()).toMatch(/^Ocupación: tu día a día, cuánto de tu trabajo es de esa área \(frecuencia\)\nExpertise: cuánto sabes de verdad: profundidad, lo que dices sin preguntar, anticipas y conectas\n/)
  expect(areasLegendTipThem()).toMatch(/^Ocupación: su día a día, cuánto de su trabajo es de esa área \(frecuencia\)\nExpertise: cuánto sabe de verdad: profundidad, lo que dice sin preguntar, anticipa y conecta\n/)
  expect(SECOND.test(areasLegendTipThem())).toBe(false)
  const area = PORTAL_FILTERS.find(filter => filter.id === 'area')
  expect(area?.unit).toBe('Ocupación')
  expect(area?.info).toMatch(/Como medida: Ocupación, de 0 a 100/)
})

test('the portal comes out in the language in force, with one sibling page per other language and a ?lang= redirect', () => {
  const team = syntheticTeam(17, true)
  const build = (lang: 'es' | 'en') => conIdioma(lang, () => portalFiles(syntheticProfile(team), team, syntheticTalent(), 'tu-ai-score', 1))
  const english = build('en')
  expect(english.map(file => file.name)).toEqual(['tu-ai-score.html', 'tu-ai-score.e0.js', 'tu-ai-score.es.html'])
  const page = english[0]?.content ?? ''
  expect(page.includes('<html lang="en-US">')).toBe(true)
  expect(page.includes('Your AI Score')).toBe(true)
  expect(page.includes('"showMore":"Show more"')).toBe(true)
  for (const spanish of ['Mostrar más', 'Nivel momentáneo', 'Limpiar filtros', 'Solo owners y admins', 'Baja para ver tus', 'CUÁNTO Y CÓMO USAS CLAUDE']) expect(page.includes(`>${spanish}<`) || page.includes(`"${spanish}"`) || page.includes(`'${spanish}'`)).toBe(false)
  // The sibling is the Spanish page and the redirect names both.
  expect(english[2]?.content.includes('<html lang="es-MX">')).toBe(true)
  expect(page.includes('lang=([a-z]{2})')).toBe(true)
  // The Spanish page keeps its texts.
  const es = build('es')[0]?.content ?? ''
  expect(es.includes('"showMore":"Mostrar más"')).toBe(true)
})

// 0.8.1 · interfaz: the ranking's default columns fit at 1440 px, the longest level name wraps on a phone.
test('the ranking fits its default columns without a scrollbar, on a computer and on a phone', () => {
  const team = syntheticTeam(17, true)
  const page = portalFiles(syntheticProfile(team), team, syntheticTalent())[0]?.content ?? ''
  // Desktop: # and Persona narrow, the Profile text wraps in its cell (it is the column that used to run out of the page).
  expect(page).toMatch(/\.tbl-wrap\{position:relative;--s0:40px;--s1:clamp\(180px,14vw,250px\);width:max\(50vw,min\(100%,820px\)\);max-width:100%\}/)
  expect(page).toMatch(/\.pf-c\{white-space:normal;min-width:150px;max-width:195px;/)
  // The name column wraps its tags instead of clipping them; there is still no scrollbar (edge icons glide the table).
  expect(page).toMatch(/td\.s1\{white-space:normal\}/)
  expect(page).toMatch(/\.scroller\{overflow-x:auto;overflow-y:hidden;scrollbar-width:none\}/)
  // 0.12: icons and numbers: on a phone the headers stand upright so the eight columns fit with no scroll.
  expect(page).toMatch(/@media \(max-width:720px\)\{\.tbl-wrap\{--s0:24px;--s1:92px;width:100%\}/)
  expect(page).toMatch(/writing-mode:vertical-rl/)
})

// 0.8.1 · interfaz: the summary and the advice stay in the language they were generated in; the page says so.
test('idiomaDeTexto tells Spanish from English by their own function words, and abstains when unsure', () => {
  expect(idiomaDeTexto('Resumen sintético: usa Claude a diario, estructura bien y le falta medir el impacto en negocio.')).toBe('es')
  expect(idiomaDeTexto('Synthetic summary: uses Claude every day, structures requests well and still needs to measure the business impact.')).toBe('en')
  expect(idiomaDeTexto('Pide a Claude un plan con criterios de terminado antes de ejecutar.')).toBe('es')
  expect(idiomaDeTexto('Ask Claude for a plan with done criteria before it executes.')).toBe('en')
  // Too short, empty or only names: no verdict.
  expect(idiomaDeTexto('')).toBe(null)
  expect(idiomaDeTexto('Claude Code')).toBe(null)
  expect(idiomaDeTexto('Resumen sintético')).toBe(null)
  expect(idiomasDeTextos(['Pide a Claude un plan con criterios de terminado antes de ejecutar.', 'Ask Claude for a plan with done criteria before it executes.', ''])).toEqual(['en', 'es'])
  // Every registered language is recognized, so the note keeps working when a language is added.
  for (const id of registrados()) expect(idiomasConDeteccion()).toContain(id)
})

test('the sample carries its summary and advice in each language', () => {
  const es = syntheticTeam(4, true, 2, 'es').personas[0]
  const en = syntheticTeam(4, true, 2, 'en').personas[0]
  expect(es?.resumen).toMatch(/^Resumen sintético/)
  expect(en?.resumen).toMatch(/^Synthetic summary/)
  expect(idiomaDeTexto(es?.resumen ?? '')).toBe('es')
  expect(idiomaDeTexto(en?.resumen ?? '')).toBe('en')
  for (const rec of en?.recomendaciones ?? []) expect(idiomaDeTexto(rec.texto)).toBe('en')
  // The default is the language in force.
  expect(conIdioma('en', () => syntheticTeam(2, true).personas[0]?.resumen)).toMatch(/^Synthetic summary/)
  expect(syntheticProfile(syntheticTeam(4, true, 2, 'en')).summary).toMatch(/^Synthetic summary/)
})

test('a page in English over Spanish advice says it was written in Spanish; over English advice it says nothing', () => {
  const build = (generated: 'es' | 'en', admin = true) => {
    const team = syntheticTeam(6, admin, 2, generated)
    return conIdioma('en', () => portalFiles(syntheticProfile(team), team, syntheticTalent(), 'tu-ai-score', 1))
  }
  const over = build('es')
  const page = over[0]?.content ?? ''
  // One note under each category's list (the advice of every category is in Spanish).
  expect(page.match(/<p class="gen">Written in Spanish, the language it was generated in\. The next daily review writes it in English\.<\/p>/g)?.length).toBe(4)
  // The data of each person says which language their text is in (never the text itself) and the sheet draws the note.
  const data = over.filter(file => file.name.endsWith('.js')).map(file => file.content).join('')
  expect(data.includes('"lg":["es"]')).toBe(true)
  expect(page).toMatch(/const genNote = p => \{/)
  expect(page).toMatch(/\) \+ genNote\(p\) \+/)
  expect(page.includes('"langNames":{"es":"Spanish","en":"English"')).toBe(true)
  const same = build('en')
  expect(/<p class="gen">(Written|Escrito)/.test(same[0]?.content ?? '')).toBe(false)
  expect(same.filter(file => file.name.endsWith('.js')).map(file => file.content).join('').includes('"lg":["en"]')).toBe(true)
  // A member gets neither the summary, the advice nor which language they are in.
  expect(build('es', false).filter(file => file.name.endsWith('.js')).map(file => file.content).join('').includes('"lg":')).toBe(false)
  // The Spanish sibling over the same Spanish text: nothing to say there either.
  expect(/<p class="gen">(Written|Escrito)/.test(over[2]?.content ?? '')).toBe(false)
})

test('the footer says who makes it and which version, in every language', () => {
  const files = portalFiles(syntheticProfile(null), null, syntheticTalent())
  for (const file of files.filter(each => each.name.endsWith('.html'))) {
    expect(file.content).toContain(`<footer>By The 100x Co, V${VERSION} &gt;&gt; `)
  }
})
