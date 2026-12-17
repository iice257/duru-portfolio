import '@fontsource-variable/inter/wght.css'
import '@fontsource/ibm-plex-mono/400.css'
import '@fontsource/ibm-plex-mono/500.css'
import './styles.css'
import { createRoot } from 'react-dom/client'
import { App } from './App'

history.scrollRestoration = 'manual'
createRoot(document.getElementById('root')!).render(<App />)
