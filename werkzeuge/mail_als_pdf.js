// Mail (HTML oder Text) als PDF speichern – mit Kopfzeile, ohne JavaScript, ohne Netzwerk.
// Aufruf: node mail_als_pdf.js <meta.json> <body.html|body.txt> <ausgabe.pdf>
// meta.json: {"von","an","datum","betreff","anhaenge":[namen],"konto"}
const fs = require('fs');
const { chromium } = require('playwright');
const [metaPfad, bodyPfad, ausgabe] = process.argv.slice(2);
const meta = JSON.parse(fs.readFileSync(metaPfad, 'utf8'));
const e = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const roh = fs.readFileSync(bodyPfad, 'utf8');
const koerper = bodyPfad.endsWith('.html') ? roh : `<pre style="white-space:pre-wrap;font-family:inherit">${e(roh)}</pre>`;
const anh = (meta.anhaenge || []).map(e).join(', ') || '–';
const seite = `<!doctype html><html><head><meta charset="utf-8"><style>
 body{font-family:Arial,Helvetica,sans-serif;font-size:11pt;color:#222}
 .kopf{border:1px solid #bbb;border-radius:6px;padding:10px 12px;margin-bottom:14px;background:#f6f6f6}
 .kopf table{border-collapse:collapse;width:100%} .kopf td{padding:2px 6px;vertical-align:top;font-size:10pt}
 .kopf td:first-child{font-weight:bold;width:80px;color:#555} .betreff{font-size:13pt;font-weight:bold;margin:0 0 8px}
 .inhalt img{max-width:100%} .fuss{margin-top:18px;font-size:8pt;color:#888;border-top:1px solid #ddd;padding-top:6px}
</style></head><body>
<div class="kopf"><div class="betreff">${e(meta.betreff)}</div><table>
<tr><td>Von</td><td>${e(meta.von)}</td></tr><tr><td>An</td><td>${e(meta.an)}</td></tr>
<tr><td>Datum</td><td>${e(meta.datum)}</td></tr><tr><td>Anhänge</td><td>${anh}</td></tr>
<tr><td>Konto</td><td>${e(meta.konto)}</td></tr></table></div>
<div class="inhalt">${koerper}</div>
<div class="fuss">Gespeichert von Tagesbuddy. Bilder aus dem Internet wurden aus Datenschutzgründen nicht geladen.</div>
</body></html>`;
(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ javaScriptEnabled: false, offline: true });
  const page = await ctx.newPage();
  await page.route('**/*', (r) => (r.request().url().startsWith('data:') ? r.continue() : r.abort()));
  await page.setContent(seite, { waitUntil: 'load' });
  await page.pdf({ path: ausgabe, format: 'A4', printBackground: true, margin: { top: '16mm', bottom: '16mm', left: '14mm', right: '14mm' } });
  await browser.close();
  console.log('ok', ausgabe);
})();
