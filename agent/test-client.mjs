import { createScopedExecutor } from './scoped/client.mjs';
import { createHash } from 'node:crypto';

export const TEST_PROJECT = 'zfcsuxihpakrsohvcwlr';
export const TEST_URL = `https://${TEST_PROJECT}.supabase.co`;
export const TEST_BUCKET = 'factory-photos-test';
export const MAIN_PROJECT = 'icqdmzndjmxffnlciijs';
export const MAIN_URL = `https://${MAIN_PROJECT}.supabase.co`;
export const MAIN_BUCKET = 'factory-photos';
const testBinding=Object.freeze({project:TEST_PROJECT,url:TEST_URL,bucket:TEST_BUCKET});
const mainBinding=Object.freeze({project:MAIN_PROJECT,url:MAIN_URL,bucket:MAIN_BUCKET});
const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const entities = new Set(['vendors', 'products', 'vendor_prices', 'shipments', 'shipment_photos']);
const vendorFields = ['code','short_name','invoice_title','billing_mode','tax_id','contact_name','phone','fax','email','address','billing_address','note','source_note','is_active','is_hidden'];
const shipmentFields = ['vendor_id','product_id','material','process','boxes','weight_kg','weigh_at','location','status','due_date','urgent','note','batch_label','cannot_mix','intake_group_label','received_date'];
const priceTermFields = ['unit_price','minimum_charge','unit','process_name','effective_date','note'];
const operationDataFields = {
  'vendor.create':vendorFields, 'vendor.update':vendorFields,
  'product.create':['name','material','standard_process','process_notes','vendor_id','unit_price','minimum_charge','unit','vendor_process','price_note','effective_date'],
  'product.update':['name','material','standard_process','process_notes','is_active'],
  'price.create':['vendor_id','product_id',...priceTermFields], 'price.replace':priceTermFields,
  'shipment.create':shipmentFields, 'shipment.update':shipmentFields,
};
const operationFields = {
  read:['action','entity','id','limit','cursor'],
  'vendor.create':['action','request_id','data'],
  'product.create':['action','request_id','data'],
  'price.create':['action','request_id','data'],
  'shipment.create':['action','request_id','data'],
  'vendor.update':['action','id','expected_updated_at','request_id','data'],
  'product.update':['action','id','expected_updated_at','request_id','data'],
  'price.replace':['action','id','expected_updated_at','request_id','data'],
  'shipment.update':['action','id','expected_updated_at','request_id','data'],
  'photo.read':['action','kind','id','photo_id'],
  'photo.upload':['action','kind','id','request_id','image_base64','content_type','previous_storage_path'],
};
// Validate before loading authentication or persisting a pending operation.
// Credential-shaped or misspelled input must never become an operation archive.
export function validateOperationEnvelope(op) {
  if(!op||typeof op!=='object'||Array.isArray(op)||!Object.hasOwn(operationFields,op.action))throw new Error('Unsupported action');
  only(op,operationFields[op.action]);
  if(operationDataFields[op.action])only(op.data,operationDataFields[op.action]);
  if(op.request_id!==undefined)uuid(op.request_id,'request_id');
  if(op.action==='read'&&!entities.has(op.entity))throw new Error('Unsupported entity');
  return op;
}
function uuid(value, label = 'id') {
  if (!uuidPattern.test(value || '')) throw new Error(`${label} must be a UUID`);
  return value.toLowerCase();
}
function only(value, fields) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('data must be an object');
  for (const key of Object.keys(value)) if (!fields.includes(key)) throw new Error(`Unsupported field: ${key}`);
  return { ...value };
}
function required(value, label) {
  if (typeof value !== 'string' || !value.trim()) throw new Error(`${label} is required`);
  return value.trim();
}
function date(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value || '') || new Date(`${value}T00:00:00Z`).toISOString().slice(0,10) !== value) throw new Error('Valid effective_date is required');
  return value;
}
function money(value, label) {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) throw new Error(`${label} must be a non-negative number`);
  return value;
}
function sameFields(row, data) {
  return Object.entries(data).every(([k,v]) => row[k] === v || (typeof v === 'number' && row[k] != null && Number(row[k]) === v));
}
function priceData(input) {
  const d = only(input, priceTermFields);
  money(d.unit_price, 'unit_price');
  if (d.minimum_charge != null) money(d.minimum_charge, 'minimum_charge');
  return { unit_price: d.unit_price, minimum_charge: d.minimum_charge ?? null, unit: required(d.unit || 'kg', 'unit'), process_name: d.process_name?.trim() || null, effective_date: date(d.effective_date), note: d.note?.trim() || null };
}
function queryString(values) { return new URLSearchParams(values).toString(); }
export class ApiError extends Error {
  constructor(status, data) { super(`Factory API HTTP ${status}: ${data?.message || data?.error || 'request failed'}`); this.status = status; this.data = data; }
}

// Only these two named bindings exist; callers cannot supply an arbitrary URL or bucket.
function assertClientConfig({projectId,publishableKey},binding) {
  if(projectId!==binding.project)throw new Error('Selected factory project does not match; no request sent');
  if(!publishableKey||/^(sb_secret_|service_role)/i.test(publishableKey))throw new Error('Publishable project key required');
  if(!publishableKey.startsWith('sb_publishable_')){
    const claims=decode(publishableKey);
    if(claims.ref!==binding.project||claims.role!=='anon')throw new Error('Selected-project anon or publishable key required');
  }
}
export function assertMainConfig(options) { assertClientConfig(options,mainBinding); }
export function assertTestConfig(options) {
  if(options.projectId!==TEST_PROJECT)throw new Error('Only factory-board-test is allowed; no request sent');
  assertClientConfig(options,testBinding);
}
function decode(token) { try { return JSON.parse(Buffer.from(token.split('.')[1], 'base64url')); } catch { return {}; } }
export function createTestEntry(options) {
  assertTestConfig(options);
  return createBoundEntry(testBinding,options,null,false,options.identityMode==='dedicated-scoped');
}
// The activation document is a local fail-closed guard, NOT evidence of user authorization.
// The operator must independently verify explicit owner approval before enabling it.
// No production login/CLI is installed; this constructor is prepared and mock-tested only.
export function createMainEntry(options) {
  const activation=options.activation;
  if(activation?.enabled!==true)throw new Error('Production entry is disabled; no request sent');
  if(activation.project_id!==MAIN_PROJECT||!Array.isArray(activation.allowed_actions)||!activation.allowed_actions.length||
     activation.allowed_actions.some(a=>!Object.hasOwn(operationFields,a))||!uuidPattern.test(activation.expected_user_id||'')||
     typeof activation.authorization_reference!=='string'||!activation.authorization_reference.trim())throw new Error('Incomplete production activation; no request sent');
  assertClientConfig(options,mainBinding);
  if(decode(options.accessToken||'').sub!==activation.expected_user_id)throw new Error('Production actor differs from the approved account; no request sent');
  const readonly=activation.identity_mode==='dedicated-readonly';
  if(readonly&&activation.allowed_actions.some(a=>!['read','photo.read'].includes(a)))throw new Error('Dedicated readonly entry cannot enable writes');
  if(activation.allowed_actions.some(a=>!['read','photo.read'].includes(a))&&activation.identity_mode!=='dedicated-scoped')throw new Error('Production writes require dedicated scoped identity');
  return createBoundEntry(mainBinding,options,new Set(activation.allowed_actions),readonly,activation.identity_mode==='dedicated-scoped');
}
function createBoundEntry(binding,{publishableKey,accessToken,fetchImpl=fetch},allowedActions=null,readonlyIdentity=false,scopedIdentity=false) {
  const baseUrl=binding.url,storageBucket=binding.bucket;
  const claims=decode(accessToken||'');
  if(claims.iss!==`${baseUrl}/auth/v1`||claims.role!=='authenticated'||!claims.sub)throw new Error('Selected-project user access token required');

  async function request(path, { method = 'GET', body, headers = {}, binary = false } = {}) {
    // Every destination is constructed here; redirects cannot send credentials elsewhere.
    const response = await fetchImpl(baseUrl + path, { method, redirect: 'error', signal: AbortSignal.timeout(20000), headers: { apikey: publishableKey, Authorization: `Bearer ${accessToken}`, ...(body && !binary ? {'Content-Type':'application/json'} : {}), ...headers }, ...(body ? { body: binary ? body : JSON.stringify(body) } : {}) });
    const data = binary && method === 'GET' && response.ok ? new Uint8Array(await response.arrayBuffer()) : await response.json().catch(() => null);
    if (!response.ok) throw new ApiError(response.status, data);
    return data;
  }
  async function actor(write) {
    const user = await request('/auth/v1/user');
    if (user?.id !== claims.sub) throw new Error('Verified user does not match token');
    const rows = await request('/rest/v1/profiles?' + queryString({select:'user_id,role,active',user_id:`eq.${user.id}`}));
    if(scopedIdentity){
      if(!Array.isArray(rows)||rows.length!==0)throw new Error('Dedicated scoped identity must have no employee profile');
      const status=await request('/rest/v1/rpc/factory_agent_status',{method:'POST',body:{}});
      if(status?.enabled!==true)throw new Error('Dedicated scoped entry is disabled on server');
      return;
    }
    if(readonlyIdentity){
      if(write||!Array.isArray(rows)||rows.length!==0)throw new Error('Dedicated readonly identity must have no employee profile');
      return; // Reads remain subject to the server SELECT policies; no RLS bypass.
    }
    if (rows?.length !== 1 || !rows[0].active || !['admin','staff'].includes(rows[0].role)) throw new Error('Active factory user required');
    if (write && rows[0].role !== 'admin') throw new Error('Admin required for this entry');
  }
  async function get(table, id) {
    const rows = await request(`/rest/v1/${table}?` + queryString({select:'*',id:`eq.${uuid(id)}`}));
    if (!Array.isArray(rows) || rows.length !== 1) throw new Error(`${table} record not found`);
    return rows[0];
  }
  async function insertOnce(table, id, data) {
    id = uuid(id, 'request_id');
    const find = () => request(`/rest/v1/${table}?` + queryString({select:'*',id:`eq.${id}`}));
    const replay = rows => {
      if (rows.length !== 1 || !sameFields(rows[0],data)) throw new Error('Request ID already used for different data; inspect the existing record');
      return {record:rows[0],replayed:true};
    };
    const before = await find();
    if (before.length) return replay(before);
    try {
      const rows = await request(`/rest/v1/${table}`, {method:'POST',headers:{Prefer:'return=representation'},body:{id,...data}});
      if (rows?.length !== 1) throw new Error('Insert result not confirmed; inspect this request_id before retrying');
      return {record:rows[0],replayed:false};
    } catch (error) {
      if (error.status === 409) return replay(await find());
      throw error;
    }
  }
  async function names(data) {
    const vendor = await get('vendors', data.vendor_id);
    const product = await get('products', data.product_id);
    if (vendor.is_active === false || vendor.is_hidden || product.is_active === false) throw new Error('Active, visible vendor and active product required');
    return {vendor_id:vendor.id,vendor_name:vendor.short_name,product_id:product.id,item_name:product.name};
  }
  async function shippingPrice(data) {
    const weight=typeof data.weight_kg==='string'&&/^\d+(?:\.\d+)?$/.test(data.weight_kg)?Number(data.weight_kg):data.weight_kg;
    money(weight,'shipping weight_kg');
    const parts=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Taipei',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date());
    const day=['year','month','day'].map(k=>parts.find(p=>p.type===k).value).join('-');
    const rows=await request('/rest/v1/vendor_prices?'+queryString({select:'*',vendor_id:`eq.${uuid(data.vendor_id)}`,product_id:`eq.${uuid(data.product_id)}`}));
    const active=rows.filter(p=>(!p.effective_date||p.effective_date<=day)&&(!p.end_date||p.end_date>=day));
    if(active.length!==1)throw new Error('Shipping requires exactly one effective price for the selected vendor/product IDs; inspect prices first');
    if(!['kg','公斤','千克'].includes(String(active[0].unit).trim().toLowerCase()))throw new Error('This entry cannot safely price this shipping unit; keep the record unshipped and review it');
  }
  async function update(table, op, fields) {
    const data = only(op.data,fields);
    if (!Object.keys(data).length) throw new Error('No changes supplied');
    const expected = required(op.expected_updated_at, 'expected_updated_at');
    const rows = await request(`/rest/v1/${table}?` + queryString({id:`eq.${uuid(op.id)}`,updated_at:`eq.${expected}`}), {method:'PATCH',headers:{Prefer:'return=representation'},body:{...data,updated_at:new Date().toISOString()}});
    if (rows?.length !== 1) throw new Error('Record changed or update was not confirmed; re-read before editing');
    return {record:rows[0]};
  }
  async function replacePrice(op) {
    const old = await get('vendor_prices',op.id);
    const supplied=only(op.data,priceTermFields);
    // A price-only change retains the other existing price terms unless explicitly supplied.
    const preserved=Object.fromEntries(['minimum_charge','unit','process_name','note'].map(k=>[k,old[k]]));
    if(preserved.minimum_charge!=null)preserved.minimum_charge=Number(preserved.minimum_charge);
    const d = priceData({...preserved,...supplied});
    const expected = required(op.expected_updated_at,'expected_updated_at');
    if (old.updated_at !== expected) {
      const previousDay = new Date(new Date(`${d.effective_date}T00:00:00Z`).getTime()-86400000).toISOString().slice(0,10);
      if (old.end_date === previousDay) {
        const rows = await request('/rest/v1/vendor_prices?' + queryString({select:'*',product_id:`eq.${old.product_id}`,vendor_name:`eq.${old.vendor_name}`,effective_date:`eq.${d.effective_date}`}));
        const matches = rows.filter(x => x.vendor_id === old.vendor_id && sameFields(x,d));
        if (matches.length === 1) return {record:matches[0],replayed:true,reconciled:true};
      }
      throw new Error('Price changed; re-read its history before retrying');
    }
    const args = Object.fromEntries(Object.entries(d).map(([key,value])=>[`p_${key}`,value]));
    return {record:await request('/rest/v1/rpc/replace_vendor_price',{method:'POST',body:{p_current_price_id:old.id,...args}}),replayed:false};
  }
  async function photo(op) {
    const kind = op.kind;
    if (!['product','shipment'].includes(kind)) throw new Error('Photo kind must be product or shipment');
    const id = uuid(op.id), operation = uuid(op.request_id,'request_id');
    const bytes = Buffer.from(required(op.image_base64,'image_base64'),'base64');
    if (bytes.length < 12 || bytes.length > 10*1024*1024) throw new Error('Photo size must be 12 bytes–10 MiB');
    const formats = {
      'image/png':{extension:'png',valid:bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]))},
      'image/jpeg':{extension:'jpg',valid:bytes[0]===255&&bytes[1]===216&&bytes[2]===255},
      'image/webp':{extension:'webp',valid:bytes.toString('ascii',0,4)==='RIFF'&&bytes.toString('ascii',8,12)==='WEBP'},
    };
    const format = formats[op.content_type];
    if (!format?.valid) throw new Error('Photo must match PNG, JPEG or WebP content_type');
    const sha = createHash('sha256').update(bytes).digest('hex');
    const path = `${kind==='product'?'products':'shipments'}/${id}/agent-${operation}-${sha}.${format.extension}`;
    const target = await get(kind==='product'?'products':'shipments',id);
    if(kind==='shipment'&&target.voided_at)throw new Error('Cannot attach a photo to a voided shipment');
    if (kind === 'product') {
      if (!Object.hasOwn(op,'previous_storage_path')) throw new Error('Read the product first and supply previous_storage_path (null for no photo)');
      if ((target.reference_photo_path||null)!==(op.previous_storage_path||null) && target.reference_photo_path!==path) throw new Error('Product photo changed; re-read before uploading');
    }
    const encoded = path.split('/').map(encodeURIComponent).join('/');
    try {
      const existing = await request(`/storage/v1/object/authenticated/${storageBucket}/${encoded}`, {binary:true});
      if (createHash('sha256').update(existing).digest('hex') !== sha) throw new Error('Existing object differs; refusing overwrite');
    } catch (error) {
      // Only the precise missing-object error permits a new upload.
      if (!([400,404].includes(error.status) && (error.data?.error==='not_found' || error.data?.error==='Object not found' || error.data?.message==='Object not found'))) throw error;
      await request(`/storage/v1/object/${storageBucket}/${encoded}`,{method:'POST',body:bytes,binary:true,headers:{'Content-Type':op.content_type,'x-upsert':'false'}});
    }
    const body = kind==='product'?{id,storage_path:path,previous_storage_path:op.previous_storage_path}:{action:'attach_photo',id,storage_path:path};
    const result = await request(`/functions/v1/${kind==='product'?'product-photos':'shipments'}`,{method:'POST',body});
    return {storage_path:path,sha256:sha,...result};
  }
  const scopedExecute=createScopedExecutor(request,storageBucket);
  return Object.freeze({
    async execute(op) {
      validateOperationEnvelope(op);
      if(allowedActions&&!allowedActions.has(op.action))throw new Error('Action is disabled for this entry');
      await actor(!['read','photo.read'].includes(op.action));
      if(scopedIdentity&&!['read','photo.read'].includes(op.action))return scopedExecute(op);
      switch(op.action) {
        case 'read': {
          if (!entities.has(op.entity)) throw new Error('Unsupported entity');
          if (op.id) return {record:await get(op.entity,op.id)};
          const limit = op.limit??100;
          if (!Number.isInteger(limit)||limit<1||limit>200) throw new Error('limit must be 1–200');
          const params = {select:'*',order:'id.asc',limit:String(limit)};
          if (op.cursor) params.id=`gt.${uuid(op.cursor,'cursor')}`;
          const records = await request(`/rest/v1/${op.entity}?`+queryString(params));
          if (!Array.isArray(records)) throw new Error('Invalid read response');
          return {records,next_cursor:records.length===limit?records.at(-1).id:null};
        }
        case 'photo.read': {
          if(!['product','shipment'].includes(op.kind))throw new Error('Unsupported photo kind');
          const id=uuid(op.id);let path;
          if(op.kind==='product')path=(await get('products',id)).reference_photo_path;
          else {
            await get('shipments',id);const photo=await get('shipment_photos',uuid(op.photo_id,'photo_id'));
            if(photo.shipment_id!==id)throw new Error('Photo belongs to another shipment');
            path=photo.storage_path;
          }
          if(typeof path!=='string'||!path.startsWith((op.kind==='product'?'products/':'shipments/')+id+'/')||path.split('/').some(p=>!p||p==='.'||p==='..'||/[\\\u0000-\u001f]/.test(p)))throw new Error('Invalid associated photo path');
          const bytes=await request(`/storage/v1/object/authenticated/${storageBucket}/`+path.split('/').map(encodeURIComponent).join('/'),{binary:true});
          if(bytes.length>10*1024*1024)throw new Error('Photo exceeds supported size');
          return {storage_path:path,sha256:createHash('sha256').update(bytes).digest('hex'),bytes};
        }
        case 'vendor.create': {
          const data=only(op.data,operationDataFields[op.action]); data.short_name=required(data.short_name,'short_name');
          return insertOnce('vendors',op.request_id,data);
        }
        case 'vendor.update': return update('vendors',op,vendorFields);
        case 'product.update': return update('products',op,['name','material','standard_process','process_notes','is_active']);
        case 'product.create': {
          const d=only(op.data,operationDataFields[op.action]);
          const vendor=await get('vendors',d.vendor_id);
          if(vendor.is_active===false||vendor.is_hidden) throw new Error('Active visible vendor required');
          money(d.unit_price,'unit_price'); if(d.minimum_charge!=null)money(d.minimum_charge,'minimum_charge');
          const args={p_request_id:uuid(op.request_id,'request_id'),p_name:required(d.name,'name'),p_material:d.material||null,p_standard_process:d.standard_process||null,p_process_notes:d.process_notes||null,p_vendor_id:vendor.id,p_vendor_name:vendor.short_name,p_unit_price:d.unit_price,p_minimum_charge:d.minimum_charge??null,p_unit:d.unit||'kg',p_vendor_process:d.vendor_process||null,p_price_note:d.price_note||null,p_effective_date:date(d.effective_date)};
          return request('/rest/v1/rpc/create_product_with_initial_price_idempotent',{method:'POST',body:args});
        }
        case 'price.create': {
          const d=only(op.data,operationDataFields[op.action]);
          const n=await names(d); const {vendor_id,product_id,...values}=d;
          const price=priceData(values),requestId=uuid(op.request_id,'request_id');
          const existing=await request('/rest/v1/vendor_prices?'+queryString({select:'*',vendor_id:`eq.${vendor_id}`,product_id:`eq.${product_id}`}));
          if(existing.some(p=>p.id!==requestId&&(!p.end_date||p.end_date>=price.effective_date)))throw new Error('Existing price period overlaps; use price.replace to retain history');
          return insertOnce('vendor_prices',requestId,{...price,vendor_id,product_id,vendor_name:n.vendor_name});
        }
        case 'price.replace': return replacePrice(op);
        case 'shipment.create': {
          const d=only(op.data,operationDataFields[op.action]);
          const n=await names(d);
          if(d.status==='已出貨')await shippingPrice({...d,...n});
          return request('/functions/v1/shipments',{method:'POST',headers:{'Idempotency-Key':uuid(op.request_id,'request_id')},body:{...d,...n}});
        }
        case 'shipment.update': {
          const d=only(op.data,operationDataFields[op.action]);
          const current=await get('shipments',op.id);
          if(current.updated_at!==required(op.expected_updated_at,'expected_updated_at'))throw new Error('Shipment changed; re-read before editing');
          if(current.status==='已出貨'&&['vendor_id','product_id','weight_kg'].some(k=>Object.hasOwn(d,k)))throw new Error('Shipped price/weight changes require separate history review');
          const n=(d.vendor_id||d.product_id)?await names({...current,...d}):{};
          if(d.status==='已出貨'&&current.status!=='已出貨')await shippingPrice({...current,...d,...n});
          return request('/functions/v1/shipments',{method:'PATCH',body:{id:uuid(op.id),...d,...n}});
        }
        case 'photo.upload': return photo(op);
        default: throw new Error('Unsupported action');
      }
    },
  });
}
