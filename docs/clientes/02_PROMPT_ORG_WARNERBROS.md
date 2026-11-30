# AI Score · Prompt de instalación · WarnerBros (Organización)

## A quién va

Al Owner o Primary owner de la organización de Claude de WarnerBros. Instalación **Organización**: reparte el plugin y la llave a todas las personas de la empresa por Managed settings.

## Qué hace

Instala «AI Score by The 100x Co» para toda la empresa. El agente lee la cuenta, hace las preguntas del protocolo (tipo de instalación, dominios, individuos aceptados, confirmación), **genera la llave de la empresa en el equipo del admin**, calcula el verificador de esa llave (Paso 4b) y deja listos el JSON de Managed settings, el mensaje de alta para 100x (con el verificador) y la línea `/masters-llave`. La llave no sale de ese equipo salvo por el JSON que el admin pega en claude.ai.

## Antes de enviarlo (Tomás)

1. Enviar este archivo al admin por canal privado. No lleva llave.
2. Dominios de la empresa: `[?]` sin confirmar. El prompt hace que el agente los pregunte; no se asumen.
3. WarnerBros no existe todavía en `x100_masters.empresas`: el alta se hace cuando vuelva el mensaje de alta.
4. **Sin verificador cargado, nadie de la empresa puede registrarse** (0.8). Cuando vuelva el mensaje de alta, cargar el verificador en la base antes de avisar al admin de que ya puede usarse: `update x100_masters.empresas set verificadores = array['<64 hex>'] where id = '<uuid>'`. Detalle en `docs/0A_DISENO_CIFRADO_X100_MASTERS_070.md`, sección 9.

## Prompt (copiar y pegar en Claude Code)

```text
Instala el mod «AI Score by The 100x Co». Sigue las instrucciones de:
https://raw.githubusercontent.com/The-100x-Company/100x_AI_MASTERS_SCORE/main/docs/0D_AGENTE_INSTALAR_X100_MASTERS.md

Datos de esta instalación. Úsalos en el protocolo de preguntas del documento; las preguntas se hacen igual y yo confirmo:
- Empresa: WarnerBros. Tipo de instalación: Organización.
- Dominios de la empresa: no los tengo definidos. Pregúntamelos en la pregunta de dominios; no los asumas ni te quedes solo con el del correo de la cuenta sin que yo lo confirme.
- Genera la llave de la empresa en este equipo como indica el Paso 1 (id k1) y no la muestres en pantalla ni en tu respuesta.
- Calcula el verificador de esa llave como indica el Paso 4b (64 caracteres hexadecimales; no es la llave) e inclúyelo en el mensaje de alta de la sección 2 del Paso 5. Sin verificador, la base no deja registrarse a nadie de la empresa.
```

## Qué debe devolver el admin a 100x

El **mensaje de alta** que deja el agente en la sección 2 del archivo del Paso 5. Es este, sin llave ni correos; el verificador no es la llave y no abre nada:

```text
Alta AI Score · Empresa: <organizationName> · Organización: <organizationUuid> ·
Dominios: <dominios que contestó el admin> · Individuos aceptados (hash): <hash1, hash2 | ninguno> ·
Verificador k1: <64 hex del Paso 4b>
```

Además, confirmar que guardó la llave en su gestor de contraseñas **antes** de pegar el JSON, que pegó el JSON en claude.ai (Organization settings > Claude Code > Managed settings) y que borró el archivo del Paso 5. La línea `/masters-llave` de la sección 3 la guarda el admin para quien la necesite; no se envía a 100x.
