# Idiomas del mod (hooks/i18n)

Un diccionario por idioma; ninguna cadena visible fuera de él. Hoy: español (fuente y respaldo) e inglés. Portugués y francés están reconocidos pero no registrados.

- `es/*.ts`, `en/*.ts`: la interfaz (panel, portal, banda, empujones, comandos), un módulo por archivo. La forma la fija el español (`Textos = typeof es`): una clave nueva en `es` obliga a `en` a traerla. Sin funciones; marcadores `{x}` que llena `fmt()`.
- `contenido.es.ts` (derivado por código de `rubric.ts`, `guide.ts`, `areas*.ts`, `talent.ts`, `baseline.ts`) y `contenido.en.ts` (traducción): el contenido largo por id.
- `index.ts`: registro, detección (`detectaIdioma`, puro), `t()`, `c()`, `fmt()`, `numero()`, `fecha()`. `deteccion.ts` lee las señales en el motor.
- Se llama `t()`/`c()` cuando se necesita el texto, nunca al importar el módulo.

## Agregar un idioma (resumen)

1. Copiar `en/` a `<id>/`, `en.ts` a `<id>.ts` y `contenido/*.en.ts` y `contenido.en.ts` a su versión `<id>`; traducir.
2. En `index.ts`: una línea en `LENGUAS` y una en `CONTENIDOS`.
2b. En `texto.ts`: una lista de palabras vacías propias del idioma (el portal avisa en qué idioma se escribió un resumen o unas recomendaciones ya generados; `portal.test.ts` falla si un idioma registrado no tiene lista). Y `langNames` en `portal.ts` (`web`) de todos los idiomas.
3. `i18n.test.ts` ya prueba todo idioma registrado (claves, marcadores, sin español colado en el portal, hermano `?lang=`).
4. `node scripts/x100_portal_muestra.mts --lang <id>` genera el portal de muestra.

Detalle completo, glosario y trampas: `docs/0A_SIGUIENTE_X100_MASTERS_IDIOMAS_PT_FR.md`.
