// Finger, Bildgröße in echten Bildpunkten, Hinweis im Hochformat und Texteingabe. Gegenstück: BrowserHandy.cs. Aufruf nach dem Start: start(x, canvas).
const HOECHSTENS = 2.5;   // mehr echte Bildpunkte je Punkt bringen nichts, kosten aber Tempo
export function start(x, canvas) {
  globalThis.handy = x;
  const stil = document.createElement('style');
  stil.textContent = `html,body{position:fixed;inset:0;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;-webkit-tap-highlight-color:transparent}
#canvas{left:env(safe-area-inset-left,0px)!important;right:auto!important;width:calc(100% - env(safe-area-inset-left,0px) - env(safe-area-inset-right,0px))!important;top:env(safe-area-inset-top,0px)!important;bottom:auto!important;height:calc(100% - env(safe-area-inset-top,0px))!important;touch-action:none}
#drehen{position:fixed;inset:0;z-index:20;display:none;flex-direction:column;gap:22px;align-items:center;justify-content:center;background:#10151c;color:#dfe6ee;font:600 21px system-ui,sans-serif;touch-action:none}
#drehen i{width:56px;height:96px;border:4px solid #f0a63a;border-radius:12px;animation:dreh 2.4s ease-in-out infinite}@keyframes dreh{0%,25%{transform:rotate(0)}60%,100%{transform:rotate(-90deg)}}
#eingabe{position:fixed;inset:0;z-index:30;display:none;align-items:flex-start;justify-content:center;background:#0b0f15d0;padding-top:12px}
#eingabe form{display:flex;gap:8px;width:min(560px,86vw)}#eingabe input{flex:1;min-width:0;font:18px system-ui,sans-serif;padding:11px 12px;border-radius:9px;border:2px solid #f0a63a;background:#1a212b;color:#fff;outline:none;-webkit-user-select:text;user-select:text}
#eingabe button{font:600 17px system-ui,sans-serif;padding:0 18px;border:0;border-radius:9px;background:#f0a63a;color:#1a1408}#eingabe button[type=button]{background:#2a3340;color:#dfe6ee}`;
  document.head.append(stil);
  const drehen = document.createElement('div'); drehen.id = 'drehen'; drehen.innerHTML = '<i></i><span>Bitte das Handy quer halten</span>'; document.body.append(drehen);

  // ---- Bildgröße: echte Bildpunkte, folgt Drehen und Safari-Leisten
  const grob = matchMedia('(pointer: coarse)'); let w0 = 0, h0 = 0, warte = 0;
  const messen = () => {
    const hoch = grob.matches && innerHeight > innerWidth; drehen.style.display = hoch ? 'flex' : 'none'; if (hoch) return;
    const r = canvas.getBoundingClientRect(), wunsch = +new URLSearchParams(location.search).get('dpr') || HOECHSTENS, dpr = Math.min(devicePixelRatio || 1, wunsch), w = Math.round(r.width * dpr), h = Math.round(r.height * dpr);
    if (w < 50 || h < 50 || w === w0 && h === h0) return; if (!w0) x.Groesse(w - 1, h, dpr);   // hat die Leinwand schon diese Größe, übergeht raylib den ersten Aufruf
    w0 = w; h0 = h; x.Groesse(w, h, dpr);
  };
  const bald = () => { clearTimeout(warte); warte = setTimeout(messen, 60); setTimeout(messen, 400); setTimeout(messen, 1000); };
  addEventListener('resize', bald); addEventListener('orientationchange', bald); window.visualViewport?.addEventListener('resize', bald); grob.addEventListener?.('change', bald); messen();

  // ---- Finger: jede Änderung geht mit ihrer Uhrzeit an das Spiel, dort wird Tippen, Schieben, Rollen, Zoomen oder Halten daraus
  const melden = e => {
    e.preventDefault(); const r = canvas.getBoundingClientRect(), sx = canvas.width / r.width, sy = canvas.height / r.height, t = e.targetTouches, a = t[0], b = t[1], alter = Math.min(2, Math.max(0, (performance.now() - e.timeStamp) / 1000));
    x.Finger(t.length, a ? (a.clientX - r.left) * sx : 0, a ? (a.clientY - r.top) * sy : 0, b ? (b.clientX - r.left) * sx : 0, b ? (b.clientY - r.top) * sy : 0, alter);
  };
  for (const n of ['touchstart', 'touchmove', 'touchend', 'touchcancel']) canvas.addEventListener(n, melden, { passive: false, capture: true });
  addEventListener('pointermove', e => { if (e.pointerType === 'mouse') x.Maus(); }, { passive: true, capture: true });
  for (const n of ['gesturestart', 'gesturechange', 'gestureend', 'contextmenu']) document.addEventListener(n, e => e.preventDefault(), { passive: false });
  drehen.addEventListener('touchmove', e => e.preventDefault(), { passive: false });

  // ---- Texteingabe: nur ein echtes Eingabefeld öffnet auf dem Handy die Tastatur
  const feld = document.createElement('div'); feld.id = 'eingabe'; feld.innerHTML = '<form><input type="text" autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="done"><button type="submit">Fertig</button><button type="button">Zurück</button></form>'; document.body.append(feld);
  const form = feld.firstChild, ein = form.children[0]; let vorher = '';
  const zu = text => { feld.style.display = 'none'; ein.blur(); scrollTo(0, 0); x.Eingabe(text); bald(); };
  form.addEventListener('submit', e => { e.preventDefault(); zu(ein.value); }); form.children[2].addEventListener('click', () => zu(vorher)); feld.addEventListener('click', e => { if (e.target === feld) zu(ein.value); });
  globalThis.handyEingabe = (text, max) => { vorher = text; ein.value = text; ein.maxLength = max; feld.style.display = 'flex'; ein.focus(); ein.select(); };
}
