// Loads SQLite (sql.js, WebAssembly) once, on demand. The ~600 KB wasm file is only fetched when someone opens a SQL problem.
let ready = null;
export function loadSql() {
  if (!ready) {
    ready = Promise.all([import("sql.js"), import("sql.js/dist/sql-wasm.wasm?url")])
      .then(([m, w]) => (m.default || m)({ locateFile: () => w.default }))
      .catch((e) => { ready = null; throw e; });
  }
  return ready;
}
