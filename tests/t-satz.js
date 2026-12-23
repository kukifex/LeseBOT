/* Test: kleine Saetze (js/mod/satz.js, Stufe 'satz'), Satzlaenge ueberall, Krakel-Vorstellung.
   Bilder: dev.html?demo=voll&mit=tests/t-satz.js&bild=kran | labyrinth | tor */
(function () {
    'use strict';
    var LB = window.LB, P = new URLSearchParams(location.search);
    function pruef(t, ok, mehr) { LB.testlog(t + (ok || !mehr ? '' : '  → ' + mehr), !!ok); return !!ok; }
    function q(s) { return document.querySelector(s); }
    function qa(s) { return Array.prototype.slice.call(document.querySelectorAll(s)); }
    function warte(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
    async function bis(fn, ms) { var t = 0; while (!fn() && t < ms) { await warte(40); t += 40; } return fn(); }
    function tippe(el) { el.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); el.dispatchEvent(new MouseEvent('click', { bubbles: true })); }
    async function test() {
        var S = LB.stand, G = S.grapheme, E = S.einstellungen, alle = G.bekannt.slice(), rnd = LB.zufall(5), i, s, schlecht = [], formen = {}, ids = {}, a, n, j;
        /* 1 Bau der Saetze bei verschiedenen Zeichenstaenden */
        [['bis T', 't'], ['bis D', 'd'], ['bis H', 'h'], ['Heft 2', 'b'], ['alles', 'q']].forEach(function (x) {
            G.bekannt = LB.inhalt.bisZeichen(x[1]); s = LB.satz.stoff();
            LB.testlog(x[0] + ': ' + s.n + ' Sätze, wer ' + s.wer.length + ', mit ' + s.mit.map(function (m) { return m.v.w + ' ' + m.d.length; }).join(', ') + ', ohne ' + s.ohne.map(function (o) { return o.w; }).join(' ') + (LB.satz.geht() ? ' · z. B. ' + [1, 2, 3, 4].map(function () { return LB.satz.neu({}, rnd).text; }).join(' ') : ''));
            if (!LB.satz.geht()) { return; }
            for (i = 0; i < 300; i++) {
                s = LB.satz.neu({}, rnd); if (!s) { schlecht.push(x[0] + ': keiner'); break; }
                formen[s.id.split('-')[2]] = 1; ids[s.id] = 1;
                n = LB.satz.woerter(s.text);
                if (n < 2 || n > 5 || !LB.lernen.lesbar(s.text) || s.optionen.some(function (o) { return LB.satz.woerter(o.text) > 5; })) { schlecht.push(s.text); }
                if (s.optionen.length !== 4 || s.optionen.filter(function (o) { return o.ok; }).length !== 1 || s.optionen.some(function (o, k) { return s.optionen.some(function (p, m) { return m !== k && p.bild === o.bild; }); })) { schlecht.push(s.text + ' (Bilder)'); }
                if (/\b(den|einen) (Affe|Löwe|Hase|Junge|Bär|Elefant|Drache|Held|Pilot)\b/.test(s.text)) { schlecht.push(s.text + ' (Endung)'); }
            }
        });
        pruef('Sätze: 2 bis 5 Wörter, lesbar, vier verschiedene Bilder, eines passt (' + Object.keys(ids).length + ' verschiedene, ' + Object.keys(formen).join(' ') + ')', !schlecht.length && Object.keys(ids).length > 300, schlecht.slice(0, 6).join(' | '));
        G.bekannt = ['m', 'a', 'l', 'o', 'i']; pruef('mit fünf Buchstaben gibt es noch keine Sätze', !LB.satz.geht() && LB.lernen.moeglich('kran').indexOf('satz') < 0);
        G.bekannt = alle.slice();
        /* 2 Stufe */
        S.lernen.stufe = {}; pruef('neues Spiel beginnt mit Wörtern, nicht mit Sätzen', LB.lernen.stufe('kran') === 'wort');
        pruef('nur Kran, Labyrinth und Tor kennen die Satz-Stufe', LB.lernen.moeglich('kran').indexOf('satz') > 0 && LB.lernen.moeglich('funk').indexOf('satz') < 0 && LB.lernen.moeglich().indexOf('satz') < 0);
        S.lernen.verlauf['kran:wort'] = [1, 1, 1, 0, 1]; pruef('nach vier von fünf Wörtern kommen Sätze', LB.lernen.rundeEnde('kran') === 'satz' && LB.lernen.stufe('kran') === 'satz');
        n = { satz: 0, wort: 0 }; for (i = 0; i < 200; i++) { n[LB.lernen.aufgabe('kran', {}, rnd).stufe] += 1; }
        pruef('etwa zwei von drei sind Sätze (' + n.satz + ' von 200), dazwischen Wörter', n.satz > 105 && n.satz < 165);
        E.lesestufe = 'satz'; pruef('Eltern: kleine Sätze → immer Sätze, andere Spiele Wörter', LB.lernen.aufgabe('tor', {}, rnd).stufe === 'satz' && LB.lernen.stufe('funk') === 'wort');
        /* 3 in den drei Spielen */
        LB.app.ohneZwischen = true;
        for (j = 0; j < 3; j++) {
            i = [['kran', '.kr-zinhalt', '.kr-kiste'], ['labyrinth', '.lb-zinhalt', '.lb-tor'], ['tor', '.to-ainhalt', '.to-key']][j]; a = null;
            var alt = LB.lernen.versuch, weg = []; LB.lernen.versuch = function (x, k) { a = x; return alt(x, k); };
            LB.app.zeige(i[0]); await warte(500);
            var text = q(i[1]), txt = text.textContent, r = text.getBoundingClientRect(), eltern = text.parentNode.getBoundingClientRect();
            pruef(i[0] + ': Zettel zeigt den Satz „' + txt + '“ und passt hinein', LB.satz.woerter(txt) >= 2 && r.left >= eltern.left - 1 && r.right <= eltern.right + 1 && r.height <= eltern.height + 2, JSON.stringify([r.width, r.height, eltern.width, eltern.height]));
            pruef(i[0] + ': vier Bilder, keines läuft über', qa(i[2]).length === 4 && qa(i[2] + ' .satz').every(function (x) { var p = x.closest(i[2]).getBoundingClientRect(), m = x.getBoundingClientRect(); return m.left >= p.left - 1 && m.right <= p.right + 1 && x.scrollWidth <= x.clientWidth + 1; }));
            for (n = 0; n < 4 && LB.stand.zaehler.lesemomente === (weg.vor === undefined ? (weg.vor = LB.stand.zaehler.lesemomente) : weg.vor); n++) { var el = qa(i[2])[n]; if (el && !el.disabled) { tippe(el); await bis(function () { return (!el.classList.contains('ziel') && el.disabled) || LB.stand.zaehler.lesemomente > weg.vor; }, 5000); await warte(150); } }
            pruef(i[0] + ': gelöst durch Antippen, Eintrag „' + (a && a.item) + '“', LB.stand.zaehler.lesemomente === weg.vor + 1 && a && a.stufe === 'satz' && !!S.lernen.items[a.item]);
            LB.lernen.versuch = alt;
        }
        E.lesestufe = 'auto';
        /* 4 Satzlaenge ueberall */
        pruef('Satzlänge: kurz() zählt je Satz', LB.satz.kurz('Der Hut ist rot. Oma hat eine Rose.', 5) && !LB.satz.kurz('Der Hut ist nun im Lama.', 5) && LB.satz.kurz('Der Hut ist nun im Lama.', 0));
        var W5 = LB.witze.verfuegbar(LB.inhalt.alleZeichen()).length; E.satzMax = 0; var W0 = LB.witze.verfuegbar(LB.inhalt.alleZeichen()).length; E.satzMax = 5;
        pruef('Witze: ' + W5 + ' kurze, mit langen ' + W0, W5 >= 30 && W0 > W5);
        var lang = []; function p5(wo, t) { if (!LB.satz.kurz(t, 5)) { lang.push(wo + ': ' + t); } }
        LB.spiele.hol('comic').test.COMICS.forEach(function (c) { c.p.concat(c.e).forEach(function (f) { p5('comic', f.t); }); p5('comic', c.weiter); });
        LB.tandem.TEXTE.forEach(function (t) { t.z.forEach(function (x) { p5('tandem', x); }); });
        LB.spiele.hol('schatz').intern.SAETZE.forEach(function (x) { p5('schatz', x.t); });
        LB.inhalt.WOERTER.forEach(function (w) { var x = LB.extras.satz(w.id, { gefunden: LB.inhalt.WOERTER.map(function (y) { return y.id; }) }); if (x) { p5('album', x.text); } });
        pruef('Comics, Zu zweit, Schatz, Album: kein Satz über fünf Wörter', !lang.length, lang.slice(0, 5).join(' | '));
        /* 5 Krakel stellt sich vor */
        LB.app.ohneZwischen = false; S.gesehen.intro = 1; delete S.gesehen.krakel; S.bauplan = null;
        LB.app.weiter(); await warte(300);
        pruef('Krakel wird vor allem anderen vorgestellt', LB.app.aktuell() === 'krakel' && /Krakel/.test(q('.ww-text').textContent));
        tippe(q('.ww-krakel')); pruef('Antippen: Krakel kichert', q('.ww-krakel').classList.contains('lacht'));
        for (n = 0; n < 3; n++) { tippe(q('.ww-weiter')); await warte(120); if (n === 1) { pruef('danach stellt sich Piko vor', /Piko/.test(q('.ww-text').textContent)); } }
        pruef('dann geht es weiter, und nur einmal', LB.app.aktuell() !== 'krakel' && !!S.gesehen.krakel);
        LB.app.zeige('hangar'); LB.fx.sag('Krakel hat alles vertauscht!'); pruef('in Pikos Blase steht Krakels Bild', !!q('.fx-blase .krk svg'));
        LB.fx.sag('Super!'); pruef('ohne Krakel kein Bild', !q('.fx-blase .krk'));
        pruef('keine Programmfehler', !LB.fehler.length, LB.fehler.join(' | '));
        LB.testlog('ZU ENDE');
    }
    window.addEventListener('load', function () { setTimeout(function () {
        var b = P.get('bild');
        if (b) { LB.stand.einstellungen.lesestufe = 'satz'; LB.app.zeige(b); return; }
        test().catch(function (e) { LB.testlog('ABBRUCH ' + e.message + ' ' + String(e.stack).split('\n')[1], false); });
    }, 700); });
})();
