import type { Textos } from '../tipos'

// Interface texts: the expertise profile (English). Area names come from `c().areas`.
export const perfil: Textos['perfil'] = {
  formas: { I: 'Specialist in {areas}', T: 'T: {areas}', Pi: 'Pi: {areas}', Peine: 'Comb: {areas}', Generalista: 'Generalist' },
  union: ' + ',
  sin: '—',
  variasCuentas: 'Several accounts',
  enFormacion: { nombre: 'Profile taking shape', linea: 'We are still gathering evidence of your style.' },
}
