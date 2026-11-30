// Helpers for the values the tracers send:
//   scalars · arrays · {$set:[...]} · {$map:[[k,v],...]} · {$ref:id} (object in `heap`) · plain objects (maps from Java/JS/C++)
export const isRef = (v) => !!v && typeof v === "object" && !Array.isArray(v) && "$ref" in v;
export const isSet = (v) => !!v && typeof v === "object" && Array.isArray(v.$set);
export const isMapObj = (v) => !!v && typeof v === "object" && !Array.isArray(v) && !isRef(v) && !isSet(v);
export const mapEntries = (v) => (Array.isArray(v.$map) ? v.$map : Object.entries(v));
export const isScalar = (v) => v === null || ["number", "string", "boolean"].includes(typeof v);
export const isInt = (v) => Number.isInteger(v);

/** Short text for any value. */
export function fmt(v, heap, depth = 0) {
  if (v === null || v === undefined) return "None";
  if (typeof v === "string") return depth ? `'${v}'` : JSON.stringify(v).length > 40 ? `"${v.slice(0, 36)}…"` : `"${v}"`;
  if (typeof v === "boolean") return v ? "True" : "False";
  if (typeof v === "number") return Number.isInteger(v) ? String(v) : String(+v.toFixed(4));
  if (isRef(v)) return nodeLabel(v, heap);
  if (depth > 2) return "…";
  const join = (xs) => { const s = xs.slice(0, 8).map((x) => fmt(x, heap, depth + 1)).join(", "); return xs.length > 8 ? s + ", …" : s; };
  if (Array.isArray(v)) return `[${join(v)}]`;
  if (isSet(v)) return `{${join(v.$set)}}`;
  if (isMapObj(v)) {
    const es = mapEntries(v);
    const s = es.slice(0, 6).map(([k, x]) => `${fmt(k, heap, depth + 1)}: ${fmt(x, heap, depth + 1)}`).join(", ");
    return `{${s}${es.length > 6 ? ", …" : ""}}`;
  }
  return String(v);
}

/** "(5)" for a node with a val, "(1:1)" for key/val, else the class name. */
export function nodeLabel(ref, heap) {
  const o = heap?.[ref.$ref];
  if (!o) return "node";
  if ("key" in o && "val" in o && isScalar(o.key)) return `(${fmt(o.key, heap, 1)}:${fmt(o.val, heap, 1)})`;
  if ("val" in o && isScalar(o.val)) return `(${fmt(o.val, heap, 1)})`;
  return o.$cls || "node";
}

export const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
