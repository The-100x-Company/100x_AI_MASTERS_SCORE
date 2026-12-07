// Flags of the language selector: inline SVG (24x16), no emoji, no ids (the same flag appears twice in a page).
// The page rounds the corners with CSS. A language without a drawn flag shows its code on a neutral tile.
import type { Idioma } from './tipos'

const MEXICO = '<svg viewBox="0 0 24 16" aria-hidden="true"><rect width="8" height="16" fill="#006847"/><rect x="8" width="8" height="16" fill="#fff"/><rect x="16" width="8" height="16" fill="#CE1126"/><circle cx="12" cy="8" r="2.4" fill="#9A6B2F"/><circle cx="12" cy="8" r="1.1" fill="#006847"/><rect x=".5" y=".5" width="23" height="15" fill="none" stroke="#808080" stroke-opacity=".45"/></svg>'

const ESTADOS_UNIDOS =
  '<svg viewBox="0 0 24 16" aria-hidden="true"><rect width="24" height="16" fill="#fff"/><g fill="#B22234"><rect width="24" height="1.23"/><rect y="2.46" width="24" height="1.23"/><rect y="4.92" width="24" height="1.23"/><rect y="7.38" width="24" height="1.23"/><rect y="9.85" width="24" height="1.23"/><rect y="12.31" width="24" height="1.23"/><rect y="14.77" width="24" height="1.23"/></g><rect width="9.6" height="8.6" fill="#3C3B6E"/><g fill="#fff"><circle cx="2" cy="1.8" r=".55"/><circle cx="4.8" cy="1.8" r=".55"/><circle cx="7.6" cy="1.8" r=".55"/><circle cx="3.4" cy="4.3" r=".55"/><circle cx="6.2" cy="4.3" r=".55"/><circle cx="2" cy="6.8" r=".55"/><circle cx="4.8" cy="6.8" r=".55"/><circle cx="7.6" cy="6.8" r=".55"/></g><rect x=".5" y=".5" width="23" height="15" fill="none" stroke="#808080" stroke-opacity=".45"/></svg>'

const BANDERAS: Partial<Record<Idioma, string>> = { es: MEXICO, en: ESTADOS_UNIDOS }

export const banderaDe = (idioma: Idioma): string =>
  BANDERAS[idioma] ?? `<svg viewBox="0 0 24 16" aria-hidden="true"><rect width="24" height="16" fill="#3A3D42"/><text x="12" y="11.5" text-anchor="middle" font-size="8" font-family="monospace" fill="#E6E8EA">${idioma.toUpperCase()}</text></svg>`
