# AI Score · Prompt de instalación · Holman Jimenez (Individuo, 100x)

## A quién va

A Holman Jimenez, de The 100x Company. Instalación **Individuo**: instala el plugin solo en su computadora y recibe la llave de 100x con una línea que le envía Tomás.

## Qué hace

Instala «AI Score by The 100x Co» en esta computadora. El agente lee la cuenta, hace las preguntas del protocolo y, al terminar, le pide a Holman pegar él mismo la línea `/masters-llave …`. El agente nunca pide la llave en el chat ni la escribe en un archivo.

## Antes de enviarlo (Tomás)

1. Enviar este archivo a Holman.
2. La línea con la llave se envía **aparte**, por canal seguro, y no va en este archivo. Se arma así: `/masters-llave ` seguido del valor del secreto `X100_SCORE_KEY` de Bitwarden (proyecto `100x Integrations`).
3. Confirmar que el verificador de la llave de 100x ya está cargado en `x100_masters.empresas.verificadores` (0.8): si no, `/masters-llave` responde que la empresa no tiene verificador y no hay registro.
4. Pedir a Holman el correo con el que usa Claude. Si no es de `the100xco.com`, ver la nota al pie.

## Prompt (copiar y pegar en Claude Code)

```text
Instala el mod «AI Score by The 100x Co». Sigue las instrucciones de:
https://raw.githubusercontent.com/The-100x-Company/100x_AI_MASTERS_SCORE/main/docs/0D_AGENTE_INSTALAR_X100_MASTERS.md

Datos de esta instalación. Úsalos en el protocolo de preguntas del documento; las preguntas se hacen igual y yo confirmo:
- Soy Holman Jimenez, de The 100x Company. Tipo de instalación: Individuo.
- No te pediré la llave en el chat y tú no debes pedirla ni escribirla. Cuando termines, dime que pegue yo mismo la línea /masters-llave que me envía Tomás por canal seguro.
```

## Qué hace Holman después del prompt

1. Abrir una **sesión nueva** de Claude Code.
2. Pegar en el cuadro de mensaje la línea `/masters-llave …` que le envió Tomás por canal seguro.
3. Esperar la respuesta «Llave k1 guardada para …» y escribir `/clear`.
4. Escribir `/masters`: debe abrir el panel de AI Score con «Mi nivel».

Si responde «Esta cuenta no pertenece a una empresa registrada», avisar a Tomás.

## Qué debe devolver a 100x

Solo confirmar que `/masters` abre el panel y qué respondió `/masters-llave`. No devolver la llave ni la línea.

## Nota al pie

Si el correo de Holman no es del dominio de la empresa, 100x debe darlo de alta en `x100_masters.aceptados` por hash. El hash es `sha256("x100-masters:" + correo en minúsculas sin espacios)` (cálculo en `docs/0D_AGENTE_INSTALAR_X100_MASTERS.md`, Paso 4):

```sql
insert into x100_masters.aceptados (empresa, persona)
values ('<id de la empresa 100x>', '<hash del correo de Holman>');
```

Con 0.8 el efecto de `aceptados` se fija en el alta, no al leer la tabla: tras agregar a Holman, debe repetir el alta (volver a pegar `/masters-llave <llave>` en una sesión nueva y luego `/clear`).
