// Undeployed stateless MCP candidate. No password, refresh-token store, SQL or service key.
// OAuth tokens belong in the connecting platform's protected connection store.
import {createHash} from 'node:crypto';
import {createScopedExecutor} from '../scoped/client.mjs';
import {validateOperationEnvelope,ApiError,MAIN_PROJECT,MAIN_URL} from '../test-client.mjs';
const entities=new Set(['vendors','products','vendor_prices','shipments','shipment_photos']);
const actions=['read','photo.read','vendor.create','vendor.update','product.create','product.update','price.create','price.replace','shipment.create','shipment.update','photo.upload'];
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const MAX_BODY=15*1024*1024;
const json=(value,status=200,headers={})=>new Response(JSON.stringify(value),{status,headers:{'Content-Type':'application/json','Cache-Control':'no-store',...headers}});
const clean=value=>Array.isArray(value)?value.map(clean):value&&typeof value==='object'?Object.fromEntries(Object.entries(value).filter(([k])=>!/password|token|fingerprint|authorization/i.test(k)).map(([k,v])=>[k,clean(v)])):value;
export function createFactoryMcpHandler(options){return construct({...options,base:MAIN_URL,project:MAIN_PROJECT});}
export function createIsolatedFactoryMcpHandler(options){
 const u=new URL(options.base);if(u.protocol!=='http:'||!['localhost','127.0.0.1'].includes(u.hostname))throw Error('Disposable loopback only');
 return construct({...options,base:u.origin,project:'isolated'});
}
function construct({base,project,expectedUserId,publishableKey,approvalReference,enabled=false,oauthClientId,fetchImpl=fetch,resourceUrl}){
 if(!uuid.test(expectedUserId||'')||!approvalReference?.trim()||typeof publishableKey!=='string'||/^(sb_secret_|service_role)/i.test(publishableKey))throw Error('Exact approved dedicated identity and publishable key required');
 if(!publishableKey.startsWith('sb_publishable_')){
  let claims;try{claims=JSON.parse(Buffer.from(publishableKey.split('.')[1],'base64url'))}catch{}
  if(claims?.role!=='anon')throw Error('Only a publishable/anon key is accepted');
 }
 const metadataUrl=resourceUrl||(base+'/functions/v1/factory-agent-mcp');
 const challenge={'WWW-Authenticate':'Bearer resource_metadata="'+metadataUrl+'/.well-known/oauth-protected-resource"'};
 async function authorized(token){
  let claims;try{claims=JSON.parse(Buffer.from(token.split('.')[1],'base64url'))}catch{}
  if(!claims?.sub||claims.iss!==base+'/auth/v1'||claims.role!=='authenticated')throw Object.assign(Error(),{status:401});
  if(claims.sub!==expectedUserId||(oauthClientId&&claims.client_id!==oauthClientId))throw Object.assign(Error(),{status:403});
  const request=async(path,{method='GET',body,headers={},binary=false}={})=>{
   const response=await fetchImpl(base+path,{method,redirect:'error',signal:AbortSignal.timeout(20000),headers:{apikey:publishableKey,Authorization:'Bearer '+token,...(body&&!binary?{'Content-Type':'application/json'}:{}),...headers},...(body!==undefined?{body:binary?body:JSON.stringify(body)}:{})});
   const data=binary&&method==='GET'&&response.ok?new Uint8Array(await response.arrayBuffer()):await response.json().catch(()=>null);
   if(!response.ok)throw new ApiError(response.status,data);return data;
  };
  // The hint above is not authentication: official Auth validates the token on every call.
  let user;try{user=await request('/auth/v1/user')}catch(e){if([400,401,403].includes(e.status))throw Object.assign(Error(),{status:401});throw e;}if(user?.id!==expectedUserId)throw Object.assign(Error(),{status:403});
  const profiles=await request('/rest/v1/profiles?select=user_id&user_id=eq.'+expectedUserId);
  if(!Array.isArray(profiles)||profiles.length)throw Object.assign(Error(),{status:403});
  const status=await request('/rest/v1/rpc/factory_agent_status',{method:'POST',body:{}});
  if(status?.enabled!==true||!Array.isArray(status.scopes))throw Object.assign(Error(),{status:403});
  return {request,scopes:status.scopes};
 }
 async function execute(op,{request,scopes}){
  validateOperationEnvelope(op);
  if(!actions.includes(op.action))throw Error('Unsupported action');
  const scope=op.action==='photo.upload'?'photo.'+op.kind+'.upload':op.action;
  if(!scopes.includes(scope))throw Object.assign(Error(),{status:403});
  const get=async(table,id)=>{if(!uuid.test(id||''))throw Error('UUID required');const rows=await request('/rest/v1/'+table+'?select=*&id=eq.'+id);if(rows?.length!==1)throw Error('Record unavailable');return rows[0];};
  if(op.action==='read'){
   if(!entities.has(op.entity))throw Error('Unsupported entity');if(op.id)return {record:await get(op.entity,op.id)};
   const limit=op.limit??100;if(!Number.isInteger(limit)||limit<1||limit>200||(op.cursor&&!uuid.test(op.cursor)))throw Error('Invalid page');
   const q=new URLSearchParams({select:'*',order:'id.asc',limit:String(limit),...(op.cursor?{id:'gt.'+op.cursor}:{})});
   const records=await request('/rest/v1/'+op.entity+'?'+q);if(!Array.isArray(records))throw Error('Invalid records');
   return {records,next_cursor:records.length===limit?records.at(-1).id:null};
  }
  if(op.action==='photo.read'){
   if(!['product','shipment'].includes(op.kind))throw Error('Photo kind required');let path;
   if(op.kind==='product')path=(await get('products',op.id)).reference_photo_path;
   else{const row=await get('shipment_photos',op.photo_id);if(row.shipment_id!==op.id)throw Error('Photo association mismatch');path=row.storage_path;}
   if(!path)throw Error('No linked photo');const bytes=await request('/storage/v1/object/authenticated/factory-photos/'+path.split('/').map(encodeURIComponent).join('/'),{binary:true});
   return {storage_path:path,sha256:createHash('sha256').update(bytes).digest('hex'),size:bytes.length,image_base64:Buffer.from(bytes).toString('base64')};
  }
  return createScopedExecutor(request,'factory-photos')(op);
 }
 async function monthly(args,{request,scopes}){
  if(!scopes.includes('read'))throw Object.assign(Error(),{status:403});
  if(!args||Object.keys(args).some(k=>!['year','month','cursor'].includes(k))||!Number.isInteger(args.year)||args.year<2000||args.year>2200||!Number.isInteger(args.month)||args.month<1||args.month>12||(args.cursor&&!uuid.test(args.cursor)))throw Error('Invalid Taipei month');
  const from=new Date(Date.UTC(args.year,args.month-1,1)-8*3600000).toISOString(),until=new Date(Date.UTC(args.year,args.month,1)-8*3600000).toISOString();
  const q=new URLSearchParams({select:'id,vendor_id,product_id,item_name,shipped_at,unit_price_snapshot,unit_snapshot,calculated_amount_snapshot',status:'eq.已出貨',is_demo:'eq.false',voided_at:'is.null',and:'(shipped_at.gte.'+from+',shipped_at.lt.'+until+')',order:'id.asc',limit:'200',...(args.cursor?{id:'gt.'+args.cursor}:{})});
  const records=await request('/rest/v1/shipments?'+q);if(!Array.isArray(records))throw Error('Invalid month records');
  let cents=0n,known=0;for(const r of records){const v=r.calculated_amount_snapshot;if(v==null)continue;const m=String(v).match(/^(\d+)(?:\.(\d{1,2}))?$/);if(!m)throw Error('Exact nonnegative amount required');cents+=BigInt(m[1])*100n+BigInt((m[2]||'').padEnd(2,'0'));known++;}
  const pending=records.length-known;
  return {records,pending_count:pending,page_known_amount:known?(cents/100n).toString()+'.'+(cents%100n).toString().padStart(2,'0'):null,amount_complete:pending===0&&records.length<200,next_cursor:records.length===200?records.at(-1).id:null};
 }
 return async req=>{
  if(req.method==='GET'&&new URL(req.url).pathname.endsWith('/.well-known/oauth-protected-resource'))return json({resource:metadataUrl,authorization_servers:[base+'/auth/v1'],scopes_supported:['openid']});
  if(!enabled)return json({error:'entry_disabled'},503);
  if(req.method!=='POST')return json({error:'method_not_allowed'},405);
  const match=req.headers.get('authorization')?.match(/^Bearer ([A-Za-z0-9_.-]+)$/);if(!match)return json({error:'authentication_required'},401,challenge);
  let id=null;
  try{
   const text=await req.text();if(Buffer.byteLength(text)>MAX_BODY)return json({error:'request_too_large'},413);
   const message=JSON.parse(text);id=message.id??null;if(message.jsonrpc!=='2.0')throw Error('JSON-RPC required');
   const actor=await authorized(match[1]);
   if(message.method==='notifications/initialized')return new Response(null,{status:202});
   if(message.method==='initialize')return json({jsonrpc:'2.0',id,result:{protocolVersion:'2025-03-26',capabilities:{tools:{}},serverInfo:{name:'factory-dedicated-candidate',version:'0.1.0'}}});
   if(message.method==='tools/list')return json({jsonrpc:'2.0',id,result:{tools:[{name:'factory_operation',description:'Approved factory read/create/update/photo operations; no deletion or account administration.',inputSchema:{type:'object',properties:{operation:{type:'object'}},required:['operation'],additionalProperties:false}},{name:'factory_month',description:'Taipei monthly shipment page; unknown amounts remain pending and excluded from known subtotal.',inputSchema:{type:'object',properties:{year:{type:'integer'},month:{type:'integer'},cursor:{type:'string'}},required:['year','month'],additionalProperties:false}}]}});
   if(message.method!=='tools/call')throw Error('Unsupported method');
   const args=message.params?.arguments;let result;
   if(message.params?.name==='factory_operation'){if(!args||Object.keys(args).join(',')!=='operation')throw Error('Only operation accepted');result=await execute(args.operation,actor);}
   else if(message.params?.name==='factory_month')result=await monthly(args,actor);else throw Error('Unsupported tool');
   return json({jsonrpc:'2.0',id,result:{content:[{type:'text',text:JSON.stringify(clean(result))}],structuredContent:clean(result),isError:false}});
  }catch(e){const code=e.data?.code;const status=e.status===401?401:e.status===403||code==='42501'?403:code==='40001'?409:400;return json({jsonrpc:'2.0',id,error:{code:-32000,message:status===401?'Authentication required':status===403?'Dedicated action denied':status===409?'Record changed; reread same operation':'Operation rejected',data:{http_status:status,...(/^[A-Z0-9]{5}$/.test(code||'')?{sqlstate:code}:{})}}},status,status===401?challenge:{});}
 };
}
