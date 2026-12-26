// Start der Browserfassung: Programm und Datenpaket laden, Spielstände zurückholen, dann je Bild einmal ins Spiel.
import { dotnet } from './framework/dotnet.js';
import * as stand from './stand.js';
import * as gebiete from './gebiete.js';

const $ = id => document.getElementById(id), text = $('text'), balken = document.querySelector('#balken i'), lade = $('lade'), canvas = $('canvas');
const zeig = (s, a) => { text.textContent = s; balken.style.width = Math.round(a * 100) + '%'; };
const luft = () => new Promise(r => setTimeout(r, 30));
const t0 = performance.now(), mess = window.mess = { schritte: {}, bilder: 0, bild: 0 }, merk = n => mess.schritte[n] = Math.round(performance.now() - t0);
const fehler = e => { console.error('ABSTURZ ' + (e?.stack ?? e)); mess.fehler = String(e); lade.style.display = 'flex'; zeig('Das Spiel ist stehen geblieben. Bitte die Seite neu laden, der letzte Spielstand ist gesichert. (' + e + ')', 1); };

/// Datei mit Fortschritt laden.
async function hole(url, meld) {
  const r = await fetch(url); if (!r.ok) throw new Error(url + ' ' + r.status); const soll = +r.headers.get('content-length') || 9e6, teile = []; let n = 0;
  for (const l = r.body.getReader(); ;) { const { done, value } = await l.read(); if (done) break; teile.push(value); n += value.length; meld(Math.min(1, n / soll)); }
  const aus = new Uint8Array(n); let i = 0; for (const t of teile) { aus.set(t, i); i += t.length; } return aus;
}

try {
  let pa = 0, da = 0; const lad = () => zeig('Spiel wird geladen', 0.05 + 0.6 * pa + 0.15 * da);
  let daten = hole(new URL('./daten.bin', import.meta.url).href, a => { da = a; lad(); }); daten.catch(() => { });
  const rt = await dotnet.withApplicationCulture('de-DE').withEnvironmentVariable('MONO_INTERPRETER_OPTIONS', '-precise')      // ohne das stürzt die Speicherbereinigung von .NET 10 ab
    .withModuleConfig({ canvas, onDownloadResourceProgress: (l, t) => { pa = t ? l / t : 0; lad(); } }).create();
  // Das Spiel zeichnet oft nur die Karte neu (Regel HY-4), der Rest muss vom vorigen Bild stehen bleiben
  const holen = canvas.getContext.bind(canvas); canvas.getContext = (art, wahl) => holen(art, { ...wahl, preserveDrawingBuffer: true });
  merk('programm'); rt.Module.canvas = canvas;
  rt.setModuleImports('main.js', { dateiWaehlen: () => stand.waehlen(), standAusgeben: name => stand.ausgeben(name), gebietHolen: id => gebiete.holen(id) });
  const x = (await rt.getAssemblyExports(rt.getConfig().mainAssemblyName)).BrowserStart; let zip = await daten; daten = null; merk('daten');
  await rt.runMain(rt.getConfig().mainAssemblyName, []); zeig('Karte wird ausgepackt', 0.85); await luft();
  x.Paket(zip); zip = null; merk('ausgepackt'); await stand.zurueckholen(x); merk('staende'); zeig('Spiel startet', 0.95); await luft();
  gebiete.starten(x); x.Start(); (await import('./finger.js')).start((await rt.getAssemblyExports(rt.getConfig().mainAssemblyName)).BrowserHandy, canvas); merk('start'); window.spiel = { x, rt, stand };
  const bild = () => {
    let ende = false; const a = performance.now(); try { ende = x.Bild(); } catch (e) { fehler(e); return; }
    mess.bild = mess.bild * 0.95 + 0.05 * (performance.now() - a); if (++mess.bilder === 2) { lade.style.display = 'none'; merk('erstesBild'); stand.starten(x); gebiete.vorab('mv'); }
    if (!ende) requestAnimationFrame(bild);
  };
  requestAnimationFrame(bild);
} catch (e) { console.error(e); mess.fehler = String(e); zeig('Das Spiel lässt sich hier nicht starten: ' + e, 1); }
