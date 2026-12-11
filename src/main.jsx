import { createRoot } from "react-dom/client"
import {
  BrowserRouter,
  Routes,
  Route,
  NavLink,
  Navigate,
  Link,
} from "react-router-dom"
import { StoreProvider, useStore } from "./store"
import Auth from "./pages/Auth"
import Library from "./pages/Library"
import ArticleForm from "./pages/ArticleForm"
import ArticleDetail from "./pages/ArticleDetail"
import { Users, Categories, Reports } from "./pages/Admin"
import "./index.css"

const MENUS = {
  RESEARCHER: [
    ["/articles", "کتابخانه"],
    ["/reading-list", "فهرست مطالعه"],
    ["/shared", "اشتراک‌شده با من"],
  ],
  ADMIN: [
    ["/admin/users", "کاربران"],
    ["/admin/categories", "دسته‌بندی‌ها"],
    ["/admin/reports", "گزارش‌ها"],
  ],
}

function App() {
  const { user, setUserId } = useStore()
  if (!user)
    return (
      <Routes>
        <Route path="/login" element={<Auth />} />
        <Route path="/register" element={<Auth register />} />
        <Route path="*" element={<Navigate to="/login" />} />
      </Routes>
    )
  const isAdmin = user.role === "ADMIN"
  const home = MENUS[user.role][0][0]
  return (
    <div className="min-h-screen flex flex-col md:flex-row">
      <header className="bg-ink text-white md:w-60 p-4 flex md:flex-col flex-wrap gap-3">
        <b className="text-2xl font-black md:mb-6">مقاله‌یار</b>
        <nav className="flex md:flex-col flex-wrap gap-1 max-md:w-full max-md:order-last">
          {MENUS[user.role].map(([to, label]) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                `px-3 py-2 rounded-s-full ${isActive ? "bg-paper text-ink font-bold" : "hover:bg-white/10"}`
              }
            >
              {label}
            </NavLink>
          ))}
        </nav>
        <button
          className="ms-auto md:ms-0 md:mt-auto text-mustard cursor-pointer"
          onClick={() => setUserId(0)}
        >
          خروج ({user.username})
        </button>
      </header>
      <div className="flex-1 flex flex-col">
        <main className="flex-1 p-4 md:p-8 max-w-5xl w-full">
          <Routes>
            <Route path="/" element={<Navigate to={home} />} />
            <Route path="/login" element={<Navigate to={home} />} />
            <Route path="/register" element={<Navigate to={home} />} />
            {isAdmin ? (
              <>
                <Route path="/admin/users" element={<Users />} />
                <Route path="/admin/categories" element={<Categories />} />
                <Route path="/admin/reports" element={<Reports />} />
              </>
            ) : (
              <>
                <Route
                  path="/articles"
                  element={<Library key="all" mode="all" />}
                />
                <Route
                  path="/reading-list"
                  element={<Library key="reading" mode="reading" />}
                />
                <Route
                  path="/shared"
                  element={<Library key="shared" mode="shared" />}
                />
                <Route path="/articles/new" element={<ArticleForm />} />
                <Route path="/articles/:id/edit" element={<ArticleForm />} />
                <Route path="/articles/:id" element={<ArticleDetail />} />
              </>
            )}
            <Route
              path="*"
              element={
                <p>
                  صفحه پیدا نشد یا دسترسی ندارید.{" "}
                  <Link className="link" to={home}>
                    بازگشت
                  </Link>
                </p>
              }
            />
          </Routes>
        </main>
        <footer className="p-4 text-sm opacity-60">
          مقاله‌یار، پروژهٔ درس طراحی وب
        </footer>
      </div>
    </div>
  )
}

createRoot(document.getElementById("root")).render(
  <BrowserRouter>
    <StoreProvider>
      <App />
    </StoreProvider>
  </BrowserRouter>,
)
