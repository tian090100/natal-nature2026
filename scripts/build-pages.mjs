import {mkdir,writeFile} from 'node:fs/promises';
import {HTML,LOGIN,PUBLIC,REPORT} from '../worker/index.js';
const base='/natal-nature2026/',backend='https://kas-natal-nature.tian090100.chatgpt.site';
const bridge=String.raw`<script>
(()=>{
const API='BACKEND',BASE='BASE_PATH',KEY='nature_bendahara_session',RETURN='nature_receipt_return';
const originalFetch=window.fetch.bind(window);const admin=location.pathname.startsWith(BASE+'admin')||location.pathname.startsWith(BASE+'laporan');
window.fetch=async(input,options={})=>{
if(typeof input!=='string'||!/^\/(api|auth|bukti)\//.test(input))return originalFetch(input,options);
const headers=new Headers(options.headers);const token=sessionStorage.getItem(KEY);if(token)headers.set('Authorization','Bearer '+token);
const response=await originalFetch(API+input,{...options,headers,credentials:'omit',mode:'cors',referrerPolicy:'no-referrer'});
if(input==='/auth/login'&&response.ok){const data=await response.clone().json();if(!data.token)throw Error('Server login belum siap. Coba lagi beberapa saat.');sessionStorage.setItem(KEY,data.token);}
if(input==='/auth/logout'&&response.ok)sessionStorage.removeItem(KEY);
if(response.status===401&&input!=='/auth/login'&&admin){sessionStorage.removeItem(KEY);location.replace(BASE+'login/');}
return response;
};
async function receipt(id,target){const response=await fetch('/bukti/'+id);if(!response.ok)throw Error('Bukti belum dapat dibuka. Silakan login kembali.');const url=URL.createObjectURL(await response.blob());target.location.replace(url);setTimeout(()=>URL.revokeObjectURL(url),300000);}
if(admin&&!sessionStorage.getItem(KEY)){const id=new URLSearchParams(location.search).get('bukti');if(id)sessionStorage.setItem(RETURN,id);location.replace(BASE+'login/');}
document.addEventListener('DOMContentLoaded',()=>{
const logout=document.querySelector('form[action="/auth/logout"]');if(logout)logout.onsubmit=async e=>{e.preventDefault();try{const r=await fetch('/auth/logout',{method:'POST'});if(!r.ok)throw Error();sessionStorage.removeItem(KEY);location.assign(BASE+'login/')}catch{alert('Gagal keluar. Coba lagi.')}};
document.addEventListener('click',async e=>{const a=e.target.closest('a');if(!a)return;const path=new URL(a.href,location.href).pathname;const match=path.match(/^\/bukti\/([a-f0-9-]{36})$/);if(!match)return;e.preventDefault();const target=window.open('about:blank','_blank');if(!target){alert('Izinkan tab baru untuk membuka bukti.');return}target.opener=null;try{await receipt(match[1],target)}catch(error){target.close();alert(error.message)}});
if(admin&&sessionStorage.getItem(KEY)){const id=new URLSearchParams(location.search).get('bukti');if(id&&/^[a-f0-9-]{36}$/.test(id))receipt(id,window).catch(error=>alert(error.message));}
});
window.natureLoginDestination=()=>{const id=sessionStorage.getItem(RETURN);sessionStorage.removeItem(RETURN);return BASE+'admin/'+(id?'?bukti='+encodeURIComponent(id):'')};
})();
</script>`.replace('BACKEND',backend).replace('BASE_PATH',base);
function prepare(html,admin=false){
let result=html;
if(admin)result=result.replace('<div class="private">Akses privat</div>','<div class="actions"><a style="color:white" href="/laporan">Laporan panitia</a><a style="color:white" href="/publik">Halaman publik</a><form method="post" action="/auth/logout"><button class="secondary" type="submit">Keluar</button></form></div>');
result=result.replaceAll('href="/login"','href="'+base+'login/"').replaceAll('href="/publik"','href="'+base+'"');
result=result.replaceAll('href="/admin"','href="'+base+'admin/"').replaceAll('href="/laporan"','href="'+base+'laporan/"');
result=result.replace('location.assign("/admin")','location.assign(window.natureLoginDestination())');
result=result.replace("location.origin+'/bukti/'+r.receipt","location.origin+'"+base+"admin/?bukti='+r.receipt");
return result.replace('</head>',bridge+'</head>');
}
await mkdir('docs/login',{recursive:true});await mkdir('docs/admin',{recursive:true});
await mkdir('docs/laporan',{recursive:true});await writeFile('docs/laporan/index.html',prepare(REPORT));
await writeFile('docs/index.html',prepare(PUBLIC));await writeFile('docs/login/index.html',prepare(LOGIN));await writeFile('docs/admin/index.html',prepare(HTML,true));await writeFile('docs/.nojekyll','');
console.log('Built GitHub Pages: /, /login/, /admin/.');
