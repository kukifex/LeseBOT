/* Test "Funk-Detektiv" – wird ueber dev.html?mit=…,tests/t-detektiv.js geladen und spielt mit kuenstlichen Klicks.
   &t=spiel (Vorgabe): eine ganze Runde – Alibi (falscher Roboter), Hilfe nach zwei Fehlgriffen, Hilfe nach Warten, alle drei Stufen, Ergebnis.
       &halt=alibi | hilfe | gefasst: dort anhalten (Bild).
   &t=faelle: je Stufe 200 erzeugte Faelle nachrechnen (genau ein Taeter, jeder Hinweis noetig) und die Funksprueche pruefen.
   &t=bild[&stufe=1|2|3]: Fall der Stufe zeigen, Animationen zu Ende laufen lassen (fuer ein Bild). */
(function () {
    'use strict';
    var LB = window.LB, p = new URLSearchParams(location.search), modus = p.get('t') || 'spiel', halt = p.get('halt') || '', aus = false;
    function log(t, ok) { LB.testlog(t, ok); }
    function klick(el) { el.dispatchEvent(new MouseEvent('click', { bubbles: true })); }
    function q(s) { return document.querySelector(s); }
    function qa(s) { return Array.prototype.slice.call(document.querySelectorAll(s)); }
    function fertigAnim() {
        document.getAnimations().forEach(function (a) {
            try { if (a.effect && a.effect.getComputedTiming().iterations === Infinity) { a.currentTime = 350; } else { a.finish(); } } catch (e) { /* egal */ }
        });
    }
    /* Schritte nacheinander: [Wartezeit in ms ODER Bedingung, Funktion] */
    function folge(schritte) {
        var i = 0;
        function tu(s) { if (aus) { return; } try { s[1](); } catch (e) { log('Ausnahme: ' + e.message, false); } weiter(); }
        function weiter() {
            if (aus || i >= schritte.length) { return; }
            var s = schritte[i++], n = 0;
            if (typeof s[0] === 'number') { return setTimeout(function () { tu(s); }, s[0]); }
            (function warte() {
                if (aus) { return; }
                if (s[0]()) { return tu(s); }
                if (n++ > 450) { return log('Zeit abgelaufen beim Warten auf: ' + String(s[0]).slice(0, 90), false); }
                setTimeout(warte, 100);
            })();
        }
        weiter();
    }
    function T() { return LB.spiele.hol('detektiv').test; }
    function stopp(name) {
        if (halt !== name) { return false; }
        fertigAnim(); T().lauf().R.aufraeumen(); aus = true; log('angehalten bei: ' + name);
        return true;
    }
    function lichtAn() { return !!q('.dt-raum.an'); }
    function bots() { return qa('.dt-bot'); }
    function voll() { return qa('.rd-fort i.voll').length; }
    /* eigene Rechnung, unabhaengig vom Spiel */
    function stimmt(c, r) { var hat = r[c.m] === c.w; return c.nicht ? !hat : hat; }
    function passende(f, ohne) { return f.bots.filter(function (b) { return f.hinweise.every(function (c, i) { return i === ohne || stimmt(c, b); }); }); }

    /* ---------- 200 Faelle je Stufe ---------- */
    function pruefeFaelle() {
        var t = T(), K = t.lesbare(), WORT = { rot: /rot/, blau: /blau/, gruen: /grün/, gelb: /gelb/ }, ids = {}, textFehler = [];
        t.FUNK.forEach(function (c) {
            if (ids[c.id]) { textFehler.push('ID doppelt ' + c.id); } ids[c.id] = 1;
            if (/nicht|kein/.test(c.t) !== !!c.nicht) { textFehler.push('Verneinung passt nicht: ' + c.t); }
            if (t.WERTE[c.m].indexOf(c.w) < 0) { textFehler.push('Wert unbekannt: ' + c.id); }
            if (c.m === 'farbe' && !WORT[c.w].test(c.t)) { textFehler.push('Farbwort fehlt: ' + c.t); }
            if (c.m === 'hut' && !/Hut/.test(c.t)) { textFehler.push(c.t); }
            if (c.m === 'rose' && !/Rose/.test(c.t)) { textFehler.push(c.t); }
            if (c.m === 'gross' && /groß/.test(c.t) !== (c.w === true)) { textFehler.push(c.t); }
            if (c.m === 'rad' && /Räder|rollt/.test(c.t) !== (c.w === true)) { textFehler.push(c.t); }
            if (c.m === 'auge' && /ein Auge/.test(c.t) !== (c.w === 1)) { textFehler.push(c.t); }
            if (!/^Er [a-zäöüßA-ZÄÖÜ ]+\.$/.test(c.t)) { textFehler.push('Satzform: ' + c.t); }
        });
        log(t.FUNK.length + ' Funksprüche, ' + K.length + ' lesbar: ' + (textFehler.length ? textFehler.join('; ') : 'Text, Merkmal und Verneinung passen zusammen'), !textFehler.length);
        log(t.FUNK.map(function (c) { return c.id + ' = ' + c.t; }).join('  '));
        [1, 2, 3].forEach(function (st) {
            var rnd = LB.zufall(1000 + st), i, f, fehler = [], neg = 0, einzig = 0, benutzt = {}, farben = {}, pos = [0, 0, 0, 0, 0];
            for (i = 0; i < 200; i++) {
                f = t.fall(st, K, rnd);
                if (!f) { fehler.push('kein Fall (Nr. ' + i + ')'); continue; }
                if (f.bots.length !== t.ANZAHL[st - 1]) { fehler.push('Anzahl Roboter ' + f.bots.length); }
                if (f.hinweise.length !== st) { fehler.push('Anzahl Hinweise ' + f.hinweise.length); }
                var tr = passende(f, -1);
                if (tr.length === 1 && tr[0] === f.bots[f.taeter]) { einzig += 1; } else { fehler.push('Nr. ' + i + ': ' + tr.length + ' Roboter passen'); }
                f.hinweise.forEach(function (c, k) {
                    if (passende(f, k).length < 2) { fehler.push('Nr. ' + i + ': Hinweis "' + c.t + '" ist überflüssig'); }
                    benutzt[c.id] = (benutzt[c.id] || 0) + 1;
                });
                if (Object.keys(f.hinweise.reduce(function (m, c) { m[c.m] = 1; return m; }, {})).length !== st) { fehler.push('Nr. ' + i + ': zwei Hinweise zum selben Merkmal'); }
                if (Object.keys(f.bots.reduce(function (m, b) { m[JSON.stringify(b)] = 1; return m; }, {})).length !== f.bots.length) { fehler.push('Nr. ' + i + ': zwei gleiche Roboter'); }
                if (f.hinweise.some(function (c) { return c.nicht; })) { neg += 1; }
                if (st === 1 && f.hinweise[0].nicht) { /* erlaubt, aber im Spiel beginnt Stufe 1 mit einem bejahten Hinweis */ }
                f.bots.forEach(function (b) { farben[b.farbe] = 1; });
                pos[f.taeter] += 1;
            }
            log('Stufe ' + st + ': 200 Fälle, ' + t.ANZAHL[st - 1] + ' Roboter, ' + st + ' Hinweis' + (st > 1 ? 'e' : '') + ' – genau ein Täter in ' + einzig + ', mit Verneinung ' + neg +
                ', ' + Object.keys(benutzt).length + ' verschiedene Funksprüche, Täter an Platz ' + pos.slice(0, t.ANZAHL[st - 1]).join('/') +
                (fehler.length ? ' – ' + fehler.slice(0, 4).join('; ') : ''), !fehler.length && einzig === 200 && (st < 3 || neg === 200));
        });
        /* wenige Buchstaben: nur was lesbar ist */
        var wenig = t.FUNK.filter(function (c) { return LB.inhalt.lesbar(c.t, ['e', 'r', 'i', 's', 't', 'o', 'h', 'a', 'n', 'u', 'd', 'l', 'ei', 'k']); }), f2 = t.fall(2, wenig, LB.zufall(5));
        log('mit e r i s t o h a n u d l ei k lesbar: ' + wenig.map(function (c) { return c.t; }).join(' ') + ' → Fall Stufe 2: ' + (f2 ? f2.hinweise.map(function (c) { return c.t; }).join(' ') : '–'),
            !!f2 && passende(f2, -1).length === 1);
        /* Platz des Taeters und "der einzige mit dieser Farbe" ueber viele Faelle: nichts davon darf den Taeter verraten */
        [1, 2, 3].forEach(function (st) {
            var rnd = LB.zufall(4242 + st), platz = [0, 0, 0, 0, 0], einzeln = 0, einzelnTaeter = 0, i, f;
            for (i = 0; i < 3000; i++) {
                f = t.fall(st, K, rnd); platz[f.taeter] += 1;
                f.bots.forEach(function (b, k) {
                    if (f.bots.filter(function (x) { return x.farbe === b.farbe; }).length === 1) { einzeln += 1; if (k === f.taeter) { einzelnTaeter += 1; } }
                });
            }
            var n = t.ANZAHL[st - 1], soll = 3000 / n, schief = platz.slice(0, n).some(function (x) { return Math.abs(x - soll) > soll * 0.12; });
            log('Stufe ' + st + ', 3000 Fälle: Täter an Platz ' + platz.slice(0, n).join('/') + '; von den Robotern mit einzigartiger Farbe ist der Täter ' +
                Math.round(100 * einzelnTaeter / einzeln) + ' % (Zufall wäre ' + Math.round(100 / n) + ' %)', !schief);
        });
        var bsp = t.fall(3, K, LB.zufall(77));
        log('Beispiel Stufe 3: ' + bsp.hinweise.map(function (c) { return c.t; }).join(' ') + ' → Platz ' + (bsp.taeter + 1) + ' von ' + bsp.bots.length);
    }

    /* ---------- Eine ganze Runde ---------- */
    function spiele() {
        var D = LB.stand.detektiv, falsch = null;
        function nichtTaeter(n) { var L = T().lauf(); return bots().filter(function (el, i) { return i !== L.f.taeter && !el.classList.contains('raus'); })[n || 0]; }
        function taeter() { return bots()[T().lauf().f.taeter]; }
        function loese(nr, stufe) {
            return [
                [lichtAn, function () {
                    var L = T().lauf();
                    log('Moment ' + nr + ': Stufe ' + L.stufe + ', ' + L.f.bots.length + ' Roboter, Funk: ' + L.a.zielText + ' (' + L.a.item + ')',
                        L.stufe === stufe && L.f.bots.length === T().ANZAHL[stufe - 1] && L.f.hinweise.length === stufe && qa('.dt-hinweis.da').length === stufe &&
                        passende(L.f, -1).length === 1 && (stufe < 3 || L.f.hinweise.some(function (c) { return c.nicht; })));
                    klick(taeter());
                    log('Moment ' + nr + ': Täter angetippt, Netz fällt', taeter().classList.contains('gefasst') && L.a.versuche === 1);
                }],
                [3000, function () { log('Moment ' + nr + ' gelöst, Fortschritt ' + voll(), voll() === nr || !!q('.ergebnis')); }]
            ];
        }
        folge([
            [250, function () {
                var L = T().lauf();
                log('Start: Stufe ' + L.stufe + ', ' + bots().length + ' Roboter, Licht noch aus', L.stufe === 1 && bots().length === 3 && !lichtAn());
                klick(taeter());
                log('Tippen vor dem Funkspruch zählt nicht', L.a.versuche === 0);
            }],
            [lichtAn, function () {
                var L = T().lauf(), klein = 999, knopf = 999, b = q('.fx-blase');
                qa('.dt-hinweis .lesetext').forEach(function (s) { klein = Math.min(klein, parseFloat(getComputedStyle(s).fontSize)); });
                qa('.dt-bot, .rd-ohr, .rd-raus').forEach(function (x) { var r = x.getBoundingClientRect(); knopf = Math.min(knopf, r.width, r.height); });
                log('Funk: "' + L.a.zielText + '" (' + L.a.item + '), Stufe text, genau ein Roboter passt', L.a.stufe === 'text' && /^dt-[a-z0-9]+$/.test(L.a.item) && passende(L.f, -1).length === 1 && qa('.dt-hinweis.da').length === 1);
                log('Funkspruch lesbar, Schrift ' + klein + ' px, kleinster Knopf ' + Math.round(knopf) + ' px', LB.lernen.lesbar(L.a.zielText) && klein >= 28 && knopf >= 56);
                log('Einleitung nennt Krakel: ' + (b ? b.textContent : '–'), !!b && /Krakel/.test(b.textContent));
                falsch = nichtTaeter(0); klick(falsch);
                log('Fehlgriff 1: Roboter zeigt ein Alibi ' + q('.dt-bot.alibi .dt-alibi').textContent, falsch.classList.contains('alibi') && L.a.versuche === 1);
            }],
            [700, function () { var b = q('.fx-blase'); log('Piko: ' + (b ? b.textContent : '–'), !!b && /^Der /.test(b.textContent) && voll() === 0); stopp('alibi'); }],
            [2000, function () {
                var L = T().lauf();
                log('Roboter ist ausgeschieden (Licht aus)', falsch.classList.contains('raus') && falsch.disabled);
                klick(falsch);
                log('ausgeschiedener Roboter lässt sich nicht mehr antippen', L.a.versuche === 1);
                klick(nichtTaeter(0));
                log('Fehlgriff 2', L.a.versuche === 2);
            }],
            [2700, function () {
                var L = T().lauf();
                log('Hilfe nach dem zweiten Fehlgriff: nur der Täter steht noch im Licht', !!q('.dt-raum.hilfe') && L.a.hilfe === true && bots().filter(function (el) { return !el.classList.contains('raus'); }).length === 1);
                klick(taeter());
                log('Täter angetippt: Netz, Grinsen, Schrauben', taeter().classList.contains('gefasst') && getComputedStyle(taeter().querySelector('.dt-grins')).display !== 'none');
                D.stufe = 3;   /* naechster Moment auf Stufe 3 */
            }],
            [3000, function () { log('Moment 1 gelöst (mit Hilfe), Fortschritt ' + voll(), voll() === 1); }],
            /* Moment 2: Stufe 3, nichts tun – nach 30 s kommt die Hilfe von selbst */
            [lichtAn, function () {
                var L = T().lauf();
                log('Moment 2: Stufe 3, ' + L.f.bots.length + ' Roboter, Funk: ' + L.a.zielText + ' (' + L.a.item + ')', L.stufe === 3 && L.f.bots.length === 5 && L.f.hinweise.length === 3 &&
                    L.f.hinweise.some(function (c) { return c.nicht; }) && qa('.dt-hinweis.da').length === 3 && passende(L.f, -1).length === 1);
            }],
            [function () { return !!q('.dt-raum.hilfe'); }, function () {
                var L = T().lauf();
                log('Hilfe nach langem Warten: ' + qa('.dt-bot.raus').length + ' von 5 ohne Licht', L.a.hilfe === true && qa('.dt-bot.raus').length === 4 && !taeter().classList.contains('raus'));
                if (stopp('hilfe')) { return; }
                klick(taeter());
            }],
            [700, function () { log('Moment 2: Täter gefasst', taeter().classList.contains('gefasst')); stopp('gefasst'); }],
            [2500, function () { log('Moment 2 gelöst, Fortschritt ' + voll() + ', Stufe geht nach zwei Hilfen zurück auf ' + D.stufe, voll() === 2 && D.stufe === 2); }]
        ].concat(loese(3, 2), loese(4, 2), loese(5, 3), [
            [600, function () {
                log('Ergebnis-Bildschirm', !!q('.ergebnis') && !!q('.ergebnis [data-w]'));
                LB.speicher.ereignisse().then(function (ev) {
                    function zahl(typ, f) { return ev.filter(function (e) { return e.typ === typ && e.spiel === 'detektiv' && (!f || f(e)); }).length; }
                    var v = ev.filter(function (e) { return e.typ === 'versuch'; });
                    log('Auswertung: ' + zahl('versuch') + ' Versuche (' + zahl('versuch', function (e) { return !e.ok; }) + ' daneben), ' + zahl('lesemoment') + ' Lesemomente, ' +
                        zahl('hilfe') + ' Hilfen, ' + zahl('anleitung', function (e) { return e.auto; }) + ' Ansagen von selbst, ' + zahl('runde') + ' Runde',
                        zahl('versuch') === 7 && zahl('versuch', function (e) { return !e.ok; }) === 2 && zahl('lesemoment') === 5 && zahl('hilfe') === 2 && zahl('runde') === 1 &&
                        zahl('anleitung', function (e) { return e.auto; }) >= 2);
                    log('Versuch schreibt Stufe text, Art detektiv, Funk und gewählten Roboter: ' + v[0].ziel + ' ← ' + v[0].wahl,
                        v.every(function (e) { return e.stufe === 'text' && e.art === 'detektiv' && /^dt-/.test(e.item) && e.ziel && /Auge/.test(e.wahl); }));
                    log('Stufe am Ende: ' + D.stufe + ', Akku: ' + LB.stand.akku + ', Skriptfehler: ' + LB.fehler.length, D.stufe === 3 && LB.stand.akku >= 1 && LB.fehler.length === 0);
                    fertigAnim();
                });
            }]
        ]));
    }

    window.addEventListener('DOMContentLoaded', function () {
        var n = 0;
        (function warte() {
            if (!(LB.stand && (q('.rd-detektiv .dt-bot') || q('.hinweis')))) { if (n++ < 150) { setTimeout(warte, 100); } else { log('Spiel startet nicht', false); } return; }
            if (q('.hinweis')) { log('Hinweis für die Eltern statt Spiel; bereit() = ' + LB.spiele.bereit(LB.spiele.hol('detektiv')), !LB.spiele.bereit(LB.spiele.hol('detektiv'))); return; }
            if (modus === 'faelle') { T().lauf().R.aufraeumen(); return pruefeFaelle(); }
            if (modus === 'bild') {
                if (p.get('stufe')) { LB.stand.detektiv.stufe = parseInt(p.get('stufe'), 10); LB.app.zeige('detektiv'); }
                return folge([[lichtAn, function () { }], [500, function () { T().lauf().R.aufraeumen(); fertigAnim(); }]]);
            }
            spiele();
        })();
    });
})();
