// Synthetic disposable credentials enter only via stdin; no credential output/files.
try{
 let text='';for await(const chunk of process.stdin)text+=chunk;const c=JSON.parse(text);
 const url=new URL(c.url);if(url.protocol!=='http:'||!['127.0.0.1','localhost'].includes(url.hostname)||url.username||url.password)throw Error('Local only');
 const login=await fetch(new URL('/auth/v1/token?grant_type=password',url),{method:'POST',redirect:'error',signal:AbortSignal.timeout(20000),headers:{apikey:c.key,'Content-Type':'application/json'},body:JSON.stringify({email:c.email,password:c.password})});
 const body=await login.json();let logout=false;
 try{if(!login.ok||!body.access_token||body.user?.id!==c.uid)throw Error('Identity not verified');}
 finally{if(body.access_token){const r=await fetch(new URL('/auth/v1/logout?scope=local',url),{method:'POST',redirect:'error',signal:AbortSignal.timeout(20000),headers:{apikey:c.key,Authorization:'Bearer '+body.access_token}});logout=r.ok;}}
 if(!logout)throw Error('Logout not confirmed');console.log(JSON.stringify({user_id:c.uid,login_verified:true,logout_confirmed:true,new_process_id:process.pid}));
}catch{console.error('Disposable restarted-service Auth check failed; no credential values printed');process.exitCode=1;}
