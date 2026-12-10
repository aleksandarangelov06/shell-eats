import process from 'node:process'
import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

const base = process.env.VITE_BASE_PATH ?? '/'

// nutrition.umd.edu sends no CORS headers, so the page asks its own origin for
// /umd/... and something forwards it: this proxy in dev and preview, the
// WebView's request interceptor in the APK (android/.../MainActivity.kt).
const umdProxy = {
  '/umd': {
    target: 'https://nutrition.umd.edu',
    changeOrigin: true,
    rewrite: (path) => path.replace(/^\/umd/, ''),
  },
}

const env = loadEnv(process.env.NODE_ENV === 'production' ? 'production' : 'development', process.cwd(), 'VITE_')
const supabase = env.VITE_SUPABASE_URL ? new URL(env.VITE_SUPABASE_URL).origin : ''

const CSP = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data:",
  `connect-src 'self' https://docs.google.com${supabase ? ` ${supabase}` : ''}`,
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'none'",
].join('; ')

// Build only: the dev server's hot reload injects inline scripts.
const cspPlugin = {
  name: 'inject-csp',
  apply: 'build',
  transformIndexHtml(html) {
    return {
      html,
      tags: [{
        tag: 'meta',
        attrs: { 'http-equiv': 'Content-Security-Policy', content: CSP },
        injectTo: 'head-prepend',
      }],
    }
  },
}

export default defineConfig({
  base,
  plugins: [cspPlugin, react()],
  server: { proxy: umdProxy },
  preview: { proxy: umdProxy },
  test: { environment: 'happy-dom' },
})
