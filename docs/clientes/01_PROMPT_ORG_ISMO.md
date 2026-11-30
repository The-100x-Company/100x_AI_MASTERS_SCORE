# AI Score · Prompt de instalación · ISMO Motors (Organización)

## A quién va

Al Owner o Primary owner de la organización de Claude de ISMO Motors. Instalación **Organización**: reparte el plugin y la llave a todas las personas de ISMO por Managed settings.

## Qué hace

Instala «AI Score by The 100x Co» para toda la empresa. El agente lee la cuenta, hace las preguntas del protocolo (tipo de instalación, dominios, individuos aceptados, confirmación) y deja listos el JSON de Managed settings, el mensaje de alta para 100x y la línea `/masters-llave`. **No genera llave:** la llave de ISMO ya existe y vive en Bitwarden como `ISM_SCORE_KEY`.

## Antes de enviarlo (Tomás)

1. Enviar este archivo al admin de ISMO por canal privado. No lleva llave.
2. Dar al admin acceso al secreto `ISM_SCORE_KEY` de Bitwarden (proyecto `100x Integrations`), o pasarle el valor por canal privado. Quien tenga la llave lee todo lo de ISMO.
3. La llave se sustituye a mano en el JSON; el agente nunca la pide.

## Prompt (copiar y pegar en Claude Code)

```text
Instala el mod «AI Score by The 100x Co». Sigue las instrucciones de:
https://raw.githubusercontent.com/The-100x-Company/100x_AI_MASTERS_SCORE/main/docs/0D_AGENTE_INSTALAR_X100_MASTERS.md

Datos de esta instalación. Úsalos en el protocolo de preguntas del documento; las preguntas se hacen igual y yo confirmo:
- Empresa: ISMO Motors. Tipo de instalación: Organización.
- Dominios de la empresa: ismomotors.com y grupoislo.com. Ofrécelos como opciones recomendadas en la pregunta de dominios.
- La llave de ISMO ya existe. NO generes una llave nueva: omite el Paso 1 y no hagas rotación.
- Arma el JSON de Managed settings del Paso 3 con el marcador literal <LLAVE_ISMO> en env.X100_SCORE_KEY, y escríbelo así en el archivo del Paso 5 (JSON y línea /masters-llave). No me pidas la llave, no la inventes y no la escribas en ningún archivo. Yo reemplazaré el marcador a mano con el secreto ISM_SCORE_KEY de Bitwarden antes de pegar el JSON en claude.ai.
- En el Paso 6, omite el punto de guardar la llave en el gestor de contraseñas: ya está en Bitwarden.
```

## Qué debe devolver el admin a 100x

El **mensaje de alta** que deja el agente en la sección 2 del archivo del Paso 5. Es este, sin llave ni correos:

```text
Alta AI Score · Empresa: <organizationName> · Organización: <organizationUuid> ·
Dominios: ismomotors.com, grupoislo.com · Individuos aceptados (hash): <hash1, hash2 | ninguno>
```

Además, confirmar que pegó el JSON en claude.ai (Organization settings > Claude Code > Managed settings) con el marcador ya reemplazado, y que borró el archivo del Paso 5.

Nota para 100x: se asume que ISMO ya está en `x100_masters.empresas`; el mensaje sirve para revisar `organizacion` y `dominios` y para cargar los hashes en `aceptados`.
