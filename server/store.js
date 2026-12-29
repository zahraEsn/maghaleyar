// لایهٔ داده: مخزن درون‌حافظه‌ای (در فاز ۴ با پایگاه داده جایگزین می‌شود)
import { readFileSync } from "fs"
export const db = JSON.parse(
  readFileSync(new URL("../public/db.json", import.meta.url)),
)
export const find = (t, fn) => db[t].find(fn)
export const where = (t, fn) => db[t].filter(fn)
export const insert = (t, row) => {
  const r = { id: Math.max(0, ...db[t].map((x) => x.id)) + 1, ...row }
  db[t].push(r)
  return r
}
export const remove = (t, fn) => {
  db[t] = db[t].filter((r) => !fn(r))
}
