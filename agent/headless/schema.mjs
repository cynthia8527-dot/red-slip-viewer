// Public tool schema only; server-owned scopes and PostgreSQL remain the authority.
import {fileSchema} from './files.mjs';
const id={type:'string',format:'uuid'},text={type:['string','null']},flag={type:'boolean'},money={anyOf:[{type:'number',minimum:0},{type:'string',pattern:'^\\d+(?:\\.\\d+)?$'},{type:'null'}]},day={type:'string',pattern:'^\\d{4}-\\d{2}-\\d{2}$'};
const object=(properties,required=[])=>({type:'object',properties,required,additionalProperties:false});
const props=(names,schema=text)=>Object.fromEntries(names.map(n=>[n,schema]));
const vendor={...props(['code','short_name','invoice_title','billing_mode','tax_id','contact_name','phone','fax','email','address','billing_address','note','source_note']),is_active:flag,is_hidden:flag};
const product={...props(['name','material','standard_process','process_notes']),is_active:flag};
const terms={unit_price:money,minimum_charge:money,unit:{type:'string',minLength:1},process_name:text,effective_date:day,note:text};
const shipment={vendor_id:id,product_id:id,...props(['material','process','boxes','weigh_at','location','status','note','batch_label','intake_group_label']),weight_kg:money,due_date:{anyOf:[day,{type:'null'}]},received_date:day,urgent:flag,cannot_mix:flag};
function mutation(action,data,required=[]){return object({action:{const:action},request_id:{...id,description:'Generate once per requested change; reuse unchanged for retries.'},...(/\.update$/.test(action)||action==='price.replace'?{id,expected_updated_at:{type:'string',description:'Exact value read from the existing record immediately before editing.'}}:{}),data:{...object(data,required),minProperties:1}},['action','request_id','data',...(/\.update$/.test(action)||action==='price.replace'?['id','expected_updated_at']:[])]);}
export const operationSchema={oneOf:[
 object({action:{const:'read'},entity:{enum:['vendors','products','vendor_prices','shipments','shipment_photos']},id,limit:{type:'integer',minimum:1,maximum:200},cursor:id},['action','entity']),
 mutation('vendor.create',vendor,['short_name']),mutation('vendor.update',vendor),
 mutation('product.create',{...props(['name','material','standard_process','process_notes']),vendor_id:id,unit_price:money,minimum_charge:money,unit:{type:'string',minLength:1},effective_date:day,price_note:text,vendor_process:text},['name','vendor_id']),mutation('product.update',product),
 mutation('price.create',{vendor_id:id,product_id:id,...terms},['vendor_id','product_id','unit_price','unit','effective_date']),mutation('price.replace',terms,['unit_price','effective_date']),
 mutation('shipment.create',shipment,['vendor_id','product_id']),mutation('shipment.update',shipment),
 object({action:{const:'photo.read'},kind:{const:'product'},id},['action','kind','id']),
 object({action:{const:'photo.read'},kind:{const:'shipment'},id,photo_id:id},['action','kind','id','photo_id']),
]};
export const photoOperationSchema=object({action:{const:'photo.upload'},kind:{enum:['product','shipment']},id,request_id:id,content_type:{enum:['image/png','image/jpeg','image/webp']},previous_storage_path:text},['action','kind','id','request_id']);
export const toolDescriptors=[
 {name:'factory_operation',description:'Read, create or update approved factory vendors/products/prices/shipments. First read exact UUIDs; updates need expected_updated_at. Preserve request_id after uncertain outcomes. Omit unknown product price and its dated terms; never substitute zero. Product text edits omit price fields. Use factory_photo_upload for user-selected original images.',inputSchema:object({operation:operationSchema},['operation']),annotations:{readOnlyHint:false,destructiveHint:false,openWorldHint:false}},
 {name:'factory_photo_upload',description:'Attach the selected original product or shipment image. Read current product photo path first and supply previous_storage_path, including null. Reuse the same request_id after uncertain results; do not replace it to force a retry.',inputSchema:object({operation:photoOperationSchema,photo:fileSchema},['operation','photo']),annotations:{readOnlyHint:false,destructiveHint:false,openWorldHint:false},_meta:{'openai/fileParams':['photo']}},
 {name:'factory_profile',description:'Read the connected dedicated nonemployee identity, actual server scopes and verified access-token issue/expiry times. Contains no token values.',inputSchema:object({},[]),annotations:{readOnlyHint:true,destructiveHint:false,openWorldHint:false},_meta:{'openai/profile':true}},
 {name:'factory_month',description:'Read a Taipei monthly shipment page. Unknown amounts remain pending and are excluded from page_known_amount. Follow next_cursor; amount_complete=false is not a complete monthly total.',inputSchema:object({year:{type:'integer',minimum:2000,maximum:2200},month:{type:'integer',minimum:1,maximum:12},cursor:id},['year','month']),annotations:{readOnlyHint:true,destructiveHint:false,openWorldHint:false}},
];
