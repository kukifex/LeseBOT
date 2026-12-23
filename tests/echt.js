/* Echtzeit-Probe (tools\Test-Echt.ps1): ein Kind faengt ganz neu an. Allererster Start → Eroeffnung → Funk-Check → Abschluss → Hangar,
   dann Seite neu laden: Ist alles noch da? Dazu Offline-Dienst, Startzeit und Bildrate in drei Spielen. Zwei Durchgaenge (vor / nach dem Neuladen). */
(function () {
    'use strict';
    var LB = window.LB, ZWEI = sessionStorage.getItem('echt') === '2';
    var K = ['m', 'a', 'l', 'o', 'i', 'e', 's', 'n', 't', 'r', 'u', 'd'];
    function T(t, ok) { LB.testlog(t, ok); }
    function pruef(t, ok) { LB.testlog(t, !!ok); return !!ok; }
    function q(s) { return document.querySelector(s); }
    function qa(s) { return Array.prototype.slice.call(document.querySelectorAll(s)); }
    function warte(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
    function tippe(el) { if (!el) { throw new Error('Element fehlt'); } el.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); el.dispatchEvent(new MouseEvent('click', { bubbles: true })); }
    async function bis(fn, ms) { var t = 0; while (!fn() && t < ms) { await warte(50); t += 50; } return fn(); }
    /* Bilder je Sekunde und laengste Pause ueber ms Millisekunden */
    function bildrate(ms) {
        return new Promise(function (fertig) {
            var n = 0, start = performance.now(), letzt = start, max = 0;
            requestAnimationFrame(function f(t) { n += 1; max = Math.max(max, t - letzt); letzt = t; if (t - start < ms) { requestAnimationFrame(f); } else { fertig({ fps: Math.round(n / (t - start) * 1000), max: Math.round(max) }); } });
        });
    }
    async function eins() {
        var S = LB.stand, j, n = 0, t0 = Date.now();
        pruef('Seite bereit nach ' + Math.round(performance.now()) + ' ms', performance.now() < 6000);
        pruef('allererster Start: Eltern-Wahl (' + LB.app.aktuell() + '), Speicher da', LB.app.aktuell() === 'start' && !LB.speicher.ohneDb());
        tippe(q('[data-w="spiel"]')); await bis(function () { return LB.app.aktuell() === 'intro'; }, 2000);
        pruef('dann die Eroeffnung', LB.app.aktuell() === 'intro'); await warte(700); tippe(q('.intro')); await bis(function () { return LB.app.aktuell() === 'check'; }, 3000);
        pruef('dann der Funk-Check', LB.app.aktuell() === 'check');
        while (LB.app.aktuell() === 'check' && q('.fc-spiel') && n < 60) {
            await bis(function () { j = LB.check.jetzt(); return !j || !j.zu; }, 6000);
            j = LB.check.jetzt(); if (!j) { break; }
            tippe(K.indexOf(j.q.z) >= 0 ? qa('.fc-taste').filter(function (x) { return x.dataset.t === j.q.z; })[0] : q('.fc-weiss')); n += 1; await warte(60);
        }
        await bis(function () { return q('.fc-ende'); }, 4000);
        pruef(n + ' Bilder in ' + Math.round((Date.now() - t0) / 1000) + ' s, gefunden: ' + S.grapheme.bekannt.join(' '), S.grapheme.bekannt.slice().sort().join() === K.slice().sort().join());
        tippe(q('.fc-ende .knopf')); await warte(500); tippe(q('[data-w]')); await warte(500);
        for (n = 0; n < 5 && LB.app.aktuell() !== 'hangar'; n++) { T('Zwischenbild: ' + LB.app.aktuell()); LB.app.zeige('hangar'); await warte(300); }
        pruef('im Hangar', !!q('.hangar'));
        LB.speicher.sichern(true); await warte(1200);
        sessionStorage.setItem('echt', '2'); sessionStorage.setItem('echtMomente', String(S.zaehler.leseRunden)); location.reload();
    }
    async function zwei() {
        var S = LB.stand, r, ev, i, id, reg;
        pruef('nach dem Neuladen: Zeichen, Runde und Eroeffnung sind gespeichert', S.grapheme.bekannt.length === K.length && S.zaehler.leseRunden === 1 && !!S.gesehen.intro && LB.app.aktuell() !== 'start');
        ev = await LB.speicher.ereignisse();
        pruef('Ereignisse gespeichert: ' + ev.length + ', davon Funk-Check ' + ev.filter(function (e) { return e.typ === 'check'; }).length, ev.filter(function (e) { return e.typ === 'check' && e.was === 'antwort'; }).length >= 15);
        if ('serviceWorker' in navigator) { reg = await Promise.race([navigator.serviceWorker.ready, warte(12000)]); pruef('Offline-Dienst laeuft', !!(reg && reg.active)); r = await caches.keys(); T('Zwischenspeicher: ' + r.join(', ')); }
        LB.app.ohneZwischen = true;
        for (i = 0; i < 4; i++) {
            id = ['hangar', 'namen', 'jetpack', 'kran'][i]; LB.app.zeige(id); await warte(700); if (id === 'jetpack' && q('.sp-feld')) { tippe(q('.sp-feld')); }
            r = await bildrate(2500); pruef('Bildrate ' + id + ': ' + r.fps + ' Bilder/s, laengste Pause ' + r.max + ' ms (dieser Rechner, ohne Grafikkarte)', r.fps >= 15);
        }
        LB.app.zeige('hangar'); await warte(300);
        pruef('keine Programmfehler ' + LB.fehler.join(' | '), !LB.fehler.length); sessionStorage.clear(); T('ZU ENDE');
    }
    window.addEventListener('load', function () { (async function () {
        try { await bis(function () { return LB.stand && LB.app.aktuell(); }, 8000); await (ZWEI ? zwei() : eins()); } catch (e) { T('ABBRUCH ' + e.message + ' ' + String(e.stack).split('\n')[1], false); }
    })(); });
})();
