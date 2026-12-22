/** URL-safe slug: "Brighton & Hove Albion" -> "brighton-hove-albion". */
export function slugify(text: string) {
  return text
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80)
}

/** "6793590242-spider-man" -> "6793590242" */
export function idFromSlug(value: string) {
  return decodeURIComponent(value).match(/^[a-z0-9]+/i)?.[0] ?? ''
}
