import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

const API_TARGET = 'http://localhost:3000'

// Proxy API calls to backend, but serve index.html for page navigations
// (browser sends Accept: text/html on refresh — don't proxy those to backend)
function apiProxy(target: string) {
  return {
    target,
    bypass(req: { headers: Record<string, string | undefined> }) {
      if (req.headers.accept?.includes('text/html')) {
        return '/index.html'
      }
    },
  }
}

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/auth': apiProxy(API_TARGET),
      '/users': apiProxy(API_TARGET),
      '/measurements': apiProxy(API_TARGET),
      '/admin': apiProxy(API_TARGET),
      '/settings': apiProxy(API_TARGET),
    },
  },
})
