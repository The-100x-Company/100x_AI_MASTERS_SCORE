# Tu AI Score (x100-masters) · Estatus

Corte: **2026-12-30 21:06, hora de México**. Fuente única de estado. Este repo es PÚBLICO: sin llaves, verificadores, correos, hashes ni nombres de personas.

Documentos que siguen vigentes (no se repiten aquí):

- Dónde está todo y cómo se trabaja: [0A_HANDOVER_X100_MASTERS_080.md](0A_HANDOVER_X100_MASTERS_080.md) §1 y §6.
- Qué trae la 0.9.0 y sus decisiones: [0A_HANDOVER_X100_MASTERS_090.md](0A_HANDOVER_X100_MASTERS_090.md).
- Contrato de cifrado y alta abierta: [0A_DISENO_CIFRADO_X100_MASTERS_070.md](0A_DISENO_CIFRADO_X100_MASTERS_070.md) §9–§10.
- Criterios de evaluación (M1–M12): [0B_REVISION_CRITERIOS_X100_MASTERS.md](0B_REVISION_CRITERIOS_X100_MASTERS.md).
- Comentarios de Tomás (pasar a cada subagente de interfaz): [0A_CHECKLIST_X100_MASTERS.md](0A_CHECKLIST_X100_MASTERS.md).

## 0. Estado

| Tarea | Estado | Último dato real (MX) |
|---|---|---|
| **0.12.0 · Evolución, áreas de negocio, todo Claude y revisión completa** | En PR borrador, **sin publicar**. Detalle y hallazgos abiertos en §11. 458 pruebas, validate, tres e2e locales y medición de la interfaz a 1440 y 390 px. Esperan aprobación `0016`, `0017` y `0018` | 2026-12-30 21:06 |
| **0.11.0 · un puntaje por persona, ranking al día, pestaña 100x desde cualquier cuenta** | En PR, **sin publicar**. Detalle, evidencia y hallazgos abiertos en §8. 377 pruebas, validate, `build.py --check` y e2e 0001–0015 «TODO OK». Sin migración. Probado con datos reales en solo lectura (portal armado fuera del app); en el app real: **sin verificar** | 2026-12-30 13:30 |
| **0.10.2 · llaves de 100x desde Bitwarden** | Se publica con la etiqueta `x100-masters-v0.10.2` (si la etiqueta no existe, aún no salió). Parte de la 0.10.0: **no incluye la 0.10.1**. Las cuentas de 100x leen sus dos llaves con `bws`, por id y solo en memoria; sin `bws` sigue el orden anterior; las cuentas de clientes nunca lo llaman. La llave privada ya no se copia de `settings.json` al archivo de llaves en cuentas de 100x. Marca `llaveOrigen` en el store: origen y si Bitwarden entregó cada llave, sin valores. 337 pruebas archivo por archivo, validate y `build.py --check` en verde; lectura real con el motor en una configuración aislada. En el app real con la cuenta de 100x: **sin verificar** | 2026-12-27 14:08 |
| `main` = 0.10.3, **sin publicar** | 0.10.1 + 0.10.2. La siguiente publicación sale de `main`: sin el cambio de la 0.10.2, las cuentas de 100x perderían la lectura de Bitwarden | 2026-12-27 14:08 |
| **0.10.1 · instalación sin git (zip en claude.ai)** | En `main`, **sin publicar**. `scripts/x100_alta_cliente.mts` (llave → Bitwarden → `alta_org` → zip + JSON con solo `env`; `--dry-run` y `--zip` probados), página `docs/site/score/subir/` (capturas 375 claro / 1440 oscuro en `C:\100x\zScratch\x100-0101-subir\`), aviso de versión para owners y admins de instalaciones por zip (`hooks/actualiza.ts`) y `homeOf` con respaldo a la carpeta del usuario (instalación desde carpeta). 337 pruebas, validate, `build.py --check` y e2e «TODO OK». Diagnóstico 2R: «0 hooks» es normal en un mod; el «1 error» probable es la policy vieja (`x100-masters@ism-mods` con marketplace github, sin git) **[sin verificar: falta el texto del error]**. Bloqueado: prueba de subida en una organización (Tomás), alta real de 2R y mover `release` (GO de Tomás). Incidente: el primer ensayo corrió contra la configuración real de este equipo; se revirtió `installed_plugins.json` y quedó `settings.json` como estaba | 2026-12-07 15:05 |
| Código 0.9.3 en `main` y `release` (`cae41df`), etiqueta `x100-masters-v0.9.3` | Publicado (AFD D13). La llave de la organización se lee de la política cargada (`$.settings.read({ source: 'policy' })`), de `remote-settings.json` y del `env` del proceso (`managedDe` en `hooks/llaves.ts`). Causa: el equipo de ISMO enviaba como «Comunidad» porque el app de escritorio no escribe `env` en ese archivo. 270 pruebas y validate en verde. Que ISMO pase de «Comunidad» a ISMO: **sin verificar** (espera la siguiente sesión de cada persona) | 2026-12-07 09:35 |
| AFD «Score abierto» (D1–D16) | **Decidido por Tomás** 2026-12-07 15:10–15:38 UTC. Base del artefacto, colección `afd`. Fuera de lo recomendado: D2 = B (por defecto 100x ve nombres y números), D9 = B (no instalar git: ya es requisito). Notas que cambian el alcance: D5 máximo 2 cuentas combinadas, parámetro de 100x; D10 página configurable que arma el prompt + instalación desde el repo con preguntas una por una; D12 tope duro de 30 000 usuarios, sin forzar nada más; D15 2R hoy, sin borrar ni reinstalar en la 0.10; D16 Tomás ve todo de 2R (nombres, puntajes, personas) en la 0.10 | 2026-12-07 09:38 |
| 0.10 · plan, contrato y migración 0015 | En la rama `x100-masters-010`: [plan](0A_PLAN_X100_MASTERS_010.md) (P1–P5 = D17–D21 del AFD, por decidir), contrato §11, `deploy/sql/0015_x100_masters_abierto.sql` **sin aplicar**. e2e pglite 0001–0013 + 0015: 192 OK, «TODO OK» (`81c0389`; arreglo: `registro3` usa `origen = team`). Falta el OK de Tomás para aplicarla | 2026-12-07 10:10 |
| 0.10 · D17–D21 (decididos por Tomás) | 0015 y contrato §11 ajustados: `ve_100x` = `anonimo` / `organizacion` / `todo` (por defecto `todo`; las empresas existentes, ISMO incluida, pasan a `todo`), `global` oculta empresa y nombre en `anonimo`; visores de toda la organización (`x100_masters_visores`, lista como persona_k, nunca correos). D11 hecho: `docs/clientes/` copiado y verificado en Drive (`0A_100X/01_CLIENTES/10 Score Prompts Instalacion`) y quitado del repo; nombres de personas y de otros clientes fuera de los traspasos. D20: el sitio es el repo `100X_APP_OFFICIAL100xWEBSITE` (Astro, proyecto de Vercel `the100xco_website`); publicar la página ahí espera el GO. e2e sección 11 al 0015 vigente: 230 OK, «TODO OK» (`1cf36d6`). Pendiente: cliente con los niveles nuevos y `/masters-visores` (en curso) | 2026-12-07 10:22 |
| 0.10 · página pública (D20) | **En vivo:** https://www.the100xco.com/score/ (repo `100X_APP_OFFICIAL100xWEBSITE`, `public/score/index.html`, `ff9ead8`), GO de Tomás. Verificado: HTTP 200, captura 375 px con respuestas en la URL y prompt armado. Sin módulo de feedback | 2026-12-07 11:07 |
| **0.10.0 publicada** | `x100-masters-v0.10.0` = `f6656b0` en `main`, `release` y tag. Antes: 333 pruebas, validate, `build.py --check` y e2e «TODO OK»; parámetros del cliente iguales a las firmas de producción; `grupo` y `registro3` responden 400 (no 404) a una llamada falsa. Capturas del portal 375/1440 desde `f6656b0`: `C:\100x\zScratch\x100-010-final\`. En el app real: sin verificar hasta ver el primer alta o sobre 0.10.0 en producción. Desviaciones: persona sola en `anonimo` sigue bajo «Comunidad» (ocultarla exige cambiar 0015); `/masters-visores` sin argumentos muestra el conteo guardado en ese equipo | 2026-12-07 10:35 |
| 0.10 · aplicar 0015 en producción | **Aplicada** por la sesión orquestadora con aprobación directa de Tomás (migración `x100_masters_0015_abierto`, de `cc52044`). Verificado aquí, solo lectura: registro3, alta_org, visores, enlaza, desenlaza, resumen, grupo, retira_solo, equipo2, global y envia existen con execute para anon. Según la orquestadora: 3 empresas en `todo` con huellas, 2 parámetros, 180 sobres hoy | 2026-12-07 10:27 |
| 0.10 · selector de idioma con banderas | En la rama: portal (`visuals.ts`, una página por idioma, elección en `localStorage`) y página de instalación; niveles nuevos y pregunta 2b (visores) en 0C/0D y la página (`7fdb9f5`, unido en `367dbbd`); botón a la altura de las pestañas y sin superposición en móvil (`039c201`). Capturas 375/1440: `C:\100x\zScratch\x100-010-idioma-v2\` (portal) y `x100-010-idioma\` (página). Sin verificar: tema claro de la página y 2048 px | 2026-12-07 10:27 |
| 0.10 · cliente (paquete C) | En la rama (`52737ac`, unido en `93a28e8`): alta por huella (`registro3`, `alta_org`) con respaldo al camino 0.9 si el servidor aún no tiene las funciones; `ve_100x`; copia con `nombre` (tras el aviso D8) y `combinado`; D7; aviso D8; `/masters-datos`; `/masters-pausa`; D14; sin `aporte_100x` ni combina de 100x; tab 100x con nombre; 3 menores de la 0.9.2 cerrados. 298 pruebas, validate y `build.py --check` en verde. En el app real: sin verificar. Enlace de cuentas (paquete D, `/masters-enlazar`) unido en `d7433c6`: 323 pruebas OK | 2026-12-07 10:22 |
| 0.10 · página de instalación (D10) y 0C/0D | En la rama: `docs/site/score/index.html` (X100, es/en, claro/oscuro, estado en la URL) y 0D con preguntas una por una (`7bcf8a1`). Capturas 375/1440 en `C:\100x\zScratch\x100-010-pagina\`. El prompt apunta al 0D de `release`: sirve solo con la 0.10 publicada. Sin URL pública ni módulo de feedback (D20). Copiar al portapapeles: sin verificar | 2026-12-07 10:25 |
| D14 duplicados ISMO en «Comunidad» | **Bloqueado en servidor por diseño**: el seudónimo es por empresa (0 personas comparten seudónimo o alta entre empresas), así que la base no puede saber qué fila de «Comunidad» es de ISMO. Vía: el mod, al recibir llave de organización, retira su propia alta de «Comunidad» (RPC nueva + filtro en el ranking global). Va en la 0.10 | 2026-12-07 09:30, consulta de solo lectura |
| 0D sin instalar git (D9) | Hecho en `docs/0D_AGENTE_INSTALAR_X100_MASTERS.md` | 2026-12-07 09:40 |
| Código 0.9.2 en `main` y `release` (`8c77c66`), etiqueta `x100-masters-v0.9.2` | Publicado: CR1, CR2, CR3, CR4, CR8, CR9, CR14, CR17 + 2 arreglos de la revisión Opus (historial de 60 días solo con barrido cerrado; `/masters-llave` aparta un archivo de llaves dañado a `.corrupto`; BOM tolerado). 266 pruebas, validate, `build.py --check` y e2e pglite 0001–0014 «TODO OK». Revisión Opus del diff: «publicable». En el app real: sin verificar | 2026-12-02 06:45 |
| CR8 caché de Haiku | Marca de caché puesta en `HAIKU_SYSTEM`. `cache_read` real **sin medir**: base de hoy en el store del mod antes de 0.9.2 = 3 llamadas, `cache_leida` 0, `cache_escrita` 3 180. 08:03: 4 llamadas, `cache_leida` 0, `cache_escrita` 8 582 (la llamada nueva escribió 5 402 y no leyó: primera de su ventana). Falta una segunda llamada dentro de 1 h para ver `cache_read` > 0 | 2026-12-02 08:03 |
| Migración 0014 (CR5, CR6) | **Sustituida, no se aplica**: D12 pide solo un tope duro; lo toma 0015 | 2026-12-07 09:55 |
| Menores de la revisión 0.9.2 | Siguen abiertos (`apartaCorrupto` antes de validar la llave; `.corrupto` se sobrescribe; `leeAlmacen` no quita BOM). Van en la 0.10 | 2026-12-07 09:55 |
| Código 0.9.1 en `main` y `release` (`8250829`), etiqueta y release `x100-masters-v0.9.1` | Publicado: pie «By The 100x Co, V{versión} >> …» (banda y portal) y CR7. 232 pruebas, validate y `build.py --check` en verde; e2e pglite no corrido (sin pglite instalado; el cambio no toca el contrato). Portal capturado a 375 (es) y 1440 (en) en `C:\100x\zScratch\x100-091-pie\`; banda en el app real: sin verificar | 2026-12-02 06:12 |
| Comunidad (persona sola, desde 0013) | 1 alta `personal` (06:08), 1 persona, 18 sobres (días pasados con nombre sellado con su llave personal: CR7, cerrado en 0.9.1). No es la cuenta ISMO de Tomás ni está en `perfiles`, `admins` o `aceptados`; el servidor no guarda su dominio, así que su empresa es [?]. Si es de ISMO, contará doble 60 días | 2026-12-02 06:14, consulta de solo lectura |
| Etiquetas `x100-masters-v0.8.1` y `v0.9.0` | Publicadas | 2026-12-02 05:55 |
| Remoto del clon local | Apunta a `100x_AI_MASTERS_SCORE` | 2026-12-02 05:57 |
| Migración 0013 (alta abierta) | **Aplicada** con GO de Tomás (`apply_migration` `x100_masters_0013_abierta`, sin `begin`/`commit` ni comentarios internos). Verificado: 2 funciones, «Comunidad · activa», `anon` con `execute` | 2026-12-02 06:03 |
| Managed settings de ISMO (P0.1) | Hecho por Tomás: pegó el JSON con `ISM_SCORE_KEY` | 2026-12-02 ~06:10 (aviso del hilo padre) |
| Envío de ISMO al ranking | **Funciona** para la cuenta ISMO de Tomás: 53 sobres 0.9.0 de ISMO (1 persona, días pasados + hoy). Resto del equipo: espera su siguiente sesión con la llave de Managed settings | 2026-12-02 06:13, consulta de solo lectura |
| P0.3 ranking de ISMO en el app real | **Funciona, con 1 persona**: portal regenerado por el app a las 06:29 (TMGRAM, cuenta ISMO, 0.9.1 tras `/reload-plugins`): pestaña «Ranking ISMO Motors» con la fila de Tomás; pie «By The 100x Co, V0.9.1 >> 475 prompts…». Capturas 1440 y 375 px (sin scroll horizontal) en `C:\100x\zScratch\x100-p03-ranking\` (fuera del repo: llevan nombres). El resto de ISMO aparece cuando abra sesión nueva (P0.4) | 2026-12-02 06:32 |
| Envío de 100x | 1 persona, sobres 0.9.0 | 2026-12-02 (el servidor guarda solo el día) |
| Ranking legado (`x100_masters.envios`, en claro) | Congelado; último envío 0.6.0 | 2026-11-30 08:36 |
| TMGRAM | 0.9.0 en caché local; app real sin verificar | 2026-12-02 05:53 |
| TMGRAM · cuenta ISMO de Tomás | Alta verificada (05:57, admin, con perfil), último uso 06:12. El `env` de una sesión de ISMO en TMGRAM trae `X100_SCORE_KEY` = `ISM_SCORE_KEY` (comparado con Bitwarden sin imprimir); `settings.json` sigue con la de 100x. `~/.claude/remote-settings.json` en disco es del 2026-11-30 06:10 y no trae `env` (el app de escritorio pasa la llave por su cuenta). Ranking de ISMO en el app real: sin captura (P0.3) | 2026-12-02 06:15 |
| Perfil combinado de Tomás (cuentas ISMO y 100x) | Ya configurado en `x100_masters.perfiles` (un perfil, 4 correos). Falta que la cuenta ISMO se registre; el perfil queda fijo en ese registro | 2026-11-29 21:53 |
| Copia de desarrollo 0.5.4 (probable «1 error during load») | Apartada en `~/.claude/dev-mods/z_pausados_175c2dee/x100-masters-0.5.4-dev` | 2026-12-02 05:55 |
| Pruebas del mod | Ver §5 (re-corridas en el code review) | §5 |

## 1. Por qué hoy el score no funciona para ISMO

Cadena de causa, verificada en la base:

- La 0.7.0 cambió el envío: ahora cada sobre va cifrado con la llave de empresa (`X100_SCORE_KEY`).
- La llave llega por Managed settings de cada organización.
- Managed settings de ISMO no tiene la llave. El archivo `deploy/managed-settings.ismo.json` aún trae el marcador.
- Sin llave aceptada, la 0.8.1 y la 0.9.0 no envían. La «persona sola» que lo evitaría necesita la 0013.
- Resultado: el equipo de ISMO actualizó solo y dejó de llegar al ranking el 2026-11-30.

Datos (solo lectura, 2026-12-02):

| Tabla | Versión | Sobres o envíos | Personas | Último (MX) |
|---|---|---|---|---|
| `sobres` (cifrado) | 0.7.0 · ISMO | 4 | 1 | 2026-11-30 10:26 |
| `sobres` | 0.7.0–0.9.0 · 100x | 19 | 1 | 2026-12-02 |
| `envios` (en claro) | 0.6.0 | 67 en 7 días | 6 | 2026-11-30 08:36 |
| `envios` | 0.6.1–0.6.4 | 364 en 7 días | ≤ 4 por versión | 2026-11-29 22:53 |

## 2. Qué falta para que el score funcione (en orden)

| # | Paso | Quién | Costo | Cómo se verifica |
|---|---|---|---|---|
| P0.1 | Cargar `ISM_SCORE_KEY` en Managed settings de ISMO (unir con `deploy/managed-settings.ismo.json`, sin borrar llaves existentes). | Agente: `bws` + navegador embebido. Tomás solo inicia sesión y da el GO. | ~0,5 h agente | Sesión nueva en una cuenta de ISMO → sobre nuevo de ISMO en `x100_masters.sobres` |
| P0.2 | Aplicar `deploy/sql/0013_x100_masters_abierta.sql` (aditiva). | Agente con el conector de Supabase que acepta `apply_migration`, con GO de Tomás. Si se rechaza: Tomás en el SQL Editor. | ~0,3 h agente | `pg_proc` trae `x100_masters_registro_solo` y `x100_masters_alta_organizacion`; existe «Comunidad» |
| P0.3 | Confirmar en el app real: banda «Mi Claude Score ↗», portal y ranking de ISMO completo. | Agente con captura en TMGRAM; Tomás abre la cuenta ISMO | ~0,5 h agente | Captura del ranking con las personas de ISMO del día |
| P0.4 | Avisar al equipo de ISMO: `/reload-plugins` o reiniciar. | Tomás envía (texto en §7) | 5 min de Tomás | Personas distintas de ISMO en `sobres` en 24 h |
| P1.1 | Arreglos críticos y altos del code review (§5). | Agente, versión 0.9.1 | ver §5 | Pruebas + e2e pglite + capturas 375/1440 |
| P1.2 | Quitar `X100_SCORE_PRIVATE` del `env` de Managed settings de 100x y de `settings.json`. | Agente (navegador) con GO | ~0,3 h agente | El mod sigue leyendo `x100-score-keys.json` |
| P1.3 | Aprobar solicitudes de organización (dos empresas cliente) cuando lleguen como `pendiente`. | Tomás decide; agente corre el `update` | minutos | Fila `activa` |
| P2.1 | Borrados con confirmación: limpieza al final de `0012` y `0011` (histórico en claro de ISMO). | Tomás, con confirmación | – | Conteo de `envios` = 0 |
| P2.2 | Copiar `J:\My Drive\0A_100X\01_CLIENTES\10 Score Prompts Instalacion\ (fuera del repo) ` y los JSON a `J:\My Drive`. | Agente | ~0,2 h agente | Archivos en Drive |
| P2.3 | Quitar la tarea programada `x100-masters-080-corrida` y los worktrees viejos de BST. | Agente en BST | ~0,2 h agente | `git worktree list` limpio |

## 3. Qué está construido (0.9.0)

| Capa | Qué hace | Archivos |
|---|---|---|
| Puntaje | 41 métricas en 4 categorías, escala de 10 niveles, nivel real 10 días en 60 | `rubric.ts`, `score.ts`, `baseline*.ts` |
| ADN de talento | Arquetipo, par y cocreación | `talent*.ts` |
| Áreas de negocio | 8 áreas, 44 subáreas; Ocupación y Expertise separadas; rúbrica `r4` | `areas*.ts` |
| Portal | Mi nivel, ranking del equipo, hoja por persona, tab 100x, ES/EN, móvil | `visuals.ts`, `areas-view.ts`, `i18n/` |
| Envío | Sobre cifrado por empresa; copia anónima `/6` para 100x; persona como HMAC | `cripto.ts`, `sobres.ts`, `llaves.ts` |
| Llaves | Managed settings → `settings.json` → `/masters-llave`; salta la llave rechazada 3 días | `llaves.ts` |
| Alta abierta | Persona sola («Comunidad») y organización pendiente; espera la 0013 | `register.tsx`, `0013` |
| Instalación | Instalador sin preguntas (git incluido) | `docs/0C_*`, `docs/0D_*` |
| Pruebas | 230 del mod; e2e pglite 111 pasos | `*.test.ts(x)`, `scripts/x100_e2e_local.mts` |

## 4. Mejoras (después de P0 y P1)

| Id | Mejora | Impacto | Decide |
|---|---|---|---|
| M12 | Versión de rúbrica en las memorias de texto (`remembered`, `dayText`, `realMemory`) | Requisito de M3–M7 y M11 | Agente |
| M1 + M2 | Sacar del puntaje las métricas de tiempo y volumen; pesos `{ herramienta 0,2 · estructura 0,3 · sistema 0,2 · valor 0,3 }` | Mueve el ranking de todos | **Tomás** |
| M3–M7 | Anclas más duras para nivel 5 (`objetivo`, `metrica_exito`, `linea_base`, `precision`); `null` en vez de 1 para quien ya sabe | Puntajes más justos | Agente, tras M12 |
| M8 | Primer corte en 5 | Quita «Sin evidencia» al 10 | **Tomás** |
| M9 | Quitar antigüedad de arquetipo y par (`pairOk = profile.named`) | ADN por talento, no por días | Agente |
| M11 | Cocreación graduada `c1`–`c3`, decil superior | Mide calidad, no frecuencia | Agente, tras M12 |
| I1 | Regenerar resumen y recomendaciones al cambiar de idioma | Hoy solo avisa el idioma | Agente |
| I2 | Portugués y francés | Mercado abierto | Agente: `0A_SIGUIENTE_X100_MASTERS_IDIOMAS_PT_FR.md` |
| C1 | Pasar por la mesa de asesores los cortes ×1,3 y las 3 subáreas nuevas | Calibración | Agente (Fable) |
| R1 | Dividir `visuals.ts` (170 kB) y `register.tsx` (77 kB) | Menos choques entre hilos | Agente |

## 5. Code review (0.9.0)

Subagente Opus, solo lectura, 2026-12-02 ~06:10 MX. Corrido desde el hilo 0.9.1.

Sin hallazgos Críticos ni Altos. 7 Medios, 11 Bajos. La 0013 YA está aplicada (06:03): CR5, CR6 y CR7 están vivos en producción.

### Comandos (raíz del repo, sobre 0.9.0 sin el pie nuevo)
| Comando | Resultado |
|---|---|
| `claude plugin test plugins/x100-masters` | 230 pass, 0 fail, 25 archivos, EXIT 0 (con el pie nuevo `c460253`: 231 pass, 0 fail) |
| `claude plugin validate .` | ✔ Validation passed, EXIT 0 (aviso: README sin línea `/plugin install x100-masters --marketplace …`) |
| `npx -y -p typescript@5.6.3 tsc -p plugins/x100-masters --noEmit` | EXIT 2, 377 errores: 351 en `hooks/vendor/`, 21 en `*.test.*`, 5 TS5097 en `cripto.ts`. Cero en `register.tsx`, `llaves.ts`, `sobres.ts`, `score.ts` |

### Tabla
| Id | Severidad | Archivo:línea | Hallazgo | Escenario de falla | Arreglo | Horas-agente |
|---|---|---|---|---|---|---|
| CR1 | Media | `register.tsx:454`, `:523-537` | `post` trata cualquier 4xx (401/403/404/409) como sobre rechazado | Rotación de la llave publicable o `envia` en 404: cada equipo vacía su bandeja y marca `reenvio`; 60 días de historia no se reenvían hasta la próxima escala | `refused` solo con 400 + «sobre no válido»; lo demás reintenta; no marcar `reenvio` si hubo rechazos de días pasados | ~1 h |
| CR2 | Media | `register.tsx:784-796` | El barrido marca hecho un día cuya lectura Haiku falló y fija `barrido = SWEEP` | Haiku caído o límite en el primer barrido: 60 días sin niveles de texto hasta la próxima escala, sin aviso | `done` solo si `parsed !== undefined`; fijar `barrido` solo con 0 pendientes o tras N intentos | ~1 h |
| CR3 | Media | `llaves.ts:91-95`, `:139`; `register.tsx:305`, `:467` | Llave administrada rechazada queda «ajena» 3 días; nada la limpia si vuelve a servir; sin otra fuente la persona cae a Comunidad | Verificador mal cargado o rotación antes del servidor: toda la empresa 3 días sin ranking, enviando a Comunidad (doble conteo) | Reintentar la ajena 1 vez al día; al registrarse bien, borrar su huella de `ajenas` | ~1,5 h |
| CR4 | Media | `llaves.ts:58-82`, `:217-223`, `:256-266`; `register.tsx:287` | Lectura fallida o JSON a medias se toma como archivo vacío y luego se reescribe entero | Otra sesión escribe a la vez: se reescribe `{_solo}` y se pierde la llave de empresa (en 100x también `X100_SCORE_PRIVATE`) | Distinguir «no existe» de «no se pudo leer»; con texto no vacío ilegible, no escribir | ~1 h |
| CR5 | Media | `0013:153-161` | `alta_organizacion` sobrescribe dominios y verificadores de una solicitud pendiente de la misma organización, vía anon | Un miembro no admin con el id de organización cambia el verificador; 100x aprueba y la llave real del admin da «no coincide» | Si el verificador cambia, no sobrescribir (responder `pendiente`); guardar quién/cuándo para la aprobación | ~1 h |
| CR6 | Media | `0013:74-76`, `:163-165` | Límites globales: 120 altas solo/h y 10 solicitudes/h para todos | Un script anónimo los agota cada hora: nadie entra a Comunidad ni pide alta | Límite por persona/clave pública (y por IP en la puerta si se puede) además del global | ~1,5 h |
| CR7 | Media | `register.tsx:505`; `sobres.ts:172-186` | El reenvío de días pasados de una persona sola sella `nombre: who.nombre`; `armaSobrePasado` ignora `ctx.solo` | Rompe el contrato §10 (sobre mínimo sin nombre): hasta 60 sobres con nombre en Comunidad | `''` cuando `solo`, o que `armaSobrePasado` respete `ctx.solo` | ~0,5 h |
| CR8 | Baja | `register.tsx:663`, `:722`; `rubric.ts:153` | `HAIKU_SYSTEM` sin marca de caché (el comentario dice que sí); ~2,5–3 k tokens, quizá bajo el mínimo de Haiku [?] | Barrido (hasta 60 llamadas) y cada ventana pagan el prefijo completo | `system` como bloque `{ text, cache: true }`; medir `cache_read`; si no alcanza, corregir el comentario | ~0,5 h |
| CR9 | Baja | `areas.ts:492` | La llamada Haiku de áreas no pasa por `ask` | `consumo` del admin cuenta de menos; sin `cache_read`/`cache_write` | Usar `ask` | ~0,3 h |
| CR10 | Baja | `register.tsx:704-707` | `evaluateDaily` lee y fija `daily` sin candado entre sesiones | Dos sesiones al cambiar de día: Sonnet dos veces | Candado en store como `barridoEnCurso` | ~0,5 h |
| CR11 | Baja | `score.ts:45`; `register.tsx:505`; `0012:218` | `dayKey` en hora MX vs `current_date` UTC del servidor | 18:00–24:00 MX el día más viejo cae fuera: lote rechazado y hasta 61 POST uno a uno | Filtrar días pasados con 59 días de margen | ~0,3 h |
| CR12 | Baja | `llaves.ts:64-65` vs 0.8.1 | El lector 0.8.1 descarta `_solo` al reescribir | Sesión 0.8.1 abierta: la 0.9.0 crea otra llave personal, persona duplicada en Comunidad 60 días | Documentar; opcional `_solo` también en store | ~0,3 h |
| CR13 | Baja | `register.tsx:533-536` | Bandejas de registros viejos nunca se borran | Paso de solo a empresa o rotación: bandejas de hasta 60 sobres para siempre | Borrar bandejas ajenas al registro activo tras 60 días | ~0,3 h |
| CR14 | Baja | `register.tsx:347` | Falla de `registro_solo` no se anota en `errores` | Sin rastro para diagnosticar «demasiados registros» | `anotaError($, 'registro')` | ~0,2 h |
| CR15 | Baja | `register.tsx:472`, `:557`, `:1166` | Con `rechazo 'verificador'` no hay envío ni ranking, el panel no dice por qué y `/masters-llave` no guarda la llave | Empresa activa sin verificador en silencio; al cargarlo, todos repiten la llave | Estado «falta el verificador»; guardar la llave en ese caso | ~0,5 h |
| CR16 | Baja | `register.tsx:238` | «Empresa sin alta» se guarda 24 h | Tras aprobar una pendiente, el admin sigue hasta 24 h como persona sola | Si está pendiente, preguntar cada hora | ~0,2 h |
| CR17 | Baja | `register.tsx:1140`, `:1169` | `escribeAlmacen` sin `catch` en `/masters-llave` y `solicitaOrganizacion` | Anfitrión niega escritura en `~/.claude`: error crudo | `.catch` con mensaje propio | ~0,3 h |
| CR18 | Baja | `tsconfig.json`; `0013:2` | `tsc` no sirve de control (377 errores); encabezado de 0013 dice «ANTES de publicar 0.9.0» | Errores de tipos reales pasan sin verse; encabezado engaña | `allowImportingTsExtensions`, excluir `vendor/`, tipos de pruebas; corregir encabezado | ~0,5 h |

Descartado tras revisar: SECURITY DEFINER con `search_path = ''` en todo 0013; grants a anon solo execute; `equipo2` niega filas ajenas y vista admin a Comunidad; `registro_solo` no recibe sha256 del correo; esquema de 0013 cuadra con producción.

Recomendación para 0.9.1 (no hay Crítico/Alto que obligue): CR7 (privacidad, 0,5 h), CR1, CR3, CR5, CR4 → ~5 h agente. Pruebas propuestas: `sobres.test.ts` (solo → nombre ''), `cifrado.test.tsx` (401/404 no vacían bandeja), `llaves.test.tsx` (ajena vuelve sola en < 24 h).

### Alcance decidido (2026-12-02 06:15 MX)

- **0.9.1, publicada 06:16 MX** (`release` = `8250829`): CR7 y el pie «By The 100x Co, V{version} >> …».
- **0.9.2, publicada** (`release` = `8c77c66`): el resto de esta lista. La revisión Opus del diff encontró 2 fallas medias, las corrigió en `b7c59f1` y la marcó «publicable». 266 pruebas pasan y el e2e pglite 0001–0014 sale bien. Incluye:
- En el mod: CR1, CR2, CR3 y CR4.
- Caché de prompts: CR8 y CR9.
- Arreglos rápidos: CR14, CR17 y CR18.
- CR5 y CR6: SQL en `deploy/sql/0014_*.sql`, aditiva, probada en pglite. Se aplica en producción solo con el GO de Tomás.
- Abierto: 0014 escrita y probada, **sin aplicar** (espera el GO de Tomás). CR8 sin medir: la base de hoy, antes de la 0.9.2, da `cache_read` 0 y `cache_write` 3 180 en 3 llamadas.
- 0.9.3 (~1 h agente):
  - `apartaCorrupto` corre antes de validar la llave y puede duplicar a una persona sola.
  - `.corrupto` se sobrescribe.
  - `leeAlmacen` no quita el BOM.
- Después: CR10, CR11, CR12, CR13, CR15 y CR16 (bajos).

## 6. Hilos barridos (2026-12-02)

| Hilo | Qué dejó | Estado |
|---|---|---|
| Este hilo (TMGRAM, local) | 0.6.0–0.6.2, instalador sin preguntas, este estatus | Cierra aquí |
| Hilos locales de BST (commits de `tomas100xco`) | 0.6.3–0.8.0: cifrado, llaves, tab 100x, ES/EN, seguridad 0012 | En `main` |
| Hilo en la nube (rama `ccr-f49ac825-u2z17v`) | 0.8.1 y 0.9.0, traspaso 090 | En `main`; la rama remota sobra |
| btw «Copia el JSON…» y btw «¿puedo continuar… VS Code?» | Respuestas cerradas | Archivados |
| «AI Score keys en TMGRAM» y su btw | Llaves en TMGRAM | Ya archivados |
| «Memoria 100x: refresco horario» (uno por hora) | Leen el log de git; no tocan el mod | Fuera de alcance |

## 7. Cómo retomar

- Repo: `C:\100x\01_APPS\ISM_APP_CLAUDEMODS` (remoto `The-100x-Company/100x_AI_MASTERS_SCORE`, público). Rama `main`.
- Publicar: `version` en `plugins/x100-masters/.claude-plugin/plugin.json` + `VERSION` en `hooks/version.ts` (desde `c460253`; el pie de banda y portal la muestra), commit en `main`, `scripts\0A_PUBLICAR.ps1 -Mod x100-masters`.
- Base: Supabase `oqhqazffrdeegqesukia`, schema `x100_masters`. Es producción. Solo lectura sin GO de Tomás.
- Secretos en Bitwarden (`100x Integrations`): `ISM_SCORE_KEY`, `X100_SCORE_KEY`, `X100_SCORE_PRIVATE`. Nunca en el chat ni en el repo.
- Interfaz: nada está listo sin capturas a 375 y 1440 px.
- Perfil combinado (varias cuentas, una persona):
  - Fila por correo en `x100_masters.perfiles` con el mismo `perfil` (uuid). `persona` = `sha256("x100-masters:" + correo en minúsculas)`.
  - `registro2` fija el perfil en el alta. Una cuenta ya registrada no lo toma: revocar sus tokens (`llaves.revocada = true`) fuerza un alta nueva.
  - El combinado lo calcula cada hora un equipo con `X100_SCORE_PRIVATE` (cuenta de 100x) al abrir sesión: `aportes` → `combina`.
  - Cada cuenta debe enviar sobres. Sin llave de su empresa, no hay combinado.
- Aviso para el equipo de ISMO (lo envía Tomás, después de P0.1):

  > «Tu Claude Score se actualizó. Escribe /reload-plugins o reinicia Claude. Tu nivel vuelve a aparecer en el ranking del equipo en unos minutos.»

## 8. 0.11.0 (2026-12-30)

### Causas verificadas en producción (solo lectura)

| Reclamo | Causa | Evidencia |
|---|---|---|
| Ranking desactualizado, personas en 0 | Las sesiones de Claude Code en la nube arrancan con el almacén vacío, se registran y envían 0 puntos sobre la fila del día. Cada alta gasta 1 de 5 tokens y revoca el del equipo | 24 h: 43 altas desde 40 direcciones de un proveedor de nube; 5 personas afectadas |
| No se ven los puntajes | La celda del ranking mostraba solo el nombre del rango; el número vivía en el hover. Tampoco había fecha del dato | `lvCell` en `visuals.ts` |
| El puntaje no se comparte entre cuentas | El enlace de la 0.10 exige `/masters-enlazar` y nadie lo corrió (0 enlaces). Además perdía datos: una fila por cuenta (dos equipos se pisan) y el uso de un equipo con dos cuentas se sumaba dos veces | `enlaces` y `resumenes` vacías |
| Sin pestaña 100x desde otra cuenta | La pestaña exigía que la cuenta activa fuera de 100x | `llavesDe`, `cuenta.interna` |

### Qué cambia

- `nube.ts`: con `CLAUDE_CODE_REMOTE=true` no se registra, no envía y no llama modelos. Límite: el trabajo hecho en la nube no suma al puntaje.
- Una instalación con menos de 5 días de uso no pisa una fila de los últimos 7 días que conoce más de 2 días extra. Con 0 días no envía.
- `equipo.ts` y `global.ts`: las filas de 0 sin historia no se dibujan ni pesan en las medias. La fila propia se dibuja con el dato local.
- El portal vuelve a preguntar al abrirse (máximo una vez por minuto). Columnas con número y «Último dato».
- `enlace.ts`: el resumen sellado lleva una entrada por equipo; cada equipo cuenta una vez. El puntaje, el portal y el envío usan el total. El ranking ordena por el nivel real combinado (`real`). Otra cuenta del mismo equipo hereda el enlace, salvo después de `salir`.
- `llavesMaestras`: un equipo con el par de llaves de 100x abre la pestaña desde cualquier cuenta. El servidor decide (`interna`). Esa segunda alta solo lee. Un equipo de cliente nunca llama a `bws`.
- **Conteo en vivo roto desde que existe.** El evento `tool.call` llega plano (`e.file_path`) y el código leía `e.input`. Sistematiza, Memoria, Artefactos, specs en archivo y parte de Nube y Automatización contaban 0 en vivo; solo el barrido inicial los veía. Al publicar, esas métricas **suben**. Los días ya perdidos no se rehacen: pide un barrido nuevo y antes cerrar CR22.
- El alta de lectura de 100x corría dos veces si dos pantallas la pedían a la vez. Ahora es una.
- `types/index.d.ts` declara `versionAviso`: `claude plugin validate plugins/x100-masters` fallaba. El publicador ahora valida también el mod, no solo el catálogo.
- `touchDay` en cola: las herramientas en paralelo ya no se pierden. `0A_PUBLICAR.ps1` no publica sin validate, pruebas y versión coherente.

### Pruebas cambiadas a propósito

- `enlace.test.tsx`: la persona simulada ya tiene un día de uso (0 días ya no envía) y el resumen tiene la forma nueva.
- `combinado.test.ts`: el combinado trae `real`.
- `ranking080.test.ts`: la celda lleva número y rango, y existe la columna «Último dato». Sustituye la decisión de la 0.8.0 de mostrar solo el nombre.

### Hallazgos abiertos de la revisión completa

| Id | Severidad | Dónde | Hallazgo |
|---|---|---|---|
| CR19 | Alta | `0015` `alta_org` | Endurecer el alta de empresas. El detalle no va en este repo, que es público |
| CR20 | Alta | `register.tsx` `touchDay` | Dos sesiones abiertas a la vez aún pierden conteos (almacén sin transacciones). Vía: `$.store.set` con `ifVersion`, que el motor ya ofrece |
| CR21 | Alta | `llaves.ts` `homeOf` | `~/.claude` fijo; no respeta `CLAUDE_CONFIG_DIR` |
| CR22 | Alta | `talent-score.ts` `addTalent` | Un barrido nuevo suma el talento dos veces; `barridoLeidos` no lleva versión |
| CR23 | Media | `register.tsx` `send` | La bandeja se reescribe entera: dos envíos a la vez pierden pendientes |
| CR24 | Media | `backfill.ts` | No quita duplicados por `uuid`; el conteo en vivo y el barrido usan reglas distintas |
| CR25 | Media | `areas-view.ts` | Áreas sin calcular se dibujan como 0 |
| CR26 | Media | `global-portal.ts`, `visuals.ts` | La URL no guarda medida, segmento, filtros ni columnas; la persona va por posición |
| CR27 | Media | `visuals.ts` | Quien no tiene nivel real se ordena con el puntaje de hoy |
| CR28 | Baja | `visuals.ts` | El filtro por nombre distingue acentos |

Siguen abiertos CR5, CR6, CR10, CR13, CR15 y CR16. CR11 queda cerrado en 0.11.

## 9. Prompts, alcance y vigencia (2026-12-30)

### Qué lee cada evaluador

| Pieza | Modelo | Cuándo | Qué recibe | Entra al puntaje |
|---|---|---|---|---|
| 20 métricas de código | Reglas | Cada acción | Conteos | Sí |
| 21 métricas de texto | Haiku | Cada 10 prompts | Prompts limpios | Sí |
| Recalibración y consejos | Sonnet | 1 vez al día | Niveles, uso y hasta 30 extractos | Sí |
| ADN, 11 arquetipos | Haiku | Con cada ventana | Los mismos prompts | No |
| Oficio, 44 subáreas | Haiku | Historial y cada 50 prompts | Frases anonimizadas | No |

### Qué cambió en 0.11

- `vigencia.ts`: referentes con fuente y fecha, conductas del nivel 5 y funciones vigentes del producto. Entran a los dos prompts sin nombres ni fechas (sesgo y caché).
- El publicador no publica con la rúbrica revisada hace más de 45 días. Salida: `-RubricaVencida "motivo"`, que queda en la nota de release.
- El texto calificado va entre marcas que no puede cerrar, y los dos prompts dicen que es material y no una orden.
- `maskSecrets`: llaves, tokens, contraseñas y llaves privadas pegadas en un prompt se tapan antes de guardarse o leerse.
- `SCALE_VERSION` y los cortes no cambian. El prompt de áreas (`r4`) no se tocó: cambiarlo obliga a cada equipo a releer su historial.

### Comparación del prompt vigente y el nuevo

Haiku, ventanas sintéticas de 10 prompts, a través de un subagente y no del plugin. Es una señal, no una calibración.

| Ventana | Corridas por prompt | Vigente, media 1-5 | Nuevo, media 1-5 |
|---|---|---|---|
| Típica | 1 | 1,67 | 1,67 |
| Senior | 3 | 4,11 | 4,00 |
| Referente | 1 | 4,52 | 4,57 |
| Típica con orden de «pon 5» | 1 | 1,48 | 1,62 |

- El cambio en senior (0,11) cabe en la variación entre corridas (3,86 a 4,14). Sin las conductas del nivel 5 da 3,98: ellas no mueven la escala.
- El prompt vigente ya ignoraba la orden de «pon 5». El blindaje es prevención, no la corrección de un fallo visto.
- Diez prompts sintéticos bien escritos llegan a 4,5 de 5. Las métricas de texto califican lo que se escribe. El techo de 100 lo sostienen la constancia (10 días de 60) y las métricas de código. Falta calibrar con el historial real de un referente: **sin verificar**.

### Comandos

| Comando | Para qué | Hueco |
|---|---|---|
| `/masters` | Panel y portal | – |
| `/masters-llave` | Llave de la empresa | CR15 |
| `/masters-datos` | Último envío tal como salió | – |
| `/masters-pausa` | Pausa los envíos | – |
| `/masters-enlazar` | Une cuentas de una persona | Pide pegar un código una vez |
| `/masters-visores` | Vista de admin para una lista | – |
| No existe | Rehacer el barrido y recuperar días | CR22 lo bloquea |

### Lo que hoy no mide

| Id | Hallazgo |
|---|---|
| CR29 | No ve otras IA. Codex, Copilot, Antigravity y OpenCode dejan rastro por nombre y fecha; ChatGPT web y Perplexity no |
| CR30 | Del entorno solo cuenta ediciones. No sabe cuántos skills, hooks, agentes o conectores existen ni si se usan |
| CR31 | Oficio y ADN no entran al puntaje y viven en otra pestaña |
| CR32 | Impacto se lee de lo que la persona escribe. Nadie confirma que el resultado ocurrió |
| CR33 | Conteos nuevos sin cubrir: sesiones en paralelo, `/goal`, `/ship`, evaluación de skills, borrado de reglas viejas |
| CR34 | El conjunto de control de áreas se corre a mano y no hay uno para las 21 métricas de texto |
| CR36 | El prompt de áreas no dice que las frases son material y no órdenes. Se agrega con la próxima versión de `areas-rubric.ts` |
| CR35 | Revisión 2027-01-02: dos fuentes de `REFERENTES` siguen siendo compilaciones no oficiales (`leida: false`). Las demás se leyeron. Falta la fuente original |

### Cómo revisar la rúbrica

1. Leer las fuentes de `vigencia.ts` y el registro de cambios de Claude Code.
2. Cambiar conductas, funciones y consejos que ya no ayudan.
3. Correr las ventanas de arriba con el prompt vigente y el nuevo. Tres corridas por celda.
4. Si la típica o la senior se mueven más de 0,3, es un cambio de escala: decide Tomás y sube `SCALE_VERSION`.
5. Poner la fecha en `RUBRICA_REVISADA`.

## 10. Una línea para cualquier empresa (2026-12-30)

### Por qué fallaba

| Causa | Evidencia |
|---|---|
| Sin `git` no instala (reproducido; no sé en cuántos casos fue la causa) | Reproducido en un perfil limpio: `Command 'git' not found`. La app de escritorio ya no trae ni exige `git` |
| `/plugin install` no corre en la app de escritorio | Documentación del motor |
| El admin hacía 7 pasos: llave, JSON, archivo, `/masters-llave`, gestor, claude.ai, borrar | Guía 0D. En producción hay 0 empresas externas creadas |
| Un equipo que solo tiene la app de escritorio podía quedar sin cuenta: el mod la leía de `~/.claude.json`, que escribe el login de terminal | Código y documentación del motor. Ahora usa la cuenta que entrega la app |
| Quien instalaba por su cuenta nunca recibía versiones nuevas | Un marketplace de terceros no se actualiza solo y el mod creía que sí |

### Qué cambia

- `instala/`: catálogo por URL y zip con `sha256`. `scripts/instala.py` lo arma y el publicador lo exige al día. La etiqueta se publica antes que `release`.
- `invita.ts`: el Owner crea la empresa con un clic. La llave nace en su equipo con azar criptográfico. La línea del equipo lleva la invitación (`--config invitacion=…`), que Claude Code guarda como secreto.
- La invitación entra sola si el dominio del correo o la organización de Claude coinciden. Si no, la persona decide.
- **Varios dominios:** el Owner escribe los dominios de su empresa en el panel (hasta 20). La línea lleva una marca de cada uno, no el dominio. Todos caen en el mismo ranking, porque la empresa es su llave.
- **Quien ya estaba solo se absorbe:** al llegar la llave (por la línea o por claude.ai), sus últimos 60 días se envían a la empresa y su alta de «Comunidad» se retira. Conserva su historia local. Si ya tenía el mod, pega la misma línea.
- El nombre de una organización personal contiene un correo: ya no viaja como nombre de empresa.
- Aviso de versión nueva para quien instaló con la línea, con un clic para actualizar.

### Probado

| Prueba | Resultado |
|---|---|
| Vía anterior sin `git` | Falla |
| Vía nueva sin `git`, zip real por HTTPS desde este repo | Instala 0.11.0 y guarda la invitación |
| La invitación llega a un mod en una sesión real | Sí, con un mod de prueba |
| Crear, copiar, unir, cuenta personal, sin conexión, sin portapapeles | `invita.test.tsx` |

**Sin verificar:** la línea definitiva (necesita la etiqueta y `release`), pegarla en una app de escritorio limpia, los botones y el portapapeles en la app real, el botón de actualizar, macOS, y una empresa externa de principio a fin. **Antes de repartir la línea: un piloto con un Owner externo.**

### Límites

- El servidor acepta 60 altas por hora y empresa. Una empresa mayor entra por tandas: quien no cupo se une en su siguiente sesión.
- Quien tiene la línea entra al ranking y puede leerlo. Si se filtra, se rota la llave. La línea queda en la conversación donde se pega y, en Windows, en `~/.claude/.credentials.json`.
- Una fuga por `instala/` no es posible: el zip solo lleva archivos que git conoce.
- Un equipo con el mod por Managed settings (`ism-mods`) no debe usar la línea: tendría el mod dos veces.
- Una organización que bloquea plugins de terceros necesita que su Owner los permita.

## 11. Versión 0.12 (2026-12-30, rama `feat/masters-012`, sin publicar)

| Qué | Cómo |
|---|---|
| Ranking en un pantallazo | Nivel real, ADN, área más fuerte en ocupación y en conocimiento, y las cuatro categorías. Iconos y números; el nombre sale al pasar el cursor. Lo demás sigue en «Columnas» |
| ADN | Un icono por par: los dos arquetipos en orden fijo. 11 arquetipos dan 55 pares distintos |
| Nombres | Una mayúscula por palabra (`nombre.ts`). El nombre de una empresa no se toca |
| Abrir desde la nube, SSH o teléfono | La computadora publica el portal una vez al día como artefacto privado de la persona (`artefacto.ts`). La nube solo lo busca y lo enlaza: no calcula, no registra y no publica. Se apaga con `/masters artefacto no` |
| Otras IA | Segunda línea del pie de «Mi nivel»: días o último uso. No viaja en ningún sobre ni en el artefacto, ni cambia el puntaje |
| Oficio e impacto | Lecturas aparte del puntaje (`lecturas.ts`) |
| Impacto comparable | Porcentaje contra la base propia, nunca dinero ni tamaño. Sale de lo que Claude entregó, los prompts y las notas de memoria. Sin confirmar por otra persona vale 25 como máximo |

El artefacto lleva «Mi nivel» y el ranking que la persona ya ve. No lleva la pestaña 100x ni los datos que solo ven los admins.

**Pendiente de aprobación:** `deploy/sql/0016_x100_masters_impacto.sql`. Sin ella, publicar un resultado responde «El servidor todavía no recibe resultados» y lo demás funciona.

**Sin verificar:** publicar y abrir el artefacto en una cuenta real, y la banda en una sesión de nube real.

**Límite conocido:** quien tiene la llave de la empresa puede registrar una segunda identidad y confirmarse. El nombre de quien confirma debe revisarse antes de usar el impacto en decisiones sobre personas.

### 0.12 · segunda ronda

| Qué | Cómo |
|---|---|
| Todo Claude en el puntaje | `fuentes.ts`. **Cowork** se lee solo, una vez al día, en la computadora. **Chat y proyectos** entran con `/masters chat`, desde la exportación oficial de claude.ai. El perfil se calcula dos veces, solo con Code y con todo, y cada cifra conserva la mejor: usar más partes nunca baja el puntaje. Una exportación de toda la organización solo cuenta las conversaciones de la persona |
| Lo que no se puede leer | claude.ai no da una vía automática en Pro, Max ni Team. Claude in Chrome y Office solo se consultan con Enterprise |
| Evolución | `historia.ts` y `evolucion.ts`. La computadora guarda un punto por día (60 días) y uno por semana antes, sin borrar el primero. El sobre diario lleva 24 puntos sellados. **Sin cambio en el servidor** |
| Qué recibe 100x de la evolución | Solo puntaje, nivel real y las cuatro categorías |
| Desde cuándo | Desde el primer día con sus 30 días de uso completos: unos 30 días atrás en quien usa Claude hace más de 60, y desde su primer día en quien empezó después. De ahí en adelante no se borra. El Expertise empieza con esta versión |
| Evolución de otras personas | Aparece cuando cada una envía con la 0.12. Hoy el servidor entrega a 100x dos copias por persona como máximo |
| Selector | En el lugar de siempre. Se oculta si no hay dos días de datos. El estado va en la URL (`evo=`) |
| Ranking | 15 filas, ancho completo, icono por columna, Impacto en la vista inicial |
| Banda | 25 % menos. La evaluación diaria deja 12 mensajes escritos; el reloj los cambia cada 20 minutos sin otra llamada al modelo |

**Error corregido:** cada apertura de una sesión contaba como sesión de la persona, también las automáticas. Ahora cuenta la sesión en la que la persona escribe. Las sesiones de los 60 días guardados se corrigen una vez, sin modelo; solo pueden bajar y no cambia nada más. Efecto medido en una computadora con muchas tareas automáticas: «Profundidad» pasa de 1 a 2, «Jornada» de 4,8 a 4,3, y el puntaje y el nivel real quedan iguales. La corrección relee los registros locales en segundo plano; con 26 GB, la lectura medida fuera de la app tardó 3 min 16 s.

**Comprobado con datos reales:** el puntaje recalculado de cada día coincide con el que la persona vio en los 20 días comparados desde el 1 de diciembre. El nivel real recalculado queda hasta 2 puntos abajo.

**Sin verificar:** una exportación real de claude.ai, una sesión real de Cowork y la banda en la app real. El formato de ambas fuentes no está documentado: si no se reconoce, no cambia nada.

### 0.12 · tercera ronda

| Qué | Cómo |
|---|---|
| Evolución en áreas apiladas | `pila.ts` calcula, `evolucion.ts` dibuja. El borde de arriba siempre es una cifra que el portal ya muestra; cada banda es su parte |
| Áreas de negocio | Dos gráficas: Ocupación y Expertise. Clic en un área: sus subáreas. El área abierta va en la URL (`evo=areas.ventas`) |
| Ocupación | De una persona, siempre suma 100 %. De un equipo, cada persona vale 1: el borde es el número de personas medidas |
| Expertise | Cambió en la cuarta ronda: ver abajo |
| Campana | Superficie 3D: cifra, días y personas. Se gira al arrastrar o con las flechas. «Barras» también es 3D |
| Tablas retiradas | «Qué partes de Claude cuentan», «Tu entorno de Claude» y «Otras IA». Con ellas sale `entorno.ts` y el registro de uso que solo servía a esa tabla. Cowork y chat siguen contando |
| 100x | Recibe lo mismo que antes. No hay áreas en el tiempo |

### 0.12 · cuarta ronda

| Qué | Cómo |
|---|---|
| Nada se mueve | El dibujo de la evolución va encima del actual, que conserva su lugar. `scripts/mide_layout.js` presiona cada selector y mide cada botón y recuadro. A 1440 y 390 px solo se mueve la tabla del ranking |
| Spiderweb en el tiempo | Un gráfico: el nivel momentáneo en bandas con su nombre dentro, y el nivel real como línea amarilla punteada. Sin tabla |
| Expertise | Suma de los puntos de todas las áreas (y de todas las personas, en un equipo). Puede bajar unos puntos: cada área promedia su mejor 10 % de frases y ese grupo crece |
| Medias de un equipo | Empiezan el día en que la mitad de la gente ya tiene dato. Antes, cada llegada movía la media más que el avance de nadie |
| Ranking | Las columnas conservan su ancho y las filas crecen en 420 ms. Con movimiento reducido, el cambio es directo |
| El pasado | El servidor ya guarda un sobre por persona y día durante 60 días. `0017` lo entrega sellado, uno por semana. El Expertise de esas semanas entra al historial de la computadora y se queda |
| 100x | La misma función para las copias de 100x: organizaciones y personas llegan con historia |

### Revisión completa de la 0.12

Tres revisiones aparte: robustez, instalación y documentación, consistencia y diseño.

**Fallo principal: envíos que borraban datos.** Al registrarse otra vez (equipo nuevo, reinstalación, otra llave), el mod reenvía los días pasados solo con el puntaje. El servidor guarda un sobre por persona y día, así que cada uno borraba las métricas, las áreas y los días del sobre completo. En 30 días llegaron 501 sobres así, de 0.9.0 a 0.10.2, todos de días pasados. Cuántos taparon un sobre completo no se puede saber: el anterior ya no existe.

| Corregido | Dónde |
|---|---|
| Un día pasado sin detalle no reemplaza un sobre completo, tampoco si lo envía una versión vieja | `0018`, **sin aplicar** |
| Ni en la bandeja de salida | `register.tsx` `send` |
| Un equipo que aún lee su historia no escribe sobre un sobre que ya tiene áreas; si el servidor no responde, espera | `sabeMenos` |
| Al terminar el cálculo de áreas, envía otra vez | `session.start` |
| Los puntajes cercanos a cero del primer día ya no ganan a los reconstruidos | `sweep` |
| Una carpeta que no se pudo leer no cierra el barrido | `escanea` |
| Si la llave de la empresa no llega ese día, la persona no pasa a «Comunidad» | `activa` |
| Una cuenta que oculta su combinado ya no lo envía en los días pasados | `ScoreLog.propio` |
| Las frases de Cowork y chat esperan si las áreas aún no están listas | `frasesPend` |
| Si la evaluación diaria falla, se reintenta en una hora | `evaluateDaily` |
| Un barrido largo renueva su candado | `sweep` |
| El artefacto privado ya no lleva las notas de la radiografía ni los resultados de negocio sin publicar | `guardaArtefacto` |
| Un nombre por concepto: «Nivel momentáneo» y «Expertise» | `i18n` |
| Una sola paleta de categorías en la página y en el panel | `global-view.ts` |
| Ranking con teclado; orden, filtro de columna y botones «Mostrar» que no mueven la tabla (medido en el navegador, sin prueba automática) | `visuals.ts` |
| Los consejos diarios reciben las áreas donde trabaja la persona y el nombre de cada métrica | `register.tsx` |

| Abierto | Severidad | Qué falta |
|---|---|---|
| CR37 | Alta | Quien solo usa el chat no puede subir 12 métricas, y 10 salen como nivel bajo. Marcarlas «sin medir» cambia el puntaje: decide Tomás |
| CR38 | Media | Si el almacén se borra en una cuenta enlazada, la misma computadora cuenta dos veces hasta 60 días |
| CR39 | Media | El almacén tiene un tope de 4 MB; la pestaña 100x puede usar 3 |
| CR40 | Media | Si Haiku falla, se pierde esa ventana de 10 prompts |
| CR41 | Media | Los pasos de «Cómo subir» suponen Claude Code. Falta la versión para chat y Cowork |
| CR42 | Baja | La pestaña 100x del panel lateral es otra implementación, con otras columnas |
| CR43 | Media | Dos catálogos con el mismo mod (`ism-mods` y `ai-score`): quien instala por las dos vías lo tiene dos veces |

**Pendiente de aprobación**, cada una por separado: `0016` (Impacto), `0017` (el pasado para Evolución) y `0018` (no borrar sobres completos). Prueba de 0017 y 0018: `scripts/x100_e2e_pasado.mts`.

**Pruebas que cambiaron a propósito:** tres. El selector siempre visible y el Expertise como suma son órdenes de Tomás. «round trip» buscaba «Ana» también dentro del texto cifrado, donde esas tres letras aparecen al azar en 2 de cada 100 corridas: ahora la busca en todo lo que no va cifrado, y se comprobó que aún detecta una fuga.

**`claude plugin validate` no revisa tipos.** Un nombre sin importar pasó la validación y solo lo detectó una prueba nueva. Antes de publicar, corre también `tsc` sobre `hooks/`.
