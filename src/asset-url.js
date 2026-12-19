/** Resolve a public file against the Vite base, including GitHub Pages. */
export function assetUrl(path) {
  const base = import.meta.env.BASE_URL || "/";
  return `${base}${String(path).replace(/^\//, "")}`;
}
