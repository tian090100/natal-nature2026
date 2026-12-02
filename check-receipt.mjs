import assert from 'node:assert/strict';import {parseReceiptText} from './worker/receipt-parser.js';import {HTML} from './worker/index.js';
let result=parseReceiptText('Transfer\nKROM BANK - MARIA NATURE\n770012345678\nRp500.000\nDetail transaksi\nTanggal dan waktu 02 Des 2026, 07:05:58\nTipe transaksi Pemasukan');
assert.equal(result.sender,'MARIA NATURE');assert.equal(result.amount,500000);assert.equal(result.date,'2026-12-02');
result=parseReceiptText('Nama Pengirim\nJONATHAN NATURE\nRp 125.000,00\nTanggal 01/12/2026');assert.equal(result.sender,'JONATHAN NATURE');assert.equal(result.amount,125000);assert.equal(result.date,'2026-12-01');
result=parseReceiptText('Penerima\nBCA - TIM NATURE\nRp500.000');assert.equal(result.sender,'');
assert.equal(parseReceiptText('Rp500.000\nBiaya Rp2.500').amount,null);assert.equal(parseReceiptText('Rp 100.000\nRp 100.000').amount,100000);
assert.equal(parseReceiptText('Tanggal 31 Feb 2026').date,'');assert.equal(parseReceiptText('Tanggal 2026-12-02').date,'2026-12-02');
assert.ok(HTML.includes('function parseReceiptText('));assert.ok(!HTML.includes('id="name" required'));assert.ok(HTML.includes("$('name').required=t==='out'"));
console.log('PASS: bank-name sender layout, labelled sender, rupiah formats, receipt date, recipient exclusion, ambiguous amounts, invalid dates, optional sender UI.');
