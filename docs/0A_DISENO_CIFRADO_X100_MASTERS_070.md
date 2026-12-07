# x100-masters 0.7.0 · Diseño: cifrado de extremo a extremo, copia 100x y perfil combinado

Fuente de verdad del contrato entre el mod, la base y los instaladores. Quien construye una parte la respeta
al pie de la letra; si algo no cuadra, se corrige aquí primero.

## 0. Decisiones de Tomás (2026-11-29)

- Se cifra TODO en la computadora: nombre, puntaje, nivel, categorías, métricas, resumen, recomendaciones,
  talento, áreas, consumo, uso, rol, licencia. En claro quedan solo: empresa (uuid), hash de persona, herramienta,
  día, fechas, versión/esquema e id de llave.
- Llave de empresa en Managed settings (`env.X100_SCORE_KEY`), respaldo en el gestor de contraseñas del admin.
- Histórico en claro: se borra SOLO después de ver 0.7.0 enviando cifrado desde un equipo real, con confirmación.
- Copia anónima para 100x: siempre activa, declarada en el INFO de instalación.
- Perfil combinado: uso sumado + mejor nivel de texto; el ranking de cada empresa muestra el combinado con un
  icono sin texto. El cálculo lo hace el propio mod en los equipos que tienen la llave privada de 100x
  (no hay job aparte: es idempotente y no necesita credenciales nuevas).
- Sin módulo de feedback. Nombre visible «AI Score»; el plugin sigue llamándose `x100-masters`.
- Los RPC de 0.6.x siguen vivos hasta que todos los equipos estén en 0.7.0 (la base es producción).

## 1. Runtime

El mod no tiene Node, Web Crypto ni aleatorio seguro. Criptografía en TypeScript puro, copiada de código
auditado (paulmillr/noble-hashes, noble-ciphers, noble-curves; licencia MIT, se conserva el aviso) en
`plugins/x100-masters/hooks/vendor/`. No se escribe ninguna primitiva propia. Nada usa `crypto.getRandomValues`.

## 2. Llaves

| Variable (en `env` de settings) | Quién la tiene | Formato |
|---|---|---|
| `X100_SCORE_KEY` | todos los equipos de la empresa | `<id>.<base64url de 32 bytes>`, id = `k1`, `k2`… |
| `X100_SCORE_KEY_PREV` | opcional, durante una rotación | igual |
| `X100_SCORE_PRIVATE` | solo equipos de 100x | base64url de 32 bytes (X25519) |

**0.7.1: la llave es por organización, no por equipo.** Una computadora puede usar cuentas de dos empresas; cada cuenta cifra
con la llave de su organización. Clave de organización = `organizationUuid` de la cuenta activa (`~/.claude.json` →
`oauthAccount`, o `session.identity`) o, si no hay, el dominio del correo. Almacén local del mod:
`~/.claude/x100-score-keys.json`, `{ "<clave de organización>": { "X100_SCORE_KEY": "k1.…", "X100_SCORE_KEY_PREV": "…"? },
"_settings": "<clave de organización>"? }`; lo escribe solo el comando `/masters-llave` (y la nota `_settings`).

Orden de lectura para la cuenta activa (la primera fuente con llave válida gana; nunca se mezclan variables de fuentes distintas):

1. `env` de `~/.claude/remote-settings.json` (Managed settings de la organización activa).
2. La entrada de ESA organización en `x100-score-keys.json`.
3. `env` de `~/.claude/settings.json`, solo como respaldo de la **primera** organización que lo usó: la primera vez que se
   usa, el mod anota `_settings: <clave de organización>` en el almacén; cualquier otra organización lo ignora. Es la regla más
   segura para no cifrar con la llave de otra empresa (una llave escrita una vez en `settings.json` jamás se usa en silencio para
   una empresa a la que no estaba destinada). Una cuenta sin organización ni dominio no reclama nada.

(0.8.1: en los pasos 1 y 3, una llave que el servidor ya rechazó para esa organización —`registro2` responde «llave de empresa no
coincide»— se salta durante 3 días y la cuenta sigue con la fuente siguiente. La huella es `hex(HKDF(K, "x100-score/huella"))[0..32]`;
se guarda en la entrada de la organización como `ajenas: { <huella>: <ms> }`, nunca la llave.)
(0.8, S4: `X100_SCORE_PRIVATE` se lee primero de `x100-score-keys.json`, sección 9.) `X100_SCORE_PRIVATE` se considera solo si el alta de la cuenta activa (`alta.interna`, de la persona actual) es de la empresa
interna (100x); en una cuenta de cliente se trata como ausente y el tab 100x no aparece. Se lee de Managed settings o, si no, de
`settings.json`.

Comando `/masters-llave <llave>`: valida con `parseLlave`, registra la instalación con esa llave (si la cuenta no es de una
empresa registrada responde «Esta cuenta no pertenece a una empresa registrada» y no guarda nada), la guarda bajo la organización
activa (si ya había otra con id distinto, esa pasa a `X100_SCORE_KEY_PREV`), borra el alta anterior y dispara envío y refresco del
ranking; responde «Llave k1 guardada para <empresa>» o «Llave no válida». Sin argumento dice de dónde lee la llave la cuenta
activa (Managed settings, este equipo, `settings.json`, ninguna) y su id, nunca el valor. El hook responde por sí mismo (sin
`next`) y con `isTextDisplayOnly`; la llave no va al store del mod, a logs, a paquetes ni a los evaluadores (`cleanPromptText` borra
cualquier llave y descarta la línea del comando). El motor no permite ocultar los argumentos de un comando: la línea tecleada queda
en el historial de la conversación [?: cuánto de él lee el modelo no se verificó].

Registro: `registro2` rota el token de instalación en el servidor (guarda 5). Por eso el registro es de una sola vuelo por
(persona, id de llave) y se espera 2 minutos tras un intento que no cuajó; las altas se guardan por persona (`altas`) para que
cambiar de cuenta y volver no registre de nuevo. Solo se registra cuando no hay alta válida para la persona y el id de llave actuales.
Sin `X100_SCORE_KEY` el mod no envía nada y el panel local sigue funcionando; el tab Equipo dice que falta la llave.
La llave pública de 100x es una constante en el código (`X100_PUBLIC`, base64url).

Derivaciones (HKDF-SHA256, sal vacía, `info` ASCII):
`kEnc = HKDF(K, "x100-score/enc")`, `kNonce = HKDF(K, "x100-score/nonce")`, `kSeudo = HKDF(K, "x100-score/seudo")`,
`kEph = HKDF(K, "x100-score/eph")`, `kInst = HKDF(K, "x100-score/inst")`.

## 3. API de `hooks/cripto.ts` (pura, sin `$`)

```ts
type Llave = { id: string; bytes: Uint8Array }
parseLlave(texto: string | undefined): Llave | null
// Simétrico: XChaCha20-Poly1305. nonce = HMAC(kNonce, aad + "\n" + contador + "\n" + claro)[0..24]
sella(llave: Llave, aad: string, claro: string, contador?: number): string   // "s1.<id>.<nonce b64u>.<ct b64u>"
abre(llaves: readonly Llave[], aad: string, sobre: string): string | null      // elige por id; null si falla
// Asimétrico (para una llave pública X25519). Secreto efímero determinista:
//   eph = HKDF(HMAC(semilla, aad + "\n" + contador + "\n" + claro), "x100-score/eph-sk")
//   compartido = X25519(eph, publica); k = HKDF(compartido, "x100-score/caja", sal = ephPub || publica)
//   nonce = primeros 24 bytes de SHA-256(ephPub || publica)
sellaPara(publica: Uint8Array, semilla: Uint8Array, aad: string, claro: string, contador?: number): string // "p1.<ephPub>.<ct>"
abreCon(privada: Uint8Array, aad: string, sobre: string): string | null
publicaDe(privada: Uint8Array): Uint8Array
seudonimo(llave: Llave, persona: string): string   // HMAC(kSeudo, persona) en hex, 32 caracteres
parDeInstalacion(llave: Llave, persona: string): { privada: Uint8Array; publica: Uint8Array } // HKDF(HMAC(kInst, persona))
semillaDe(llave: Llave): Uint8Array                // kEph
b64u(bytes): string / deB64u(texto): Uint8Array
```

`aad` liga el sobre a su fila: `"<empresa>|<persona>|<herramienta>|<dia>|<campo>"` para `cifrado`, `admin` y `aporte`
(`aportes` devuelve las cuatro piezas). Dos excepciones, porque 100x no recibe la persona en `global`: `copia` →
`"<empresa>|<herramienta>|<dia>|copia"`; y `combinado` → `"<empresa>|<persona>|combinado"`.
`semilla` es `kEph` en el mod de empresa y la llave privada de 100x cuando 100x sella un combinado.
Pruebas: vectores oficiales de XChaCha20-Poly1305 (draft-irtf-cfrg-xchacha), X25519 (RFC 7748), HKDF (RFC 5869),
HMAC (RFC 4231); ida y vuelta; AAD distinto falla; llave anterior abre; determinismo.

## 4. Base (migración `deploy/sql/0010_x100_masters_cifrado.sql`)

Todo con RLS activo, sin permisos a `anon`/`authenticated`; acceso solo por funciones `security definer`
con `search_path = ''`, mismas reglas de llave de instalación y límites que 0004–0008.

```
x100_masters.sobres      -- un renglón por (empresa, persona, herramienta, dia); se reemplaza al reenviar
  empresa uuid, persona text, herramienta text default 'claude-code', dia date,
  esquema text, version text, llave_id text, enviado timestamptz, recibido timestamptz default now(),
  cifrado text,        -- ranking: sella(K, …|"cifrado")
  cifrado_admin text,  -- resumen, recomendaciones, consumo: sella(K, …|"admin"); el servidor lo entrega solo a admins
  copia_100x text,     -- sellaPara(X100_PUBLIC, …|"copia")
  aporte_100x text,    -- solo personas con perfil: sellaPara(X100_PUBLIC, …|"aporte")
  primary key (empresa, persona, herramienta, dia)
x100_masters.instalaciones (empresa uuid, persona text, clave_publica text, vista timestamptz, primary key (empresa, persona))
x100_masters.aceptados   (empresa uuid, persona text, creado timestamptz, primary key (empresa, persona))
x100_masters.perfiles    (perfil uuid, persona text primary key, creado timestamptz)
x100_masters.combinados  (empresa uuid, persona text, cifrado text, calculado timestamptz, primary key (empresa, persona))
alter table x100_masters.empresas add column interna boolean not null default false;  -- true solo para 100x
```

Límites: cada campo cifrado ≤ 200 kB; `dia` entre hoy-60 y hoy+1; `herramienta` `^[a-z0-9-]{2,32}$`.

Funciones públicas nuevas (las de 0.6.x no se tocan):

- `x100_masters_registro2(p_persona, p_dominio, p_organizacion, p_clave_publica)` → como `registro`, pero la
  empresa se resuelve por dominio y, si no, por `aceptados`; guarda la clave pública; devuelve además
  `empresa_id`, `perfil` (bool: la persona está en `perfiles`) e `interna`.
- `x100_masters_envia(p_llave, p_sobres jsonb)` → upsert de hasta 60 sobres de la persona de la llave.
  `aporte_100x` solo se guarda si la persona está en `perfiles`.
- `x100_masters_equipo2(p_llave, p_rol)` → `{ empresa, empresa_id, admin, corte, filas: [{ persona, yo, herramienta,
  dia, enviado, cifrado, cifrado_admin? }], combinado }`. `filas` = último sobre por persona de la empresa.
  `admin` = rol declarado en (owner, primary_owner, admin) o tabla `admins`. `cifrado_admin` solo va si `admin`.
  `combinado` = el `cifrado` del renglón de `combinados` de quien llama, o null.
- `x100_masters_global(p_llave)` → solo si la empresa de la llave es `interna`:
  `{ filas: [{ empresa, herramienta, dia, copia_100x }] }` (`empresa` = uuid) de los últimos 60 días, todas las empresas.
  Nunca devuelve `persona`.
- `x100_masters_aportes(p_llave)` → solo `interna`: por cada perfil con 2+ personas, sus `aporte_100x`
  (≤ 45 días) y las `clave_publica` de sus instalaciones:
  `{ perfiles: [{ perfil, cuentas: [{ empresa, persona, clave_publica, aportes: [{ dia, herramienta, aporte_100x }] }] }] }`.
- `x100_masters_combina(p_llave, p_filas jsonb)` → solo `interna`: upsert en `combinados` de
  `[{ empresa, persona, cifrado }]`.

Borrado del histórico (NO va en 0010): `deploy/sql/0011_x100_masters_borra_claro.sql`, se aplica aparte y con
confirmación de Tomás: vacía `envios`, `metricas`, `recomendaciones`, `ranking`.

## 5. Contenido de los sobres (JSON antes de cifrar)

- `cifrado`: `{ nombre, puntaje, nivel, categorias, metricas: [{ id, nivel, potencial }], potencial, dias, licencia,
  talento, areas, tendencia, combinado?: { puntaje, nivel, categorias, cuentas } }`.
- `cifrado_admin`: `{ resumen, recomendaciones, consumo, rol }`.
- `copia_100x`: `{ org: <nombre de la empresa>, seudo: seudonimo(K, persona), puntaje, nivel, categorias,
  niveles: { <metrica>: nivel }, dia }` (esquema `x100-masters/5`). Nada más.
  **Esquema `x100-masters/6` (0.8.0)** añade, sin texto libre: `potencial: { puntaje, nivel, confianza } | null` (nivel
  real); `talento: { listo: true, par, top: [id, id] } | null` (columna ADN: nombre del par y dos arquetipos, sin
  puntajes); `areas: { v, a: { <area>: 1-5 }, s: { <subarea>: 1-5 } } | null` (nivel de Expertise 0-5, ceros omitidos,
  solo con el cálculo profundo listo; sin Ocupación, frases ni evidencia). El 5 es la marca doctoral. Cada uno es `null`
  mientras no esté listo. Sigue sin nombre, correo, resumen, recomendaciones ni consumo. La base guarda `esquema` como
  texto libre y la copia va dentro del cifrado: sin migración SQL. 100x abre /5 y /6; lo que falta se muestra «—».
  Perfil (`hooks/perfil.ts`): pilar = área con nivel >= 3, base = nivel 2; 1 pilar sin base ancha (< 2 bases) = I;
  1 pilar + 2 o más bases = T (pilar + mejor base); 2 pilares = Pi; 3 o más = Peine; sin pilar y 3 o más bases =
  Generalista; si no, sin forma («—»).
- `aporte_100x` (solo perfiles): `{ persona, uso: <Usage de 45 días>, texto: <niveles de texto>, dayText }`.
- Sobres de días pasados (reenvío de 45 días al estrenar 0.7.0): del `scoreLog` local; llevan `cifrado` con
  `{ nombre, puntaje }` y `copia_100x` con `{ org, seudo, puntaje, dia }`.
- `combinados.cifrado`: `sellaPara(clave_publica de la instalación, privada de 100x, "<empresa>|<persona>|combinado",
  { puntaje, nivel, categorias, cuentas, calculado })`; la instalación lo abre con `parDeInstalacion`.

## 6. Perfil combinado

Regla: por día se suman los contadores de `Usage` de todas las cuentas (first = mínimo, last = máximo, mapas de
herramientas sumados); niveles de texto = el mayor por métrica; con eso se corre el mismo `buildProfile`.
Lo ejecuta el mod cuando tiene `X100_SCORE_PRIVATE`, como parte del refresco del tab 100x (a lo sumo cada hora):
`aportes` → abre → combina → `combina`. La instalación de la persona recoge `combinado` en `equipo2` y lo incluye
en su siguiente sobre `cifrado`; el ranking ordena por `combinado.puntaje` cuando existe y pinta un icono (dos
hexágonos enlazados, sin texto; `aria-label` «Varias cuentas») junto al nombre.
Límite declarado: 100x ve la actividad (contadores, no prompts) de las cuentas listadas en `perfiles`.

## 7. Panel

- «AI Score» sustituye a «AI Score» en todo texto visible. Cada sobre lleva `herramienta: 'claude-code'`.
- Tab 3 «100x», solo si hay `X100_SCORE_PRIVATE`: totales globales; tabla ordenable de organizaciones (activos,
  media, mediana, mejor, cambio 30 días, mini línea); detalle por organización (distribución, Spiderweb promedio,
  evolución, personas como «Usuario NN» ordenadas por seudónimo); histograma global. El estado del pane guarda
  tab, orden y organización abierta. Reglas de `0E Estandar Desarrollo Apps` y checklist del repo.
- Móvil y nube: si no hay dato medible la métrica muestra «sin medir» y no entra al promedio. Texto de móvil:
  «Solo cuenta prompts que llegan por Remote Control a este equipo; las sesiones abiertas en el teléfono o en
  claude.ai no pasan por aquí». `RemoteTrigger` cuenta solo si la acción no es `list` ni `get`.

## 8. Instalación (docs 0C y 0D, es y en)

Nombres: los dos tipos de instalación son **Organización** (en inglés Organization) e **Individuo** (Individual). No hay
«modo» ni «prompt» A o B. Hay **un solo prompt** que se pega en Claude (el mismo para el admin y para cada persona).

Protocolo de preguntas (obligatorio, antes de tocar nada). El agente primero lee, sin preguntar, `~/.claude.json` →
`oauthAccount` (correo, organización, `organizationRole`, `seatTier`, tipo de cuenta/plan). Luego pregunta con el módulo de
preguntas (`AskUserQuestion`; si la superficie no lo tiene, en texto con las mismas opciones), con la recomendada primero:

1. Tipo de instalación: Organización (recomendada con cuenta Team/Enterprise y rol owner o primary_owner; reparte plugin y llave
   por Managed settings) / Individuo (recomendada con Pro/Max/personal o miembro sin rol de owner; necesita la línea
   `/masters-llave …` de su admin) / «Ya tengo la llave de mi empresa».
2. Dominios de la empresa (solo Organización): el dominio del correo de la cuenta como opción marcada, más otros (multiSelect + Otro).
3. Individuos aceptados (solo Organización): correos de personas fuera de esos dominios; «Ninguno por ahora» primero; se
   convierten en hash en el equipo (`sha256("x100-masters:" + correo en minúsculas)`), nunca se envían correos.
4. Confirmación final con el resumen. Después ejecuta sin más preguntas.

Organización: genera `X100_SCORE_KEY` con el aleatorio del sistema (id siguiente si ya había una o es reposición), respalda los
settings anteriores, arma el JSON de Managed settings (`env` + marketplace + plugin) y deja tres textos en un archivo local: el
JSON para pegar en claude.ai, el mensaje de alta para 100x (nombre, dominios, id de organización, hashes y, desde 0.8, el verificador de la llave calculado en ese equipo; nunca llave ni correos)
y la línea `/masters-llave <llave>` para el equipo. Pide guardar la llave en el gestor de contraseñas. INFO declara la copia
anónima para 100x. La bajada de `env` a cada equipo puede tardar (se consulta al arrancar y cada hora); si el ranking dice que
falta la llave, se pega la línea.

Individuo: instala el plugin si falta y le pide a la persona pegar ella misma `/masters-llave …` en el cuadro de mensaje. El
agente no la pide en el chat ni la escribe en archivos ni en `settings.json`.

Guía de recuperación de la llave: 0C, sección «Recuperar la llave».

## 9. 0.8: seguridad (revisión del 2026-11-30)

Migración `deploy/sql/0012_x100_masters_seguridad.sql` (aditiva sobre 0010; prueba en `0012_PRUEBA.sql`). Esquema de los sobres:
`x100-masters/6`. Todas las derivaciones son HKDF-SHA256 con sal vacía, como en la sección 2.

**S1 · Prueba de llave en el alta.** `empresas.verificadores text[]` (hex de 64, uno por llave vigente; dos durante una rotación).
Verificador = `hex(HKDF(K, "x100-score/reg"))`; lo calcula el prompt de instalación en el equipo del admin y viaja en el mensaje de
alta (no es la llave y no abre nada). El mod manda `p_prueba = hex(HMAC-SHA256(key = verificador, msg = persona_k || "|" ||
clave_publica))`; `registro2` la compara contra cada verificador (`extensions.hmac`). Empresa sin verificadores → `empresa sin
verificador`; prueba mala → `llave de empresa no coincide` (el mod lo dice en `/masters-llave` y el ranking muestra «la llave no
coincide»; reintenta a la hora). La firma de 4 argumentos se borra. Además (decisión del agente) `llaves.verificada`: solo un token
salido de `registro2` con prueba sirve en `envia`, `equipo2`, `global`, `aportes` y `combina`; los tokens de 0.6.x (registro sin
prueba) y de 0.7.x responden `llave no válida` y el mod 0.8 se registra de nuevo solo.

**S2 · Acceso interno.** `empresas.interna_hash = sha256(sec)` con `sec = hex(HKDF(privada 100x, "x100-score/interna"))`.
`global`, `aportes` y `combina` reciben `p_interna = sec`; `llave_interna` exige `interna` y el hash. Firmas viejas borradas.

**S3 · Combinado autenticado.** Sobre `c1.<nonce>.<ct>`: `k = HKDF(X25519(privada 100x, clave pública de la instalación),
"x100-score/comb")`, nonce = `HMAC(k, aad + "\n" + claro)[0..24]`, XChaCha20-Poly1305 con `aadCombinado`. La instalación abre con
`X25519(su privada, X100_PUBLIC)`; un `p1.` se ignora. `combina` valida `^c1\.`. `global` devuelve `nombre` (de `empresas.nombre`)
por fila y el tab 100x usa ese nombre, nunca `copia.org`.

**S4 · Llave privada de 100x fuera de `env`.** `llaves.ts` lee `X100_SCORE_PRIVATE` primero de `~/.claude/x100-score-keys.json`
(entrada de la organización de 100x, junto a sus llaves), luego de Managed settings y de `settings.json`. Si solo está en
`settings.json` y el alta es interna, la copia al archivo; después se quita de `env` a mano. Nunca al store, logs ni portal.

**S5 · Persona con llave.** `persona_k = hex(HMAC-SHA256(HKDF(K, "x100-score/persona"), sha256 del correo en hex))`. Es lo único
que se guarda en `llaves.persona`, `instalaciones`, `sobres` y `combinados`. `registro2(p_persona = persona_k, p_dominio,
p_organizacion, p_clave_publica, p_prueba, p_abierta)`: `p_abierta` (el sha256 en claro) se usa solo dentro de la función para
buscar en `aceptados`, `admins` y `perfiles`, y no se guarda. En el alta quedan fijos `llaves.admin`, `llaves.perfil` e
`instalaciones.perfil` (un admin o perfil agregado después cuenta desde la siguiente alta). AAD, par de instalación y seudónimo usan
persona_k; el `Aporte` sellado para 100x lleva dentro el sha256 en claro (solo 100x lo abre, para unir cuentas). Consecuencia: al
rotar K cambia persona_k, y cada persona reaparece como fila nueva tras su siguiente envío. `enviado` y `recibido` se guardan al
día; el instante real viaja dentro de `cifrado.enviado`. `equipo2`, `global` y `aportes` solo devuelven filas
`x100-masters/6` de 60 días; `global` da, por (empresa, persona, herramienta), la más reciente y la más reciente de hace 30 días o
más. La revocación del sexto token es por persona y empresa.

**S6 · `envia`.** `herramienta` solo `claude-code`; `p_sobres` ≤ 2 MB; cada campo cifrado ≤ 120 kB, prefijo `s1|p1`.

**Cliente.** Bandeja de salida, caché del ranking, marca de reenvío y combinado propio van por registro (`empresa_id|persona_k|kid`);
el combinado propio se borra cuando `equipo2` devuelve null. El candado del alta vive en el store (`altaEnCurso`), así dos sesiones
no se revocan el token. `equipo.ts` valida cada número descifrado; el portal escapa consumo, nivel real y puntajes de arquetipo. Las
frases de áreas pasan por `cleanPromptText` y enmascaran llaves y tokens base64url de 43+ caracteres. Contador `errores` en el
store (sobres rechazados, combina, registros rechazados). Un alta 0.7.x (sin `personaK`) se registra de nuevo sola.

**Qué queda en claro en la base** (por fila de `sobres`): empresa (uuid), persona_k, herramienta, día, esquema, versión, `llave_id`,
y `enviado`/`recibido` truncados al día. En `instalaciones`: empresa, persona_k, clave pública, perfil (uuid) y la última vista. En
`llaves`: hash del token, persona_k, empresa, origen, admin, perfil, verificada y contadores. El sha256 del correo solo existe en
`aceptados`, `admins` y `perfiles` (los carga 100x) y llega en `p_abierta` en cada alta.

**Carga (Tomás).** `node scripts/x100_verificadores.mjs` con `K` y/o `PRIV` en variables de entorno imprime solo
`verificador_<id>=<hex>` e `interna_hash=<hex>`; con eso:
`update x100_masters.empresas set verificadores = array['<hex>'] where id = '<uuid>'` y
`update x100_masters.empresas set interna_hash = '<hex>' where interna`. Limpieza de lo viejo: comentada al final de 0012.

## 10. 0.9: alta abierta (2026-11-30)

Migración `deploy/sql/0013_x100_masters_abierta.sql` (aditiva sobre 0012). Prueba: `scripts/x100_e2e_local.mts`, sección 9. Objetivo de
Tomás: que cualquiera se sume sin código y sin pasar por 100x, para medir adopción orgánica. La seguridad de §9 no cambia: lo nuevo es
una puerta más (persona sola) y una forma de pedir la alta de una empresa; ninguna de las dos abre datos de otra persona.

**Persona sola.** `empresas.comunidad` (una sola fila, «Comunidad», sin dominios ni verificador). `x100_masters_registro_solo(p_persona,
p_clave_publica)` entrega un token verificado de esa empresa sin prueba de llave (120 altas por hora, 5 tokens vivos por persona). El mod
(`send` en `register.tsx`) lo usa cuando no hay llave de empresa, o cuando el servidor responde que la empresa de la persona no existe
o está pendiente (`alta.empresa === null`); no lo usa si el servidor rechazó la llave de empresa de un miembro (`rechazo`). Su registro
vive aparte (`altaSolo` en el store): no pisa la respuesta de la empresa. La persona solo usa una **llave personal** (`generaSolo`,
`llaveSolo`: `k1.<…>`, guardada en `x100-score-keys.json` como `_solo`) para persona_k, el seudónimo y un sobre mínimo (`Contexto.solo`:
`cifrado` = `{ nombre: '', puntaje }`, sin `cifrado_admin` ni aporte). Lo que 100x recibe es la copia anónima `/6` de siempre, sellada para
100x. `equipo2` solo devuelve a una persona de la comunidad sus propias filas y nunca `admin`; el mod no pide ranking sin empresa.
**Límite declarado:** el motor no tiene generador aleatorio seguro; la llave personal mezcla el id de instalación de `~/.claude.json`,
48 `Math.random`, la hora y la carpeta (SHA-256 + HKDF). Solo protege un seudónimo y un sobre que nadie necesita abrir; nada sensible
se cifra con ella. Spam: cualquiera puede registrar personas solas (tope por hora); lo que sube sale en 100x como «Comunidad», sin
verificar. Una persona que luego recibe la llave de su empresa deja de enviar a la comunidad; sus filas viejas ahí envejecen en 60 días
(100x la puede contar dos veces ese tiempo).

**Organización por autoservicio.** `x100_masters_alta_organizacion(p_dominio, p_organizacion, p_verificador)` crea una empresa en estado
`pendiente` (nombre del dominio, dominio, id de la organización de Claude, verificador; nunca la llave). Una empresa pendiente no entra a
`empresa_por_dominio` y no entrega tokens: todos sus correos siguen como persona sola hasta que 100x la aprueba (`update … set estado =
'activa'`). El mod la pide en `/masters-llave <llave>` solo si el rol de la organización de Claude es owner, primary_owner o admin y el dominio
no es de correo gratuito (el servidor tiene la misma lista); guarda la llave para que el ranking se encienda solo al aprobarla. Responde
`existe` si el dominio ya es de una empresa activa (la persona pide la llave a su admin) y rechaza dominios de correo gratuito, 10 solicitudes
por hora y la organización de la comunidad. Registrar el dominio de una empresa ajena la deja pendiente: no le quita nada a esa empresa (los
dominios activos ganan y la organización real coincide en `empresa_por_dominio`) ni da ranking a quien la pidió. **Límite declarado:** el
servidor no puede saber si quien pide es admin de esa empresa; lo confirma 100x al aprobar.

**Qué queda en claro, además de §9:** en `empresas`, las empresas pendientes (dominio, id de organización, verificador); en `sobres` de la
Comunidad, persona_k de la persona sola (derivada de su llave personal, sin el correo).

## 11. 0.10: Score abierto (AFD D1–D16, 2026-12-07)

Migración `deploy/sql/0015_x100_masters_abierto.sql` (aditiva sobre 0013; sustituye a 0014, que nunca se aplicó). Prueba: `scripts/x100_e2e_local.mts`,
sección 11. Plan y preguntas abiertas: [0A_PLAN_X100_MASTERS_010.md](0A_PLAN_X100_MASTERS_010.md).

**Invariantes (D15).** No cambian: el formato de `X100_SCORE_KEY`, persona_k, seudónimo, AAD, `parDeInstalacion`, el esquema `x100-masters/6`
ni las firmas que usa la 0.9.x (`registro2`, `registro_solo`, `envia`, `equipo2`, `global`). Los campos nuevos de los sobres son opcionales y
van dentro del cifrado. El almacén y el store se migran en su lugar. Nadie borra datos ni reinstala.

**D1 · La organización es su llave.** `huella = hex(sha256(utf8(verificadorHex(K))))`; el servidor guarda `empresas.huellas` (una por
verificador). Alta: `x100_masters_registro3(p_persona = persona_k, p_clave_publica, p_prueba, p_huella)`: sin dominio, sin id de organización y
sin correo. Responde como `registro2` más `ve_100x` y `combina`. Si responde `empresa: null`, el mod prueba `registro2` (camino 0.9) y después la
comunidad. Organización nueva: `/masters-llave <llave> [todo|organizacion|anonimo]` con rol owner, primary_owner o admin llama
`x100_masters_alta_org(p_nombre, p_verificador, p_ve_100x)`, que la crea **activa** (nombre = `organizationName` de `~/.claude.json`; si no hay,
el dominio sin TLD). Quien no tiene la llave no obtiene nada: no hay aprobación de 100x. Admin = rol declarado (`equipo2`); la tabla `admins`
solo vale para altas por `registro2`.

**D2 + D17 + D18 · Qué ve 100x.** `empresas.ve_100x`, tres niveles: `anonimo` (ni la organización ni los miembros, solo puntajes: la copia
va sin `org` y `global` no entrega empresa ni nombre), `organizacion` (la organización y los puntajes; nada de los miembros: la copia va sin
`nombre`) y `todo` (además el `nombre` de cada persona). Por defecto `todo`; las empresas que ya existían también pasan a `todo` (D17,
autorizado por Tomás). D18: el `nombre` sale solo después de que la persona vio una vez el aviso D8. Persona sola: decide ella
(`/masters-datos 100x anonimo|todo`, por defecto `todo`; `organizacion` equivale a `anonimo` en «Comunidad»). La copia (`copia_100x`,
esquema /6) suma, opcionales, `nombre` y `combinado: { puntaje, nivel, categorias, cuentas }` (D4). El tab 100x muestra `nombre` cuando viene;
si no, «Usuario NN»; filas sin empresa se agrupan como «Anónimas».
**Todos los niveles envían `copia_100x`** (ya no existe «sin copia»). Nombres en el mod: `todo`, `organizacion`, `anonimo` (en español «todo»,
«organización», «anónimo»; al teclear se acepta con o sin acentos). Sin valor, `todo`. Lectura de lo guardado por la 0.9.x o la 0.10 temprana
(D15, sin reinstalar ni borrar): `nombres` → `todo`, `numeros` → `organizacion`, `nada` → `anonimo`; el alta guardada y la respuesta del
servidor pasan por la misma tabla. **Regla de AAD de `anonimo`:** `global` devuelve `empresa = null` para una organización anónima, así que
la copia se sella con la empresa **vacía** en el AAD (`aadCopia('', herramienta, dia)`), `org` va `''` y no lleva `nombre`; la pestaña 100x
abre esas filas con la empresa vacía y las agrupa en «Anónimas» (id `''`). Una copia de `anonimo` sellada con el id de la empresa no abre.
Excepción: la persona sola (`/masters-datos 100x anonimo|todo`) es la fila de «Comunidad», que el servidor devuelve con su id, por lo que su
AAD conserva el id aunque elija `anonimo` (sin `org` ni `nombre`; `organizacion` equivale a `anonimo` ahí). **Límite declarado:** la base guarda el uuid de empresa de cada sobre
para enrutar; `anonimo` lo oculta en lo que lee 100x por el mod, no a quien opera la base.

**D21 · Admins y visores.** Admin = owner, primary_owner o admin de Claude (rol que declara el mod). Además, un owner o admin fija con
`/masters-visores correo1 correo2 …` una lista de visores de toda la organización (por ejemplo, la directora de RH). El mod convierte cada
correo en su persona_k (HMAC con la llave de la organización del sha256 del correo, §9 S5) y llama `x100_masters_visores(p_llave, p_rol,
p_personas)`, que reemplaza la lista (vacía = borrar, máximo 200). `equipo2` da vista de admin a los visores. Ni el correo ni un hash
comparable entre empresas sale del equipo; el mod no guarda los correos.
Comando: `/masters-visores correo1 correo2 …` (separados por espacios, comas o punto y coma; minúsculas, sin repetidos, máximo 200), solo
con rol owner, primary_owner o admin y llave de organización (no «Comunidad»). `/masters-visores ninguno` vacía la lista; sin argumentos
muestra solo cuántos fijó este equipo por última vez (el servidor no expone la lista; el mod guarda solo ese número). Un correo no válido
se rechaza completo, sin llamar al servidor. La respuesta muestra cada correo enmascarado («r•••@e•••.com»); la línea tecleada nunca llega
a la evaluación de prompts (`cleanPromptText`) y no se guarda ni se registra ningún correo. Código: `hooks/visores.ts`.

**D3–D6 · Cuentas enlazadas.** Llave personal de enlace `P` (32 bytes): `HKDF(sha256(K de la cuenta ‖ persona_k ‖ id de instalación ‖ 48
Math.random ‖ hora), "x100-score/enlace")`. Código = `e1.<b64u(P)>`; `/masters-enlazar` lo muestra (`isTextDisplayOnly`), `/masters-enlazar
e1.…` lo usa en la otra cuenta, `/masters-enlazar salir` desenlaza, `oculto | visible` decide si esa organización ve el combinado (D5, por
defecto visible). `P` se guarda en la entrada de la organización del almacén (`enlace`). `grupo = hex(HKDF(P, "x100-score/grupo"))[0..32]`.
RPC: `enlaza(p_llave, p_grupo)` (máximo `parametros.max_cuentas`, hoy 2; «grupo lleno»), `desenlaza(p_llave)`, `resumen(p_llave, p_dia, p_sobre)`
con `sobre = sella(P, "<grupo>|<empresa>|<persona_k>|resumen", { uso, texto, dayText })` y `grupo(p_llave)` → `{ grupo, max, cuentas: [{
empresa, persona, yo, dia, sobre }] }`. **Desviaciones ya en el código (`enlace.ts`, `cicloEnlace` en `register.tsx`):** el resumen cubre los
últimos 45 días (`DIAS_RESUMEN = 45`; el servidor entrega resúmenes de hasta 60) y el ciclo de enlace (unirse, subir resumen, leer el grupo)
corre como máximo **una vez por hora** (`ENLACE_HORA`; la primera vez de inmediato; un fallo espera a la siguiente hora y nunca bloquea el
envío normal), no en cada envío. En cada ciclo: sube su resumen, abre los del grupo con `P`, combina (regla §6: uso sumado, mejor nivel de
texto, `buildProfile`) y pone `combinado` en su `cifrado` y en la copia, salvo que la organización lo bloquee (`combina: false`) o la cuenta
esté en `oculto`. 100x ya no combina: la 0.10 deja de mandar `aporte_100x`, no llama `aportes`/`combina` e ignora `combinado` de `equipo2`.
**Límite declarado:** el motor no tiene aleatorio seguro; `P` depende sobre todo de `K`, que nadie fuera de la organización tiene. El código
queda en el historial de la conversación donde se pega, como la línea de `/masters-llave`.

**D7.** `cifrado_admin` = `{ consumo, rol }`. Resumen y recomendaciones no salen del equipo.

**D8 · Aviso.** El owner acepta por la organización al instalarla. Cada persona ve una vez el aviso (qué sale, a quién, y los comandos). Hasta
verlo, la copia no lleva `nombre`. `/masters-datos` muestra el último envío tal como salió (en claro, desde el store local) y qué ve 100x;
`/masters-pausa` detiene y reanuda los envíos. Sin clics obligatorios.

**D12.** `parametros.tope_personas` = 30 000: ninguna alta nueva pasa el tope (`cupo lleno`), y tampoco empresas nuevas. Nada más se fuerza.

**D14.** Con un alta de organización válida y un `altaSolo` en el store, el mod llama `x100_masters_retira_solo(altaSolo.llave)` una vez:
el servidor anota la persona en `retiradas` (global ya no la cuenta) y revoca sus tokens de comunidad. Si después vuelve a la comunidad,
`registro_solo` la quita de `retiradas`.
