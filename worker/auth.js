const encoder=new TextEncoder();
const hex=b=>Array.from(new Uint8Array(b)).map(x=>x.toString(16).padStart(2,'0')).join('');
export async function digest(s){return hex(await crypto.subtle.digest('SHA-256',encoder.encode(s)));}
export async function passwordHash(password,salt=hex(crypto.getRandomValues(new Uint8Array(16)))){
const key=await crypto.subtle.importKey('raw',encoder.encode(password),'PBKDF2',false,['deriveBits']);
const bits=await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:encoder.encode(salt),iterations:100000},key,256);
return 'pbkdf2$100000$'+salt+'$'+hex(bits);
}
function equal(a,b){let diff=a.length^b.length;for(let i=0;i<Math.max(a.length,b.length);i++)diff|=(a.charCodeAt(i)||0)^(b.charCodeAt(i)||0);return diff===0;}
export const sessionCookie='__Host-nature_session';
const cookieToken=req=>(req.headers.get('cookie')||'').split(';').map(s=>s.trim()).find(s=>s.startsWith(sessionCookie+'='))?.slice(sessionCookie.length+1);
export async function sessionKey(req){const bearer=req.headers.get('authorization')?.match(/^Bearer ([a-f0-9]{64})$/)?.[1];const token=bearer||cookieToken(req);return token&&/^[a-f0-9]{64}$/.test(token)?'sessions/'+await digest(token):null;}
export async function isAdmin(req,env){
if(!env.BUCKET||!env.ADMIN_PASSWORD_HASH)return false;
const key=await sessionKey(req);if(!key)return false;const obj=await env.BUCKET.get(key);if(!obj)return false;
const session=await obj.json();return session.expires>Date.now()&&session.version===await digest(env.ADMIN_PASSWORD_HASH)&&session.username===env.ADMIN_USERNAME;
}
export async function authRoute(req,env){
const url=new URL(req.url);
if(req.method!=='POST')return new Response('Metode tidak diizinkan',{status:405,headers:{Allow:'POST'}});
if(req.headers.get('origin')!==url.origin&&req.headers.get('origin')!==env.PUBLIC_APP_ORIGIN)return Response.json({error:'Permintaan tidak diizinkan.'},{status:403});
if(!env.BUCKET||!env.ADMIN_PASSWORD_HASH||!env.ADMIN_USERNAME)return Response.json({error:'Login belum dikonfigurasi.'},{status:503});
if(url.pathname==='/auth/logout'){
const key=await sessionKey(req);if(key)await env.BUCKET.delete(key);
const headers={'Set-Cookie':sessionCookie+'=; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=0','Cache-Control':'no-store'};
if(req.headers.get('origin')===env.PUBLIC_APP_ORIGIN)return Response.json({ok:true},{headers});
return new Response(null,{status:303,headers:{...headers,Location:'/login'}});
}
if(Number(req.headers.get('content-length')||0)>4096)return Response.json({error:'Isian terlalu panjang.'},{status:413});
const rateKey='login-limits/'+await digest(req.headers.get('cf-connecting-ip')||'shared');
const now=Date.now(),stored=await env.BUCKET.get(rateKey);let limit=stored?await stored.json():{count:0,reset:now+15*60*1000};if(limit.reset<=now)limit={count:0,reset:now+15*60*1000};
if(limit.count>=10)return Response.json({error:'Terlalu banyak percobaan. Coba lagi dalam 15 menit.'},{status:429,headers:{'Retry-After':String(Math.ceil((limit.reset-now)/1000)),'Cache-Control':'no-store'}});
limit.count++;await env.BUCKET.put(rateKey,JSON.stringify(limit));
const form=await req.formData(),username=String(form.get('username')||''),password=String(form.get('password')||'');
if(username.length>100||password.length>256)return Response.json({error:'Username atau password salah.'},{status:401});
const salt=env.ADMIN_PASSWORD_HASH.split('$')[2]||'invalid';const calculated=await passwordHash(password,salt);
if(!equal(calculated,env.ADMIN_PASSWORD_HASH)||!equal(username,env.ADMIN_USERNAME))return Response.json({error:'Username atau password salah.'},{status:401,headers:{'Cache-Control':'no-store'}});
const token=hex(crypto.getRandomValues(new Uint8Array(32)));await env.BUCKET.put('sessions/'+await digest(token),JSON.stringify({username,expires:now+8*60*60*1000,version:await digest(env.ADMIN_PASSWORD_HASH)}));await env.BUCKET.delete(rateKey);
return Response.json({ok:true,redirect:'/admin',...(req.headers.get('origin')===env.PUBLIC_APP_ORIGIN?{token}: {})},{headers:{'Set-Cookie':sessionCookie+'='+token+'; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=28800','Cache-Control':'no-store'}});
}
