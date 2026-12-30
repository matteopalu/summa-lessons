// © 2026 Matteo Palù. AGPL-3.0-or-later, with the additional term in NOTICE.
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
// The font is bundled with the app and served by our own server: no third-party requests.
import '@fontsource/atkinson-hyperlegible-next/400.css'
import '@fontsource/atkinson-hyperlegible-next/700.css'
import './styles/base.css'
import './styles/controls.css'
import './styles/activities.css'
import './styles/screens.css'
import './styles/editor.css'
import App from './App.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
