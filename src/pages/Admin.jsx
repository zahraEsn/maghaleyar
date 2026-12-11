import { useState } from "react"
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
} from "recharts"
import { useStore, STATUS } from "../store"

export function Users() {
  const { db, user, edit } = useStore()
  const [text, setText] = useState("")
  return (
    <section className="space-y-3">
      <h1 className="text-3xl font-black">کاربران</h1>
      <input
        placeholder="جست‌وجوی کاربر"
        onChange={(e) => setText(e.target.value)}
      />
      {db.users
        .filter((u) => `${u.username} ${u.email}`.includes(text))
        .map((u) => (
          <div key={u.id} className="sheet flex justify-between items-center">
            <span>
              {u.username} ({u.email}){" "}
              {u.is_blocked && <b className="text-red-700">مسدود</b>}
            </span>
            <button
              className="btn"
              disabled={u.id === user.id}
              onClick={() => edit("users", u.id, { is_blocked: !u.is_blocked })}
            >
              {u.is_blocked ? "فعال‌سازی" : "مسدود کردن"}
            </button>
          </div>
        ))}
    </section>
  )
}

export function Categories() {
  const { db, add, edit, remove } = useStore()
  const [message, setMessage] = useState("")
  const taken = (name) => db.categories.some((c) => c.name === name)

  function create(e) {
    e.preventDefault()
    const name = e.target.name.value.trim()
    if (!name || taken(name)) return setMessage("نام خالی یا تکراری است.")
    add("categories", { name })
    setMessage("دسته اضافه شد.")
    e.target.reset()
  }
  function rename(c) {
    const name = prompt("نام جدید", c.name)?.trim()
    if (!name || name === c.name) return
    if (taken(name)) return setMessage("این نام تکراری است.")
    edit("categories", c.id, { name })
  }
  function destroy(c) {
    if (db.articles.some((a) => a.category_id === c.id))
      return setMessage("دستهٔ دارای مقاله حذف نمی‌شود.")
    if (confirm(`دستهٔ «${c.name}» حذف شود؟`))
      remove("categories", (x) => x.id === c.id)
  }
  return (
    <section className="space-y-3">
      <h1 className="text-3xl font-black">دسته‌بندی‌ها</h1>
      <form onSubmit={create} className="flex gap-2">
        <input name="name" placeholder="نام دسته" />
        <button className="btn">افزودن</button>
      </form>
      {message && (
        <p role="status" className="text-plum">
          {message}
        </p>
      )}
      {db.categories.map((c) => (
        <div key={c.id} className="sheet flex gap-4">
          <b className="flex-1">{c.name}</b>
          <button className="link" onClick={() => rename(c)}>
            تغییر نام
          </button>
          <button className="link" onClick={() => destroy(c)}>
            حذف
          </button>
        </div>
      ))}
    </section>
  )
}

function Chart({ title, data }) {
  return (
    <div className="sheet">
      <h2 className="font-bold">{title}</h2>
      <div dir="ltr" className="h-56">
        <ResponsiveContainer>
          <BarChart data={data}>
            <XAxis dataKey="name" />
            <YAxis allowDecimals={false} width={30} />
            <Tooltip />
            <Bar dataKey="count" fill="#7a2e5d" />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}

export function Reports() {
  const { db } = useStore()
  const [from, setFrom] = useState("2026-01-01")
  const [to, setTo] = useState("2026-12-31")
  const inRange = (r) => r.created_at >= from && r.created_at <= to

  const months = {}
  db.users.filter(inRange).forEach((u) => {
    const m = u.created_at.slice(0, 7)
    months[m] = (months[m] || 0) + 1
  })
  const signups = Object.keys(months)
    .sort()
    .map((m) => ({ name: m, count: months[m] }))
  const categories = [...db.categories, { id: null, name: "بدون دسته" }].map(
    (c) => ({
      name: c.name,
      count: db.articles.filter((a) => a.category_id === c.id).length,
    }),
  )
  const statuses = Object.entries(STATUS).map(([key, name]) => ({
    name,
    count: db.reading_entries.filter((r) => r.status === key).length,
  }))
  const done = db.reading_entries.filter((r) => r.status === "DONE").length
  const rate = Math.round((done / (db.reading_entries.length || 1)) * 100)
  const active = db.users
    .filter((u) => u.role !== "ADMIN")
    .map((u) => ({
      name: u.username,
      count:
        db.articles.filter((a) => a.owner_id === u.id && inRange(a)).length +
        db.summaries.filter(
          (s) =>
            s.author_id === u.id && s.updated_at >= from && s.updated_at <= to,
        ).length +
        db.comments.filter((c) => c.author_id === u.id && inRange(c)).length,
    }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 10)

  return (
    <section className="space-y-4">
      <h1 className="text-3xl font-black">گزارش‌ها</h1>
      <div className="flex gap-2">
        <input
          type="date"
          value={from}
          onChange={(e) => setFrom(e.target.value)}
        />
        <input type="date" value={to} onChange={(e) => setTo(e.target.value)} />
      </div>
      <p>
        کاربران فعال: {db.users.filter((u) => !u.is_blocked).length}، مسدود:{" "}
        {db.users.filter((u) => u.is_blocked).length}
      </p>
      <Chart title="R1: ثبت‌نام ماهانه" data={signups} />
      <Chart title="R2: مقالات هر دسته" data={categories} />
      <Chart title={`R3: وضعیت مطالعه (نرخ تکمیل ${rate}٪)`} data={statuses} />
      <Chart title="R4: فعال‌ترین پژوهشگران" data={active} />
    </section>
  )
}
