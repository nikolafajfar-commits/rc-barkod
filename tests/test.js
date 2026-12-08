// Testovi aplikacije: stranica se otvara u Chromiumu (Playwright), izradi barkod,
// a ZXing ga pročita natrag. Sadržaj se uspoređuje bajt po bajt s HUB-3 pravilima.
// Pokretanje: cd tests && npm install && node test.js
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const KORIJEN = path.resolve(__dirname, '..');
const ZXING = require.resolve('@zxing/library/umd/index.min.js');
const KLUB = 'HR8123600001102296727';
const DON = 'HR9823600001501175844';

// Očekivani sadržaj prema HUB-3 (14 polja, LF, bez LF na kraju), neovisno o kodu aplikacije.
function hub3(centi, iban, model, poziv, opis) {
  return ['HRVHUB30', 'EUR', String(centi).padStart(15, '0'), '', '', '',
    'RC VARAŽDIN', '', '', iban, model, poziv, '', opis].join('\n');
}

function posluzitelj() {
  const tipovi = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.txt': 'text/plain' };
  const s = http.createServer((req, res) => {
    let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (p.endsWith('/')) p += 'index.html';
    const f = path.join(KORIJEN, p);
    if (!f.startsWith(KORIJEN) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'Content-Type': tipovi[path.extname(f)] || 'application/octet-stream' });
    fs.createReadStream(f).pipe(res);
  });
  return new Promise(r => s.listen(0, '127.0.0.1', () => r(s)));
}

let prolazi = 0, pada = 0;
function provjera(naziv, uvjet, detalj) {
  if (uvjet) { prolazi++; console.log('  OK   ' + naziv); }
  else { pada++; console.log('  PADA ' + naziv + (detalj ? '\n       ' + detalj : '')); }
}

// Čita barkod sa slike #slika i vraća sadržaj kao UTF-8 tekst (iz sirovih bajtova).
async function procitaj(page) {
  await page.addScriptTag({ path: ZXING });
  return page.evaluate(async () => {
    const img = document.getElementById('slika');
    await img.decode();
    const c = document.createElement('canvas');
    c.width = img.naturalWidth; c.height = img.naturalHeight;
    c.getContext('2d').drawImage(img, 0, 0);
    const Z = window.ZXing;
    const bmp = new Z.BinaryBitmap(new Z.HybridBinarizer(new Z.HTMLCanvasElementLuminanceSource(c)));
    const r = new Z.PDF417Reader().decode(bmp);
    // ZXing tekst bajtnog načina tumači kao jednobajtni; vraćamo ga u bajtove pa u UTF-8.
    const t = r.getText();
    const cp1252 = { 0x20AC: 0x80, 0x201A: 0x82, 0x0192: 0x83, 0x201E: 0x84, 0x2026: 0x85, 0x2020: 0x86, 0x2021: 0x87, 0x02C6: 0x88, 0x2030: 0x89, 0x0160: 0x8A, 0x2039: 0x8B, 0x0152: 0x8C, 0x017D: 0x8E, 0x2018: 0x91, 0x2019: 0x92, 0x201C: 0x93, 0x201D: 0x94, 0x2022: 0x95, 0x2013: 0x96, 0x2014: 0x97, 0x02DC: 0x98, 0x2122: 0x99, 0x0161: 0x9A, 0x203A: 0x9B, 0x0153: 0x9C, 0x017E: 0x9E, 0x0178: 0x9F };
    const bajtovi = Uint8Array.from(Array.from(t), z => { const k = z.charCodeAt(0); return k < 256 ? k : cp1252[k]; });
    let utf8 = null;
    try { utf8 = new TextDecoder('utf-8', { fatal: true }).decode(bajtovi); } catch (e) { utf8 = null; }
    return { utf8, stupci: img.dataset.stupci };
  });
}

async function napravi(page) {
  await page.click('#btn-napravi');
  await page.waitForSelector('#v-rez:not([hidden])', { timeout: 30000 });
}

async function natrag(page) { await page.click('#btn-natrag'); }

(async () => {
  const srv = await posluzitelj();
  const URL_APP = 'http://127.0.0.1:' + srv.address().port + '/';
  const browser = await chromium.launch();
  const page = await browser.newPage();
  const vanjski = [];
  await page.route('**/*', route => {
    const u = route.request().url();
    if (u.startsWith(URL_APP)) return route.continue();
    vanjski.push(u); return route.abort();
  });
  const greskeJs = [];
  page.on('pageerror', e => greskeJs.push(String(e)));
  await page.clock.setFixedTime(new Date('2026-12-15T10:00:00'));
  await page.goto(URL_APP);

  console.log('Učitavanje');
  provjera('biblioteka PDF417 učitana iz repozitorija', await page.evaluate(() => typeof PDF417 === 'object'));

  console.log('Članarina 12/2026 (početno stanje)');
  provjera('početni mjesec je Prosinac 2026', (await page.textContent('#mj-tekst')) === 'Prosinac 2026');
  await napravi(page);
  let r = await procitaj(page);
  provjera('9 stupaca podataka', r.stupci === '9', 'stupci=' + r.stupci);
  provjera('sadržaj bajt po bajt', r.utf8 === hub3(7000, KLUB, 'HR00', '122026', 'Članarina 12/2026'), JSON.stringify(r.utf8));
  await natrag(page);

  console.log('Članarina 01/2027 (strelica naprijed)');
  await page.click('#mj-next');
  provjera('mjesec je Siječanj 2027', (await page.textContent('#mj-tekst')) === 'Siječanj 2027');
  await napravi(page);
  r = await procitaj(page);
  provjera('sadržaj bajt po bajt', r.utf8 === hub3(7000, KLUB, 'HR00', '012027', 'Članarina 01/2027'), JSON.stringify(r.utf8));
  await natrag(page);

  console.log('Račun kluba, Drugo, hrvatska slova');
  await page.click('#vrsta-drugo');
  await page.fill('#iznos', '123,45');
  await page.fill('#opis', 'Žičara Đurđevac ČćŠš (test)');
  await page.fill('#poziv', '1-22-333');
  await napravi(page);
  r = await procitaj(page);
  provjera('sadržaj bajt po bajt (Ž Č Ć Š Đ u UTF-8)', r.utf8 === hub3(12345, KLUB, 'HR00', '1-22-333', 'Žičara Đurđevac ČćŠš (test)'), JSON.stringify(r.utf8));
  await natrag(page);

  console.log('Donacijski, brzi iznos 50 €');
  await page.click('#acct-don');
  provjera('početni poziv na broj je 202612', (await page.inputValue('#poziv')) === '202612');
  await page.click('[data-chip="50"]');
  await page.fill('#opis', 'Donacija Pahinski');
  await napravi(page);
  r = await procitaj(page);
  provjera('sadržaj bajt po bajt', r.utf8 === hub3(5000, DON, 'HR00', '202612', 'Donacija Pahinski'), JSON.stringify(r.utf8));
  await natrag(page);

  console.log('Donacijski, HR99');
  await page.selectOption('#model', 'HR99');
  provjera('poziv na broj onemogućen', await page.isDisabled('#poziv'));
  await napravi(page);
  r = await procitaj(page);
  provjera('sadržaj bajt po bajt, poziv prazan', r.utf8 === hub3(5000, DON, 'HR99', '', 'Donacija Pahinski'), JSON.stringify(r.utf8));
  await natrag(page);

  console.log('Provjere unosa (barkod se ne smije napraviti)');
  async function odbija(naziv, postavi, polje) {
    await page.click('#acct-klub'); await page.click('#vrsta-drugo');
    await page.fill('#iznos', '10'); await page.fill('#opis', 'Test'); await page.fill('#poziv', '1');
    await postavi();
    await page.click('#btn-napravi');
    const vidljiva = await page.isVisible('#err-' + polje);
    const rezultat = await page.isVisible('#v-rez');
    provjera(naziv, vidljiva && !rezultat);
    if (rezultat) await natrag(page);
  }
  await odbija('prazan iznos', () => page.fill('#iznos', ''), 'iznos');
  await odbija('iznos 0', () => page.fill('#iznos', '0'), 'iznos');
  await odbija('iznos s 3 decimale', () => page.fill('#iznos', '1,234'), 'iznos');
  await odbija('prazan opis', () => page.fill('#opis', ''), 'opis');
  await odbija('nedopušten znak € u opisu', () => page.fill('#opis', 'Uplata 10 €'), 'opis');
  await odbija('poziv s četiri skupine', () => page.fill('#poziv', '1-2-3-4'), 'poziv');
  await odbija('skupina od 13 znamenaka', () => page.fill('#poziv', '1234567890123'), 'poziv');

  console.log('Ostalo');
  provjera('nema zahtjeva prema vanjskim adresama', vanjski.length === 0, vanjski.join(', '));
  provjera('nema JavaScript grešaka', greskeJs.length === 0, greskeJs.join(' | '));

  await browser.close(); srv.close();
  console.log('\n' + prolazi + ' prolazi, ' + pada + ' pada');
  process.exit(pada ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
