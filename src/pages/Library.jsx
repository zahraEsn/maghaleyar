// یک صفحه برای سه مسیر: کتابخانه، فهرست مطالعه و اشتراک‌شده‌ها
import { useState } from "react"
import { Link } from "react-router-dom"
import { useStore, STATUS } from "../store"

const TITLES = {
  all: "کتابخانه",
  reading: "فهرست مطالعه",
  shared: "اشتراک‌شده با من",
}
const PAGE_SIZE = 10

export default function Library({ mode }) {
  const { db, user } = useStore()
  const [filter, setFilter] = useState({
    text: "",
    category: "",
    status: "",
    year: "",
  })
  const [page, setPage] = useState(1)
  const change = (e) => {
    setFilter({ ...filter, [e.target.name]: e.target.value })
    setPage(1)
  }

  const statusOf = (a) =>
    db.reading_entries.find(
      (r) => r.article_id === a.id && r.user_id === user.id,
    )?.status
  const isShared = (a) =>
    db.shares.some((s) => s.article_id === a.id && s.recipient_id === user.id)

  const results = db.articles.filter((a) => {
    const visible =
      mode === "shared" ? isShared(a) : a.owner_id === user.id || isShared(a)
    const summaries = db.summaries.filter(
      (s) =>
        s.article_id === a.id && [a.owner_id, user.id].includes(s.author_id),
    )
    const text = [
      a.title,
      ...a.authors,
      ...a.keywords,
      ...summaries.map((s) => s.content),
    ]
      .join(" ")
      .toLowerCase()
    return (
      visible &&
      text.includes(filter.text.toLowerCase()) &&
      (!filter.category || a.category_id === Number(filter.category)) &&
      (!filter.status || statusOf(a) === filter.status) &&
      (!filter.year || a.year === Number(filter.year))
    )
  })
  const pages = Math.max(1, Math.ceil(results.length / PAGE_SIZE))

  return (
    <section className="space-y-4">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-black">{TITLES[mode]}</h1>
        <Link to="/articles/new" className="btn">
          افزودن مقاله
        </Link>
      </div>
      <div className="grid sm:grid-cols-4 gap-2">
        <input name="text" placeholder="جست‌وجو…" onChange={change} />
        <select name="category" onChange={change}>
          <option value="">همهٔ دسته‌ها</option>
          {db.categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        <select name="status" onChange={change}>
          <option value="">همهٔ وضعیت‌ها</option>
          {Object.entries(STATUS).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </select>
        <input name="year" type="number" placeholder="سال" onChange={change} />
      </div>
      {results.length === 0 && (
        <p className="sheet">
          مقاله‌ای پیدا نشد. فیلترها را تغییر دهید یا مقاله‌ای اضافه کنید.
        </p>
      )}
      {results.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE).map((a) => (
        <Link
          key={a.id}
          to={`/articles/${a.id}`}
          className="sheet relative block pe-12"
        >
          <i className="absolute left-4 top-4 size-4 rounded-full bg-paper" />
          <h2 className="text-lg font-bold" dir="auto">
            {a.title}
          </h2>
          <p className="text-sm">
            {a.authors.join("، ")}، {a.year}
          </p>
          <span className="text-sm text-plum font-bold">
            {STATUS[statusOf(a)]}
          </span>
        </Link>
      ))}
      {pages > 1 && (
        <div className="flex gap-3 items-center">
          <button
            className="btn"
            disabled={page === 1}
            onClick={() => setPage(page - 1)}
          >
            قبلی
          </button>
          <span>
            {page} از {pages}
          </span>
          <button
            className="btn"
            disabled={page >= pages}
            onClick={() => setPage(page + 1)}
          >
            بعدی
          </button>
        </div>
      )}
    </section>
  )
}
