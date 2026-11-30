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

El mod las lee de `~/.claude/remote-settings.json` → `env`, y si no están, de `~/.claude/settings.json` → `env`.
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
  niveles: { <metrica>: nivel }, dia }`. Nada más.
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

- «AI Score» sustituye a «Claude Score» en todo texto visible. Cada sobre lleva `herramienta: 'claude-code'`.
- Tab 3 «100x», solo si hay `X100_SCORE_PRIVATE`: totales globales; tabla ordenable de organizaciones (activos,
  media, mediana, mejor, cambio 30 días, mini línea); detalle por organización (distribución, Spiderweb promedio,
  evolución, personas como «Usuario NN» ordenadas por seudónimo); histograma global. El estado del pane guarda
  tab, orden y organización abierta. Reglas de `0E Estandar Desarrollo Apps` y checklist del repo.
- Móvil y nube: si no hay dato medible la métrica muestra «sin medir» y no entra al promedio. Texto de móvil:
  «Solo cuenta prompts que llegan por Remote Control a este equipo; las sesiones abiertas en el teléfono o en
  claude.ai no pasan por aquí». `RemoteTrigger` cuenta solo si la acción no es `list` ni `get`.

## 8. Instalación (docs 0C y 0D, es y en)

- Prompt B (admin): genera `X100_SCORE_KEY` con el aleatorio del sistema, respalda settings anteriores, arma el
  JSON de Managed settings (`env` + marketplace + plugin), convierte los correos de «individuos aceptados» en
  hashes SHA-256 en esa computadora, y deja dos textos listos: el mensaje de alta para 100x (nombre, dominios,
  id de organización, hashes; nunca la llave ni correos) y el Prompt A relleno. Pide guardar la llave en el
  gestor de contraseñas. INFO declara la copia anónima para 100x.
- Prompt A (cuenta personal): escribe la llave recibida en `~/.claude/settings.json` → `env` e instala el plugin.
