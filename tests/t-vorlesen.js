/* Test "Vorlesen" (js/mod/vorlesen.js): Zeilen je Buchstabenstand, Karte nach der Runde, ein ganzer Durchgang, Vergleich fuer Eltern. */
(function () {
    'use strict';
    var LB = window.LB;
    function T(t, ok) { LB.testlog(t, ok); }
    function pruef(t, ok) { LB.testlog(t, !!ok); return !!ok; }
    function q(s) { return document.querySelector(s); }
    function warte(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
    function tippe(el) { if (!el) { throw new Error('Element fehlt'); } el.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); el.dispatchEvent(new MouseEvent('click', { bubbles: true })); }
    async function bis(fn, ms) { var t = 0; while (!fn() && t < ms) { await warte(100); t += 100; } return fn(); }
    async function lauf() {
        var S = LB.stand, G = S.grapheme, I = LB.spiele.hol('vorlesen').intern, war = G.bekannt.slice(), n, z, vor, bad = [], p, t, r;
        [['wenig', 'm a l o i'], ['heft1', 'a m o i l u e s f'], ['heft2', 'a m o i l u e s f n w r t au p ei d'], ['alle', '']].forEach(function (x) {
            G.bekannt = x[1] ? x[1].split(' ') : LB.inhalt.alleZeichen(); z = I.zeilen();
            pruef(x[0] + ': ' + z.map(function (y) { return y.text; }).join(' · ') + '   (' + I.saetze().length + ' Saetze moeglich)', z.length === 5 && z.every(function (y) { return LB.lernen.lesbar(y.text); }) && z.some(function (y) { return y.art === 'name'; }) && z.some(function (y) { return y.art === 'satz'; }));
        });
        G.bekannt = war; S.zaehler.leseRunden = 3; S.akku = 0; S.vorlesen = null; S.bauplan = S.bauplan || { id: LB.belohnung.fehlend()[0], fort: 0, bedarf: 5 };
        LB.runde.abschluss(q('#buehne'), { spiel: 'kran', n: 5, selbst: 5, teile: [] }); await warte(200);
        p = Array.prototype.slice.call(document.querySelectorAll('.eg-eigen')).filter(function (x) { return /Robo-Show/.test(x.textContent); })[0];
        pruef('Karte "Robo-Show" auf dem Abschluss-Bildschirm', !!p); tippe(p); await warte(300);
        pruef('fuehrt zum Vorlesen (' + LB.app.aktuell() + ')', LB.app.aktuell() === 'vorlesen');
        vor = S.zaehler.lesemomente; tippe(q('.vl-da')); await warte(100);
        tippe(q('.vl-ja')); await warte(100); pruef('kein Durchtippen: der Knopf wartet kurz', S.zaehler.lesemomente === vor);
        for (n = 0; n < 5; n++) {
            await bis(function () { return q('.vl-ja') && !q('.vl-unten.warte'); }, 5000);
            p = q('.vl-zeile'); t = q('.vl-tafel'); if (p.getBoundingClientRect().width > t.getBoundingClientRect().width || p.scrollWidth > t.clientWidth || parseFloat(p.style.fontSize) < 44) { bad.push(p.textContent); }
            tippe(q(n === 1 ? '.vl-hilfe' : '.vl-ja')); await warte(1100);
        }
        await bis(function () { return q('.vl-weiter'); }, 3000);
        pruef('fuenf Zeilen passen auf die Tafel' + (bad.length ? ' – NICHT ' + bad : ''), !bad.length);
        pruef('fuenf Lesemomente, Akku +1, kein Feierabend-Zaehler', S.zaehler.lesemomente === vor + 5 && S.akku === 1 && S.zaehler.leseRunden === 3);
        pruef('vier allein, eine mit Hilfe gemerkt', I.stand().zeilen.length === 5 && I.stand().zeilen.filter(function (x) { return x.allein; }).length === 4);
        LB.runde.abschluss(q('#buehne'), { spiel: 'kran', n: 5, selbst: 5, teile: [] }); await warte(100);
        pruef('heute keine zweite Karte', !/Robo-Show/.test(q('.eg-karten').textContent));
        I.stand().zeilen = []; for (n = 0; n < 10; n++) { I.stand().zeilen.push({ t: LB.jetzt(), art: 'wort', id: 'x' + n, text: 'Wort' + n, allein: n < 5, n: 4, ok: 4 }); }
        r = I.bild(30); pruef('Vergleich: im Spiel sicher ' + r.sicher + ', davon allein ' + r.sicherAllein + ', auffaellig ' + r.nur.join(' '), r.sicher === 10 && r.sicherAllein === 5 && r.nur.length === 5 && /eher wiedererkannt/.test(LB.vorlesen.html(30)));
        LB.app.zeige('eltern', { test: true, id: 'auswertung' }); await bis(function () { return q('.vl-kasten'); }, 4000);
        pruef('steht in der Auswertung', !!q('.vl-kasten')); if (q('[data-vorlesen]')) { tippe(q('[data-vorlesen]')); await warte(200); }
        pruef('Knopf im Elternbereich startet es', LB.app.aktuell() === 'vorlesen');
        pruef('nie in der Auswahl der Einsaetze', !LB.spiele.lesespiele().some(function (g) { return g.id === 'vorlesen' || g.id === 'check'; }));
        pruef('keine Programmfehler ' + LB.fehler.join(' | '), !LB.fehler.length); T('ZU ENDE');
    }
    window.addEventListener('load', function () { setTimeout(function () { lauf().catch(function (e) { T('ABBRUCH ' + e.message + ' ' + String(e.stack).split('\n')[1], false); }); }, 700); });
})();
