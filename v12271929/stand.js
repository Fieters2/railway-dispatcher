// Spielstände, Einstellungen und Profil im Browser ablegen (IndexedDB). Das Spiel schreibt wie gewohnt Dateien; hier wird nur Geändertes gesichert.
const DB = 'railway-dispatcher', LAGER = 'dateien'; let db = null, bekannt = new Map(), x = null, laeuft = null;
export const lage = { ok: null, gesichert: 0 };

const oeffnen = () => new Promise((ja, nein) => { const q = indexedDB.open(DB, 1); q.onupgradeneeded = () => q.result.createObjectStore(LAGER, { keyPath: 'name' }); q.onsuccess = () => ja(q.result); q.onerror = () => nein(q.error); });
const tat = (art, f) => new Promise((ja, nein) => { const t = db.transaction(LAGER, art), r = f(t.objectStore(LAGER)); t.oncomplete = () => ja(r?.result); t.onerror = t.onabort = () => nein(t.error); });
const liste = () => new Map(x.Dateien().split(';').filter(Boolean).map(z => { const i = z.lastIndexOf('|'); return [z.slice(0, i), +z.slice(i + 1)]; }));

/// Beim Start: alles Gesicherte zurück in das Dateisystem des Spiels.
export async function zurueckholen(spiel) {
  x = spiel;
  try { db = await oeffnen(); for (const d of await tat('readonly', l => l.getAll())) x.Schreiben(d.name, new Uint8Array(d.inhalt), d.zeit); bekannt = liste(); lage.ok = true; }
  catch (e) { console.warn('Spielstände bleiben nur bis zum Schließen der Seite: ' + e); db = null; lage.ok = false; }
}
/// Geänderte Dateien ablegen, gelöschte entfernen.
export function sichern() {
  if (!db || laeuft) return laeuft; const jetzt = liste(), neu = [...jetzt].filter(([n, z]) => bekannt.get(n) !== z), weg = [...bekannt.keys()].filter(n => !jetzt.has(n)); if (!neu.length && !weg.length) return null;
  const saetze = neu.map(([name, zeit]) => ({ name, zeit, inhalt: x.Lesen(name).slice().buffer }));
  return laeuft = tat('readwrite', l => { saetze.forEach(s => l.put(s)); weg.forEach(n => l.delete(n)); }).then(() => { bekannt = jetzt; lage.gesichert++; }, e => console.warn('Sichern fehlgeschlagen: ' + e)).finally(() => laeuft = null);
}
export function starten() {
  setInterval(sichern, 3000); setInterval(() => { if (!document.hidden && x.Autosichern()) sichern(); }, 180000);
  const weg = () => { try { x.Autosichern(); sichern(); } catch { } }; addEventListener('pagehide', weg); document.addEventListener('visibilitychange', () => { if (document.hidden) weg(); });
  navigator.storage?.persist?.().catch(() => { });
}
/// Einen Spielstand als Datei einlesen (Knopf im Startmenü). Auf dem Handy öffnet sich die Auswahl nur aus einem echten Knopf der Seite heraus, nicht aus dem Spielbild.
export function waehlen() {
  const e = document.createElement('input'); e.type = 'file'; e.accept = '.json,application/json'; e.style.display = 'none'; document.body.append(e);
  e.onchange = async () => { const f = e.files[0]; e.remove(); if (f && x.Einlesen(f.name, new Uint8Array(await f.arrayBuffer()))) sichern(); }; e.oncancel = () => e.remove();
  if (matchMedia('(pointer: coarse)').matches) fragen('Spielstand einlesen', 'Eine Datei, die du mit „Spielstand teilen“ gesichert hast.', ['Datei wählen', () => e.click()], ['Abbrechen', () => e.remove()]); else e.click();
}
/// Einen Spielstand aus dem Spiel geben (Knopf im Menü): über das Teilen-Fenster des Geräts, sonst als Datei herunterladen.
export function ausgeben(name) {
  const datei = new File([x.Lesen(name).slice()], name.split('/').pop(), { type: 'application/json' });
  const laden = () => { const a = document.createElement('a'), u = URL.createObjectURL(datei); a.href = u; a.download = datei.name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000); };
  if (!navigator.canShare?.({ files: [datei] })) { laden(); return; }
  // Das Teilen-Fenster geht nur unmittelbar nach einem Fingertipp auf. Reicht dem Browser der Tipp im Spiel nicht, fragt die Seite mit einem eigenen Knopf nach.
  const teile = sonst => navigator.share({ files: [datei] }).catch(e => { if (e.name !== 'AbortError') sonst(e); });
  teile(e => { if (e.name === 'NotAllowedError') fragen('Spielstand teilen', datei.name, ['Teilen', () => teile(laden)], ['Als Datei laden', laden], ['Abbrechen']); else laden(); });
}
/// Kleines Fenster der Seite über dem Spiel; der erste Knopf ist hervorgehoben.
function fragen(titel, text, ...knoepfe) {
  const f = document.createElement('div'), b = document.createElement('div'); f.id = 'fragen'; b.append(Object.assign(document.createElement('b'), { textContent: titel }), Object.assign(document.createElement('span'), { textContent: text }));
  for (const [s, tut] of knoepfe) { const k = Object.assign(document.createElement('button'), { textContent: s }); k.onclick = () => { f.remove(); tut?.(); }; b.append(k); } f.append(b); document.body.append(f);
}
