/* Test "Laser-Naht" (js/spiele/naht.js) und die Buchstabenwege (js/mod/spur.js): Alle Buchstaben mit kuenstlichen Fingern nachfahren,
   freie Schrift erkennen und unterscheiden, dann eine ganze Runde mit echten Zeiger-Ereignissen.
   Aufruf: Test-Spiele.ps1 -Nur naht     Nur ansehen: dev.html?demo=dez&schirm=hangar&mit=tests/t-naht.js&halt=spur|frei|wort|raten&z=a */
(function () {
    'use strict';
    var LB = window.LB, P = new URLSearchParams(location.search), gesprochen = [], keim = 7;
    LB.ton.hatStimme = function () { return true; };
    LB.ton.sprich = function (t) { gesprochen.push(String(t)); };
    function pruef(t, ok) { LB.testlog(t, !!ok); return !!ok; }
    function T(t) { LB.testlog(t); }
    function q(s) { return document.querySelector(s); }
    function qa(s) { return Array.prototype.slice.call(document.querySelectorAll(s)); }
    function warte(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
    async function bis(fn, ms) { var t = 0; while (!fn() && t < ms) { await warte(100); t += 100; } return fn(); }
    function tippe(el) { if (!el) { throw new Error('Element fehlt'); } el.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); el.dispatchEvent(new MouseEvent('click', { bubbles: true })); }
    function zu() { keim = (keim * 16807) % 2147483647; return keim / 2147483647; }      /* fester Zufall: jeder Lauf gleich */
    function wackel(w) { return (zu() * 2 - 1) * w; }
    function I() { return LB.spiele.hol('naht').intern; }
    var ALLE = Object.keys(LB.spur.KLEIN).concat(Object.keys(LB.spur.GROSS));

    /* Finger: alle n Punkte ein Ereignis, Zittern z, Versatz v */
    function finger(pts, n, z, v) { var a = [], i; for (i = 0; i < pts.length; i += n) { a.push([pts[i][0] + wackel(z) + v[0], pts[i][1] + wackel(z) + v[1]]); } a.push([pts[pts.length - 1][0] + wackel(z) + v[0], pts[pts.length - 1][1] + wackel(z) + v[1]]); return a; }
    function fahre(z, striche, n, zitter, v) {
        var F = LB.spur.fuehrer(z), ab = 0, dn = 0, max = 0;
        striche.forEach(function (s) {
            var f = finger(s, n, zitter, v), r;
            if (F.fertig()) { return; }
            r = F.unten(f[0]); if (r.daneben) { dn += 1; }
            f.slice(1).forEach(function (p) { r = F.zieh(p); if (r.ab) { ab += 1; } if (F.jetzt()) { max = Math.max(max, F.jetzt().i); } });
            F.hoch();
        });
        return { ok: F.fertig(), ab: ab, dn: dn, bis: F.jetzt() ? F.jetzt().i + '/' + F.jetzt().pts.length : 'nichts (' + max + ')' };
    }
    function wege() {
        var arten = { 'genau': [1, 0, [0, 0]], 'schnell (alle 8)': [4, 0, [0, 0]], 'zittrig': [3, 4, [0, 0]], 'daneben 7': [2, 1.5, [5, 5]], 'daneben links': [2, 1.5, [-6, -3]] };
        Object.keys(arten).forEach(function (n) {
            var a = arten[n], schlecht = [];
            ALLE.forEach(function (z) {
                LB.spur.hol(z).wege.forEach(function (w, i) {
                    var s = w.map(function (x) { return x.pts; }), r = fahre(z, s, a[0], a[1], a[2]), r2;
                    if (!r.ok || r.ab || r.dn) { schlecht.push(z + (i || '') + (r.ok ? '' : ' offen') + (r.ab ? ' ab' + r.ab : '') + (r.dn ? ' dn' + r.dn : '')); }
                    /* Striche rueckwaerts gereiht, Querstriche von rechts */
                    for (var k = 0; k < 5; k++) { r2 = fahre(z, s, a[0], a[1], a[2]); if (!r2.ok) { schlecht.push(z + (i || '') + ' Lauf ' + k + ' bis ' + r2.bis); } }
                    r2 = fahre(z, w.slice().reverse().map(function (x) { return x.hin ? x.pts.slice().reverse() : x.pts; }), a[0], a[1], a[2]);
                    if (!r2.ok) { schlecht.push(z + (i || '') + ' andere Reihenfolge'); }
                });
            });
            pruef('nachfahren ' + n + ': alle ' + ALLE.length + ' Zeichen' + (schlecht.length ? ' – ' + schlecht.join(', ') : ''), !schlecht.length);
        });
        var F = LB.spur.fuehrer('l'), r; F.unten([10, 0]); F.zieh([10, 30]); r = F.zieh([60, 40]);
        pruef('weit neben der Rille: abgerutscht, nichts verloren', r.ab && F.jetzt() && F.jetzt().i > 8 && F.jetzt().i < 25);
        F.hoch(); r = F.unten([10, 34]); pruef('nach dem Abrutschen dort weiter', r.los && !r.daneben);
        F = LB.spur.fuehrer('l'); r = F.unten([10, 95]); pruef('unten anfangen geht nicht (von oben nach unten)', r.daneben);
        F = LB.spur.fuehrer('o'); F.unten([34, 42]); LB.spur.hol('o').wege[0][0].pts.slice().reverse().forEach(function (p) { F.zieh(p); }); pruef('o falsch herum gilt nicht', !F.fertig());
    }
    /* Kinderhand: gestreckt, geneigt, zittrig, Enden zu lang oder zu kurz */
    function hand(z, w, staerke) {
        var sx = 1 + wackel(0.2 * staerke), nei = wackel(0.18 * staerke), dreh = wackel(0.09 * staerke), a1 = zu() * 6, a2 = zu() * 6;
        return LB.spur.hol(z).wege[w].map(function (s) {
            var vx = wackel(5 * staerke), vy = wackel(5 * staerke), p = s.pts.slice(Math.floor(zu() * 3 * staerke), s.pts.length - Math.floor(zu() * 4 * staerke) || undefined);
            if (!p.length) { p = s.pts; }
            return p.map(function (q, i) {
                var x = q[0] + vx + Math.sin(i / 7 + a1) * 2.4 * staerke, y = q[1] + vy + Math.sin(i / 9 + a2) * 2.4 * staerke;
                x = x * sx - (y - 50) * nei; return [x * Math.cos(dreh) - y * Math.sin(dreh), x * Math.sin(dreh) + y * Math.cos(dreh)];
            });
        });
    }
    function frei() {
        var ja = 0, n = 0, nein = {}, falsch = {}, fn = 0, fa = 0, i, tmax = 0;
        ALLE.forEach(function (z) {
            for (i = 0; i < 12; i++) {
                var w = i % LB.spur.hol(z).wege.length, t0 = performance.now(), e = LB.spur.pruefe(hand(z, w, 1), z);
                tmax = Math.max(tmax, performance.now() - t0);
                n += 1; if (e.ok) { ja += 1; } else { nein[z + '→' + e.best] = (nein[z + '→' + e.best] || 0) + 1; }
            }
        });
        T('   nicht erkannt: ' + Object.keys(nein).map(function (k) { return k + '×' + nein[k]; }).join(' '));
        pruef('freie Schrift erkannt: ' + ja + ' von ' + n, ja / n >= 0.95);
        ALLE.forEach(function (z) {
            var s = hand(z, 0, 0.6);
            ALLE.forEach(function (y) { if (!LB.spur.gleichwertig(z, y)) { fn += 1; if (LB.spur.pruefe(s, y).ok) { fa += 1; falsch[z + ' als ' + y] = 1; } } });
        });
        T('   verwechselt: ' + Object.keys(falsch).join(', '));
        pruef('fremde Buchstaben angenommen: ' + fa + ' von ' + fn, fa / fn < 0.006);
        pruef('gespiegelte und verdrehte fallen auf (b d p q, n u, m w)', ['bd', 'db', 'pq', 'qp', 'bp', 'dq', 'nu', 'un', 'mw', 'MW', 'ei', 'ae'].every(function (p) { return !LB.spur.pruefe(hand(p.charAt(0), 0, 0.3), p.charAt(1)).ok; }));
        pruef('Kritzel, Strich, Punkt gelten nicht als a', !LB.spur.pruefe([[[0, 0], [90, 90], [0, 80], [80, 0], [10, 40], [90, 50]]], 'a').ok && !LB.spur.pruefe([[[0, 0], [0, 90]]], 'a').ok && !LB.spur.pruefe([[[5, 5]]], 'a').ok);
    }
    function stoff() {
        var G = LB.stand.grapheme, war = G.bekannt.slice(), bsp;
        [['Start', LB.inhalt.fibel().slice(0, 5)], ['Heft 1', LB.inhalt.bisZeichen('f')], ['bis T', LB.inhalt.bisZeichen('t')], ['bis D', LB.inhalt.bisZeichen('d')], ['alle', LB.inhalt.alleZeichen()]].forEach(function (m) {
            G.bekannt = m[1].slice(); var L = I().liste(), schlecht = [];
            L.forEach(function (x) { x.w.forEach(function (w) {
                if (!LB.lernen.lesbar(w.text)) { schlecht.push('nicht lesbar ' + w.text); }
                if (x.text === x.text.toLowerCase() ? I().einzeln(w.text, x.text) < 1 : w.text.charAt(0) !== x.text) { schlecht.push(x.text + ' in ' + w.text); }
            }); });
            bsp = L.map(function (x) { return x.text; }).join('');
            pruef(m[0] + ': ' + L.length + ' Buchstaben (' + bsp + '), kurze Wörter ' + I().kurze().length + (schlecht.length ? ' – ' + schlecht.slice(0, 4).join('; ') : ''), !schlecht.length && L.length >= (m[0] === 'Start' ? 4 : 10));
        });
        G.bekannt = LB.inhalt.alleZeichen();
        pruef('mitten in au, sch, ie, ck gilt nicht', I().einzeln('Haus', 'u') < 0 && I().einzeln('Tasche', 'c') < 0 && I().einzeln('Maus', 's') === 3 && I().einzeln('Pirat', 'i') === 1);
        G.bekannt = war;
    }

    /* ---------- im Spiel ---------- */
    function j() { return I().jetzt(); }
    function ev(art, p, id) { var b = j().blech; b.dispatchEvent(new PointerEvent(art, { bubbles: true, cancelable: true, pointerId: id || 5, pointerType: 'touch', clientX: p[0], clientY: p[1] })); }
    function schirm(p) { var m = j().svg.getScreenCTM(), x = j().zeichen[j().dran].x; return [m.a * (p[0] + x) + m.e, m.d * p[1] + m.f]; }
    async function zieh(pts, schnell) {
        var i, s = pts.map(schirm), schritt = schnell || 5;
        ev('pointerdown', s[0]);
        for (i = schritt; i < s.length; i += schritt) { ev('pointermove', s[i]); if (i % 20 === 0) { await warte(16); } }
        ev('pointermove', s[s.length - 1]); ev('pointerup', s[s.length - 1]);
    }
    async function zeichne(z) { var w = LB.spur.hol(z).wege[0], i; for (i = 0; i < w.length; i++) { await zieh(w[i].pts); await warte(30); } }
    function schau(wo) {
        var bad = [], b = j().blech.getBoundingClientRect(), m = j().svg.getScreenCTM(), z = j().zeichen, e = z[z.length - 1], re = m.a * (e.x + LB.spur.hol(e.z).b) + m.e, li = m.a * z[0].x + m.e;
        if (li < b.left + 10 || re > b.right - 10) { bad.push('Buchstabe ragt hinaus'); }
        if (m.d * 142 + m.f > b.bottom || m.d * -20 + m.f < b.top) { bad.push('Höhe'); }
        if (m.a < (j().art === 'wort' ? 1.3 : 2)) { bad.push('zu klein ' + m.a.toFixed(2)); }
        qa('.nt-leiste button, .nt-b').forEach(function (k) { var r = k.getBoundingClientRect(); if (r.width && (r.right > innerWidth + 1 || r.bottom > innerHeight + 1 || Math.min(r.width, r.height) < 88)) { bad.push(k.className + ' ' + Math.round(r.width) + 'x' + Math.round(r.height)); } });
        pruef(wo + ': alles im Bild, Rille ' + Math.round(18 * m.a) + ' px breit' + (bad.length ? ' – ' + bad.join(', ') : ''), !bad.length);
    }
    async function dran(n) { var x = await bis(function () { var y = j(); return y && y.a && !y.zu && qa('.rd-fort .voll').length === n ? y : null; }, 9000); if (!x) { throw new Error('Moment ' + n + ' kommt nicht'); } return x; }
    async function runde() {
        var x, z, vor, n = LB.stand.einstellungen.runde, i;
        LB.stand.gesehen.naht = 1; LB.stand.naht = { b: {} };
        LB.app.zeige('naht'); x = await dran(0); schau('nachfahren'); z = x.ziel.text;
        pruef('Wort hat eine Lücke, der Buchstabe steht nirgends', !!q('.nt-wort i') && q('.nt-wort').textContent.length === x.wort.text.length - 1);
        await bis(function () { return j().demo; }, 3000); pruef('erstes Mal: ein Funke macht es vor', j().demo);
        await zeichne(z); await warte(200);
        pruef(z + ' nachgefahren: Schild ganz, Wort steht da', j().zu && q('.nt-blech.fertig') && q('.nt-wort').textContent === x.wort.text && I().buch(z).gut === 1);
        /* abrutschen */
        x = await dran(1); z = x.ziel.text; vor = LB.stand.zaehler.lesemomente;
        for (i = 0; i < 4; i++) { var p0 = LB.spur.hol(z).wege[0][0].pts; ev('pointerdown', schirm(p0[0])); ev('pointermove', schirm(p0[8])); ev('pointermove', schirm([p0[8][0] + 90, p0[8][1] - 60])); ev('pointerup', schirm([400, 0])); await warte(120); }
        pruef('viermal abgerutscht: nicht mehr "allein", aber weiter spielbar', j().ab >= 4 && j().a.hilfe && !j().zu);
        await zeichne(z); await warte(200); pruef('danach fertig, Schritt bleibt', j().zu && I().buch(z).gut === 0);
        /* aus dem Kopf: alle auf Schritt 3 */
        I().liste().forEach(function (l) { I().buch(l.text).gut = 3; });
        x = await dran(2); pruef('dritter Schritt: ohne Rille', x.art === 'frei' && !qa('.nt-rille').length); schau('aus dem Kopf'); z = x.ziel.text;
        tippe(q('.nt-ok')); await warte(100); pruef('leeres Blech: nichts passiert', !j().zu && j().a.versuche === 0);
        await zeichne(z); await warte(100); tippe(q('.nt-ok')); await warte(200);
        pruef(z + ' aus dem Kopf erkannt', j().zu && !!q('.nt-blech.fertig') && I().buch(z).gut === 4);
        x = await dran(3); z = x.ziel.text;
        await zieh([[0, 0], [80, 90], [0, 90], [80, 0], [10, 50], [90, 40]], 1); tippe(q('.nt-ok')); await warte(300);
        pruef('Kritzel: Rille erscheint, keine Panne', j().art === 'spur' && qa('.nt-rille').length > 0 && !j().zu && I().buch(z).gut === 1);
        await zeichne(z); await warte(200); pruef('mit Rille zu Ende', j().zu && !!q('.nt-blech.fertig'));
        /* Wort */
        x = await dran(n - 1); pruef('letzter Moment: ganzes Wort ' + x.wort.text, x.art === 'wort' && x.zeichen.length === x.wort.text.length); schau('Wort');
        for (i = 0; i < x.wort.text.length; i++) { await bis(function () { return !j().zu && j().dran === i; }, 3000); await zeichne(x.wort.text.charAt(i)); await warte(100); }
        await bis(function () { return qa('.nt-b').length === 3; }, 3000); schau('Bilder');
        pruef('Wort ganz: drei Bilder zur Wahl, noch nichts vorgelesen', qa('.nt-b').length === 3 && gesprochen.indexOf(x.wort.text) < 0);
        vor = j().a.optionen; i = vor.map(function (o) { return o.ok; }).indexOf(false); tippe(qa('.nt-b')[i]); await warte(200); pruef('falsches Bild fällt weg', qa('.nt-b')[i].classList.contains('weg') && !q('.nt-b.da'));
        tippe(qa('.nt-b')[vor.map(function (o) { return o.ok; }).indexOf(true)]); await warte(200); pruef('richtiges Bild', !!q('.nt-b.da'));
        await bis(function () { return q('.ergebnis'); }, 7000); pruef('Runde zu Ende', !!q('.ergebnis'));
        T('   ' + LB.naht.html().replace(/<[^>]+>/g, ' '));
        pruef('Auswertung nennt Buchstaben aus dem Kopf', /aus dem Kopf/.test(LB.naht.html()));
        pruef('nachfahren zählt nicht als Lese-Beleg für einen Buchstaben', !Object.keys(LB.stand.lernen.items).some(function (k) { return k === 'undefined'; }));
    }
    window.addEventListener('load', function () {
        setTimeout(async function () {
            try {
                var h = P.get('halt'), z = P.get('z'), i;
                if (h) {
                    LB.stand.gesehen.naht = 1; LB.stand.naht = { b: {} };
                    if (h === 'frei') { I().liste().forEach(function (l) { I().buch(l.text).gut = 3; }); }
                    if (h === 'wort' || h === 'raten') { LB.stand.einstellungen.runde = 1; }
                    if (z) { var zieher = LB.lernen.zieh; LB.lernen.zieh = function (l, g) { return l.filter(function (x) { return x.text === z; })[0] || zieher(l, g); }; }
                    LB.app.zeige('naht'); await warte(500);
                    if (h === 'raten') { for (i = 0; i < j().wort.text.length; i++) { await bis(function () { return !j().zu && j().dran === i; }, 3000); await zeichne(j().wort.text.charAt(i)); } }
                    else if (h === 'halb') { await zieh(LB.spur.hol(j().ziel.text).wege[0][0].pts.slice(0, 40)); }
                    else if (h === 'fertig' || h === 'frei') { await zeichne(j().ziel.text); }
                    return;
                }
                wege(); frei(); stoff(); await runde();
                pruef('keine Programmfehler ' + LB.fehler.join(' | '), !LB.fehler.length); T('ZU ENDE');
            } catch (e) { pruef('ABBRUCH ' + e.message + ' ' + String(e.stack).split('\n')[1], false); }
        }, 700);
    });
})();
