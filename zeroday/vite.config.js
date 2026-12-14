import { installLeaderboard } from './leaderboard.js'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react-swc'
import tailwindcss from '@tailwindcss/vite'

function configureStorage(server) {
  server.middlewares.use('/storage.json', (_, res) => {
    res.setHeader('Content-Type', 'application/json')
    res.setHeader('Cache-Control', 'no-store')
    res.end('{"mode":"server"}')
  })
  installLeaderboard(server)
}

export default defineConfig({
  server: { fs: { deny: ['.env', '.env.*', '*.{crt,pem}', '**/.git/**', '**/.local/**'] } },
  plugins: [
    { name: 'local-scores', configureServer: configureStorage, configurePreviewServer: configureStorage },
    react(),
    tailwindcss()
  ],
})
