/* Test "Satz-Mixer" – wird ueber dev.html?mit=…,tests/t-mixer.js geladen und spielt mit kuenstlichen Klicks.
   &t=spiel (Vorgabe): eine ganze Runde – zwei Fehlgriffe, Hilfe, Hilfe nach Warten, Ergebnis.  &halt=falsch | hilfe | recht: dort anhalten (Bild).
   &t=saetze[&set=m2]: alle Walzensaetze pruefen (Artikel, Fall, Bilder) und die Saetze eines Satzes auflisten.
   &t=bild[&breit=5]: nur Animationen zu Ende laufen lassen (fuer ein Bild des Startzustands). */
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
    function warteAuf(fn, dann, n) {
        n = n || 0;
        if (fn()) { return dann(); }
        if (n > 150) { return log('Zeit abgelaufen beim Warten auf: ' + String(fn).slice(0, 80), false); }
        setTimeout(function () { warteAuf(fn, dann, n + 1); }, 100);
    }
    /* Schritte nacheinander: [Wartezeit vorher in ms, Funktion] */
    function folge(schritte) {
        var i = 0;
        (function weiter() {
            if (aus || i >= schritte.length) { return; }
            var s = schritte[i++];
            setTimeout(function () { if (aus) { return; } try { s[1](); } catch (e) { log('Ausnahme: ' + e.message, false); } weiter(); }, s[0]);
        })();
    }
    function T() { return LB.spiele.hol('mixer').test; }
    function stopp(name) {
        if (halt !== name) { return false; }
        fertigAnim(); T().lauf().R.aufraeumen(); aus = true; log('angehalten bei: ' + name);
        return true;
    }
    function gewaehlt() { var L = T().lauf(); return L.rollen.map(function (w) { return w.liste[w.pos]; }); }
    function drehBis(i, id) {   /* Walze i mit dem Pfeil nach unten drehen, bis das Stueck id im Fenster steht */
        var L = T().lauf(), n = 0, knopf = qa('.mx-walze')[i].querySelector('.mx-pfeil.runter');
        while (L.rollen[i].liste[L.rollen[i].pos].id !== id && n++ < 12) { klick(knopf); }
        return L.rollen[i].liste[L.rollen[i].pos].id === id;
    }
    function stelleRichtig() { var L = T().lauf(); return [0, 1, 2].every(function (i) { return drehBis(i, L.a.ziel[i].id); }); }
    function hebel() { klick(q('.mx-hebel')); }
    function voll() { return qa('.rd-fort i.voll').length; }

    /* ---------- Saetze pruefen ---------- */
    function pruefeSaetze() {
        var t = T(), ART = { wer: { m: /^Der [A-ZÄÖÜ]/, f: /^Die [A-ZÄÖÜ]/, n: /^Das [A-ZÄÖÜ]/, '': /^[A-ZÄÖÜ][a-zäöüß]+$/ },
            was: { m: /^(den|einen) [A-ZÄÖÜ]/, f: /^(die|eine) [A-ZÄÖÜ]/, n: /^(das|ein) [A-ZÄÖÜ]/, x: /^[A-ZÄÖÜ][a-zäöüß]+$/ } }, summe = 0, zeig = p.get('set') || 'm2';
        t.WALZEN.forEach(function (set) {
            var fehler = [], n = set.wer.length * set.tut.length * set.was.length;
            summe += n;
            t.ROLLEN.forEach(function (r) {
                var ids = {}, bilder = {};
                if (set[r].length < 5) { fehler.push(r + ': weniger als 5 Stuecke'); }
                set[r].forEach(function (x) {
                    if (ids[x.id]) { fehler.push('ID doppelt: ' + x.id); } ids[x.id] = 1;
                    if (!/^[a-z0-9]+$/.test(x.id)) { fehler.push('ID mit Sonderzeichen: ' + x.id); }
                    if (!x.b) { fehler.push('kein Bild: ' + x.id); }
                    if (bilder[x.b]) { fehler.push('Bild doppelt auf einer Walze: ' + x.b + ' ' + x.id); } bilder[x.b] = 1;
                    if (r === 'tut') { if (!/^[a-zäöüß]+$/.test(x.t) || !(/t$/.test(x.t) || x.t === 'mag')) { fehler.push('Tu-Wort seltsam: ' + x.t); } }
                    else if (!ART[r][x.ge] || !ART[r][x.ge].test(x.t)) { fehler.push('Artikel/Fall passt nicht: "' + x.t + '" (' + x.ge + ')'); }
                });
            });
            set.wer.forEach(function (w) { set.tut.forEach(function (v) { set.was.forEach(function (o) {
                var s = t.satz([w, v, o]);
                if (!/^[A-ZÄÖÜ].*[a-zäöüß]\.$/.test(s) || s.split(' ').length < 3 || / {2}/.test(s)) { fehler.push('Satzform: ' + s); }
            }); }); });
            log('Walzensatz ' + set.id + ': ' + set.wer.length + '×' + set.tut.length + '×' + set.was.length + ' = ' + n + ' Sätze' + (fehler.length ? ' – ' + fehler.join('; ') : ', Artikel und Fall stimmen'), !fehler.length);
            log('  ' + t.ROLLEN.map(function (r) { return set[r].map(function (x) { return x.t + ' ' + x.b; }).join(', '); }).join('  |  '));
        });
        log('zusammen ' + summe + ' Sätze, davon lesbar mit diesem Buchstabenstand: ' + t.kombis(t.spielbar()).length, summe >= 500);
        /* passt das breiteste Stueck bei der kleinsten erlaubten Schrift (28 px) in das Walzenfenster dieses Bildschirms? */
        var mess = document.createElement('span'), breit = q('.mx-fenster').clientWidth - 8, weit = { t: '', b: 0 };
        mess.className = 'lesetext'; mess.style.cssText = 'position:absolute;visibility:hidden;white-space:nowrap;font-size:28px;padding:2px 6px';
        document.body.appendChild(mess);
        t.WALZEN.forEach(function (s) { t.ROLLEN.forEach(function (r) { s[r].forEach(function (x) { mess.textContent = x.t; if (mess.offsetWidth > weit.b) { weit = { t: x.t, b: mess.offsetWidth }; } }); }); });
        mess.remove();
        log('breitestes Stück "' + weit.t + '": ' + weit.b + ' px bei 28 px Schrift, Fenster innen ' + breit + ' px (Seite ' + document.documentElement.clientWidth + '×' + document.documentElement.clientHeight + ')', weit.b <= breit);
        var set = t.WALZEN.filter(function (s) { return s.id === zeig; })[0], alle = [];
        set.wer.forEach(function (w) { set.tut.forEach(function (v) { set.was.forEach(function (o) { alle.push(t.satz([w, v, o])); }); }); });
        log('Alle ' + alle.length + ' Sätze von ' + zeig + ':\n' + alle.join(' '));
    }

    /* ---------- Eine ganze Runde ---------- */
    function spiele() {
        var falsch1 = '', ziel1 = '';
        function loese(nr) {
            return [
                [400, function () { var ok = stelleRichtig(); hebel(); log('Moment ' + nr + ': Walzen gestellt, Hebel gezogen', ok); }],
                [900, function () { log('Moment ' + nr + ': Bühne zeigt "' + q('.mx-satz').textContent + '"', q('.mx-buehne').classList.contains('gut') && q('.mx-satz').textContent === T().lauf().a.zielText); }],
                [3400, function () { log('Moment ' + nr + ' gelöst, Fortschritt ' + voll(), voll() === nr || !!q('.ergebnis')); }]
            ];
        }
        var schritte = [
            [300, function () {
                var L = T().lauf(), st = qa('.mx-stueck'), klein = 999, knopf = 999;
                st.forEach(function (s) { klein = Math.min(klein, parseFloat(getComputedStyle(s).fontSize)); });
                qa('.mx-pfeil, .mx-fenster, .mx-hebel, .rd-ohr, .rd-raus').forEach(function (b) { var r = b.getBoundingClientRect(); knopf = Math.min(knopf, r.width, r.height); });
                log('Start: 3 Walzen mit je ' + L.n + ' Stücken, Ziel "' + L.a.zielText + '" (' + L.a.item + ')', qa('.mx-walze').length === 3 && st.length === 3 * L.n && /^mx-[a-z]+-[a-z]+-[a-z]+$/.test(L.a.item));
                log('alle Stücke lesbar, Schrift mindestens ' + klein + ' px', st.every(function (s) { return LB.lernen.lesbar(s.textContent); }) && klein >= 28);
                log('kleinster Knopf ' + Math.round(knopf) + ' px', knopf >= 56);
                log('Ziel-Bild hat 3 Zeichen, keine Bilder auf den Walzen', qa('.mx-monitor .mx-b').length === 3 && !/[^\x00-\u024f\s]/.test(st.map(function (s) { return s.textContent; }).join(' ')));
                log('höchstens eine Walze steht am Start schon passend', gewaehlt().filter(function (x, i) { return x.id === L.a.ziel[i].id; }).length <= 1);
                var passend = st.filter(function (s) { return s.scrollWidth > s.clientWidth + 1; }).length;
                log('kein Stück ragt aus dem Fenster', passend === 0);
            }],
            [500, function () { var b = q('.fx-blase'); log('Einleitung nennt Krakel: ' + (b ? b.textContent : '–'), !!b && /Krakel/.test(b.textContent)); }],
            /* Moment 1: erst absichtlich daneben (Walze 1 ein Stueck weiter als das Ziel) */
            [300, function () {
                var L = T().lauf(); ziel1 = L.a.zielText;
                stelleRichtig(); klick(qa('.mx-walze')[0].querySelector('.mx-fenster'));
                falsch1 = T().satz(gewaehlt()); hebel();
                log('Fehlgriff 1: gebaut "' + falsch1 + '" statt "' + ziel1 + '"', falsch1 !== ziel1 && L.a.versuche === 1);
            }],
            [900, function () {
                log('Maschine spielt den Quatsch-Satz: "' + q('.mx-satz').textContent + '"', q('.mx-buehne').classList.contains('schief') && q('.mx-satz').textContent === falsch1 && qa('.mx-szene .mx-f').length === 3);
                stopp('falsch');
            }],
            [1300, function () { var b = q('.fx-blase'); log('Panne mit Rauch: ' + (b ? b.textContent : '–'), !!b && q('.mx-buehne').classList.contains('rauch') && voll() === 0); }],
            [2000, function () {
                log('danach wieder frei, Bühne leer, noch keine Hilfe', q('.mx-szene').children.length === 0 && !q('.mx-maschine.hilfe'));
                klick(qa('.mx-walze')[1].querySelector('.mx-pfeil.hoch')); hebel();
                log('Fehlgriff 2: "' + T().satz(gewaehlt()) + '"', T().lauf().a.versuche === 2);
            }],
            [4300, function () {
                var L = T().lauf();
                log('Hilfe nach dem zweiten Fehlgriff: passende Stücke leuchten (' + qa('.mx-stueck.tipp').map(function (s) { return s.textContent; }).join(' / ') + ')',
                    !!q('.mx-maschine.hilfe') && qa('.mx-stueck.tipp').length === 3 && L.a.hilfe === true && qa('.mx-walze.passt').length === 1);
                if (stopp('hilfe')) { return; }
                stelleRichtig();
                log('alle drei Walzen leuchten, wenn sie passen', qa('.mx-walze.passt').length === 3);
                hebel();
            }],
            [900, function () {
                log('Szene spielt, Satz steht da: "' + q('.mx-satz').textContent + '"', q('.mx-buehne').classList.contains('gut') && q('.mx-satz').textContent === ziel1);
                stopp('recht');
            }],
            [3400, function () { log('Moment 1 gelöst (mit Hilfe), Fortschritt ' + voll(), voll() === 1 && !q('.mx-maschine.hilfe')); }],
            /* Moment 2: nichts tun – nach 30 s kommt die Hilfe von selbst */
            [31500, function () { log('Hilfe nach langem Warten', !!q('.mx-maschine.hilfe') && T().lauf().a.hilfe === true); }]
        ].concat(loese(2), loese(3), loese(4), loese(5), [
            [800, function () {
                log('Ergebnis-Bildschirm', !!q('.ergebnis') && !!q('.ergebnis [data-w]'));
                LB.speicher.ereignisse().then(function (ev) {
                    function zahl(typ, f) { return ev.filter(function (e) { return e.typ === typ && e.spiel === 'mixer' && (!f || f(e)); }).length; }
                    var v = ev.filter(function (e) { return e.typ === 'versuch'; });
                    log('Auswertung: ' + zahl('versuch') + ' Versuche (' + zahl('versuch', function (e) { return !e.ok; }) + ' daneben), ' + zahl('lesemoment') + ' Lesemomente, ' +
                        zahl('hilfe') + ' Hilfen, ' + zahl('anleitung', function (e) { return e.auto; }) + ' Ansagen von selbst, ' + zahl('runde') + ' Runde',
                        zahl('versuch') === 7 && zahl('versuch', function (e) { return !e.ok; }) === 2 && zahl('lesemoment') === 5 && zahl('hilfe') === 2 && zahl('runde') === 1 &&
                        zahl('anleitung', function (e) { return e.auto; }) >= 2);
                    log('Versuch schreibt Stufe satz, Art mixer, Ziel und gebauten Satz: ' + v[0].ziel + ' ← ' + v[0].wahl,
                        v.every(function (e) { return e.stufe === 'satz' && e.art === 'mixer' && /^mx-/.test(e.item) && e.ziel && e.wahl; }) && v[0].wahl === falsch1);
                    log('selbst gelöst: ' + LB.stand.mixer.selbst + ', Akku: ' + LB.stand.akku, LB.stand.mixer.selbst === 3 && LB.stand.akku >= 1);
                    log('Skriptfehler: ' + LB.fehler.length, LB.fehler.length === 0);
                    fertigAnim();
                });
            }]
        ]);
        folge(schritte);
    }

    window.addEventListener('DOMContentLoaded', function () {
        warteAuf(function () { return !!(LB.stand && (q('.rd-mixer .mx-stueck') || q('.hinweis'))); }, function () {
            if (q('.hinweis')) { log('Hinweis für die Eltern statt Spiel; bereit() = ' + LB.spiele.bereit(LB.spiele.hol('mixer')), !LB.spiele.bereit(LB.spiele.hol('mixer'))); return; }
            if (modus === 'saetze') { T().lauf().R.aufraeumen(); return pruefeSaetze(); }
            if (modus === 'bild') {
                if (p.get('breit')) { LB.stand.mixer = { selbst: p.get('breit') === '5' ? 20 : 6 }; LB.app.zeige('mixer'); }
                return setTimeout(function () { T().lauf().R.aufraeumen(); fertigAnim(); }, 900);
            }
            spiele();
        });
    });
})();
