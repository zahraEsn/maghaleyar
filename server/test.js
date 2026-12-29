import { app } from "./app.js"
const server = app.listen(0)
const T = [
  // شناسه، شرح، کاربر، متد، مسیر، بدنه، کد مورد انتظار
  [
    "TC-01",
    "SC-01 اشتراک موفق (BR-06)",
    1,
    "POST",
    "/articles/1/shares",
    { name: "ostad", permission: "VIEW" },
    201,
  ],
  [
    "TC-02",
    "SC-01 اشتراک تکراری (BR-08)",
    1,
    "POST",
    "/articles/1/shares",
    { name: "ostad", permission: "VIEW" },
    409,
  ],
  [
    "TC-03",
    "SC-01 اشتراک با خود (BR-08)",
    1,
    "POST",
    "/articles/1/shares",
    { name: "zahra", permission: "VIEW" },
    400,
  ],
  [
    "TC-04",
    "SC-01 غیرمالک (BR-06)",
    2,
    "POST",
    "/articles/1/shares",
    { name: "zahra", permission: "VIEW" },
    403,
  ],
  [
    "TC-05",
    "SC-03 نظر با دسترسی مشاهده (BR-18)",
    2,
    "POST",
    "/articles/1/comments",
    { text: "نظر" },
    403,
  ],
  [
    "TC-06",
    "SC-03 نظر خالی",
    1,
    "POST",
    "/articles/2/comments",
    { text: " " },
    400,
  ],
  [
    "TC-07",
    "SC-03 نظر موفق (BR-18)",
    1,
    "POST",
    "/articles/2/comments",
    { text: "مفید بود" },
    201,
  ],
  [
    "TC-08",
    "SC-02 انتقال مجاز (BR-14)",
    1,
    "PATCH",
    "/articles/1/status",
    { status: "DONE" },
    200,
  ],
  [
    "TC-09",
    "SC-02 انتقال غیرمجاز (BR-14)",
    1,
    "PATCH",
    "/articles/1/status",
    { status: "QUEUED" },
    409,
  ],
  [
    "TC-10",
    "SC-04 ثبت DOI تکراری (BR-03)",
    1,
    "POST",
    "/articles",
    {
      title: "x",
      authors: ["a"],
      year: 2020,
      doi: "10.48550/arxiv.1706.03762",
      keywords: [],
      link: "",
      file_path: "",
    },
    409,
  ],
  [
    "TC-11",
    "SC-05 حذف توسط غیرمالک (BR-22)",
    2,
    "DELETE",
    "/articles/1",
    null,
    403,
  ],
]
let failed = 0
for (const [id, name, user, method, url, body, expected] of T) {
  const r = await fetch(`http://localhost:${server.address().port}/api${url}`, {
    method,
    headers: { "X-User-Id": user, "Content-Type": "application/json" },
    body: body && JSON.stringify(body),
  })
  if (r.status !== expected) failed++
  console.log(
    id,
    name,
    expected,
    r.status,
    r.status === expected ? "موفق" : "ناموفق",
  )
}
server.close()
process.exitCode = failed ? 1 : 0
