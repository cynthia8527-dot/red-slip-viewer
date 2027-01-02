export function selectConsentConfig(configs,key){
 if(!Object.hasOwn(configs,key))throw Error('Unknown dedicated connection');
 const c=configs[key];if(!c||!c.userId||!c.clientId||!c.email||!c.redirectUri)throw Error('Dedicated connection not ready');
 if(c.mode&&c.mode!=='g3-read')throw Error('Unknown dedicated mode');
 return c;
}
// Auth UI controller only. No business mutations or persistent credential storage.
export function createConsentController({client,config,authorizationId,navigate}){
 let details;
 const fail=()=>{throw Error('Dedicated authorization unavailable');};
 const callback=url=>{let u;try{u=new URL(url)}catch{return fail()};const expected=new URL(config.redirectUri);if(u.origin!==expected.origin||u.pathname!==expected.pathname||u.username||u.password||u.hash)return fail();return u.href;};
 const ready=()=>{if(!config.clientId||!config.redirectUri||!config.userId||!authorizationId||!/^[A-Za-z0-9_-]{1,200}$/.test(authorizationId))return fail();};
 async function actor(){const {data,error}=await client.auth.getUser();if(error||data?.user?.id!==config.userId||data.user.email?.toLowerCase()!==config.email)return fail();if(config.mode==='g3-read')return {scopes:['g3.search','g3.snapshot']};const status=await client.rpc('factory_agent_status');if(status.error||!status.data?.enabled||!Array.isArray(status.data.scopes))return fail();return status.data;}
 async function load(){ready();const status=await actor();const r=await client.auth.oauth.getAuthorizationDetails(authorizationId);if(r.error||!r.data)return fail();if(r.data.redirect_url){navigate(callback(r.data.redirect_url));return null;}const d=r.data;if(d.client?.id!==config.clientId||d.redirect_uri!==config.redirectUri||d.user?.id&&d.user.id!==config.userId)return fail();const requested=(d.scope||'').split(/\s+/).filter(Boolean);const allowed=config.mode==='g3-read'?['openid','email','offline_access']:['openid','email','profile','offline_access'];if(!requested.length||requested.some(s=>!allowed.includes(s))||(config.mode==='g3-read'&&!requested.includes('offline_access')))return fail();details=d;return {mode:config.mode||'daily',clientName:d.client.name||'麻啾工廠後台',scopes:requested,businessScopes:status.scopes,redirectUri:d.redirect_uri};}
 return {async login(password){ready();try{const r=await client.auth.signInWithPassword({email:config.email,password});if(r.error)return fail();return await load();}catch(e){await client.auth.signOut({scope:'local'}).catch(()=>{});throw e;}},load,async decide(approve){ready();if(!details)return fail();await actor();const method=approve?'approveAuthorization':'denyAuthorization';const r=await client.auth.oauth[method](authorizationId,{skipBrowserRedirect:true});if(r.error||!r.data?.redirect_url)return fail();const destination=callback(r.data.redirect_url);await client.auth.signOut({scope:'local'}).catch(()=>{});navigate(destination);},async cancel(){details=undefined;await client.auth.signOut({scope:'local'});}};
}
