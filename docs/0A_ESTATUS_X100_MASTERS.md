# Tu Claude Score (x100-masters) · Estatus

Corte: **2026-12-02 06:00, hora de México**. Fuente única de estado. Este repo es PÚBLICO: sin llaves, verificadores, correos, hashes ni nombres de personas.

Documentos que siguen vigentes (no se repiten aquí):

- Dónde está todo y cómo se trabaja: [0A_HANDOVER_X100_MASTERS_080.md](0A_HANDOVER_X100_MASTERS_080.md) §1 y §6.
- Qué trae la 0.9.0 y sus decisiones: [0A_HANDOVER_X100_MASTERS_090.md](0A_HANDOVER_X100_MASTERS_090.md).
- Contrato de cifrado y alta abierta: [0A_DISENO_CIFRADO_X100_MASTERS_070.md](0A_DISENO_CIFRADO_X100_MASTERS_070.md) §9–§10.
- Criterios de evaluación (M1–M12): [0B_REVISION_CRITERIOS_X100_MASTERS.md](0B_REVISION_CRITERIOS_X100_MASTERS.md).
- Comentarios de Tomás (pasar a cada subagente de interfaz): [0A_CHECKLIST_X100_MASTERS.md](0A_CHECKLIST_X100_MASTERS.md).

## 0. Estado

| Tarea | Estado | Último dato real (MX) |
|---|---|---|
| Código 0.9.0 en `main` y `release` (`b7f5cc6`) | Publicado | 2026-11-30 14:10 |
| Etiquetas `x100-masters-v0.8.1` y `v0.9.0` | Publicadas | 2026-12-02 05:55 |
| Remoto del clon local | Apunta a `100x_AI_MASTERS_SCORE` | 2026-12-02 05:57 |
| Migración 0013 (alta abierta) | **Aplicada** con GO de Tomás (`apply_migration` `x100_masters_0013_abierta`, sin `begin`/`commit` ni comentarios internos). Verificado: 2 funciones, «Comunidad · activa», `anon` con `execute` | 2026-12-02 06:03 |
| Envío de ISMO al ranking | **Roto**: 0 sobres de ISMO después de esta hora | 2026-11-30 10:26 |
| Envío de 100x | 1 persona, sobres 0.9.0 | 2026-12-02 (el servidor guarda solo el día) |
| Ranking legado (`x100_masters.envios`, en claro) | Congelado; último envío 0.6.0 | 2026-11-30 08:36 |
| TMGRAM | 0.9.0 en caché local; app real sin verificar | 2026-12-02 05:53 |
| TMGRAM · cuenta ISMO de Tomás | Llave de ISMO en `~/.claude/x100-score-keys.json`. **Alta verificada** en `llaves` (ISMO, `team`, admin, con perfil, 05:57:27). Sobres de ISMO de esa alta: 0 todavía (`usos` = 0) | 2026-12-02 05:58, consulta de solo lectura |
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
| P1.3 | Aprobar solicitudes de organización (WarnerBros, 2R Travel) cuando lleguen como `pendiente`. | Tomás decide; agente corre el `update` | minutos | Fila `activa` |
| P2.1 | Borrados con confirmación: limpieza al final de `0012` y `0011` (histórico en claro de ISMO). | Tomás, con confirmación | – | Conteo de `envios` = 0 |
| P2.2 | Copiar `docs/clientes/` y los JSON a `J:\My Drive`. | Agente | ~0,2 h agente | Archivos en Drive |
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

<!-- CODE_REVIEW -->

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
