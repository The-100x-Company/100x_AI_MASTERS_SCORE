// Textos de la interfaz: el perfil de expertise (español, idioma fuente). Los nombres de área vienen de `c().areas`.
// `formas`: una plantilla por forma, {areas} es donde van los nombres unidos por `union`; `sin` se muestra sin forma.
export const perfil = {
  formas: { I: 'Especialista en {areas}', T: 'T: {areas}', Pi: 'Pi: {areas}', Peine: 'Peine: {areas}', Generalista: 'Generalista' },
  union: ' + ',
  sin: '—',
  // El ícono «Varias cuentas» (aria-label de icons.ts).
  variasCuentas: 'Varias cuentas',
  // La pareja de talento cuando aún no hay evidencia (talent-score.ts).
  enFormacion: { nombre: 'Perfil en formación', linea: 'Aún reunimos evidencia de tu estilo.' },
}
