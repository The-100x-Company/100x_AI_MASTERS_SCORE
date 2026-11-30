// Textos de la interfaz: áreas de negocio (español, idioma fuente). Los nombres de las áreas y subáreas viven en
// `c().areas` y `c().subareas`; aquí solo la interfaz. Marcadores: {ocup} {expert} {escala} {nota} {ellos} {areas} {n}
// {nombre} {h} {a} {b}.
export const areas = {
  titulo: 'Tus áreas de negocio',
  tituloEquipo: 'Las áreas de negocio del equipo',
  acerca: 'Dónde trabajas con Claude, con todo tu historial\nPocas pruebas no inflan el puntaje\nAl modelo solo van frases cortas y anónimas',
  acercaEquipo: 'Todo el equipo por área y subárea: cada persona y el promedio\nSolo cuenta a quien ya tiene su cálculo listo\n«Fuertes»: quienes tienen esa área entre sus fuertes\nPasa el cursor por el número para ver al master\nResponde a los filtros de arriba',
  // Las dos medidas: la barra sólida (Ocupación) y la marca ◆ (Expertise).
  ocupacion: 'Ocupación',
  expertise: 'Expertise',
  escala: 'Escala: 10 recién egresado · 100 senior doctoral laureado',
  // Hover de la leyenda: «Mi nivel» en segunda persona; la hoja de otra persona y el equipo, en tercera.
  leyendaTip: '{ocup}: tu día a día, cuánto de tu trabajo es de esa área (frecuencia)\n{expert}: cuánto sabes de verdad: profundidad, lo que dices sin preguntar, anticipas y conectas\n{escala}\nPuedes tener expertise en un área que no es tu día a día',
  leyendaTipEllos: '{ocup}: su día a día, cuánto de su trabajo es de esa área (frecuencia)\n{expert}: cuánto sabe de verdad: profundidad, lo que dice sin preguntar, anticipa y conecta\n{escala}\nSe puede tener expertise en un área que no es su día a día',
  leyendaTipEquipo: '{ocup}: una barra por persona, superpuestas\n{nota}\n{expert}: una marca por persona en su valor; cursor: quién es; clic: su hoja\nLíneas finas: promedio del equipo\n{ellos}',
  notaDistribucion: 'Más intenso = más personas llegan hasta ahí',
  promedio: 'Promedio',
  expandirTodo: 'Expandir todo',
  colapsarTodo: 'Colapsar todo',
  perfil: {
    titulo: 'Perfil',
    equipo: 'Equipo',
    calculando: 'Calculando',
    especialista: 'Especialista',
    generalista: 'Generalista',
    enFormacion: 'En formación',
    en: 'en {areas}',
    y: ' y ',
    fuertes: '{n} áreas fuertes',
    especialistasGeneralistas: 'especialistas · generalistas',
  },
  equipo: {
    soloAdmins: 'Solo owners y admins',
    fuertes: 'fuertes',
    unaPersona: '{n} persona',
    variasPersonas: '{n} personas',
    master: 'Master: {nombre}',
    sinMaster: 'Aún sin master',
  },
  ariaBarra: '{ocup} {h}, {expert} {a}',
  ariaDist: '{n} personas · {ocup} promedio {a} · {expert} promedio {b}',
  // El filtro «Áreas de negocio» del ranking (registro de filtros del portal).
  filtro: {
    etiqueta: 'Áreas de negocio',
    todas: 'Todas las áreas',
    info: 'Área o subárea donde cada persona trabaja con Claude\nComo medida: {ocup}, de 0 a 100\nCon todo su historial',
  },
}
