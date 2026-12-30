# x100-masters · AI Score (The 100x Company)

Mide qué tan bien usa Claude cada persona y envía los puntajes cifrados en la computadora, nunca los prompts. Descripción para quien lo usa, privacidad, instalación y preguntas frecuentes: [README del repositorio](../../README.es.md) ([English](../../README.md)).

## Qué calcula (`hooks/rubric.ts`, `hooks/score.ts`)

- **41 métricas en 4 categorías**, cada una calificada de 1 a 5 (seniority) y llevada a 0–100 con la curva de `baseline.ts` (Junior ≈ 25, Semi-senior ≈ 45, Senior ≈ 70, Referente ≈ 90). Pesos del puntaje total: herramienta 30 %, estructura 30 %, sistema 20 %, valor 20 %.
- **Quién califica:** el código cuenta 20 métricas (`CODE_METRICS`); Haiku lee cada ventana de 10 prompts y Sonnet hace la evaluación completa una vez al día y escribe las recomendaciones (21 métricas, `TEXT_METRICS`). Los evaluadores leen lo que la persona escribió, sin los avisos del sistema que el app antepone: hasta 4.000 caracteres por prompt (los primeros 3.000 y los últimos 1.000 si es más largo) y como máximo 60.000 caracteres de extractos por llamada (`prompt-text.ts`).
- **Nivel real:** el nivel más alto alcanzado al menos 10 días de los últimos 60, con 3 de ellos dentro de 15 días seguidos; se recuerda 180 días. Un día con menos de 8 prompts o menos de 50.000 tokens no cuenta. Se guardan 60 días de historia.
- **Áreas de negocio:** 8 áreas y 44 subáreas (`areas.ts`, `areas-rubric.ts`), con dos lecturas: Ocupación y Expertise.
- **ADN de talento:** 11 arquetipos y el par que mejor describe a la persona (`talent.ts`).

## Envío y ranking

- Cada 10 prompts, una vez al día y al cerrar la sesión; solo con la llave de la empresa (`X100_SCORE_KEY`, una por organización: Managed settings, o lo guardado con `/masters-llave <llave>` en `~/.claude/x100-score-keys.json`; `/masters-llave` sin argumento dice de dónde se lee). Sin llave no se registra ni se envía nada.
- Se cifra todo en el equipo (nombre, puntaje, métricas, resumen, consumo). En claro quedan la empresa, el identificador HMAC de la persona (`persona_k`), el día, la versión del mod y el id de la llave.
- **Alta con prueba de llave (0.8):** la base solo entrega un token a quien demuestra tener la llave de la empresa; 100x guarda un verificador de esa llave. Contrato: [`docs/0A_DISENO_CIFRADO_X100_MASTERS_070.md`](../../docs/0A_DISENO_CIFRADO_X100_MASTERS_070.md), sección 9.
- El servidor entrega filas cifradas y el mod las abre con la llave y arma el equipo.
- Móvil y nube salen «sin medir» si no hay ningún día con dato en este equipo.
- **Alta por llave (0.10):** la organización es su llave; el dominio ya no decide. Nivel de lo que ve 100x por organización: `todo` (por defecto), `organizacion` o `anonimo`. Contrato: sección 11 del mismo documento.

## Comandos

- `/masters chat [ruta del ZIP]`: suma al puntaje el chat y los proyectos de claude.ai desde la exportación oficial de la persona. `/masters chat quitar` lo quita. La exportación se abre en la computadora, se lee y se borra la copia; el ZIP original no se toca.
- `/masters-llave <llave> [todo|organizacion|anonimo]`: guarda la llave de la organización y, en el alta, el nivel de 100x.
- `/masters-visores <correos>`: owner o admin de Claude; personas que ven toda la organización. Los correos no se guardan.
- `/masters-enlazar`: une hasta 2 cuentas de la misma persona en un puntaje combinado (`salir`, `oculto`, `visible`).
- `/masters-datos`: qué sale del equipo y a quién; `/masters-datos 100x anonimo|todo` para una persona sola.
- `/masters-pausa`: detiene y reanuda el envío.

## Idiomas

Español (fuente y respaldo) e inglés; el portal cambia de idioma con el selector de banderas arriba a la derecha. Portugués y francés: próximamente. Ver [`hooks/i18n/0A_LEEME.md`](hooks/i18n/0A_LEEME.md).

## En pantalla

Un botón ⬡ en la banda y `/masters` abren el panel y el portal (Mi nivel, Ranking y, para 100x, la pestaña «100x»).

## Instalación

Un solo prompt que se pega en Claude; el agente pregunta si es **Organización** o **Individuo** y el resto. Guía: `docs/0C_INSTALAR_X100_MASTERS_OTRA_EMPRESA.md`; pasos del agente: `docs/0D_AGENTE_INSTALAR_X100_MASTERS.md`.
