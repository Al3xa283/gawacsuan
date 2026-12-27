import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'

const root = createRoot(document.getElementById('root')!)

// Without the two keys Supabase crashes to a blank page, so say what is missing instead
if (!import.meta.env.VITE_SUPABASE_URL || !import.meta.env.VITE_SUPABASE_ANON_KEY) {
  root.render(<p style={{ padding: 32 }}>Setup needed: add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY, then build again.</p>)
} else {
  import('./App.tsx').then(({ default: App }) => root.render(<StrictMode><App /></StrictMode>))
}
