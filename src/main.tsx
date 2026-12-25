import '@fontsource/elsie/400.css'
import '@fontsource/elsie-swash-caps/400.css'
import '@fontsource-variable/afacad'
import './styles/base.css'
import './styles/parts.css'
import './styles/pages.css'
import { createRoot } from 'react-dom/client'
import { App } from './App'
import { startCatalog } from './data/catalog'
import { startMotion } from './lib/motion'

startMotion()
void startCatalog()
createRoot(document.getElementById('root')!).render(<App />)

if (import.meta.env.PROD && 'serviceWorker' in navigator) addEventListener('load', () => void navigator.serviceWorker.register('/sw.js'))
