/** True when every word of the search appears in one of the fields. An empty search matches everything. */
export function matchesSearch(search: string, fields: (string | null)[]): boolean {
  const text = fields.join('\n').toLowerCase();
  const words = search.toLowerCase().trim().split(/\s+/);
  return words.every((word) => text.includes(word));
}
