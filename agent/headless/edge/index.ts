// Undeployed adapter for the existing project. Environment defaults fail closed.
import { Buffer } from 'node:buffer'
import { createFactoryMcpHandler } from '../../../agent/headless/handler.mjs'
;(globalThis as any).Buffer ??= Buffer
const enabled = Deno.env.get('FACTORY_AGENT_ENABLED') === 'true'
const userId = Deno.env.get('FACTORY_AGENT_USER_ID') || ''
const approval = Deno.env.get('FACTORY_AGENT_APPROVAL_REFERENCE') || ''
const clientId = Deno.env.get('FACTORY_AGENT_OAUTH_CLIENT_ID') || ''
const bytesMode = Deno.env.get('FACTORY_AGENT_CONNECTOR_BYTES_MODE') || 'off'
const connectorBytesMode = ['inspect','upload'].includes(bytesMode) ? bytesMode : 'off'
const fileOrigins = (Deno.env.get('FACTORY_AGENT_FILE_ORIGINS') || '').split(',').filter(Boolean)
const publishableKey = Deno.env.get('SUPABASE_PUBLISHABLE_KEY') || Deno.env.get('SUPABASE_ANON_KEY') || ''
let handler: ((req: Request) => Promise<Response>) | undefined
if (enabled && userId && approval && clientId) {
  handler = createFactoryMcpHandler({ expectedUserId: userId, approvalReference: approval,
    oauthClientId: clientId, publishableKey, fileDownloadOrigins: fileOrigins, connectorBytesMode, enabled: true })
}
Deno.serve(req => handler ? handler(req) : new Response(JSON.stringify({error:'entry_disabled'}), {
  status:503, headers:{'Content-Type':'application/json','Cache-Control':'no-store'},
}))
