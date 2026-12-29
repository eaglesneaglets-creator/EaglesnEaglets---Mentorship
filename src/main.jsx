import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import { validateEnv } from './lib/env'
import { initSentry } from './lib/sentry'
import { installChunkReloadHandler } from './lib/chunkReload'

initSentry()

validateEnv()

installChunkReloadHandler()

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
