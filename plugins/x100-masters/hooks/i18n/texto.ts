// En qué idioma está escrito un texto que ya se generó (0.8.1): el resumen y las recomendaciones los escribe el modelo en el
// idioma que había al generarlos y se guardan tal cual; el portal avisa cuando no son los del idioma de la página.
// Un cálculo barato y puro: cuenta palabras vacías propias de cada idioma (las que no se escriben igual en el otro). Con
// menos de 2 aciertos, o sin una ventaja clara, no decide (`null`): mejor no avisar que avisar mal.
// Para agregar un idioma: una lista aquí (hay una prueba que falla si un idioma registrado no la tiene).
import type { Idioma } from './tipos'

const lista = (texto: string) => new Set(texto.split(/\s+/).filter(palabra => palabra !== ''))

const PALABRAS: Partial<Record<Idioma, Set<string>>> = {
  es: lista(
    'de la que el en y los del se las por un para con una su al lo como más pero sus le ya o este sí porque esta entre cuando muy sin sobre también hasta hay donde quien desde todo nos durante uno ni contra ese eso tu tus antes es está son ser bien falta usa pide cada día días tiene tienen puede pueden haz hacer cuál qué cómo según además aún todavía mejor poco mucho muchas muchos otra otros nunca siempre aquí ahí tus mi mis ello esto estos estas',
  ),
  en: lista(
    'the of and to in is you that it for on with as are this be at or by from your not have has an was will can more when but they their them which what how about into over also still every before after than then there here only just use uses ask asks each day days its our we do does done should could would out up so if my',
  ),
}

// Los idiomas para los que se sabe decidir (una prueba compara con los registrados).
export const idiomasConDeteccion = (): Idioma[] => Object.keys(PALABRAS) as Idioma[]

// El idioma de un texto, o null si no se puede decir (muy corto, mezclado o de un idioma sin lista).
export const idiomaDeTexto = (texto: string): Idioma | null => {
  const hits = new Map<Idioma, number>()
  for (const palabra of texto.toLowerCase().match(/[a-záéíóúüñàâçèêëîïôûùœãõ]+/g) ?? [])
    for (const [id, conjunto] of Object.entries(PALABRAS) as [Idioma, Set<string>][]) if (conjunto.has(palabra)) hits.set(id, (hits.get(id) ?? 0) + 1)
  const ordenados = [...hits.entries()].sort((a, b) => b[1] - a[1])
  const [primero, segundo] = ordenados
  if (primero === undefined || primero[1] < 2) return null
  return segundo === undefined || primero[1] >= 2 * segundo[1] + 1 ? primero[0] : null
}

// Los idiomas distintos en que están escritos varios textos (cada uno por separado); los que no se pueden decir no cuentan.
export const idiomasDeTextos = (textos: readonly string[]): Idioma[] => [...new Set(textos.map(idiomaDeTexto).filter((id): id is Idioma => id !== null))].sort()
