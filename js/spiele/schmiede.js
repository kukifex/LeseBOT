/* Lese-Spiel "Silben-Schmiede": Der Zettel zeigt ein Ding. Auf der Werkbank liegen Silben-Bloecke (die Silben des Wortes
   und aehnliche, die nicht passen). Bloecke der Reihe nach auf den Amboss tippen, dann "Haemmern".
   Passt es: Funken, das Wort ist zusammengeschweisst und das Ding springt heraus. Passt es nicht: Rauch, Bloecke fliegen zurueck.
   Ehrlich gesagt: Das Bild verraet, welches Wort gemeint ist. Geuebt wird das Lesen der Silben und das Zusammenbauen.
   Rahmen: LB.runde (README, "Game contract"). Ein Versuch = ein Hammerschlag. */
(function () {
    'use strict';
    var LB = window.LB;
    var MIN = 6;                                        /* so viele lesbare Woerter mit 2 oder 3 Silben braucht das Spiel */
    var VOKAL = ['a', 'e', 'i', 'o', 'u'];
    var TABU = ['kack', 'fick', 'nazi', 'piss', 'titt', 'arsch', 'sex'];   /* darf aus zwei Bloecken nicht entstehen */
    var ANSAGE = 'Was zeigt das Bild? Leg die passenden Blöcke der Reihe nach auf den Amboss und drück auf Hämmern.';
    var AMBOSS = '<svg class="sm-amboss" viewBox="0 0 600 150" aria-hidden="true"><defs><linearGradient id="sm-stahl" x1="0" y1="0" x2="0" y2="1">' +
        '<stop offset="0" stop-color="#c3ccda"/><stop offset=".3" stop-color="#7c899e"/><stop offset="1" stop-color="#3b465b"/></linearGradient></defs>' +
        '<path d="M6,36 Q60,12 130,10 L470,10 Q540,12 594,36 Q530,56 460,58 L420,58 Q392,66 388,96 L404,108 L420,108 L436,142 L164,142 L180,108 L196,108 L212,96 Q208,66 180,58 L140,58 Q70,56 6,36Z" ' +
        'fill="url(#sm-stahl)" stroke="#0e1420" stroke-width="6" stroke-linejoin="round"/>' +
        '<path d="M70,22 Q100,16 132,16 L468,16 Q500,16 530,22" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="5" stroke-linecap="round"/>' +
        '<path d="M214,98 L386,98" fill="none" stroke="#0e1420" stroke-opacity=".35" stroke-width="6" stroke-linecap="round"/>' +
        '<path class="sm-neon" d="M196,126 L404,126" fill="none" stroke="#29e6ff" stroke-width="6" stroke-linecap="round"/>' +
        '<circle cx="182" cy="126" r="6" fill="#ffc531" stroke="#0e1420" stroke-width="3"/><circle cx="418" cy="126" r="6" fill="#ffc531" stroke="#0e1420" stroke-width="3"/></svg>';

    /* Woerter mit 2 oder 3 Silben, bei denen auch jede einzelne Silbe mit den freigegebenen Zeichen lesbar ist */
    function schmiedbar(w) {
        return w.silben.length >= 2 && w.silben.length <= 3 && w.silben.join('') === w.text &&
            w.silben.every(function (s) { return LB.lernen.lesbar(s); });
    }
    function vorrat() { return LB.inhalt.woerter(LB.lernen.bekannt()).filter(schmiedbar); }
    /* Womit gespielt wird: die Woerter bis zur Wortbau-Stufe des Kindes (LB.lernen.pool) – nur wenn das zu wenige sind, alle lesbaren */
    function spielVorrat() {
        var p = null;
        try { p = LB.lernen.pool ? LB.lernen.pool().filter(schmiedbar) : null; } catch (e) { p = null; }
        return p && p.length >= MIN ? p : vorrat();
    }
    function tabu(t) { t = t.toLowerCase(); return TABU.some(function (x) { return t.indexOf(x) >= 0; }); }
    /* Selbstlaut tauschen: "Lu" -> "La", "pe" -> "po" (nur Silben mit genau einem einfachen Selbstlaut) */
    function getauscht(s) {
        var m = /^([^aeiouäöü]*)([aeiou])([^aeiouäöü]*)$/i.exec(s), aus = [];
        if (!m) { return aus; }
        var gross = m[1] === '' && m[2] !== m[2].toLowerCase();
        VOKAL.forEach(function (v) {
            if (v !== m[2].toLowerCase()) { aus.push(m[1] + (gross ? v.toUpperCase() : v) + m[3]); }
        });
        return aus;
    }
    /* Bloecke fuer ein Wort: seine Silben (r = Stelle im Wort) und Silben, die nicht passen (r = -1).
       Immer mindestens ein zweiter Wortanfang (gross geschrieben) und ein zweites Ende, damit die Schreibweise nichts verraet. */
    function bloecke(w, alle, anzahl) {
        var echt = w.silben.map(function (s, i) { return { t: s, r: i }; }), aus = echt.slice(), klein = {}, hinten, i;
        echt.forEach(function (b) { klein[b.t.toLowerCase()] = 1; });
        function passt(t) {
            if (!t || klein[t.toLowerCase()] || !LB.lernen.lesbar(t) || tabu(t)) { return false; }
            return !aus.some(function (b) { return tabu(t + b.t) || tabu(b.t + t); });
        }
        function nimm(kand) {
            for (var k = 0; k < kand.length; k++) {
                if (passt(kand[k])) { klein[kand[k].toLowerCase()] = 1; aus.push({ t: kand[k], r: -1 }); return true; }
            }
            return false;
        }
        /* gleiche Stelle im Wort; zuerst gleicher Anfangsbuchstabe (auch mit getauschtem Selbstlaut), dann aehnlich lange */
        function kandidaten(silbe, erste) {
            var c = silbe.charAt(0).toLowerCase(), nah = getauscht(silbe), fern = [];
            alle.forEach(function (x) {
                if (x.id === w.id) { return; }
                x.silben.forEach(function (s, n) {
                    if ((n === 0) !== erste) { return; }
                    if (s.charAt(0).toLowerCase() === c) { nah.push(s); } else { fern.push(s); }
                });
            });
            fern = LB.misch(fern);
            fern.sort(function (a, b) { return Math.abs(a.length - silbe.length) - Math.abs(b.length - silbe.length); });
            return LB.misch(nah).concat(fern);
        }
        nimm(kandidaten(echt[0].t, true));
        hinten = LB.misch(echt.slice(1));
        for (i = 0; aus.length < anzahl && i < 4; i++) { nimm(kandidaten(hinten[i % hinten.length].t, false)); }
        if (aus.length < anzahl) { nimm(kandidaten(echt[0].t, true)); }
        return LB.misch(aus);
    }

    function huch(w) { return 'Huch, ' + (w.art === 'die' ? 'eine ' : 'ein ') + w.text + '!'; }        /* jeder dieser Saetze hat seine Aufnahme (tests/korpus.js) */
    LB.spiele.reg({
        id: 'schmiede', test: { huch: huch }, art: 'lesen', n: 'Silben-Schmiede', bild: '🔨', ab: 1,
        bereit: function () { return vorrat().length >= MIN; },
        start: function (B) {
            var liste = spielVorrat();
            if (liste.length < MIN) {
                B.innerHTML = '<div class="hinweis"><div class="gross">🔤</div><p>Es sind noch zu wenige Buchstaben freigegeben.</p>' +
                    '<p class="klein">Eltern: Zahnrad im Hangar → Buchstaben.</p><button class="knopf"><span class="ic">↩</span><span class="wort">Zurück</span></button></div>';
                B.addEventListener('click', function (e) { if (e.target.closest('button')) { LB.app.zeige('hangar'); } });
                return null;
            }
            var benutzt = {}, a = null, wort = null, zu = false, plaetze = [], slotEls = [];
            var R = LB.runde.neu(B, { spiel: 'schmiede', neu: neu, hilfe: zeigeHilfe, intro: 'Krakel hat alles in Stücke gehauen! Schmiede die Sachen wieder zusammen.' });
            R.mitte.innerHTML = '<div class="sm-zettel"><span class="sm-bild"></span><button class="rund laut" aria-label="Anhören">🔊</button></div>';
            R.feld.innerHTML = '<div class="sm-halle"><div class="sm-ofen"><i class="sm-rohr"></i><i class="sm-uhr"></i><i class="sm-glut"></i></div>' +
                '<div class="sm-krakel">' + (LB.figur ? LB.figur.krakel() : '') + '</div>' +
                '<div class="sm-werk"><div class="sm-traeger"></div><div class="sm-fall"><div class="sm-stange"></div><div class="sm-kopf"></div></div>' +
                '<div class="sm-tisch"><div class="sm-ding"></div><div class="sm-rauch"></div><div class="sm-slots"></div></div>' + AMBOSS + '</div></div>' +
                '<div class="sm-unten"><div class="sm-bank"></div>' +
                '<button class="knopf los sm-hau"><span class="ic">🔨</span><span class="wort">Hämmern</span></button></div>';
            var bild = LB.q('.sm-bild', B), fall = LB.q('.sm-fall', B), stange = LB.q('.sm-stange', B), kopf = LB.q('.sm-kopf', B);
            var tisch = LB.q('.sm-tisch', B), slots = LB.q('.sm-slots', B), ding = LB.q('.sm-ding', B), rauch = LB.q('.sm-rauch', B);
            var amboss = LB.q('.sm-amboss', B), bank = LB.q('.sm-bank', B), krakel = LB.q('.sm-krakel', B);

            function neu() {
                var kurz = liste.filter(function (w) { return w.silben.length === 2; }), it, bl, zuletzt = wort, i;
                /* die ersten beiden Lesemomente einer Runde: kurze Woerter; nie zweimal dasselbe hintereinander */
                for (i = 0; i < 6; i++) { wort = LB.lernen.zieh(R.nr < 2 && kurz.length >= 4 ? kurz : liste, benutzt); if (wort !== zuletzt) { break; } }
                benutzt[wort.id] = 1; zu = false;
                a = LB.lernen.eigene({
                    spiel: 'schmiede', stufe: 'silbe', art: 'schmiede', item: wort.id, zielText: wort.text, g: wort.g.slice(),
                    zettel: { bild: wort.bild }, optionen: [{ text: wort.text, ok: true }]
                });
                it = LB.stand.lernen.items[wort.id];
                bl = bloecke(wort, liste, wort.silben.length === 3 || (it && it.s >= 2) ? 5 : 4);
                bild.textContent = wort.bild;
                ding.classList.remove('da'); ding.textContent = ''; tisch.classList.remove('glueht'); slots.classList.remove('fertig', 'tipp');
                slots.innerHTML = wort.silben.map(function () { return '<div class="sm-slot"></div>'; }).join('');
                bank.innerHTML = bl.map(function (b, k) {
                    return '<div class="sm-platz"><button class="sm-block" data-p="' + k + '" data-r="' + b.r + '" data-t="' + LB.esc(b.t) + '">' +
                        '<span class="lesetext">' + LB.esc(b.t) + '</span></button></div>';
                }).join('');
                plaetze = LB.qa('.sm-platz', bank); slotEls = LB.qa('.sm-slot', slots);
                masse();
                R.aufgabe(a, ANSAGE);
            }
            /* Schrift so gross wie moeglich; alle Bloecke gleich breit, damit die Breite nichts verraet (auch nach dem Drehen des Tablets) */
            function masse() {
                var bl = LB.qa('.sm-block', R.feld), n = plaetze.length, maxLen = 1, f, frei, px, bw;
                if (!n) { return; }
                bl.forEach(function (b) { if (b.dataset.t.length > maxLen) { maxLen = b.dataset.t.length; } });
                f = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--lesefaktor')) || 1;
                frei = Math.floor((bank.clientWidth - 24 - 12 * (n - 1) - 3) / n) - 6;      /* 3 px Luft: sonst bricht die Reihe bei krummen Breiten um */
                px = Math.max(28, Math.min(Math.round(54 * f), Math.floor((frei - 40) / (maxLen * 0.62)), Math.floor(((bl[0] ? bl[0].offsetHeight : 86) - 22) / 1.15)));
                bw = Math.max(96, Math.min(frei, Math.max(124, Math.round(maxLen * 0.62 * px + 48))));
                R.feld.style.setProperty('--bw', Math.floor(bw) + 'px');
                R.feld.style.setProperty('--sf', px + 'px');
            }
            /* Block von seinem Ort zu einem neuen Ort gleiten lassen */
            function flieg(el, wohin) {
                var r1 = el.getBoundingClientRect(), r2;
                wohin.appendChild(el);
                r2 = el.getBoundingClientRect();
                el.style.transition = 'none';
                el.style.transform = 'translate(' + (r1.left - r2.left) + 'px,' + (r1.top - r2.top) + 'px)';
                void el.offsetWidth;
                el.style.transition = ''; el.style.transform = '';
            }
            function aufAmboss(b) { return b.parentNode.classList.contains('sm-slot'); }
            function lege(b) {
                var leer = slotEls.filter(function (s) { return !s.firstChild; })[0];
                if (!leer) { LB.fx.ruettel(slots); LB.ton.spiel('panne'); return; }
                flieg(b, leer); LB.ton.spiel('ziel');
            }
            function zurueck(b) { flieg(b, plaetze[parseInt(b.dataset.p, 10)]); }
            function zeigeHilfe() {
                if (!a || R.tot()) { return; }
                if (zu) { R.spaeter(zeigeHilfe, 2700); return; }
                LB.qa('.sm-block', R.feld).forEach(function (b) {
                    var r = parseInt(b.dataset.r, 10);
                    if (aufAmboss(b) && slotEls.indexOf(b.parentNode) !== r) { zurueck(b); }
                    if (r >= 0) { b.classList.add('tipp'); b.dataset.nr = r + 1; b.style.animationDelay = (r * 0.35) + 's'; }
                });
                slots.classList.add('tipp');
                LB.fx.sag('Schau mal, die leuchten! Fang bei der Eins an.', { dauer: 2800 });
            }
            function haemmern() {
                if (zu) { return; }
                var da = slotEls.map(function (s) { return s.firstChild; }), text, r1, r2;
                if (da.some(function (b) { return !b; })) {
                    LB.fx.sag('Leg erst die Blöcke auf den Amboss.', { dauer: 2200 }); LB.fx.ruettel(slots); LB.ton.spiel('ziel');
                    return;
                }
                zu = true;
                text = da.map(function (b) { return b.dataset.t; }).join('');
                /* am Platz messen, nicht am Block: der gleitet vielleicht noch von der Werkbank herueber */
                r1 = slotEls[0].getBoundingClientRect(); r2 = kopf.getBoundingClientRect();
                fall.style.setProperty('--hub', Math.max(20, stange.getBoundingClientRect().height + r1.top + slotEls[0].clientTop - r2.bottom + 4) + 'px');
                LB.ton.spiel('greifer');
                R.spaeter(function () { LB.ton.spiel('bumm'); LB.ton.spiel('einrasten'); LB.fx.ruettel(amboss); werte(text); }, 180);
                R.spaeter(function () { fall.style.removeProperty('--hub'); }, 360);
            }
            function werte(text) {
                var anderes, hilfe;
                if (R.versuch(a, { text: text, ok: text === wort.text })) {
                    LB.fx.funkenAn(tisch, ['✨', '💥', '🔥', '⭐'], 16);
                    tisch.classList.add('glueht'); krakel.classList.add('schreck');
                    R.spaeter(function () {
                        slots.classList.remove('tipp'); slots.classList.add('fertig');
                        slots.innerHTML = '<div class="sm-wort lesetext">' + LB.esc(wort.text) + '</div>';
                        ding.textContent = wort.bild; ding.classList.add('da');
                        R.geschafft(a, ding, { zeichen: [wort.bild, '✨', '⭐'], pause: 2100 });
                    }, 260);
                    R.spaeter(function () { krakel.classList.remove('schreck'); }, 2000);
                    return;
                }
                /* daneben: Rauch und eine Panne. Ist zufaellig ein anderes Ding entstanden, sagt Piko, was es ist. */
                rauch.classList.remove('puff'); void rauch.offsetWidth; rauch.classList.add('puff');
                anderes = LB.inhalt.woerter(LB.lernen.bekannt()).filter(function (w) { return w.text === text; })[0];
                hilfe = R.fehl(a, tisch, anderes ? huch(anderes) : null);
                krakel.classList.add('lacht');
                R.spaeter(function () {
                    LB.qa('.sm-block', slots).forEach(zurueck);
                    krakel.classList.remove('lacht'); rauch.classList.remove('puff'); zu = false;
                    if (hilfe) { zeigeHilfe(); }
                }, 2400);
            }
            R.feld.addEventListener('click', function (e) {
                var k = e.target.closest('button'); if (!k || R.tot()) { return; }
                if (k.classList.contains('sm-hau')) { haemmern(); return; }
                if (k.classList.contains('sm-block') && !zu) {
                    if (aufAmboss(k)) { zurueck(k); LB.ton.spiel('klick'); } else { lege(k); }
                }
            });
            LB.q('.laut', R.mitte).addEventListener('click', function () { if (wort && !R.tot()) { LB.ton.sprich(wort.text); } });
            window.addEventListener('resize', masse);
            /* Die Werkbank wird schmaler, sobald die Spielschrift geladen ist (der Knopf "Hämmern" wird breiter) – ohne Fenster-Ereignis.
               Bei langen Silben ("Schlit", "Schrau") fuellen die Bloecke die Bank ganz aus, die Reihe brach dann um und schob den
               Amboss unter den Hammer. Deshalb: bei jeder Aenderung der Bank neu messen. */
            var wacht = null;
            if (window.ResizeObserver) { wacht = new ResizeObserver(function () { masse(); }); wacht.observe(bank); }
            if (document.fonts && document.fonts.ready) { document.fonts.ready.then(function () { if (!R.tot()) { masse(); } }); }
            R.start();
            return function () { window.removeEventListener('resize', masse); if (wacht) { wacht.disconnect(); } R.aufraeumen(); };
        }
    });
})();
