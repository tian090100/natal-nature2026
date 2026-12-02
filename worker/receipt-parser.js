export function parseReceiptText(raw) {
const text=String(raw||'').normalize('NFKC').replace(/[\u200B-\u200D\uFEFF]/g,'');
const lines=text.split(/\r?\n/).map(s=>s.replace(/\s+/g,' ').trim()).filter(Boolean);
const cleanName=value=>value.replace(/^[\s:;=\-–—]+/,'').replace(/\s+(?:[*•Xx]{3,}[\d*•Xx\s.-]*|\d[\d\s*Xx.\-]{4,})$/,'').trim();
const plausible=value=>value.length>=3&&value.length<=150&&/[A-Za-zÀ-ž]/.test(value)&&!/[\d]{4}/.test(value)&&!/(?:rekening|nomor|tujuan|penerima|biaya|berhasil|transfer|transaksi|tanggal|saldo|total|rupiah|sumber\s*dana|^bank\b|^rp\b)/i.test(value);
let sender='',senderSource='';
for(let i=0;i<lines.length;i++){
const m=lines[i].match(/^(?:nama\s+pengirim|nama\s+pentransfer|sumber\s*(?:dana|rekening)|rekening\s+(?:sumber|asal)|pengirim|dari|sender|from)\b\s*[:\-–—]?\s*(.*)$/i);
if(m){
const candidates=m[1]?[m[1]]:lines.slice(i+1,i+4);
for(const value of candidates){if(/^(?:penerima|tujuan|detail|nominal|biaya|total|tanggal|waktu|ref\b)/i.test(value))break;const candidate=cleanName(value);if(plausible(candidate)){sender=candidate;senderSource=/sumber|asal/i.test(m[0])?'source-funds':'label';break}}
if(sender)break;
}
}
if(!sender){
const bank='(?:KROM(?:\\s+BANK)?|BANK\\s+KROM|BCA|BCA\\s+DIGITAL|BLU|BRI|BNI|BSI|MANDIRI|BANK\\s+MANDIRI|CIMB(?:\\s+NIAGA)?|DANAMON|PERMATA|JAGO|BANK\\s+JAGO|SEABANK|SEA\\s+BANK|NEO(?:BANK)?|BTN|BTPN|JENIUS|OCBC(?:\\s+NISP)?|MAYBANK|DBS|DANA|OVO|GOPAY|SHOPEEPAY)';
const pattern=new RegExp('^'+bank+'\\s*[-–—:]\\s*(.+)$','i');
for(let i=0;i<lines.length;i++){const m=lines[i].match(pattern);if(!m)continue;
const nearby=lines.slice(Math.max(0,i-2),i+1).join(' ');if(/(?:penerima|tujuan|ke rekening|recipient)/i.test(nearby))continue;
const candidate=cleanName(m[1]);if(plausible(candidate)){sender=candidate;senderSource='bank';break}}
}
const amounts=[];for(const m of text.matchAll(/(?:Rp\.?|IDR)\s*([0-9][0-9., \t]*[0-9]|[0-9])/gi)){
let value=m[1].replace(/\s/g,'');if(/[.,]\d{2}$/.test(value))value=value.slice(0,-3);const number=Number(value.replace(/\D/g,''));if(Number.isSafeInteger(number)&&number>0&&number<=1e12)amounts.push(number);
}
const unique=[...new Set(amounts)];
let date='';const months={jan:1,januari:1,january:1,feb:2,februari:2,february:2,mar:3,maret:3,march:3,apr:4,april:4,mei:5,may:5,jun:6,juni:6,june:6,jul:7,juli:7,july:7,agu:8,ags:8,agustus:8,aug:8,august:8,sep:9,sept:9,september:9,okt:10,oktober:10,oct:10,october:10,nov:11,november:11,des:12,desember:12,dec:12,december:12};
function validDate(d,m,y){const check=new Date(Date.UTC(y,m-1,d));return y>=2000&&y<=2100&&check.getUTCFullYear()===y&&check.getUTCMonth()===m-1&&check.getUTCDate()===d?String(y)+'-'+String(m).padStart(2,'0')+'-'+String(d).padStart(2,'0'):''}
const datedLines=[...lines.filter(s=>/(?:tanggal|waktu|date)/i.test(s)),...lines];
for(const line of datedLines){let m=line.match(/\b(20\d{2})[-/.](\d{1,2})[-/.](\d{1,2})\b/);if(m)date=validDate(+m[3],+m[2],+m[1]);
if(!date){m=line.match(/\b(\d{1,2})[-/.](\d{1,2})[-/.](20\d{2})\b/);if(m)date=validDate(+m[1],+m[2],+m[3]);}
if(!date){m=line.match(/\b(\d{1,2})[\s-]+([A-Za-z]+)\.?[\s,-]+(20\d{2})\b/);if(m&&months[m[2].toLowerCase()])date=validDate(+m[1],months[m[2].toLowerCase()],+m[3]);}
if(date)break;
}
return {sender,senderSource,amount:unique.length===1?unique[0]:null,amounts:unique,date};
}
