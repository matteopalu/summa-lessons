// © 2026 Matteo Palù. AGPL-3.0-or-later, with the additional term in NOTICE.
import { AUTHOR, NAME, SOURCE } from '../shared/about.js'

/** The legal notices. Modified versions keep the author's name here: see NOTICE. */
export default function About() {
  return (
    <main className="message">
      <h1>{NAME}</h1>
      <p>
        Created by {AUTHOR}. © 2026 {AUTHOR}.
      </p>
      <p>
        This is free software: you can use it, change it and share it under the <a href="/licence">GNU Affero General Public License</a>, version 3 or later, with one <a href="/notice">additional term on attribution</a>. It comes with no warranty.
      </p>
      {SOURCE ? (
        <p>
          <a href={SOURCE}>Source code</a>
        </p>
      ) : null}
    </main>
  )
}

export const AboutLink = () => (
  <footer className="about-link">
    <a href="/about">
      {NAME}, created by {AUTHOR}
    </a>
  </footer>
)
