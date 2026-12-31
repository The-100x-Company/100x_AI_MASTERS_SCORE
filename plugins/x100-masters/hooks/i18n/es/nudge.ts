// Textos de la interfaz: empujones y celebraciones de la banda (español, idioma fuente).
// Los íconos (emoji) viven en el código; aquí solo el texto que la persona lee.
export const nudge = {
  // Lo que se estrena, dicho a la mitad de «Estrenaste {algo}».
  herramientas: {
    Artifact: 'tu primer artefacto',
    CronCreate: 'una tarea programada',
    ScheduleWakeup: 'un loop que trabaja solo',
    Monitor: 'un monitor',
    RemoteTrigger: 'un disparador remoto',
    Agent: 'un subagente',
    Workflow: 'un workflow de agentes',
    Skill: 'una skill',
    AskUserQuestion: 'una entrevista antes de construir',
    ExitPlanMode: 'un plan antes de construir',
    'mcp:scheduled-tasks': 'una tarea programada',
  } as Record<string, string>,
  subiste: 'Subiste {n} puntos en tu AI Score',
  subisteUno: 'Subiste 1 punto en tu AI Score',
  momento: 'Tu nivel momentáneo subió {n} puntos',
  momentoUno: 'Tu nivel momentáneo subió 1 punto',
  lugar: 'Subiste al lugar {lugar} del {ranking}',
  rankingGenerico: 'ranking',
  racha: 'Racha de {n} días seguidos con Claude',
  estrenaste: 'Estrenaste {algo}',
  crack: 'Eres crack: nivel real de 80 o más',
  reglas: {
    criterios: 'Antes de pedir, di cómo se ve «terminado»: 3 criterios que Claude pueda probar',
    verificacion: 'Pide evidencia: «muéstrame la salida que prueba que funciona»',
    artefactos: 'Nunca has hecho un artefacto: pide «hazme un tablero con estos datos»',
    memoria: 'Guarda en memoria lo que aprendiste hoy: «recuerda que…» o una nota en MEMORY.md',
    automatizacion: 'Programa una tarea: «cada lunes a las 8 revisa esto y mándame el resumen»',
    loops: 'Usa /goal para que Claude trabaje hasta terminar algo',
    nube: 'Manda una tarea larga a la nube y sigue con lo tuyo',
    movil: 'Prueba manejar tu sesión desde la app móvil',
    precision: 'Sé preciso: nombra el archivo, el dato y la cifra exacta',
    edgeCases: 'Lista los casos raros antes de construir y pide probarlos uno por uno',
  },
}
