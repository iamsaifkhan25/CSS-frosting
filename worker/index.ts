/* CSS Frosting Worker. Everything is a static asset from ./out except the
   small donation API under /api/* (see wrangler.jsonc run_worker_first). */

import { handleCreateOrder, handlePublicConfig, handleVerifyPayment, handleWebhook } from './handlers'
import { errorResponse, type Env } from './razorpay'

type Route = { method: 'GET' | 'POST'; handle: (request: Request, env: Env) => Response | Promise<Response> }

const ROUTES: Record<string, Route> = {
  '/api/public-config': { method: 'GET', handle: (_request, env) => handlePublicConfig(env) },
  '/api/create-order': { method: 'POST', handle: handleCreateOrder },
  '/api/verify-payment': { method: 'POST', handle: handleVerifyPayment },
  '/api/webhook/razorpay': { method: 'POST', handle: handleWebhook },
}

export async function handleRequest(request: Request, env: Env): Promise<Response> {
  const { pathname } = new URL(request.url)
  const path = pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname

  if (path === '/api' || path.startsWith('/api/')) {
    const route = ROUTES[path]
    if (!route) return errorResponse('NOT_FOUND')
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: { Allow: `${route.method}, OPTIONS` } })
    if (request.method !== route.method && !(route.method === 'GET' && request.method === 'HEAD')) {
      return errorResponse('METHOD_NOT_ALLOWED', {}, route.method)
    }
    return route.handle(request, env)
  }

  return env.ASSETS.fetch(request)
}

const worker = { fetch: handleRequest }
export default worker
