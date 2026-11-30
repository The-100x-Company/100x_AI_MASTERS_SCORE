# AI Score · Prompt de instalación · Daniel Echeverry (Individuo, WarnerBros)

## A quién va

A Daniel Echeverry, de WarnerBros. Instalación **Individuo**: instala el plugin solo en su computadora y recibe la llave de WarnerBros con una línea que le envía el admin de WarnerBros.

## Qué hace

Instala «AI Score by The 100x Co» en esta computadora. El agente lee la cuenta, hace las preguntas del protocolo y, al terminar, le pide a Daniel pegar él mismo la línea `/masters-llave …`. El agente nunca pide la llave en el chat ni la escribe en un archivo.

## Antes de enviarlo (Tomás)

1. WarnerBros debe existir primero: su admin corre `02_PROMPT_ORG_WARNERBROS.md`, devuelve el mensaje de alta y 100x carga la empresa con su verificador. Antes de eso `/masters-llave` responde que la cuenta no pertenece a una empresa registrada o que la empresa no tiene verificador.
2. La llave de WarnerBros la genera su admin y NO está en Bitwarden de 100x: la línea `/masters-llave …` se la envía a Daniel el admin de WarnerBros, por canal seguro. No va en este archivo.
3. Pedir a Daniel el correo con el que usa Claude. Si no es de un dominio de WarnerBros, ver la nota al pie.

## Prompt (copiar y pegar en Claude Code)

```text
Instala el mod «AI Score by The 100x Co». Sigue las instrucciones de:
https://raw.githubusercontent.com/The-100x-Company/100x_AI_MASTERS_SCORE/main/docs/0D_AGENTE_INSTALAR_X100_MASTERS.md

Datos de esta instalación. Úsalos en el protocolo de preguntas del documento; las preguntas se hacen igual y yo confirmo:
- Soy Daniel Echeverry, de WarnerBros. Tipo de instalación: Individuo.
- No te pediré la llave en el chat y tú no debes pedirla ni escribirla. Cuando termines, dime que pegue yo mismo la línea /masters-llave que me envía el admin de WarnerBros por canal seguro.
```

## Qué hace Daniel después del prompt

1. Abrir una **sesión nueva** de Claude Code.
2. Pegar en el cuadro de mensaje la línea `/masters-llave …` que le envió el admin de WarnerBros por canal seguro.
3. Esperar la respuesta «Llave k1 guardada para WarnerBros» y escribir `/clear`.
4. Escribir `/masters`: debe abrir el panel de AI Score con «Mi nivel».

Si responde «Esta cuenta no pertenece a una empresa registrada», avisar a Tomás.

## Qué debe devolver a 100x

Solo confirmar que `/masters` abre el panel y qué respondió `/masters-llave`. No devolver la llave ni la línea.

## Nota al pie

Si el correo de Daniel no es del dominio de la empresa, 100x debe darlo de alta en `x100_masters.aceptados` por hash. El hash es `sha256("x100-masters:" + correo en minúsculas sin espacios)` (cálculo en `docs/0D_AGENTE_INSTALAR_X100_MASTERS.md`, Paso 4):

```sql
insert into x100_masters.aceptados (empresa, persona)
values ('<id de la empresa WarnerBros>', '<hash del correo de Daniel>');
```

Con 0.8 el efecto de `aceptados` se fija en el alta, no al leer la tabla: tras agregar a Daniel, debe repetir el alta (volver a pegar `/masters-llave <llave>` en una sesión nueva y luego `/clear`).
