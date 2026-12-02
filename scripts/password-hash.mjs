import readline from 'node:readline';
import {passwordHash} from '../worker/auth.js';
if(!process.stdin.isTTY){console.error('Jalankan di terminal interaktif agar password tidak ditampilkan.');process.exit(1);}
process.stdout.write('Password bendahara (isian disembunyikan): ');
readline.emitKeypressEvents(process.stdin);process.stdin.setRawMode(true);let password='';
process.stdin.on('keypress',async(text,key)=>{
if(key?.ctrl&&key.name==='c'){process.stdin.setRawMode(false);process.exit(130);}
if(key?.name==='backspace'){password=password.slice(0,-1);return;}
if(key?.name==='return'){
process.stdin.setRawMode(false);process.stdin.pause();
if(password.length<12){console.error('\nGunakan minimal 12 karakter.');process.exitCode=1;return;}
console.log('\n'+await passwordHash(password));return;
}
if(text&&!key?.ctrl&&!key?.meta)password+=text;
});
