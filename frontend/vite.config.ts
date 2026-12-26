import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import type { Plugin } from 'vite'

/**
 * Proxy dev `/api/neoxr` → api.neoxr.eu.
 *
 * API key Neoxr hanya dibaca di server dev dari env (NEOXR_API_KEY), tidak
 * pernah dikirim ke browser. Endpoint asli Neoxr berbentuk
 * `GET /api/gemini-chat?q=...&apikey=...` (fallback: `/api/gpt-pro`).
 * Di build produksi tidak ada proxy ini; UI memakai Edge Function chat-proxy
 * atau jawaban panduan internal.
 */
const NEOXR_ROUTES = [
  { id: 'gemini_chat', path: '/api/gemini-chat' },
  { id: 'chatgpt_3', path: '/api/gpt-pro' },
] as const

function neoxrProxy(apiKey: string): Plugin {
  return {
    name: 'neoxr-dev-proxy',
    configureServer(server) {
      server.middlewares.use('/api/neoxr', (req, res) => {
        const reply = (status: number, body: unknown) => {
          res.statusCode = status
          res.setHeader('Content-Type', 'application/json')
          res.end(JSON.stringify(body))
        }
        if (req.method !== 'POST') return reply(405, { error: 'Metode tidak didukung' })
        if (!apiKey) return reply(503, { error: 'NEOXR_API_KEY belum diatur di .env' })

        let raw = ''
        req.on('data', (chunk) => {
          raw += chunk
          if (raw.length > 64_000) req.destroy()
        })
        req.on('end', async () => {
          let messages: { role: string; content: string }[] = []
          let guardrail = ''
          try {
            const body = JSON.parse(raw || '{}') as { messages?: unknown; guardrail?: unknown }
            if (Array.isArray(body.messages)) {
              messages = body.messages
                .filter(
                  (m): m is { role: string; content: string } =>
                    !!m && typeof m === 'object' && typeof m.content === 'string',
                )
                .slice(-8)
            }
            if (typeof body.guardrail === 'string') guardrail = body.guardrail.slice(0, 2000)
          } catch {
            return reply(400, { error: 'Body bukan JSON' })
          }
          if (!messages.length) return reply(400, { error: 'Tidak ada pesan' })

          const prompt = [
            guardrail,
            ...messages.map((m) => `${m.role === 'user' ? 'Pengguna' : 'Asisten'}: ${m.content}`),
            'Asisten:',
          ]
            .filter(Boolean)
            .join('\n')

          for (const route of NEOXR_ROUTES) {
            const url = `https://api.neoxr.eu${route.path}?q=${encodeURIComponent(prompt)}&apikey=${encodeURIComponent(apiKey)}`
            const started = Date.now()
            try {
              const upstream = await fetch(url, {
                signal: AbortSignal.timeout(30_000),
                headers: { accept: 'application/json' },
              })
              const text = await upstream.text()
              let data: { status?: boolean; msg?: string; data?: { message?: string } } = {}
              try {
                data = JSON.parse(text)
              } catch {
                /* HTML/teks lain → anggap gagal */
              }
              const answer = data.data?.message?.trim()
              if (upstream.ok && data.status !== false && answer) {
                return reply(200, {
                  reply: answer,
                  provider: route.id,
                  fallback: route.id !== NEOXR_ROUTES[0].id,
                  latencyMs: Date.now() - started,
                })
              }
            } catch {
              /* coba provider berikutnya */
            }
          }
          return reply(502, { error: 'Semua provider AI gagal. Coba lagi.' })
        })
      })
    },
  }
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  return {
    plugins: [react(), neoxrProxy(env.NEOXR_API_KEY ?? '')],
    server: {
      host: '127.0.0.1',
      port: 1234,
      strictPort: true,
      proxy: {
        '/api': { target: 'http://127.0.0.1:8000', changeOrigin: true },
        '/sanctum/csrf-cookie': { target: 'http://127.0.0.1:8000', changeOrigin: true },
      },
      // Tunnel publik (cloudflared/ngrok) butuh host diizinkan.
      allowedHosts: ['.trycloudflare.com', '.ngrok-free.app', '.ngrok.app', '.lhr.life'],
      // Panaskan rute utama saat server siap agar klik pertama tidak cold compile.
      warmup: {
        clientFiles: [
          './src/main.tsx',
          './src/App.tsx',
          './src/layouts/PublicLayout.tsx',
          './src/pages/public/Home.tsx',
          './src/pages/public/Services.tsx',
          './src/pages/public/Articles.tsx',
          './src/pages/public/Login.tsx',
        ],
      },
    },
    // Kunci dependensi berat sekali di awal: tidak ada re-bundle di tengah navigasi.
    optimizeDeps: {
      include: [
        'react',
        'react-dom',
        'react-dom/client',
        'react-router-dom',
        'framer-motion',
        'lucide-react',
        '@emailjs/browser',
        '@supabase/supabase-js',
      ],
    },
    build: {
      rollupOptions: {
        output: {
          // Pisahkan vendor besar agar tiap chunk < 500 kB.
          manualChunks: {
            react: ['react', 'react-dom'],
            router: ['react-router-dom'],
            motion: ['framer-motion'],
            icons: ['lucide-react'],
          },
        },
      },
    },
  }
})
