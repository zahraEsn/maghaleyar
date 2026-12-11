import { useState } from "react"
import { useParams, useNavigate, Link } from "react-router-dom"
import { useStore, today, STATUS } from "../store"

// انتقال‌های مجاز وضعیت مطالعه (BR-14)
const NEXT = {
  QUEUED: ["READING"],
  READING: ["DONE", "QUEUED"],
  DONE: ["READING"],
}
const TABS = ["خلاصه", "یادداشت‌ها", "نظرها", "اشتراک"]

export default function ArticleDetail() {
  const { db, user, add, edit, remove } = useStore()
  const articleId = Number(useParams().id)
  const navigate = useNavigate()
  const [tab, setTab] = useState(TABS[0])
  const [message, setMessage] = useState("")

  const article = db.articles.find((a) => a.id === articleId)
  const isOwner = article?.owner_id === user.id
  const share = db.shares.find(
    (s) => s.article_id === articleId && s.recipient_id === user.id,
  )
  if (!article || (!isOwner && !share))
    return <p>به این مقاله دسترسی ندارید.</p>

  const here = (table) => db[table].filter((r) => r.article_id === articleId)
  const nameOf = (id) => db.users.find((u) => u.id === id)?.username
  const entry = here("reading_entries").find((r) => r.user_id === user.id)
  const mySummary = here("summaries").find((s) => s.author_id === user.id)
  const ownerSummary = here("summaries").find(
    (s) => s.author_id === article.owner_id,
  )
  const myFiles = db.summary_attachments.filter(
    (f) => f.summary_id === mySummary?.id,
  )
  const canComment = isOwner || share.permission === "COMMENT"

  function changeStatus(status) {
    edit("reading_entries", entry.id, {
      status,
      started_at: entry.started_at ?? (status === "READING" ? today() : null),
      finished_at: status === "DONE" ? today() : null,
    })
    setMessage("وضعیت مطالعه به‌روز شد.")
  }

  function deleteArticle() {
    if (!confirm("مقاله و همهٔ داده‌های وابسته حذف شوند؟")) return
    const summaryIds = here("summaries").map((s) => s.id)
    remove("summary_attachments", (f) => summaryIds.includes(f.summary_id))
    ;[
      "reading_entries",
      "shares",
      "summaries",
      "notes",
      "comments",
      "evaluations",
    ].forEach((t) => remove(t, (r) => r.article_id === articleId))
    remove("articles", (a) => a.id === articleId)
    navigate("/articles")
  }

  // همهٔ فرم‌های متنی صفحه از این تابع استفاده می‌کنند
  const onSubmit = (action) => (e) => {
    e.preventDefault()
    const error = action(Object.fromEntries(new FormData(e.target)))
    setMessage(error || "ذخیره شد.")
    if (!error) e.target.reset()
  }

  const saveSummary = onSubmit(({ content }) => {
    if (mySummary)
      edit("summaries", mySummary.id, { content, updated_at: today() })
    else
      add("summaries", {
        article_id: articleId,
        author_id: user.id,
        content,
        updated_at: today(),
      })
  })

  function attach(e) {
    const file = e.target.files[0]
    e.target.value = ""
    if (!file) return
    if (
      myFiles.length >= 3 ||
      !/\.(pdf|docx|png|jpg)$/i.test(file.name) ||
      file.size > 5 * 1024 * 1024
    )
      return setMessage(
        "حداکثر ۳ فایل pdf، docx، png یا jpg و هرکدام تا ۵ مگابایت.",
      )
    add("summary_attachments", {
      summary_id: mySummary.id,
      file_name: file.name,
      file_path: file.name,
      size: file.size,
      mime_type: file.type,
    })
  }

  const addShare = onSubmit(({ name, permission }) => {
    const target = db.users.find((u) => u.username === name || u.email === name)
    if (!target || target.is_blocked || target.role === "ADMIN")
      return "کاربر فعالی با این مشخصات پیدا نشد."
    if (target.id === user.id) return "نمی‌توانید با خودتان به اشتراک بگذارید."
    if (here("shares").some((s) => s.recipient_id === target.id))
      return "قبلاً به اشتراک گذاشته شده است."
    add("shares", {
      article_id: articleId,
      recipient_id: target.id,
      permission,
      created_at: today(),
    })
    add("reading_entries", {
      user_id: target.id,
      article_id: articleId,
      status: "QUEUED",
      started_at: null,
      finished_at: null,
    })
  })

  function revoke(s) {
    if (!confirm("اشتراک لغو و داده‌های شخصی گیرنده حذف شود؟")) return
    const summaryIds = here("summaries")
      .filter((x) => x.author_id === s.recipient_id)
      .map((x) => x.id)
    remove("summary_attachments", (f) => summaryIds.includes(f.summary_id))
    remove("summaries", (x) => summaryIds.includes(x.id))
    remove(
      "notes",
      (n) => n.article_id === articleId && n.author_id === s.recipient_id,
    )
    remove(
      "reading_entries",
      (r) => r.article_id === articleId && r.user_id === s.recipient_id,
    )
    remove("shares", (x) => x.id === s.id)
  }

  return (
    <article className="space-y-4">
      <div className="sheet">
        <h1 className="text-2xl font-black" dir="auto">
          {article.title}
        </h1>
        <p>
          {article.authors.join("، ")}، {article.year}
        </p>
        {article.doi && <p dir="ltr">{article.doi}</p>}
        <p>{article.keywords.join("، ")}</p>
        {article.link && (
          <a
            className="link"
            href={article.link}
            target="_blank"
            rel="noreferrer"
          >
            مشاهدهٔ مقاله
          </a>
        )}
        {article.file_path && <p>فایل: {article.file_path}</p>}
        <p>
          وضعیت: <b>{STATUS[entry.status]}</b>{" "}
          {NEXT[entry.status].map((s) => (
            <button
              key={s}
              className="btn ms-2"
              onClick={() => changeStatus(s)}
            >
              {STATUS[s]}
            </button>
          ))}
        </p>
        {isOwner && (
          <p className="flex gap-4">
            <Link className="link" to="edit" relative="path">
              ویرایش
            </Link>
            <button className="link" onClick={deleteArticle}>
              حذف
            </button>
          </p>
        )}
      </div>
      <nav className="flex gap-2 flex-wrap">
        {TABS.filter((t) => isOwner || t !== "اشتراک").map((t) => (
          <button
            key={t}
            className={`px-4 py-2 cursor-pointer ${tab === t ? "bg-mustard font-bold" : "bg-white"}`}
            onClick={() => {
              setTab(t)
              setMessage("")
            }}
          >
            {t}
          </button>
        ))}
      </nav>
      {message && (
        <p role="status" className="text-plum font-bold">
          {message}
        </p>
      )}

      {tab === "خلاصه" && (
        <div className="sheet">
          {!isOwner && ownerSummary && (
            <blockquote className="bg-paper p-3">
              خلاصهٔ صاحب مقاله: {ownerSummary.content}
            </blockquote>
          )}
          <form
            onSubmit={(e) => {
              saveSummary(e)
            }}
            className="space-y-2"
          >
            <textarea
              key={mySummary?.content}
              name="content"
              rows="5"
              defaultValue={mySummary?.content}
              placeholder="خلاصهٔ شما"
              required
            />
            <button className="btn">ذخیرهٔ خلاصه</button>
          </form>
          {mySummary && (
            <>
              <button
                className="link"
                onClick={() => {
                  remove(
                    "summary_attachments",
                    (f) => f.summary_id === mySummary.id,
                  )
                  remove("summaries", (s) => s.id === mySummary.id)
                }}
              >
                حذف خلاصه
              </button>
              <label className="block">
                پیوست
                <input type="file" onChange={attach} />
              </label>
            </>
          )}
          {myFiles.map((f) => (
            <p key={f.id}>
              {f.file_name}{" "}
              <button
                className="link"
                onClick={() =>
                  remove("summary_attachments", (x) => x.id === f.id)
                }
              >
                حذف
              </button>
            </p>
          ))}
          {!isOwner &&
            db.summary_attachments
              .filter((f) => f.summary_id === ownerSummary?.id)
              .map((f) => <p key={f.id}>پیوست صاحب: {f.file_name}</p>)}
        </div>
      )}

      {tab === "یادداشت‌ها" && (
        <div className="sheet">
          {here("notes")
            .filter((n) => n.author_id === user.id)
            .map((n) => (
              <p key={n.id}>
                {n.content}{" "}
                <button
                  className="link"
                  onClick={() => {
                    const t = prompt("ویرایش یادداشت", n.content)
                    if (t?.trim())
                      edit("notes", n.id, { content: t, updated_at: today() })
                  }}
                >
                  ویرایش
                </button>{" "}
                <button
                  className="link"
                  onClick={() => remove("notes", (x) => x.id === n.id)}
                >
                  حذف
                </button>
              </p>
            ))}
          <form
            onSubmit={onSubmit(({ content }) => {
              add("notes", {
                article_id: articleId,
                author_id: user.id,
                content,
                created_at: today(),
                updated_at: today(),
              })
            })}
            className="space-y-2"
          >
            <textarea
              name="content"
              placeholder="یادداشت خصوصی (فقط شما می‌بینید)"
              required
            />
            <button className="btn">افزودن یادداشت</button>
          </form>
        </div>
      )}

      {tab === "نظرها" && (
        <div className="sheet">
          {here("comments").map((c) => (
            <div key={c.id} className="border-b border-ink/10 pb-2">
              <b>{nameOf(c.author_id)}</b>{" "}
              {c.section_ref && <small>({c.section_ref})</small>}{" "}
              {c.edited_at && <small>ویرایش‌شده</small>}
              <p>{c.text}</p>
              {c.author_id === user.id && canComment && (
                <button
                  className="link me-3"
                  onClick={() => {
                    const t = prompt("ویرایش نظر", c.text)
                    if (t?.trim())
                      edit("comments", c.id, {
                        text: t.slice(0, 2000),
                        edited_at: today(),
                      })
                  }}
                >
                  ویرایش
                </button>
              )}
              {(isOwner || (c.author_id === user.id && canComment)) && (
                <button
                  className="link"
                  onClick={() => remove("comments", (x) => x.id === c.id)}
                >
                  حذف
                </button>
              )}
            </div>
          ))}
          {canComment ? (
            <form
              onSubmit={onSubmit(({ text, section_ref }) => {
                add("comments", {
                  article_id: articleId,
                  author_id: user.id,
                  text,
                  section_ref,
                  created_at: today(),
                  edited_at: null,
                })
              })}
              className="space-y-2"
            >
              <input name="section_ref" placeholder="صفحه یا بخش (اختیاری)" />
              <textarea
                name="text"
                maxLength="2000"
                placeholder="نظر شما"
                required
              />
              <button className="btn">ثبت نظر</button>
            </form>
          ) : (
            <p>دسترسی شما «فقط مشاهده» است.</p>
          )}
        </div>
      )}

      {tab === "اشتراک" && isOwner && (
        <div className="sheet">
          {here("shares").map((s) => {
            const r = here("reading_entries").find(
              (x) => x.user_id === s.recipient_id,
            )
            return (
              <div key={s.id} className="flex flex-wrap gap-3 items-center">
                <b>{nameOf(s.recipient_id)}</b>
                <span>
                  {STATUS[r?.status]}، شروع: {r?.started_at ?? "ندارد"}، پایان:{" "}
                  {r?.finished_at ?? "ندارد"}
                </span>
                <select
                  className="max-w-40"
                  value={s.permission}
                  onChange={(e) =>
                    edit("shares", s.id, { permission: e.target.value })
                  }
                >
                  <option value="VIEW">فقط مشاهده</option>
                  <option value="COMMENT">مشاهده و نظر</option>
                </select>
                <button className="link" onClick={() => revoke(s)}>
                  لغو اشتراک
                </button>
              </div>
            )
          })}
          <form onSubmit={addShare} className="grid sm:grid-cols-3 gap-2">
            <input name="name" placeholder="نام کاربری یا ایمیل" required />
            <select name="permission">
              <option value="COMMENT">مشاهده و نظر</option>
              <option value="VIEW">فقط مشاهده</option>
            </select>
            <button className="btn">اشتراک‌گذاری</button>
          </form>
        </div>
      )}
    </article>
  )
}
