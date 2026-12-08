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
  return createBoundEntry(testBinding,options);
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
  return createBoundEntry(mainBinding,options,new Set(activation.allowed_actions),readonly);
}
function createBoundEntry(binding,{publishableKey,accessToken,fetchImpl=fetch},allowedActions=null,readonlyIdentity=false) {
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
    if (rows?.length !== 1) throw new Error('Record changed or update was not co…2925 tokens truncated…nd-preview-browser.test.mjs', 'tests/vendor-visibility.test.mjs', 'tests/vendor-visibility-db.test.mjs', 'tests/price-import-preview.test.mjs', 'tests/vendor-import.test.mjs', 'tests/taipei-period.test.mjs', 'tests/weekend-browser.test.mjs', 'tests/longevity/money.test.mjs', 'tests/longevity/high-risk.test.mjs', 'tests/longevity/guards.test.mjs', 'tests/release/structure.test.mjs', 'tests/recovery/integrity.test.mjs', 'tests/volume/edge-pagination.test.mjs', 'tests/volume/pagination.test.mjs', 'tests/upgrade.test.mjs', 'tests/rebuild.test.mjs', 'tests/storage-probe.test.mjs', 'tests/config.test.mjs', 'tests/cloud-config.test.mjs', 'tests/migration-inventory.test.mjs', 'tests/postgres-migration.test.mjs', 'tests/edge-function.test.mjs', 'tests/product-photo-edge.test.mjs', 'tests/product-photo-pending.test.mjs', 'tests/shipment-photo-pending.test.mjs', 'tests/pricing.test.mjs', 'tests/data.test.mjs', 'tests/smoke.test.mjs', 'tests/browser.test.mjs', 'tests/ui-acceptance.test.mjs'],
  { cwd: root, encoding: 'utf8', env: { ...process.env, TEST_MODE: 'offline' } });
process.stdout.write(result.stdout || '');
process.stderr.write(result.stderr || '');
const count = name => Number(result.stdout?.match(new RegExp(`^# ${name} (\\d+)$`, 'm'))?.[1] ?? NaN);
const total = count('tests'), passed = count('pass'), failed = count('fail'), skipped = count('skipped');
if (result.status !== 0 || !Number.isFinite(total) || total === 0 || failed !== 0 || skipped !== 0 || passed !== total) {
  console.error(`TEST RUN FAIL: passed=${passed}, failed=${failed}, skipped=${skipped}, total=${total}, exit=${result.status}`);
  process.exit(1);
}
console.log(`TEST RUN PASS: passed=${passed}, failed=${failed}, skipped=${skipped}; main Supabase connections=0 (offline suite).`);
