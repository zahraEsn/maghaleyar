// منطق کسب‌وکار، مستقل از HTTP
import { db, find, where, insert, remove } from "./store.js"
import { fail } from "./errors.js"
const today = () => new Date().toISOString().slice(0, 10)
const NEXT = {
  QUEUED: ["READING"],
  READING: ["DONE", "QUEUED"],
  DONE: ["READING"],
}

function access(user, id) {
  const article =
    find("articles", (a) => a.id === id) || fail(404, "مقاله پیدا نشد.")
  const share = find(
    "shares",
    (s) => s.article_id === id && s.recipient_id === user.id,
  )
  const owner = article.owner_id === user.id
  if (!owner && !share) fail(403, "به این مقاله دسترسی ندارید.")
  return { article, owner, canComment: owner || share.permission === "COMMENT" }
}
function owned(user, id) {
  const a = access(user, id)
  return a.owner
    ? a.article
    : fail(403, "این کار فقط برای صاحب مقاله مجاز است.")
}
const entry = (user_id, article_id) =>
  insert("reading_entries", {
    user_id,
    article_id,
    status: "QUEUED",
    started_at: null,
    finished_at: null,
  })

export function saveArticle(user, b, id) {
  const old = id ? owned(user, id) : null
  const data = {
    title: b.title.trim(),
    authors: b.authors,
    year: b.year,
    doi: b.doi.trim().toLowerCase(),
    keywords: b.keywords,
    category_id: Number(b.category_id) || null,
    link: b.link,
    file_path: b.file_path,
  }
  if (data.category_id && !find("categories", (c) => c.id === data.category_id))
    fail(400, "دسته‌بندی وجود ندارد.")
  if (
    data.doi &&
    find(
      "articles",
      (a) =>
        a.owner_id === user.id &&
        a.id !== id &&
        a.doi.toLowerCase() === data.doi,
    )
  )
    fail(409, "مقاله‌ای با این DOI در کتابخانهٔ شما هست.")
  if (old) return Object.assign(old, data)
  const article = insert("articles", {
    ...data,
    owner_id: user.id,
    created_at: today(),
  })
  entry(user.id, article.id)
  return article
}
export function deleteArticle(user, id) {
  owned(user, id)
  const summaries = where("summaries", (s) => s.article_id === id).map(
    (s) => s.id,
  )
  remove("summary_attachments", (f) => summaries.includes(f.summary_id))
  for (const t of [
    "reading_entries",
    "shares",
    "summaries",
    "notes",
    "comments",
    "evaluations",
  ])
    remove(t, (r) => r.article_id === id)
  remove("articles", (a) => a.id === id)
}
export function share(user, id, { name, permission }) {
  owned(user, id)
  const target = find("users", (u) => u.username === name || u.email === name)
  if (!target || target.is_blocked || target.role === "ADMIN")
    fail(404, "کاربر فعالی با این مشخصات پیدا نشد.")
  if (target.id === user.id)
    fail(400, "نمی‌توانید با خودتان به اشتراک بگذارید.")
  if (
    find("shares", (s) => s.article_id === id && s.recipient_id === target.id)
  )
    fail(409, "قبلاً به اشتراک گذاشته شده است.")
  entry(target.id, id)
  return insert("shares", {
    article_id: id,
    recipient_id: target.id,
    permission,
    created_at: today(),
  })
}
function ownShare(user, shareId) {
  const s =
    find("shares", (x) => x.id === shareId) || fail(404, "اشتراک پیدا نشد.")
  owned(user, s.article_id)
  return s
}
export const setPermission = (user, shareId, { permission }) =>
  Object.assign(ownShare(user, shareId), { permission })
export function revoke(user, shareId) {
  const s = ownShare(user, shareId)
  const mine = (r) =>
    r.article_id === s.article_id &&
    (r.author_id ?? r.user_id) === s.recipient_id
  const summaries = where("summaries", mine).map((x) => x.id)
  remove("summary_attachments", (f) => summaries.includes(f.summary_id))
  for (const t of ["summaries", "notes", "reading_entries"]) remove(t, mine) // نظرها باقی می‌مانند
  remove("shares", (x) => x.id === shareId)
}
export function setStatus(user, id, { status }) {
  access(user, id)
  const e = find(
    "reading_entries",
    (r) => r.article_id === id && r.user_id === user.id,
  )
  if (!NEXT[e.status].includes(status)) fail(409, "این تغییر وضعیت مجاز نیست.")
  return Object.assign(e, {
    status,
    started_at: e.started_at ?? today(),
    finished_at: status === "DONE" ? today() : null,
  })
}
export function addComment(user, id, { text, section_ref = "" }) {
  if (!access(user, id).canComment) fail(403, "دسترسی شما فقط مشاهده است.")
  return insert("comments", {
    article_id: id,
    author_id: user.id,
    text,
    section_ref,
    created_at: today(),
    edited_at: null,
  })
}
function comment(user, commentId, ownerAllowed) {
  const c =
    find("comments", (x) => x.id === commentId) || fail(404, "نظر پیدا نشد.")
  const a = access(user, c.article_id)
  if (!(c.author_id === user.id && a.canComment) && !(ownerAllowed && a.owner))
    fail(403, "اجازهٔ این کار را ندارید.")
  return c
}
export const editComment = (user, id, { text }) =>
  Object.assign(comment(user, id, false), { text, edited_at: today() })
export function deleteComment(user, id) {
  comment(user, id, true)
  remove("evaluations", (e) => e.comment_id === id)
  remove("comments", (c) => c.id === id)
}
// فقط داده‌هایی که کاربر اجازهٔ دیدنشان را دارد
export function state(user) {
  const ids = new Set([
    ...where("articles", (a) => a.owner_id === user.id).map((a) => a.id),
    ...where("shares", (s) => s.recipient_id === user.id).map(
      (s) => s.article_id,
    ),
  ])
  const owns = (id) => find("articles", (a) => a.id === id).owner_id === user.id
  return {
    articles: where("articles", (a) => ids.has(a.id)),
    shares: where(
      "shares",
      (s) =>
        s.recipient_id === user.id ||
        (ids.has(s.article_id) && owns(s.article_id)),
    ),
    reading_entries: where(
      "reading_entries",
      (r) =>
        ids.has(r.article_id) && (r.user_id === user.id || owns(r.article_id)),
    ),
    comments: where("comments", (c) => ids.has(c.article_id)),
  }
}
