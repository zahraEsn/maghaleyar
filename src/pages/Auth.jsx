import { useState } from "react"
import { Link } from "react-router-dom"
import { useStore, today } from "../store"

export default function Auth({ register }) {
  const { db, add, setUserId } = useStore()
  const [error, setError] = useState("")

  function submit(e) {
    e.preventDefault()
    const { name, email, password } = Object.fromEntries(new FormData(e.target))
    if (register) {
      if (db.users.some((u) => u.username === name || u.email === email))
        return setError("این نام کاربری یا ایمیل قبلاً ثبت شده است.")
      if (!/^(?=.*\p{L})(?=.*\d).{8,}$/u.test(password))
        return setError("رمز باید حداقل ۸ نویسه و شامل حرف و عدد باشد.")
      setUserId(
        add("users", {
          username: name,
          email,
          password,
          role: "RESEARCHER",
          is_blocked: false,
          created_at: today(),
        }),
      )
    } else {
      const user = db.users.find(
        (u) =>
          (u.username === name || u.email === name) && u.password === password,
      )
      if (!user) return setError("نام کاربری یا رمز اشتباه است.")
      if (user.is_blocked) return setError("حساب شما مسدود شده است.")
      setUserId(user.id)
    }
  }

  return (
    <form onSubmit={submit} className="sheet max-w-sm mx-auto mt-16">
      <h1 className="text-3xl font-black">
        {register ? "ساخت حساب" : "ورود به مقاله‌یار"}
      </h1>
      <input
        name="name"
        placeholder={register ? "نام کاربری" : "نام کاربری یا ایمیل"}
        required
      />
      {register && (
        <input name="email" type="email" placeholder="ایمیل" required />
      )}
      <input name="password" type="password" placeholder="رمز عبور" required />
      {error && (
        <p role="alert" className="text-red-700">
          {error}
        </p>
      )}
      <button className="btn w-full">{register ? "ثبت‌نام" : "ورود"}</button>
      <Link
        className="link"
        to={register ? "/login" : "/register"}
        onClick={() => setError("")}
      >
        {register ? "حساب دارم" : "حساب ندارم"}
      </Link>
    </form>
  )
}
