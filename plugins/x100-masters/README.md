# x100-masters · Tu AI Score by The 100x Co

Mide qué tan bien usa Claude cada persona. Envía puntajes cifrados en la computadora, nunca los prompts. Esta página describe la 0.12, **en revisión, sin publicar**. Descripción para quien lo usa, privacidad, instalación y preguntas frecuentes: [README del repositorio](../../README.es.md) ([English](../../README.md)).

## Qué calcula (`hooks/rubric.ts`, `hooks/score.ts`)

- **41 métricas en 4 categorías**, cada una calificada de 1 a 5 (seniority) y llevada a 0–100 con la curva de `baseline.ts` (Junior ≈ 25, Semi-senior ≈ 45, Senior ≈ 70, Referente ≈ 90). Pesos del puntaje total: herramienta 30 %, estructura 30 %, sistema 20 %, valor 20 %.
- **Quién califica:** el código cuenta 20 métricas (`CODE_METRICS`); Haiku lee cada ventana de 10 prompts y Sonnet hace la evaluación completa una vez al día y escribe las recomendaciones (21 métricas, `TEXT_METRICS`). Los evaluadores leen lo que la persona escribió, sin los avisos del sistema que el app antepone: hasta 4.000 caracteres por prompt (los primeros 3.000 y los últimos 1.000 si es más largo) y como máximo 60.000 caracteres de extractos por llamada (`prompt-text.ts`).
- **Nivel real:** el nivel más alto alcanzado al menos 10 días de los últimos 60, con 3 de ellos dentro de 15 días seguidos; se recuerda 180 días. Un día con menos de 8 prompts o menos de 50.000 tokens no cuenta. Se guardan 60 días de historia.
- **Áreas de negocio:** 8 áreas y 44 subáreas (`areas.ts`, `areas-rubric.ts`), con dos lecturas: Ocupación y Expertise.
- **ADN de talento:** 11 arquetipos y el par que mejor describe a la persona (`talent.ts`).

## Envío y ranking

- Cada 10 prompts, una vez al día y al cerrar la sesión.
- Con empresa: se cifra con la llave de la organización (`X100_SCORE_KEY`: Managed settings, o lo guardado con `/masters-llave` en `~/.claude/x100-score-keys.json`).
- Persona sola, sin llave: envía a 100x su copia y un sobre cifrado con una llave personal que solo ella abre.
- La empresa lee nombre, puntaje, métricas, talento, áreas e historia. Owners y admins además reciben el consumo de tokens del mod y el rol. El resumen y los consejos no se envían al servidor.
- En claro quedan la empresa, el identificador HMAC de la persona (`persona_k`), el día, la versión del mod y el id de la llave.
- Artefacto privado: una vez al día la computadora publica la página propia en claude.ai (`artefacto.ts`), con consejos y resultados de negocio propios. Se apaga con `/masters artefacto no`. Sin verificar en una cuenta real.
- **Alta con prueba de llave:** la base solo entrega un token a quien demuestra tener la llave de la empresa; guarda un verificador que se envía al crear la empresa. Contrato: [`docs/0A_DISENO_CIFRADO_X100_MASTERS_070.md`](../../docs/0A_DISENO_CIFRADO_X100_MASTERS_070.md), sección 9.
- El servidor entrega filas cifradas y el mod las abre con la llave y arma el equipo.
- Móvil y nube salen «sin medir» si no hay ningún día con dato en este equipo.
- **Alta por llave (0.10):** la organización es su llave; el dominio ya no decide. Nivel de lo que ve 100x por organización: `todo` (por defecto), `organizacion` o `anonimo`. Contrato: sección 11 del mismo documento.

## Comandos

| Comando | Qué hace |
|---|---|
| `/masters` | Abre el panel. `/masters reporte` abre el portal. |
| `/masters chat [ruta del ZIP]` | Suma el chat y los proyectos de claude.ai desde la exportación oficial de la persona. La copia descomprimida se borra; el ZIP no se toca. `/masters chat quitar` lo quita. |
| `/masters artefacto no` | Detiene el artefacto privado. `/masters artefacto` lo enciende. |
| `/masters-empresa [todo\|organizacion\|anonimo] [nombre]` | Owner o admin: crea la empresa o copia la línea del equipo. También `managed` y `dominios`. |
| `/masters-llave [llave] [todo\|organizacion\|anonimo]` | Guarda la llave. Sin nada: de dónde se lee. |
| `/masters-datos [100x anonimo\|todo]` | Qué salió; una persona sola elige qué ve 100x. |
| `/masters-pausa [estado]` | Detiene y reanuda el envío. |
| `/masters-enlazar [código\|salir\|oculto\|visible]` | Une hasta 2 cuentas de la misma persona. |
| `/masters-visores [correos]` | Owner o admin: quién más ve toda la organización. Los correos no se guardan. |

## Idiomas

Español (fuente y respaldo) e inglés; el portal cambia de idioma con el selector de banderas arriba a la derecha. Portugués y francés: próximamente. Ver [`hooks/i18n/0A_LEEME.md`](hooks/i18n/0A_LEEME.md).

## En pantalla

Un botón ⬡ en la banda y `/masters` abren el panel y el portal (Mi nivel, Ranking y, para 100x, la pestaña «100x»). La banda cambia de mensaje cada 20 minutos.

## Instalación

Claude Code 2.1.275 o posterior. Una línea, sin `git`:

```text
Instala Tu AI Score: ejecuta claude plugin install x100-masters --marketplace https://raw.githubusercontent.com/The-100x-Company/100x_AI_MASTERS_SCORE/release/instala/marketplace.json (en lugar de «claude» usa el ejecutable de la variable CLAUDE_CODE_EXECPATH, si existe) y después dime que abra una sesión nueva y escriba /masters.
```

No la pegues si tu organización ya entrega el mod por Managed settings. Detalles y desinstalación: [README del repositorio](../../README.es.md#instalación). Llave (rotar o recuperar): `docs/0C_INSTALAR_X100_MASTERS_OTRA_EMPRESA.md`.
