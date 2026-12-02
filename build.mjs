import {mkdir,copyFile,readFile,writeFile} from 'node:fs/promises';
await mkdir('dist/server',{recursive:true});await mkdir('dist/.openai',{recursive:true});
const auth=(await readFile('worker/auth.js','utf8')).replaceAll('export ','');
const parser=(await readFile('worker/receipt-parser.js','utf8')).replaceAll('export ','');
const report=(await readFile('worker/report.js','utf8')).replaceAll('export ','');
const reportPage=(await readFile('worker/report-page.js','utf8')).replaceAll('export ','');
const source=(await readFile('worker/index.js','utf8')).replace(/^import .* from '.\/(?:auth|receipt-parser|report|report-page).js';\r?\n/gm,'');
await writeFile('dist/server/index.js',auth+'\n'+parser+'\n'+report+'\n'+reportPage+'\n'+source);try{await copyFile('.openai/hosting.json','dist/.openai/hosting.json');}catch(e){if(e.code!=='ENOENT')throw e;}
