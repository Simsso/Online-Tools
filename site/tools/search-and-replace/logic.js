const escapeRegExp = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * Replaces every occurrence of search in text.
 * regex: search is a regular expression and replace may use $1, $&, $<name> (default, as in the original tool).
 * Otherwise both are taken literally.
 * Returns { output, count, error }. An empty search leaves the text unchanged.
 */
export function searchAndReplace(text, search, replace, { regex = true, caseSensitive = true } = {}) {
  if (!search) return { output: text, count: 0, error: null };
  let re;
  try {
    re = new RegExp(regex ? search : escapeRegExp(search), caseSensitive ? 'g' : 'gi');
  } catch (e) {
    return { output: text, count: 0, error: e.message.replace(/^Invalid regular expression: /, '') };
  }
  const count = [...text.matchAll(re)].length;
  // regex: native $-pattern expansion; literal: a function replacer inserts the text unchanged
  const output = regex ? text.replace(re, replace) : text.replace(re, () => replace);
  return { output, count, error: null };
}
