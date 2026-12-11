import { useState } from "react"
import { useNavigate, useParams, Link } from "react-router-dom"
import { useStore, today } from "../store"

const split = (text) =>
  text
    .split(/[,،]/)
    .map((x) => x.trim())
    .filter(Boolean)

export default function ArticleForm() {
  const { db, user, add, edit } = useStore()
  const { id } = useParams()
  const navigate = useNavigate()
  const [error, setError] = useState("")
  const old = db.articles.find((a) => a.id === Number(id))
  if (id && old?.owner_id !== user.id)
    return <p>فقط صاحب مقاله می‌تواند آن را ویرایش کند.</p>

  function submit(e) {
    e.preventDefault()
    const f = Object.fromEntries(new FormData(e.target))
    const article = {
      title: f.title.trim(),
      authors: split(f.authors),
      year: Number(f.year),
      doi: f.doi.trim().toLowerCase(),
      keywords: split(f.keywords),
      category_id: Number(f.category_id) || null,
      link: f.link.trim(),
      file_path: f.file.name || old?.file_path || "",
    }
    const others = db.articles.filter(
      (a) => a.owner_id === user.id && a.id !== old?.id,
    )
    if (!article.title || !article.authors.length)
      return setError("عنوان و حداقل یک نویسنده لازم است.")
    if (article.doi && !article.doi.startsWith("10."))
      return setError("DOI باید با «10.» شروع شود.")
    if (article.doi && others.some((a) => a.doi === article.doi))
      return setError("مقاله‌ای با این DOI در کتابخانهٔ شما هست.")
    if (article.link && !/^https?:\/\//.test(article.link))
      return setError("لینک باید با http یا https شروع شود.")
    if (
      f.file.name &&
      (!f.file.name.toLowerCase().endsWith(".pdf") ||
        f.file.size > 10 * 1024 * 1024)
    )
      return setError("فایل باید PDF و حداکثر ۱۰ مگابایت باشد.")
    if (
      !article.doi &&
      others.some(
        (a) => a.title === article.title && a.year === article.year,
      ) &&
      !confirm("مقاله‌ای با همین عنوان و سال دارید. ذخیره شود؟")
    )
      return

    if (old) {
      edit("articles", old.id, article)
      return navigate(`/articles/${old.id}`)
    }
    const newId = add("articles", {
      ...article,
      owner_id: user.id,
      created_at: today(),
    })
    add("reading_entries", {
      user_id: user.id,
      article_id: newId,
      status: "QUEUED",
      started_at: null,
      finished_at: null,
    })
    navigate(`/articles/${newId}`)
  }

  const field = (name, label, props) => (
    <label className="block">
      {label}
      <input
        name={name}
        defaultValue={[old?.[name] ?? ""].flat().join("، ")}
        {...props}
      />
    </label>
  )
  return (
    <form onSubmit={submit} className="sheet max-w-xl">
      <h1 className="text-2xl font-black">
        {old ? "ویرایش مقاله" : "مقالهٔ جدید"}
      </h1>
      {field("title", "عنوان", { required: true, maxLength: 300 })}
      {field("authors", "نویسندگان (با ویرگول جدا کنید)", { required: true })}
      {field("year", "سال انتشار", {
        required: true,
        type: "number",
        min: 1900,
        max: new Date().getFullYear(),
      })}
      {field("doi", "DOI")}
      {field("keywords", "کلیدواژه‌ها")}
      {field("link", "لینک")}
      <label className="block">
        دسته
        <select name="category_id" defaultValue={old?.category_id ?? ""}>
          <option value="">بدون دسته</option>
          {db.categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </label>
      <label className="block">
        فایل PDF
        <input name="file" type="file" accept=".pdf" />
      </label>
      {error && (
        <p role="alert" className="text-red-700">
          {error}
        </p>
      )}
      <button className="btn">ذخیرهٔ مقاله</button>{" "}
      <Link to="/articles" className="link">
        انصراف
      </Link>
    </form>
  )
}
