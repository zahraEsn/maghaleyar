// همهٔ داده‌ها و کاربر واردشده در این فایل نگهداری می‌شوند
import { createContext, useContext, useEffect, useState } from "react"
import axios from "axios"

const Store = createContext()
export const useStore = () => useContext(Store)
export const today = () => new Date().toISOString().slice(0, 10)
export const STATUS = {
  QUEUED: "در صف",
  READING: "در حال مطالعه",
  DONE: "تمام‌شده",
}

export function StoreProvider({ children }) {
  const [db, setDb] = useState(() => JSON.parse(localStorage.getItem("db")))
  const [userId, setUserId] = useState(() =>
    Number(localStorage.getItem("userId")),
  )

  // بار اول داده‌ها از فایل JSON خوانده می‌شوند
  useEffect(() => {
    if (!db) axios.get("/db.json").then((res) => setDb(res.data))
  }, [])
  useEffect(() => {
    if (db) localStorage.setItem("db", JSON.stringify(db))
  }, [db])
  useEffect(() => {
    localStorage.setItem("userId", userId)
  }, [userId])
  if (!db) return <p className="p-8">در حال بارگذاری…</p>

  // سه عملیات اصلی روی جدول‌ها: افزودن، ویرایش، حذف
  const add = (table, row) => {
    const id = Date.now() + Math.floor(Math.random() * 1000)
    setDb((d) => ({ ...d, [table]: [...d[table], { id, ...row }] }))
    return id
  }
  const edit = (table, id, changes) =>
    setDb((d) => ({
      ...d,
      [table]: d[table].map((r) => (r.id === id ? { ...r, ...changes } : r)),
    }))
  const remove = (table, shouldRemove) =>
    setDb((d) => ({ ...d, [table]: d[table].filter((r) => !shouldRemove(r)) }))

  const user = db.users.find((u) => u.id === userId && !u.is_blocked)
  return (
    <Store.Provider value={{ db, user, setUserId, add, edit, remove }}>
      {children}
    </Store.Provider>
  )
}
