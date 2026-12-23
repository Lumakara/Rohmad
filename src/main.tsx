import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { App } from './App'
import { SessionProvider } from './context/SessionContext'
import { initTheme } from './lib/theme'
import './styles/tokens.css'
import './styles/base.css'
import './styles/components.css'
import './styles/layout.css'
import './styles/public.css'
import './styles/portal.css'
import './styles/pages.css'
import './styles/admin.css'
import './styles/redesign.css'
import './styles/polish.css'
import './styles/hero-video.css'
import './styles/round4.css'
import './styles/round5.css'
import './styles/round6.css'
import './styles/round13.css'
import './styles/round17.css'
import './styles/spicy-card.css'
import './styles/round19.css'
import './styles/round20.css'
import './styles/round21.css'
import './styles/round22.css'
import './styles/round23.css'
import './styles/round24.css'
import './styles/round25.css'

initTheme()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <SessionProvider>
        <App />
      </SessionProvider>
    </BrowserRouter>
  </StrictMode>,
)
