import { installLeaderboard } from './leaderboard.js'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react-swc'
import tailwindcss from '@tailwindcss/vite'

// https://vite.dev/config/
export default defineConfig({
  server: { fs: { deny: ['.env', '.env.*', '*.{crt,pem}', '**/.git/**', '**/.local/**'] } },
  plugins: [
    { name: 'local-scores', configureServer: installLeaderboard, configurePreviewServer: installLeaderboard },
    react(),
    tailwindcss()
  ],
})
