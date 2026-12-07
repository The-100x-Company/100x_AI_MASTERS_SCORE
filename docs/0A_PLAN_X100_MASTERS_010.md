# x100-masters 0.10 · Plan «Score abierto»

Fuente de las decisiones: AFD de Tomás (D1–D16, 2026-12-07), resumido en [0A_ESTATUS_X100_MASTERS.md](0A_ESTATUS_X100_MASTERS.md) §0.
Contrato: [0A_DISENO_CIFRADO_X100_MASTERS_070.md](0A_DISENO_CIFRADO_X100_MASTERS_070.md) §11. Rama: `x100-masters-010` (no `main`: la 0.9.3
sigue viva para hotfixes mientras 2R se instala).

## 1. Qué necesita el OK de Tomás

- Aplicar `deploy/sql/0015_x100_masters_abierto.sql` en producción. Antes, la prueba e2e (pglite) en verde.
- Publicar la 0.10 en `release`.
- Ajustes por empresa (SQL al final de 0015): `ve_100x` de cada empresa existente y la de 2R (D16).

## 2. Preguntas abiertas (con respuesta sugerida)

**Cerradas:** Tomás las decidió como D17–D21 (2026-12-07). D17 cambió los valores: `anonimo` / `organizacion` / `todo`, todas las empresas en `todo`. La tabla queda como registro.

| # | Pregunta | Sugerida |
|---|---|---|
| P1 | D2 en empresas que ya existen: se instalaron con la «copia anónima» declarada. 0015 las deja en `numeros`. ¿ISMO pasa a `nombres`? | Dejar ISMO en `numeros` hasta que su owner lo acepte; 100x y 2R en `nombres` (D16) |
| P2 | Personas que ya envían (0.9.x, incluida «Comunidad»): ¿la copia lleva su nombre tras ver el aviso D8 una vez? | Sí: el nombre sale solo después de que el aviso se mostró |
| P3 | D11: ¿a qué carpeta de Drive van `docs/clientes/` y los nombres del traspaso 080? | Una carpeta de 100x en `J:\My Drive` que tú nombres; el agente la crea con el Estándar de Nomenclatura |
| P4 | D10: ¿dónde vive la página? `the100xco.com/score` no está en este repo [?]. ¿Se le monta el módulo de feedback? | Proyecto nuevo en Vercel (equipo `the100xco`) con la ruta `/score`; sí al feedback |
| P5 | Admins fijados por correo (tabla `admins`): la 0.10 no envía correo (D3), así que en altas nuevas el admin es solo el rol de Claude. ¿Vale? | Sí |

Mientras llegan las respuestas se construye lo que no depende de ellas.

## 3. Paquetes de trabajo

| Paquete | Archivos | Quién | Estimado |
|---|---|---|---|
| A · Migración 0015 y contrato §11 | `deploy/sql/0015…`, diseño §11 | Opus (hecho) | — |
| B · Prueba e2e sección 11 (pglite) | `scripts/x100_e2e_local.mts` | Sonnet | ~1.5 h agente |
| C · Cliente: alta por huella, alta_org, `ve_100x`, copia con nombre y combinado, D7, aviso D8, `/masters-datos`, `/masters-pausa`, D14, tab 100x con nombre | `hooks/register.tsx`, `sobres.ts`, `llaves.ts`, `cripto.ts`, `global.ts`, `visuals.ts`, `i18n/*`, pruebas | Sonnet | ~4 h agente |
| D · Cliente: enlace de cuentas (D3–D6), `/masters-enlazar` | `hooks/enlace.ts` (nuevo), `register.tsx`, `combinado.ts`, pruebas | Sonnet, después de C | ~3 h agente |
| E · Página configurable + instalación con preguntas una por una (D10) | `docs/site/score/index.html`, `0C`/`0D` es y en | Sonnet | ~2 h agente |
| F · Nombres fuera del repo público (D11) | `docs/clientes/`, traspaso 080, fixtures | Opus, tras P3 | ~0.5 h agente |
| G · Revisión Opus, `claude plugin test`, validate, `build.py --check`, e2e | — | Opus | ~1 h agente |

Orden: B y E en paralelo con C; D después de C (comparten `register.tsx`); F tras P3; G al final.

## 4. Riesgos

- Una persona que use la 0.9.x y la 0.10 en dos equipos manda copias con y sin nombre: 100x ve lo último de cada día.
- El combinado del servidor (`combinados`, 4 filas en `perfiles`) deja de actualizarse con la 0.10: Tomás enlaza sus cuentas una vez con
  `/masters-enlazar`.
- `registro3` acepta empresas «pendientes» de la 0.9 por su llave (D1); el camino por dominio de la 0.9.x sigue viendo solo las activas.
