# AI Score · Prompt de instalación · Felipe Escalera (Individuo, ISMO)

## A quién va

A Felipe Escalera, de ISMO Motors. Instalación **Individuo**: instala el plugin solo en su computadora y recibe la llave de ISMO con una línea que le envía Tomás.

## Qué hace

Instala «AI Score by The 100x Co» en esta computadora. El agente lee la cuenta, hace las preguntas del protocolo y, al terminar, le pide a Felipe pegar él mismo la línea `/masters-llave …`. El agente nunca pide la llave en el chat ni la escribe en un archivo.

## Antes de enviarlo (Tomás)

1. Enviar este archivo a Felipe.
2. La línea con la llave se envía **aparte**, por canal seguro, y no va en este archivo. Se arma así: `/masters-llave ` seguido del valor del secreto `ISM_SCORE_KEY` de Bitwarden (proyecto `100x Integrations`).
3. Confirmar que el verificador de la llave de ISMO ya está cargado en `x100_masters.empresas.verificadores` (0.8): si no, `/masters-llave` responde que la empresa no tiene verificador y no hay registro.
4. Pedir a Felipe el correo con el que usa Claude. Si no es de `ismomotors.com` ni de `grupoislo.com`, ver la nota al pie.

## Prompt (copiar y pegar en Claude Code)

```text
Instala el mod «AI Score by The 100x Co». Sigue las instrucciones de:
https://raw.githubusercontent.com/The-100x-Company/100x_AI_MASTERS_SCORE/main/docs/0D_AGENTE_INSTALAR_X100_MASTERS.md

Datos de esta instalación. Úsalos en el protocolo de preguntas del documento; las preguntas se hacen igual y yo confirmo:
- Soy Felipe Escalera, de ISMO Motors. Tipo de instalación: Individuo.
- No te pediré la llave en el chat y tú no debes pedirla ni escribirla. Cuando termines, dime que pegue yo mismo la línea /masters-llave que me envía Tomás por canal seguro.
```

## Qué hace Felipe después del prompt

1. Abrir una **sesión nueva** de Claude Code.
2. Pegar en el cuadro de mensaje la línea `/masters-llave …` que le envió Tomás por canal seguro.
3. Esperar la respuesta «Llave k1 guardada para ISMO Motors» y escribir `/clear`.
4. Escribir `/masters`: debe abrir el panel de AI Score con «Mi nivel».

Si responde «Esta cuenta no pertenece a una empresa registrada», avisar a Tomás.

## Qué debe devolver a 100x

Solo confirmar que `/masters` abre el panel y qué respondió `/masters-llave`. No devolver la llave ni la línea.

## Nota al pie

Si el correo de Felipe no es del dominio de la empresa, 100x debe darlo de alta en `x100_masters.aceptados` por hash. El hash es `sha256("x100-masters:" + correo en minúsculas sin espacios)` (cálculo en `docs/0D_AGENTE_INSTALAR_X100_MASTERS.md`, Paso 4):

```sql
insert into x100_masters.aceptados (empresa, persona)
values ('<id de la empresa ISMO>', '<hash del correo de Felipe>');
```

Con 0.8 el efecto de `aceptados` se fija en el alta, no al leer la tabla: tras agregar a Felipe, debe repetir el alta (volver a pegar `/masters-llave <llave>` en una sesión nueva y luego `/clear`).
