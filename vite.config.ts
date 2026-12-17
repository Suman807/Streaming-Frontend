import { existsSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

function readDevTls() {
  const cert = fileURLToPath(new URL('./.certs/localhost.pem', import.meta.url))
  const key = fileURLToPath(new URL('./.certs/localhost-key.pem', import.meta.url))

  if (!existsSync(cert) || !existsSync(key)) {
    throw new Error('DEV_HTTPS is enabled but the localhost certificate or key is missing. See “Local HTTPS” in README.md.')
  }

  return { cert: readFileSync(cert), key: readFileSync(key) }
}

export default defineConfig(({ command, isPreview, mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const backend = env.BACKEND_URL || 'http://localhost:8080'
  const https = command === 'serve' && !isPreview && env.DEV_HTTPS === 'true' ? readDevTls() : undefined

  return {
    plugins: [react(), tailwindcss()],
    server: {
      host: 'localhost',
      https,
      port: 5174,
      strictPort: true,
      proxy: {
        // All API calls go to /backend/... and are forwarded to Spring Boot
        // without the prefix. This avoids CORS issues (e.g. /login has no
        // @CrossOrigin) and doesn't clash with the backend's Thymeleaf GET /login.
        '/backend': {
          target: backend,
          changeOrigin: true,
          rewrite: (path) => path.replace(/^\/backend/, ''),
        },
      },
    },
  }
})
