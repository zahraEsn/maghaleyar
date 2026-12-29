// اعتبارسنجی ورودی، مستقل از فرانت
import { AppError } from "./errors.js"
const check = (errors) => {
  const list = errors.filter(Boolean)
  if (list.length) throw new AppError(400, list)
}
const text = (v, max) =>
  typeof v === "string" && v.trim() !== "" && v.length <= max
const list = (v) =>
  Array.isArray(v) && v.every((x) => typeof x === "string" && x.trim())

export const article = (b) =>
  check([
    !text(b.title, 300) && "عنوان لازم است (حداکثر ۳۰۰ نویسه).",
    !(list(b.authors) && b.authors.length) && "حداقل یک نویسنده لازم است.",
    !(
      Number.isInteger(b.year) &&
      b.year >= 1900 &&
      b.year <= new Date().getFullYear()
    ) && "سال انتشار نامعتبر است.",
    !list(b.keywords) && "کلیدواژه‌ها نامعتبرند.",
    !(typeof b.doi === "string" && (!b.doi || b.doi.startsWith("10."))) &&
      "DOI باید با «10.» شروع شود.",
    !(typeof b.link === "string" && (!b.link || /^https?:\/\//.test(b.link))) &&
      "لینک باید با http یا https شروع شود.",
    !(
      typeof b.file_path === "string" &&
      (!b.file_path || /\.pdf$/i.test(b.file_path))
    ) && "فایل باید PDF باشد.",
  ])
const permission = (p) =>
  !["VIEW", "COMMENT"].includes(p) && "سطح دسترسی نامعتبر است."
export const share = (b) =>
  check([
    !text(b.name, 100) && "نام کاربری یا ایمیل لازم است.",
    permission(b.permission),
  ])
export const level = (b) => check([permission(b.permission)])
export const status = (b) =>
  check([
    !["QUEUED", "READING", "DONE"].includes(b.status) && "وضعیت نامعتبر است.",
  ])
export const comment = (b) =>
  check([
    !text(b.text, 2000) && "متن نظر لازم است (حداکثر ۲۰۰۰ نویسه).",
    b.section_ref !== undefined &&
      (typeof b.section_ref !== "string" || b.section_ref.length > 100) &&
      "نشانگر بخش نامعتبر است.",
  ])
