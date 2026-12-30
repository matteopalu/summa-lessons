// © 2026 Matteo Palù. AGPL-3.0-or-later, with the additional term in NOTICE.
export default function Message({ title, children }) {
  return (
    <main className="message">
      <h1>{title}</h1>
      {children ? <p>{children}</p> : null}
    </main>
  )
}
