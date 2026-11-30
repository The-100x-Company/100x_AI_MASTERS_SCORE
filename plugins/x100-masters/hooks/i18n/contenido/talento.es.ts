// Contenido en español del talento: derivado por código de talent.ts.
import { ARCHETYPES, PAIRS } from '../../talent'
import type { Contenido } from '../tipos'

export const talentoEs = (): Pick<Contenido, 'arquetipos' | 'pares'> => ({
  arquetipos: Object.fromEntries(
    ARCHETYPES.map(a => [a.id, { nombre: a.name, alias: a.alias, talent: a.talent, signal: a.signal, cue: a.cue, xray: a.xray, genius: a.genius, kryptonite: a.kryptonite, them: { ...a.them }, habit: a.habit, gives: a.gives, roles: [...a.roles] }]),
  ) as Contenido['arquetipos'],
  pares: Object.fromEntries(Object.entries(PAIRS).map(([id, p]) => [id, { name: p.name, line: p.line, fiction: p.fiction, real: p.real }])),
})
