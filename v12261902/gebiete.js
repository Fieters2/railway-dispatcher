// Karten der Regionen: Jede liegt in einem eigenen Paket und kommt erst, wenn das Spiel sie braucht. Einmal geholt, bleibt sie auf dem Gerät (Cache Storage).
// Die Dateinamen tragen eine Prüfsumme, eine geänderte Karte hat also einen neuen Namen.
const LAGER = 'railway-gebiete'; let x = null, liste = null; const laufend = new Map();
export const starten = spiel => { x = spiel; };
const lesen = () => liste ??= fetch(new URL('./gebiete.json', import.meta.url)).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).catch(e => { liste = null; throw e; });
const lager = async () => { try { return await caches.open(LAGER); } catch { return null; } };

async function bytes(id, meld) {
  const g = (await lesen())[id]; if (!g) throw new Error('unbekannt: ' + id); const url = new URL(g.datei, import.meta.url).href, l = await lager();
  const da = await l?.match(url).catch(() => null); if (da) return new Uint8Array(await da.arrayBuffer());
  const r = await fetch(url); if (!r.ok) throw new Error(url + ' ' + r.status); const aus = new Uint8Array(g.groesse); let n = 0;
  for (const q = r.body.getReader(); ;) { const { done, value } = await q.read(); if (done) break; if (n + value.length > aus.length) throw new Error('Größe stimmt nicht'); aus.set(value, n); n += value.length; meld(n / g.groesse, g.groesse / 1e6); }
  if (n !== g.groesse) throw new Error('unvollständig');
  if (l) try { for (const alt of await l.keys()) if (alt.url !== url && alt.url.split('/').pop().startsWith(id + '-')) await l.delete(alt); await l.put(url, new Response(aus, { headers: { 'content-type': 'application/octet-stream' } })); } catch (e) { console.warn('Karte nicht abgelegt: ' + e); }
  return aus;
}
/// Vom Spiel gerufen; das Ergebnis kommt über GebietDa oder GebietFehler zurück.
export function holen(id) {
  const meld = (a, mb) => x.GebietStand(id, a, mb);
  (laufend.get(id) ?? bytes(id, meld)).then(b => { laufend.delete(id); x.GebietDa(id, b); }).catch(e => { laufend.delete(id); console.warn('KARTE ' + id + ': ' + e); x.GebietFehler(id, String(e)); });
}
/// Nach dem Start schon die Karte holen, die meistens gebraucht wird.
export function vorab(id) { if (!laufend.has(id)) { const p = bytes(id, () => { }); p.catch(() => laufend.delete(id)); laufend.set(id, p); } }
