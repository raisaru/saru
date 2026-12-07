import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

function localContactApi() {
  return {
    name: 'local-contact-api',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        if (req.url?.split('?')[0] !== '/api/contact') {
          return next()
        }

        try {
          if (req.method === 'POST') {
            const chunks = []
            for await (const chunk of req) {
              chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk))
            }

            try {
              req.body = JSON.parse(Buffer.concat(chunks).toString('utf8'))
            } catch (error) {
              if (!(error instanceof SyntaxError)) {
                throw error
              }

              res.statusCode = 400
              res.setHeader('Content-Type', 'application/json; charset=utf-8')
              res.end(JSON.stringify({
                success: false,
                message: 'Invalid JSON request body',
              }))
              return
            }
          }

          const { default: handler } = await import('./api/contact.js')
          const apiResponse = {
            status(statusCode) {
              res.statusCode = statusCode
              return this
            },
            json(payload) {
              res.setHeader('Content-Type', 'application/json; charset=utf-8')
              res.end(JSON.stringify(payload))
              return this
            },
          }

          await handler(req, apiResponse)
        } catch (error) {
          next(error)
        }
      })
    },
  }
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  for (const [key, value] of Object.entries(env)) {
    if (process.env[key] === undefined) {
      process.env[key] = value
    }
  }

  return {
    plugins: [react(), localContactApi()],
  }
})
