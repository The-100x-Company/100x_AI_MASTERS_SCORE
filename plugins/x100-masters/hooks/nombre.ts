// 0.12: how a person's name is written everywhere: one capital per word, whatever the account says («ANA PEREZ», «ana perez»). The small
// words of a Spanish or Portuguese surname stay small, except at the start. Only for people: a company writes its own name.
const PARTICULAS = new Set(['de', 'del', 'la', 'las', 'los', 'y', 'e', 'da', 'das', 'do', 'dos', 'van', 'von', 'der'])
export const normalizaNombre = (nombre: string): string =>
  nombre
    .replace(/\s+/g, ' ')
    .trim()
    .toLocaleLowerCase('es')
    .split(' ')
    .map((palabra, i) => (i > 0 && PARTICULAS.has(palabra) ? palabra : palabra.replace(/(^|[-'’.(])(\p{L})/gu, (_, antes: string, letra: string) => antes + letra.toLocaleUpperCase('es'))))
    .join(' ')
