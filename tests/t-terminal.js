/* Test "Geheimwort-Terminal": spielt eine ganze Runde mit kuenstlichen Klicks und meldet mit LB.testlog.
   dev.html?demo=1&schirm=terminal&mit=js/spiele/terminal.js,css/s-terminal.css,tests/t-terminal.js
   &halt=karte | zisch | geist | ergebnis   haelt an dieser Stelle an (alle Zeitgeber werden geloescht) – fuer ein Bild dieses Zustands.
   &halt=wirkung&wort=Lama                  tippt nur dieses Wort und haelt mitten in der Wirkung an. */
(function () {
    'use strict';
    var LB = window.LB, par = new URLSearchParams(location.search), halt = par.get('halt') || '', wunsch = par.get('wort') || '';
    var R = null, zeitgeber = [], takte = [];
    var st0 = window.setTimeout, si0 = window.setInterval;
    window.setTimeout = function () { var id = st0.apply(window, arguments); zeitgeber.push(id); return id; };
    window.setInterval = function () { var id = si0.apply(window, arguments); takte.push(id); return id; };
    var neu0 = LB.runde.neu;
    LB.runde.neu = function () { R = neu0.apply(LB.runde, arguments); return R; };

    function log(t, ok) { LB.testlog(t, ok); }
    /* ein Tipp wie vom Finger: Zeiger runter, Zeiger hoch, Klick (der Rahmen misst die Wartezeit am Zeiger) */
    function klick(el) {
        el.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerId: 3 }));
        el.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerId: 3 }));
        el.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    }
    function warte(ms) { return new Promise(function (r) { st0(r, ms); }); }
    function bis(fn, max) {
        return new Promise(function (r) {
            var t = 0;
            (function schau() { if (fn()) { return r(true); } t += 100; if (t > max) { return r(false); } st0(schau, 100); })();
        });
    }
    function q(s) { return document.querySelector(s); }
    function qa(s) { return Array.prototype.slice.call(document.querySelectorAll(s)); }
    /* Bild eines Zustands: nichts laeuft weiter; Wirkungen stehen mitten in der Bewegung */
    function stopp(name) {
        zeitgeber.forEach(clearTimeout); takte.forEach(clearInterval);
        document.getAnimations().forEach(function (an) {
            var n = an.animationName || '', zeit;
            try {
                zeit = an.effect.getComputedTiming();
                if (/^te-(fall|quer|rueber|dreh|gegen|hoch|riesig|flacker|zisch)$/.test(n)) { an.pause(); an.currentTime = (zeit.delay || 0) + zeit.duration * (n === 'te-flacker' ? 0.3 : 0.45); }
                else if (zeit.iterations === Infinity) { an.pause(); an.currentTime = 130; }
                else if (n === 'funke') { an.pause(); an.currentTime = 300; }
                else if (n === 'te-weg') { an.pause(); an.currentTime = 0; }
                else { an.finish(); }
            } catch (e) { /* egal */ }
        });
        log('HALT ' + name);
        var d = document.getElementById('testlog');
        if (d) { d.style.font = '9px/1.1 Consolas,monospace'; d.style.maxWidth = '26%'; }
    }
    function taste(k) { return q('.te-t[data-k="' + k + '"]'); }
    function zerlege(wort) {
        var t = wort.toLowerCase(), aus = [], i = 0, n, k;
        while (i < t.length) {
            for (n = 3; n >= 1; n--) { k = t.substr(i, n); if (k.length === n && taste(k)) { break; } }
            if (n < 1) { return null; }
            aus.push(k); i += n;
        }
        return aus;
    }
    function tippe(wort) { zerlege(wort).forEach(function (k) { klick(taste(k)); }); }
    function zeile() { return qa('.te-text i').filter(function (i) { return !i.classList.contains('geist'); }).map(function (i) { return i.textContent; }).join('').replace(/\u00a0/g, ''); }
    function blass() { return qa('.te-text i.geist').map(function (i) { return i.textContent; }).join(''); }
    function ereignisse(typ) { return LB.speicher.ereignisse().then(function (ev) { return ev.filter(function (e) { return e.typ === typ && (e.spiel === 'terminal' || typ === 'terminal'); }); }); }
    function voll() { return qa('.rd-fort i.voll').length; }

    async function lauf() {
        if (!(await bis(function () { return LB.stand && (q('.rd-terminal .te-t') || q('.hinweis')); }, 8000))) { return log('Spiel startet nicht', false); }
        var S = LB.stand, sp = LB.spiele.hol('terminal'), worte, ev, w, n, i, k, erw, benutzt = {};
        if (par.get('zeichen')) { S.grapheme.bekannt = par.get('zeichen').split(','); }      /* eigener Buchstabenstand: &zeichen=m,a,l,o,i,s */
        worte = LB.inhalt.woerter(LB.lernen.bekannt());
        log(worte.length + ' tippbare Wörter, bereit: ' + LB.spiele.bereit(sp), LB.spiele.bereit(sp) === (worte.length >= 6));
        S.einstellungen.wiederholNach = 3; S.einstellungen.hilfeNach = 6;
        LB.app.zeige('terminal');
        await warte(400);
        if (q('.hinweis')) { return log('zu wenige Buchstaben: Hinweis statt Spiel', !LB.spiele.bereit(sp)); }
        n = R.n;

        if (halt === 'wirkung') {
            tippe(wunsch || 'Lama'); klick(q('.te-los'));
            await warte(1250);
            log((wunsch || 'Lama') + ': ' + qa('.te-e').length + ' Dinge, Szene ' + q('.te-szene').className, qa('.te-e').length > 0);
            return stopp('wirkung');
        }

        /* Tastatur */
        erw = LB.lernen.bekannt().filter(function (z) { return z !== 'dd' && z !== 'dh'; }).length;
        log(qa('.te-t').length + ' Tasten (erwartet ' + erw + '), Gruppen als eine Taste: ' + qa('.te-t.g').length, qa('.te-t').length === erw && !taste('dd') && !!taste('sch') === (LB.lernen.bekannt().indexOf('sch') >= 0));
        k = Math.min.apply(null, qa('.te-t, .te-weg, .te-los, .te-karte').map(function (x) { var b = x.getBoundingClientRect(); return Math.min(b.width, b.height); }));
        log('kleinstes Tippziel ' + Math.round(k) + ' px', k >= 56);
        k = Math.min.apply(null, qa('.te-t, .te-text').map(function (x) { return parseFloat(getComputedStyle(x).fontSize); }));
        log('kleinste Schrift ' + Math.round(k) + ' px', k >= 28);
        k = q('.te-term').getBoundingClientRect();
        log('Terminal im Bild (unten ' + Math.round(k.bottom) + ' von ' + window.innerHeight + '), Halle ' + Math.round(q('.te-szene').clientHeight) + ' px hoch', k.bottom <= window.innerHeight && q('.te-szene').clientHeight >= 200);
        log('am Wortanfang große Tasten: ' + qa('.te-t')[0].textContent, qa('.te-t')[0].textContent === 'A');
        log('Zähler: ' + q('.te-zaehler').textContent, q('.te-zaehler').textContent === '0 von ' + LB.inhalt.WOERTER.length);

        /* Bildkarten: nur Bild, Antippen tippt nichts */
        log('3 Bildkarten ohne Text', qa('.te-karte').length === 3 && !/[a-zäöüß]/i.test(q('.te-karten').textContent));
        klick(qa('.te-karte')[0]);
        ev = await ereignisse('terminal');
        w = worte.filter(function (x) { return x.id === ev[ev.length - 1].item; })[0];
        log('Karte angetippt (' + w.text + '): Bild groß, Zeile bleibt leer', !q('.te-holo').hidden && q('.te-holo').textContent === w.bild && zeile() === '');
        if (halt === 'karte') { return stopp('karte'); }

        /* Unsinn tippen: freundliches Verpuffen */
        klick(taste('m')); klick(taste('m')); klick(taste('m'));
        log('getippt: ' + zeile() + ', Tasten jetzt klein: ' + qa('.te-t')[0].textContent, zeile() === 'Mmm' && qa('.te-t')[0].textContent === 'a');
        klick(q('.te-weg'));
        log('Löschtaste: ' + zeile(), zeile() === 'Mm');
        klick(q('.te-los'));
        await warte(500);
        ev = await ereignisse('versuch');
        log('Fehlversuch mitgeschrieben: ' + (ev[0] && ev[0].wahl), ev.length === 1 && ev[0].ok === false && ev[0].wahl === 'Mm' && ev[0].stufe === 'schreiben');
        log('verpufft, keine blassen Buchstaben nach dem ersten Mal', q('.te-schirm').classList.contains('zisch') && blass() === '');
        if (halt === 'zisch') { return stopp('zisch'); }
        await warte(1700);
        log('Zeile wieder leer', zeile() === '');

        /* das Kartenwort mit einem falschen Buchstaben: zweiter Fehlversuch, die blassen Buchstaben erscheinen */
        k = zerlege(w.text); k[k.length - 1] = (k[k.length - 1] === 'm' ? 'l' : 'm');
        k.forEach(function (x) { klick(taste(x)); });
        klick(q('.te-los'));
        await warte(2500);
        ev = await ereignisse('versuch');
        log('Fehlversuch 2: gemeint war wohl ' + ev[1].ziel + ', getippt ' + ev[1].wahl, ev.length === 2 && ev[1].ziel === w.text && ev[1].item === w.id);
        log('blasse Buchstaben: ' + blass(), blass() === w.text && zeile() === '');
        ev = await LB.speicher.ereignisse();
        log('Hilfe mitgeschrieben (fehlgriffe)', ev.some(function (e) { return e.typ === 'hilfe' && e.spiel === 'terminal' && e.grund === 'fehlgriffe'; }));
        k = zerlege(w.text);
        klick(taste(k[0]));
        log('übertippt: ' + zeile() + ' + blass ' + blass(), zeile() + blass() === w.text && zeile().length > 0);
        if (halt === 'geist') { return stopp('geist'); }
        k.slice(1).forEach(function (x) { klick(taste(x)); });
        log('Wort steht da: ' + zeile(), zeile() === w.text);
        klick(q('.te-los'));
        await warte(900);
        benutzt[w.id] = 1;
        ev = await ereignisse('lesemoment');
        log('Geheimwort gefunden, mit Hilfe (selbst: ' + (ev[0] && ev[0].selbst) + ', Versuche ' + (ev[0] && ev[0].versuche) + ')', ev.length === 1 && ev[0].item === w.id && ev[0].selbst === false && ev[0].versuche === 3 && ev[0].hilfe === true);
        log('Wirkung im Hangar: ' + qa('.te-e').length + ' Dinge, ' + q('.te-szene').className, qa('.te-e').length > 0);
        log('Zähler: ' + q('.te-zaehler').textContent + ', Streifen ' + q('.te-streifen').textContent, q('.te-zaehler b').textContent === '1' && S.terminal.gefunden.length === 1 && S.terminal.gefunden[0] === w.id && q('.te-streifen').textContent === w.bild);
        await warte(3200);
        log('Fortschritt 1, Halle aufgeräumt', voll() === 1 && qa('.te-e').length === 0 && zeile() === '');

        /* dasselbe Wort noch einmal: Spass ja, Schritt nein */
        tippe(w.text); klick(q('.te-los'));
        await warte(700);
        ev = await ereignisse('lesemoment');
        log('gleiches Wort in der Runde zählt nicht noch einmal', ev.length === 1 && qa('.te-e').length > 0);
        await warte(2600);
        log('Fortschritt bleibt 1', voll() === 1 && zeile() === '');

        /* lange nichts tun: Ansage kommt wieder, dann die blassen Buchstaben */
        await warte(7600);
        ev = await LB.speicher.ereignisse();
        log('Ansage von selbst wiederholt', ev.some(function (e) { return e.typ === 'anleitung' && e.spiel === 'terminal' && e.auto; }));
        log('Hilfe nach Warten: blass ' + blass(), ev.some(function (e) { return e.typ === 'hilfe' && e.spiel === 'terminal' && e.grund === 'wartezeit'; }) && blass().length > 1);
        w = worte.filter(function (x) { return x.text === blass(); })[0];
        tippe(w.text); klick(q('.te-los'));
        benutzt[w.id] = 1;
        await warte(3800);
        log('Fortschritt 2 (' + w.text + ')', voll() === 2);

        /* Rest der Runde: eigene Wörter, auch eins mit Gruppen-Taste */
        var rest = ['Schaf', 'Ei', 'Eis', 'Auto', 'Oma', 'Lama', 'Limo', 'Mama', 'Opa', 'Hut'].map(function (t) { return worte.filter(function (x) { return x.text === t; })[0]; })
            .concat(worte).filter(function (x) { return x && !benutzt[x.id] && zerlege(x.text); });
        while (R.nr < n && rest.length) {
            w = rest.shift(); if (benutzt[w.id]) { continue; }
            benutzt[w.id] = 1; i = R.nr;
            tippe(w.text); klick(q('.te-los'));
            if (R.nr >= n) { break; }
            await warte(3800);
            log(w.text + ' (' + zerlege(w.text).join('·') + ') → Fortschritt ' + voll(), voll() === i + 1);
        }
        if (!(await bis(function () { return q('.ergebnis'); }, 9000))) { return log('kein Ergebnisbild', false); }
        ev = await ereignisse('lesemoment');
        log('Ergebnisbild, ' + ev.length + ' Momente, selbst ' + ev.filter(function (e) { return e.selbst; }).length + ' (erwartet ' + (n - 2) + ')', ev.length === n && ev.filter(function (e) { return e.selbst; }).length === n - 2);
        log('gefunden gemerkt: ' + S.terminal.gefunden.join(' '), S.terminal.gefunden.length === n);
        ev = await ereignisse('runde');
        log('Runde mitgeschrieben (Art ' + (ev[0] && ev[0].art) + ')', ev.length === 1 && ev[0].n === n && ev[0].art === 'schreiben' && !ev[0].abbruch);
        ev = await ereignisse('versuch');
        log(ev.length + ' Versuche, davon daneben ' + ev.filter(function (e) { return !e.ok; }).length, ev.length === n + 2);
        if (halt === 'ergebnis') { return stopp('ergebnis'); }
        klick(q('.ergebnis [data-w]'));
        await warte(300);
        log('weiter: ' + LB.app.aktuell(), LB.app.aktuell() !== 'terminal');
        log('FERTIG – Fehler im Skript: ' + LB.fehler.length, LB.fehler.length === 0);
    }
    window.addEventListener('DOMContentLoaded', function () { lauf().catch(function (e) { log('Test abgebrochen: ' + (e && e.message), false); }); });
})();
