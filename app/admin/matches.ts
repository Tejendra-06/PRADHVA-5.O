/** Whether every word of a search appears in the text, in any order. */
export function matches(text: string, search: string) {
  return search.toLowerCase().split(/\s+/).every((word) => text.toLowerCase().includes(word));
}
