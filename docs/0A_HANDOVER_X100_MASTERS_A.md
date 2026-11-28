# Handover x100-masters · Hilo A (portal y pantallas) · 2026-11-28

Repo: `C:\100x\01_APPS\ISM_APP_CLAUDEMODS` · rama `claude/masters-portal-04e3d1` (worktree `.claude/worktrees/masters-portal-04e3d1`).
Sin release, sin cambio de versión, sin Managed settings. La sesión integradora sube la versión y publica.

## Archivos tocados

| Archivo | Qué cambió |
|---|---|
| `plugins/x100-masters/hooks/visuals.ts` | `report()` → `portalFiles()`; títulos de Spiderweb; caja de ADN; ranking, filtros, Spiderweb del equipo, campana; vista de miembro dibujada en la página; registro de filtros |
| `plugins/x100-masters/hooks/register.tsx` | Solo `openReport` (y su import): escribe datos primero, página al final, en el mismo orden de carpetas de respaldo |
| `plugins/x100-masters/hooks/portal.fixture.ts` | Nuevo. Equipo sintético anonimizado («Ana Ríos 001», «Empresa Demo»), determinista. Solo pruebas y capturas |
| `plugins/x100-masters/hooks/portal.test.ts` | Nuevo. 6 pruebas del portal |
| `hooks/guide.ts` | Sin cambios (no hizo falta) |

## A1–A9

| Punto | Hecho | Evidencia |
|---|---|---|
| A1 Portal bajo 4 MB con cualquier equipo | La página lleva solo «Mi nivel» y el marco del equipo. Las personas van en `tu-claude-score.e<N>.js` (≤ 2,5 MB cada uno, `<script src>`, funciona en `file://`). La vista de cada miembro ya no se pre-genera: la página la dibuja al hacer clic con los datos que ya tiene (era ~270 KB por persona). | Antes: 17 personas admin = 5 041 997 B (reproduce el error). Después: 17 = 523 901 B en 2 archivos; 300 = 1 178 472 B en 2 archivos (máx. 694 448 B); 3 000 = varios archivos, todos < 3,5 MB. Prueba `portal.test.ts` (300 y 3 000 personas, falla si un archivo pasa de 3,5 MB) |
| A2 Títulos de Spiderweb | `SPIDER_TITLES`: «CUÁNTO Y CÓMO USAS CLAUDE», «CÓMO ESTRUCTURAS Y ELABORAS», «SISTEMATIZACIÓN, AUTOMATIZACIÓN Y RECURSIVIDAD», «¿SABES ENCONTRAR VALOR DE NEGOCIO?». También en la vista de miembro y en el panel (misma función `spider`). | Prueba de títulos; captura de vista de miembro |
| A3 Caja de ADN | Sin «Radiografía de talento»; su ⓘ pasa a «Tu ADN de talento», título al 50 % (clamp 1.1–2rem). Sin «SPIDERWEB CHART · RADIOGRAFÍA…» ni «Pasa el cursor…». En su lugar, lado a lado: «Tu superpoder» y «Tu kriptonita» (salen de la rejilla de abajo). En formación: un solo bloque con lo que falta. | Prueba; captura de la caja |
| A4 Instalación solo personal | `team === null` (sin empresa o el equipo no responde): sin barra de pestañas ni panel de ranking; el hero gana margen superior. | Prueba `a personal install…`; captura `personal.html` |
| A5 Ranking | Sin párrafo bajo el título. Barra sin textos («Medir por», «Top desde / Low hasta» fuera; quedan ⓘ y `aria-label`). «Mostrar más» y «Mostrar todo» lado a lado bajo la tabla. Flecha animada hacia abajo solo para owners/admins. Columnas: Nivel real, Nivel momentáneo, ADN (3.ª). «Momento» → «Nivel momentáneo» (columna y selector de la barra). | Capturas 1024 y 375 px; `#rank-main > .sub` no existe |
| A6 Premium y coronas | Punto minúsculo dorado frente al nombre (ⓘ «Licencia premium», sin texto). 👑 solo al n.º 1 en Nivel real y otra al n.º 1 en Nivel momentáneo (sobre todo el equipo). También en chips y vista de miembro: punto, sin corona. | 300 personas: 2 coronas, 16 puntos en las 50 filas visibles |
| A7 Filtro por arquetipo | Filtro del registro (`arquetipo`): las dos del ADN de cada persona. Aplica a tabla, Spiderweb y campana; además «Por arquetipo» como color del Spiderweb y de la campana, y como medida («Medir por › Arquetipo › …»). | Filtro probado: 17 → 3 filas, 3 figuras, 3 personas en la campana |
| A8 Campana | Mismo `viewBox` que el Spiderweb (1280 × 960): mismo alto (707,6 px los dos a 1024 px). Vistas: Campana, Barras, Por categoría (2 × 2). Color: Por desempeño / Por arquetipo. Clic en un tramo → lista de personas (enlaces a su vista); clic en un punto → vista de la persona. Puntos apilados que se encogen con equipos grandes (300 probado). Mismos filtros que tabla y Spiderweb. | Capturas 17 y 300; clic en tramo → «2 personas entre 50 y 58.3» |
| A9 Filtros con jerarquías y registro enchufable | `registerPortalFilter({ id, label, all, info?, measure?, options(team) → árbol, values(person) → {opción: 0–100} })` en `visuals.ts`. Un padre coincide si la persona tiene valor en él o en un hijo. Con `measure`, sus opciones entran a «Medir por» y como columnas ocultas. «Medir por» ya es jerárquico: Categoría › dimensión. Un solo alcance (`inScope`) para tabla, Spiderweb y campana, incluidos los filtros por encabezado. | Prueba `a registered filter reaches the page…` |

## Para el hilo D (Áreas de negocio)

- Registrar desde `register.tsx` en un bloque `// areas:` (importa `registerPortalFilter` de `./visuals`), no desde `visuals.ts`, para no crear un import circular `areas ↔ visuals`. Se registra al cargar el módulo.
- Forma sugerida: `{ id: 'area', label: 'Áreas de negocio', all: 'Todas las áreas', measure: true, options: () => [{ id: 'growth', label: 'Growth & Marketing', children: [{ id: 'growth/demanda', label: 'Generación de Demanda' }, …] }], values: person => person.areas ?? {} }`.
- `values` recibe la persona del equipo (`TeamPerson`); el dato de áreas debe llegar ahí desde el RPC `equipo`. Solo viajan opciones con valor; ids sin `:`.

## Pruebas

- `claude plugin test plugins/x100-masters`: 13/13 (6 nuevas).
- `claude plugin validate plugins/x100-masters`: pasa con los avisos previos (licencia, README sin línea de instalación).
- `tsc` con los tipos del motor de referencia: 0 errores.
- Navegador integrado, tema oscuro, servidor local sobre los archivos generados: admin 17 y 300 (tabla, Spiderweb, campana en sus 3 vistas, filtro por arquetipo, tramo, vista de miembro con tarjeta de ayuda), miembro 17 (sin Spiderweb ni campana ni flecha), personal (sin pestañas). Sin scroll horizontal a 1024 y 375 px (`scrollWidth = innerWidth`). Consola sin errores.

## Pendiente / a vigilar

- La sesión integradora: subir versión, publicar y abrir el portal real con el equipo de ISMO (hoy 17) para confirmar que la escritura pasa.
- `openReport` escribe varios archivos: si el host rechaza un archivo `.js` en `~/.claude` pero no el `.html`, cae a la carpeta siguiente (probado con la prueba de respaldo existente).
- En móvil la barra de filtros deja de ser fija (ocupaba media pantalla).
- `press.test.tsx` prueba la escritura sin equipo; con equipo (registro + RPC simulados) no hay prueba de botón: lo cubren `portal.test.ts` y las capturas.
