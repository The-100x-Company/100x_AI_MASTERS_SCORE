import type { Textos } from '../tipos'

// Interface texts: band nudges and celebrations (English). Icons (emoji) live in the code; only the text people read is here.
export const nudge: Textos['nudge'] = {
  herramientas: {
    Artifact: 'your first artifact',
    CronCreate: 'a scheduled task',
    ScheduleWakeup: 'a loop that works on its own',
    Monitor: 'a monitor',
    RemoteTrigger: 'a remote trigger',
    Agent: 'a subagent',
    Workflow: 'an agent workflow',
    Skill: 'a skill',
    AskUserQuestion: 'an interview before building',
    ExitPlanMode: 'a plan before building',
    'mcp:scheduled-tasks': 'a scheduled task',
  },
  subiste: 'You gained {n} points on your AI Score',
  subisteUno: 'You gained 1 point on your AI Score',
  momento: 'Your current moment is up {n} points',
  momentoUno: 'Your current moment is up 1 point',
  lugar: 'You moved up to place {lugar} in the {ranking}',
  rankingGenerico: 'ranking',
  racha: '{n}-day streak with Claude',
  estrenaste: 'You tried {algo} for the first time',
  crack: 'You are a standout: real level of 80 or more',
  reglas: {
    criterios: 'Before you ask, say what «done» looks like: 3 criteria Claude can test',
    verificacion: 'Ask for evidence: «show me the output that proves it works»',
    artefactos: 'You have never made an artifact: ask «build me a dashboard with this data»',
    memoria: 'Save what you learned today to memory: «remember that…» or a note in MEMORY.md',
    automatizacion: 'Schedule a task: «every Monday at 8, review this and send me the summary»',
    loops: 'Use /goal so Claude keeps working until something is finished',
    nube: 'Send a long task to the cloud and carry on with yours',
    movil: 'Try driving your session from the mobile app',
    precision: 'Be precise: name the file, the field and the exact figure',
    edgeCases: 'List the odd cases before building and ask to test them one by one',
  },
}
