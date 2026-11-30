# Prompts de instalación de AI Score para clientes

Archivos listos para copiar y pegar. Ninguno lleva llaves ni secretos. Se basan en el protocolo de `docs/0D_AGENTE_INSTALAR_X100_MASTERS.md` (preguntas con `AskUserQuestion`, bloque INFO de `docs/0C_INSTALAR_X100_MASTERS_OTRA_EMPRESA.md`).

| Cliente | Archivo | Modo | Qué falta |
|---|---|---|---|
| ISMO Motors | `01_PROMPT_ORG_ISMO.md` | Organización | Que el admin tenga `ISM_SCORE_KEY` de Bitwarden; que el verificador de ISMO (calculado por 100x) esté cargado en `x100_masters.empresas.verificadores` antes de enviar; confirmar `organizacion` y `dominios` cuando vuelva el mensaje de alta |
| WarnerBros | `02_PROMPT_ORG_WARNERBROS.md` | Organización | Dominios `[?]` (el prompt los pregunta); alta en `x100_masters.empresas` y carga del verificador que trae el mensaje de alta |
| 2R Travel | `03_PROMPT_ORG_2RTRAVEL.md` | Organización | Dominios `[?]` (el prompt los pregunta); alta en `x100_masters.empresas` y carga del verificador que trae el mensaje de alta |
| Felipe Escalera (ISMO) | `04_PROMPT_IND_FELIPE_ESCALERA.md` | Individuo | Que Tomás envíe por canal seguro la línea `/masters-llave` con `ISM_SCORE_KEY`; verificador de ISMO cargado; su correo, para saber si va a `aceptados` |
| Holman Jimenez (100x) | `05_PROMPT_IND_HOLMAN_JIMENEZ.md` | Individuo | Que Tomás envíe por canal seguro la línea `/masters-llave` con `X100_SCORE_KEY`; verificador de 100x cargado; su correo, para saber si va a `aceptados` |
| Daniel Echeverry (WarnerBros) | `06_PROMPT_IND_DANIEL_ECHEVERRY.md` | Individuo | Que WarnerBros esté dada de alta con su verificador; que el admin de WarnerBros le envíe la línea `/masters-llave`; su correo, para saber si va a `aceptados` |

**Verificador (0.8).** La base solo registra a quien demuestra tener la llave de su empresa, y para eso necesita el verificador de esa llave en `x100_masters.empresas.verificadores`. En las organizaciones nuevas lo calcula el agente (Paso 4b de `docs/0D_AGENTE_INSTALAR_X100_MASTERS.md`) y viaja en el mensaje de alta; en ISMO ya lo calculó 100x. Sin verificador cargado, nadie de esa empresa puede registrarse. El verificador no es la llave y no abre nada.

Las URL de los prompts usan el nombre nuevo del repo (`The-100x-Company/100x_AI_MASTERS_SCORE`) y la rama `main`: solo responden cuando el repo esté renombrado y los docs 0C y 0D de esta versión estén en `main`.

## Fusionar los perfiles de una persona con varias cuentas

Una línea: calcular el hash de cada correo y escribir una fila por cuenta en `x100_masters.perfiles` con el mismo `perfil` (uuid).

Hash de una cuenta: `sha256("x100-masters:" + correo en minúsculas sin espacios)`, en hexadecimal minúsculo (64 caracteres). El cálculo está en `docs/0D_AGENTE_INSTALAR_X100_MASTERS.md`, Paso 4.

La tabla (`deploy/sql/0010_x100_masters_cifrado.sql`): `perfiles (perfil uuid not null, persona text primary key check (persona ~ '^[0-9a-f]{64}$'), creado timestamptz default now())`. `persona` es única: una cuenta solo puede estar en un perfil.

```sql
-- Un perfil nuevo para una persona con N cuentas. Generar el uuid una vez (select gen_random_uuid();).
insert into x100_masters.perfiles (perfil, persona)
select '<uuid del perfil>'::uuid, h
from unnest(array['<hash cuenta 1>', '<hash cuenta 2>', '<hash cuenta 3>']) as h
on conflict (persona) do update set perfil = excluded.perfil;
```

Notas:

- El perfil solo rinde cuando tiene 2 o más cuentas que ya enviaron sobres: `x100_masters_aportes` ignora los perfiles de una sola persona.
- Cada cuenta debe haberse registrado antes (tener fila en `x100_masters.instalaciones`): el perfil combinado se sella con la clave pública de esa instalación.
- El mod lee `perfil` del registro guardado en el equipo. Una cuenta que ya estaba registrada no lo ve hasta que se vuelva a registrar; la forma directa es repetir `/masters-llave <llave>` en esa cuenta (borra el registro anterior y registra de nuevo). `[?]` no se probó con una cuenta real.
- El ranking de cada empresa muestra el resultado combinado con un ícono sin texto. Para las personas de `perfiles`, 100x ve además sus contadores de actividad (nunca prompts).
- **Con 0.8, `admins`, `aceptados` y `perfiles` siguen por hash sha256 del correo, pero su efecto se fija en el alta** (`llaves.admin`, `llaves.perfil` e `instalaciones.perfil`): quien se agrega después cuenta desde su siguiente alta. Tras agregar a alguien a cualquiera de las tres tablas, esa persona debe repetir el alta, por ejemplo volviendo a pegar `/masters-llave <llave>` en una sesión nueva (y luego `/clear`). La base guarda a la persona como HMAC con la llave de la empresa (`persona_k`); el hash simple del correo solo existe en esas tres tablas.
- Estado al 2026-11-30: Tomás ya está fusionado (4 cuentas). Pendiente: a quién más.
