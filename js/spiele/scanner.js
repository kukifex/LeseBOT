/* Lese-Spiel "Blitz-Scanner" (fuer das zweite Halbjahr): ein Wort auf einen Blick erkennen – ohne Uhr im Bild.
   Im Visier eines grossen Roboterkopfs blitzt nach dem Druck auf "Scan" ein WORT auf, dann wird das Visier dunkel und vier
   Karten gehen auf: Bilder (bei Namenwoertern) oder vier geschriebene Woerter (bei den haeufigen kleinen Woertern).
   Das Kind tippt an, was es gesehen hat. Passt es: Scan komplett, das Ding wird hergebeamt. Passt es nicht: Bildstoerung.
   Die Anzeigezeit passt sich still an (LB.stand.scanner.ms): Start 2,0 s; nach zwei Treffern beim ersten Griff in Folge 0,2 s
   kuerzer (nie unter 0,6 s), nach einem Fehlgriff 0,3 s laenger (nie ueber 2,5 s). Nie ein Zaehler, ein Balken, eine Zahl.
   "Noch mal" zeigt das Wort noch einmal gleich lang – der Lesemoment gilt dann nicht mehr als allein geloest.
   Hilfe: Das Wort bleibt stehen, waehrend das Kind waehlt.
   Eigene Ereignisse: scanner { was: 'zeit', ms, ok, item, nochmal, weiter } je Lesemoment (ms = Anzeigezeit dieses Moments,
   ok = beim ersten Griff allein, weiter = Anzeigezeit danach) und scanner { was: 'nochmal', ms } je Druck auf "Noch mal".
   Vertrag: README, "Game contract". */
(function () {
    'use strict';
    var LB = window.LB;
    var MS_START = 2000, MS_MIN = 600, MS_MAX = 2500, RUNTER = 200, RAUF = 300;
    var KURZ = 6;                 /* auf einen Blick: Namenwoerter bis zu so vielen Buchstaben (gibt es davon zu wenige: alle) */
    var STOER = ['Bzzzt! Bildstörung!', 'Krrrk! Scanner-Salat!', 'Flimmer! Flacker!', 'Pieps! Wackelbild!'];
    /* Die Saetze enthalten keines der haeufigen kleinen Woerter – in der Sprechblase steht nie eine der Wahlmoeglichkeiten. */
    var ANSAGE = {
        wort: 'Drück Scan! Schau genau: Welches Wort blitzt? Finde dann sein Bild.',
        blitz: 'Drück Scan! Schau genau: Welches Wort blitzt? Finde dann dasselbe Wort.'
    };
    var INTRO = 'Krakel verstellt den Scanner! Drück Scan, schau genau: Welches Wort blitzt?';
    var spiel;

    function stand() {
        var S = LB.stand, s;
        if (!S.scanner || typeof S.scanner !== 'object') { S.scanner = {}; }
        s = S.scanner;
        if (!(s.ms >= MS_MIN && s.ms <= MS_MAX)) { s.ms = MS_START; }
        if (!(s.folge >= 0)) { s.folge = 0; }
        return s;
    }
    /* Anzeigezeit anpassen. wie = 'allein' (beim ersten Griff, ohne Hilfe) | 'fehl' (ein Fehlgriff) | 'hilfe' (geloest, aber nicht allein) */
    function passeAn(wie) {
        var s = stand();
        if (wie === 'fehl') { s.ms = Math.min(MS_MAX, s.ms + RAUF); s.folge = 0; }
        else if (wie === 'allein') { s.folge += 1; if (s.folge >= 2) { s.ms = Math.max(MS_MIN, s.ms - RUNTER); s.folge = 0; } }
        else { s.folge = 0; }
        return s.ms;
    }

    function alleNomen() { return LB.inhalt.woerter(LB.lernen.bekannt()); }
    /* Gezogen wird aus den Woertern bis zur Bau-Stufe des Kindes (Lernkern: LB.lernen.pool, wenn es das gibt), davon die kurzen */
    function nomen() {
        var alle = alleNomen(), p = null, kurz;
        try { p = LB.lernen.pool ? LB.lernen.pool() : null; } catch (e) { p = null; }
        if (!p || p.length < 6) { p = alle; }
        kurz = p.filter(function (w) { return w.text.length <= KURZ; });
        return kurz.length >= 6 ? kurz : p;
    }
    /* Womit hat dieses Kind den Text schon verwechselt? (Lernkern, wenn er das fuehrt – sonst nichts) */
    function eigeneVerw(stufe, text) { try { return LB.lernen.verwechselt ? LB.lernen.verwechselt(stufe, text) : []; } catch (e) { return []; } }
    function kleine() { return LB.inhalt.blitz(LB.lernen.bekannt()); }
    /* die kleinen Woerter, die das Kind aus dem Blitz-Funk kennt (dessen Vorrat), mindestens die ersten sechs */
    function kleineVorrat() { return kleine().slice(0, Math.max(6, (LB.stand.blitz && LB.stand.blitz.pool) || 0)); }
    function verw(a, b) { return a.bild === b.bild || LB.inhalt.verwechselbar(a.text, b.text); }

    /* Namenwort: vier Bilder, nie zwei verwechselbare; moeglichst gleiche Anfangsbuchstaben. Zu wenige passende Bilder → null */
    function bildAufgabe(ziel, liste, rnd) {
        rnd = rnd || LB.rnd;
        var kand = liste.filter(function (x) { return x.id !== ziel.id && !verw(ziel, x); }), z0 = ziel.text.charAt(0);
        var gleich = kand.filter(function (x) { return x.text.charAt(0) === z0; }), rest = kand.filter(function (x) { return x.text.charAt(0) !== z0; }), andere = [];
        var eig = eigeneVerw('wort', ziel.text), eigW = kand.filter(function (x) { return eig.indexOf(x.text) >= 0; }).slice(0, 2);     /* eigene Verwechsler zuerst */
        rest.sort(function (a, b) { return Math.abs(a.text.length - ziel.text.length) - Math.abs(b.text.length - ziel.text.length); });
        eigW.concat(LB.misch(gleich, rnd).slice(0, 2), LB.misch(rest.slice(0, 10), rnd), rest.slice(10), gleich).forEach(function (x) {
            if (andere.length >= 3 || andere.indexOf(x) >= 0 || andere.some(function (y) { return verw(x, y); })) { return; }
            andere.push(x);
        });
        if (andere.length < 2) { return null; }
        return LB.lernen.eigene({
            spiel: 'scanner', stufe: 'wort', art: 'scanner', item: ziel.id, zielText: ziel.text, g: ziel.g.slice(), zettel: { bild: ziel.bild },
            optionen: LB.misch([ziel].concat(andere).map(function (x) { return { bild: x.bild, text: x.text, ok: x.id === ziel.id }; }), rnd)
        });
    }
    /* kleines Wort: vier geschriebene Woerter, die sich aehnlich sehen (gleicher Anfang oder gleiche Laenge) */
    function aehnlich(a, b) { return a.charAt(0) === b.charAt(0) || a.length === b.length; }
    function wortAufgabe(ziel, liste, rnd) {
        rnd = rnd || LB.rnd;
        var kand = liste.filter(function (w) { return w.id !== ziel.id; }), andere, eig = eigeneVerw('blitz', ziel.text);
        function ordne(l) {
            return l.map(function (w) {
                var a = ziel.text, b = w.text;
                return { w: w, p: (a.charAt(0) === b.charAt(0) ? 3 : 0) + (a.length === b.length ? 2 : 0) + (a.charAt(a.length - 1) === b.charAt(b.length - 1) ? 1 : 0) + (eig.indexOf(b) >= 0 ? 4 : 0) + rnd() * 1.5 };
            }).sort(function (x, y) { return y.p - x.p; }).map(function (x) { return x.w; });
        }
        andere = ordne(kand.filter(function (w) { return aehnlich(ziel.text, w.text); })).concat(ordne(kand.filter(function (w) { return !aehnlich(ziel.text, w.text); }))).slice(0, 3);
        return LB.lernen.eigene({
            spiel: 'scanner', stufe: 'blitz', art: 'scanner', item: ziel.id, zielText: ziel.text, g: ziel.g.slice(),
            optionen: LB.misch([ziel].concat(andere).map(function (w) { return { text: w.text, ok: w.id === ziel.id }; }), rnd)
        });
    }
    /* Die naechste Aufgabe: jeder zweite Lesemoment ein kleines Wort (wenn es mindestens vier lesbare gibt), sonst ein Namenwort */
    function naechste(nr, benutzt) {
        var kl = kleine(), alle, liste, ziel, a = null, i;
        if (nr % 2 === 0 && kl.length >= 4) { return wortAufgabe(LB.lernen.zieh(kleineVorrat(), benutzt), kl); }
        alle = alleNomen(); liste = nomen();
        for (i = 0; i < 8 && !a; i++) { ziel = LB.lernen.zieh(liste, benutzt); a = bildAufgabe(ziel, alle); if (!a) { benutzt[ziel.id] = 1; } }
        return a;
    }

    LB.spiele.reg(spiel = {
        id: 'scanner', art: 'lesen', n: 'Blitz-Scanner', bild: '🔎', ab: 6,
        bereit: function () { return alleNomen().length >= 6; },
        /* Griffe fuer tests\t-scanner.js */
        test: { MS_START: MS_START, MS_MIN: MS_MIN, MS_MAX: MS_MAX, RUNTER: RUNTER, RAUF: RAUF, KURZ: KURZ, ANSAGE: ANSAGE, INTRO: INTRO, STOER: STOER,
            stand: stand, passeAn: passeAn, alleNomen: alleNomen, nomen: nomen, kleine: kleine, kleineVorrat: kleineVorrat, bildAufgabe: bildAufgabe, wortAufgabe: wortAufgabe,
            aehnlich: aehnlich, naechste: naechste },
        start: function (B) {
            if (!spiel.bereit()) {
                B.innerHTML = '<div class="hinweis"><div class="gross">🔤</div><p>Es sind noch zu wenige Buchstaben freigegeben.</p>' +
                    '<p class="klein">Eltern: Zahnrad im Hangar → Buchstaben.</p><button class="knopf"><span class="ic">↩</span><span class="wort">Zurück</span></button></div>';
                B.addEventListener('click', function (e) { if (e.target.closest('button')) { LB.app.zeige('hangar'); } });
                return null;
            }
            /* phase: bereit (vor dem ersten Scan) → blitz (Wort steht da) → wahl (Visier dunkel, Karten offen) → da (geloest) */
            var benutzt = {}, a = null, nr = 0, phase = '', zeit = 0, nochmal = 0, fehl = false, hilfeDa = false, zu = false, blitzNr = 0, ruhe = LB.jetzt();
            var R = LB.runde.neu(B, { spiel: 'scanner', neu: neu, hilfe: zeigeHilfe, intro: INTRO });
            R.mitte.innerHTML = '<div class="sc-leiste"><i></i><i></i><i></i></div>';
            R.feld.innerHTML = '<div class="sc-oben"><div class="sc-kopf"><i class="sc-antenne"></i><i class="sc-ohr l"></i><i class="sc-ohr r"></i>' +
                '<div class="sc-visier"><i class="sc-ziel"></i><i class="sc-strahl"></i><i class="sc-rausch"></i>' +
                '<span class="sc-wort lesetext"></span><div class="sc-fund"><span class="sc-fbild"></span><span class="sc-fwort lesetext"></span></div></div></div>' +
                '<button class="knopf los sc-knopf"><span class="ic">🔎</span><span class="wort">Scan</span></button></div>' +
                '<div class="sc-wahl zu"></div>';
            var leiste = LB.q('.sc-leiste', B), kopf = LB.q('.sc-kopf', B), visier = LB.q('.sc-visier', B), wort = LB.q('.sc-wort', B), fbild = LB.q('.sc-fbild', B), fwort = LB.q('.sc-fwort', B);
            var knopf = LB.q('.sc-knopf', B), wahl = LB.q('.sc-wahl', B);

            function setze(p, klasse) {
                phase = p;
                visier.className = 'sc-visier ' + klasse;
                leiste.className = 'sc-leiste p-' + p; kopf.className = 'sc-kopf p-' + p;
            }
            function knopfZeig(bild, text, an) {
                knopf.firstChild.textContent = bild; knopf.lastChild.textContent = text;
                knopf.disabled = !an; knopf.classList.toggle('aus', !an);
            }
            function neu() {
                nr += 1;
                a = naechste(nr, benutzt);
                if (!a) { return R.ende(); }
                benutzt[a.item] = 1; zeit = stand().ms; nochmal = 0; fehl = false; hilfeDa = false; zu = false; blitzNr += 1; ruhe = LB.jetzt();
                wort.textContent = ''; fbild.textContent = ''; fwort.textContent = '';
                wahl.className = 'sc-wahl zu' + (a.stufe === 'blitz' ? ' text' : ' bild');
                wahl.innerHTML = a.optionen.map(function (o, i) {
                    return '<button class="sc-karte" data-i="' + i + '"><span class="sc-tafel ' + (a.stufe === 'blitz' ? 'lesetext' : 'bild') + '"><span>' +
                        LB.esc(a.stufe === 'blitz' ? o.text : o.bild) + '</span></span></button>';
                }).join('');
                setze('bereit', 'bereit');
                knopfZeig('🔎', 'Scan', true);
                masse();
                R.aufgabe(a, ANSAGE[a.stufe]);
            }
            /* Schriftgroessen: das Wort so gross, wie es in das Visier passt; die Woerter auf den Karten ebenso */
            function masse() {
                var f, maxLen = 3, breit, px, i;
                if (!a) { return; }
                f = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--lesefaktor')) || 1;
                px = Math.max(36, Math.min(Math.round(118 * f), Math.floor(visier.clientHeight * 0.52), Math.floor((visier.clientWidth - 60) / (Math.max(3, a.zielText.length) * 0.6))));
                visier.style.setProperty('--wfs', px + 'px');
                /* nachmessen, solange das Wort zu sehen ist (andere Schrift auf dem Geraet, grosse Leseschrift): nichts darf abgeschnitten sein */
                for (i = 0; i < 20 && px > 36 && wort.offsetWidth > visier.clientWidth - 36; i++) { px = Math.max(36, px - 6); visier.style.setProperty('--wfs', px + 'px'); }
                if (a.stufe === 'blitz') {
                    a.optionen.forEach(function (o) { if (o.text.length > maxLen) { maxLen = o.text.length; } });
                    breit = (wahl.firstChild ? wahl.firstChild.clientWidth : 200) - 44;
                    px = Math.max(36, Math.min(Math.round(72 * f), Math.floor(breit / (maxLen * 0.6))));
                    wahl.style.setProperty('--kfs', px + 'px');
                    for (i = 0; i < 12 && px > 36 && LB.qa('.sc-tafel', wahl).some(function (t) { return t.scrollWidth > t.clientWidth + 1; }); i++) {
                        px = Math.max(36, px - 4); wahl.style.setProperty('--kfs', px + 'px');
                    }
                }
            }
            /* Das Wort blitzt auf. bleibt = es bleibt stehen (Hilfe) und die Karten sind offen */
            function blitze(bleibt) {
                var lauf = ++blitzNr;
                wort.textContent = a.zielText;
                LB.ton.spiel('ziel');
                if (bleibt) {
                    setze('wahl', 'an bleibt'); wahl.classList.remove('zu');
                    knopfZeig('🔁', 'Noch mal', false);
                    masse();
                    if (!a.gesehen) { a.gesehen = 1; a.start = LB.jetzt(); }
                    return;
                }
                setze('blitz', 'an'); wahl.classList.add('zu');
                knopfZeig('🔁', 'Noch mal', false);
                masse();
                R.spaeter(function () {
                    if (lauf !== blitzNr) { return; }
                    wort.textContent = '';
                    setze('wahl', 'dunkel'); wahl.classList.remove('zu');
                    knopfZeig('🔁', 'Noch mal', true);
                    a.gesehen = 1; a.start = LB.jetzt();          /* die Zeit zaehlt ab dem Moment, in dem die Karten offen sind */
                }, zeit);
            }
            function zeigeHilfe() {
                if (!a || phase === 'da' || R.tot()) { return; }
                if (zu) { R.spaeter(zeigeHilfe, 2600); return; }                       /* erst die Stoerung zu Ende */
                hilfeDa = true;
                blitze(true);
                LB.fx.sag('Jetzt bleibt dein Wort stehen. Schau genau!', { dauer: 2600 });
            }
            function drueckKnopf() {
                if (!a || zu || knopf.disabled || R.tot()) { return; }
                LB.ton.spiel('klick');
                if (phase === 'bereit') { blitze(false); return; }
                if (phase !== 'wahl' || hilfeDa) { return; }
                nochmal += 1; a.hilfe = true;                                         /* gilt nicht mehr als allein geloest */
                LB.speicher.ereignis('scanner', { was: 'nochmal', item: a.item, ziel: a.zielText, ms: zeit, nr: nochmal });
                blitze(false);
            }
            function tippe(i) {
                var k = wahl.children[i], selbst, hilfe, o;
                if (!a || zu || phase !== 'wahl' || !k || k.disabled) { return; }
                zu = true;
                if (R.versuch(a, i)) {
                    o = a.optionen[i]; blitzNr += 1;
                    wort.textContent = ''; fbild.textContent = o.bild || ''; fwort.textContent = a.zielText;
                    setze('da', 'da' + (o.bild ? '' : ' nurwort'));
                    k.classList.add('gut'); knopfZeig('🔁', 'Noch mal', false);
                    LB.ton.spiel('stern');
                    selbst = R.geschafft(a, visier, { zeichen: [o.bild || '⚡', '✨', '⭐'], pause: 1900 });
                    if (selbst) { passeAn('allein'); } else if (!fehl) { passeAn('hilfe'); }
                    LB.speicher.ereignis('scanner', { was: 'zeit', ms: zeit, ok: !!selbst, item: a.item, stufe: a.stufe, nochmal: nochmal, weiter: stand().ms });
                    return;
                }
                if (!fehl) { fehl = true; passeAn('fehl'); }                           /* einmal je Lesemoment */
                visier.classList.add('stoer');
                hilfe = R.fehl(a, visier, LB.wahl(STOER), ['⚡', '💢', '📺']);
                /* Nach "Noch mal" gilt die Aufgabe fuer den Rahmen schon als "mit Hilfe": die Hilfe nach zwei Fehlgriffen kommt dann von hier */
                if (!hilfe && a.versuche >= 2 && !hilfeDa) {
                    hilfe = true;
                    LB.speicher.ereignis('hilfe', { spiel: 'scanner', item: a.item, stufe: a.stufe, grund: 'fehlgriffe' });
                }
                R.spaeter(function () {
                    visier.classList.remove('stoer'); k.classList.add('leer'); k.disabled = true; zu = false;
                    if (hilfe && !hilfeDa) { zeigeHilfe(); }
                }, 2400);
            }
            /* Ebenso die Hilfe nach langem Warten, wenn vorher "Noch mal" gedrueckt wurde (der Rahmen hilft dann nicht mehr von selbst) */
            B.addEventListener('pointerdown', function () { ruhe = LB.jetzt(); }, true);
            var wache = setInterval(function () {
                var E = LB.stand.einstellungen, still = (LB.jetzt() - ruhe) / 1000;
                if (R.tot() || document.hidden || !a || phase !== 'wahl' || zu) { ruhe = LB.jetzt(); return; }
                if (E.hilfeNach && nochmal > 0 && !hilfeDa && still >= E.hilfeNach) {
                    LB.speicher.ereignis('hilfe', { spiel: 'scanner', item: a.item, stufe: a.stufe, grund: 'wartezeit', sek: Math.round(still) });
                    zeigeHilfe();
                }
            }, 1000);

            R.feld.addEventListener('click', function (e) {
                var k = e.target.closest('button'); if (!k || R.tot()) { return; }
                if (k.classList.contains('sc-knopf')) { drueckKnopf(); return; }
                if (k.classList.contains('sc-karte')) { tippe(parseInt(k.dataset.i, 10)); }
            });
            window.addEventListener('resize', masse);
            spiel.test.jetzt = function () { return { a: a, phase: phase, zeit: zeit, nochmal: nochmal, hilfeDa: hilfeDa, zu: zu }; };
            R.start();
            return function () { clearInterval(wache); window.removeEventListener('resize', masse); spiel.test.jetzt = null; R.aufraeumen(); };
        }
    });
})();
