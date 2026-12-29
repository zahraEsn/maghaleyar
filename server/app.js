// مسیرها، کنترلرها و میان‌افزارها
import express from "express"
import * as s from "./services.js"
import * as v from "./validators.js"
import { find } from "./store.js"
import { AppError, fail } from "./errors.js"

export const app = express()
app.use(express.json({ limit: "100kb" }))
app.use((req, res, next) => {
  res.on("finish", () =>
    console.log(req.method, req.originalUrl, res.statusCode),
  )
  next()
})
// شبیه‌سازی کاربر جاری تا فاز ۴
app.use("/api", (req, res, next) => {
  req.user = find(
    "users",
    (u) => u.id === Number(req.get("X-User-Id")) && !u.is_blocked,
  )
  if (!req.user) fail(401, "کاربر نامعتبر است.")
  if (req.user.role !== "RESEARCHER") fail(403, "این بخش برای پژوهشگر است.")
  req.body ??= {}
  next()
})
const route = (method, url, validate, action, code = 200) =>
  app[method]("/api" + url, (req, res) => {
    validate?.(req.body)
    res
      .status(code)
      .json({
        success: true,
        data: action(req.user, Number(req.params.id), req.body) ?? null,
        errors: [],
      })
  })
route("get", "/state", null, (u) => s.state(u))
route("post", "/articles", v.article, (u, _, b) => s.saveArticle(u, b), 201)
route("put", "/articles/:id", v.article, (u, id, b) => s.saveArticle(u, b, id))
route("delete", "/articles/:id", null, s.deleteArticle)
route("post", "/articles/:id/shares", v.share, s.share, 201)
route("patch", "/shares/:id", v.level, s.setPermission)
route("delete", "/shares/:id", null, s.revoke)
route("patch", "/articles/:id/status", v.status, s.setStatus)
route("post", "/articles/:id/comments", v.comment, s.addComment, 201)
route("patch", "/comments/:id", v.comment, s.editComment)
route("delete", "/comments/:id", null, s.deleteComment)

app.use((req, res) =>
  res
    .status(404)
    .json({ success: false, data: null, errors: ["مسیر پیدا نشد."] }),
)
app.use((err, req, res, next) => {
  const code = err instanceof AppError ? err.code : err.status || 500
  if (code === 500) console.error(err)
  res
    .status(code)
    .json({
      success: false,
      data: null,
      errors: err.errors || ["خطا در پردازش درخواست."],
    })
})
