/* Lese-Spiel "Satz-Mixer": Eine Maschine mit drei Walzen – WER, TUT, WAS. Der Bildschirm oben zeigt ein Bild aus drei Zeichen
   (wer, was er tut, womit). Das Kind dreht die Walzen, bis der Satz zum Bild passt, und zieht den Hebel "Mixen".
   Passt der Satz, spielt die Maschine die Szene. Passt er nicht, spielt sie den gebauten Quatsch-Satz kurz vor und hustet Rauch.
   Auf den Walzen steht nur Text: Nur wer liest, findet die richtigen Stuecke. Vertrag: README, "Game contract". */
(function () {
    'use strict';
    var LB = window.LB;
    var ROLLEN = ['wer', 'tut', 'was'];

    /* Ein Stueck einer Walze: id (bleibt fuer immer gleich), t = Text auf der Walze, b = Bild, ge = Geschlecht (nur fuer die Pruefung
       der Artikel im Test: m / f / n, x = ohne Artikel), fig = Figur aus LB.figur statt Bild */
    function P(id, t, b, ge, fig) { return { id: id, t: t, b: b, ge: ge || '', fig: fig || '' }; }

    var OMA = P('oma', 'Oma', '👵'), OPA = P('opa', 'Opa', '👴'), MAMA = P('mama', 'Mama', '👩'), PAPA = P('papa', 'Papa', '👨');
    var PIKO = P('piko', 'Piko', '🤖', '', 'piko'), KRAKEL = P('krakel', 'Krakel', '👾', '', 'krakel');
    var LAMA = P('lama', 'Das Lama', '🦙', 'n'), DINO = P('dino', 'Der Dino', '🦖', 'm');
    var MALT = P('malt', 'malt', '🎨'), HAT = P('hat', 'hat', '🤲'), HOLT = P('holt', 'holt', '🛒'), RUFT = P('ruft', 'ruft', '📣');
    var MAG = P('mag', 'mag', '❤️'), SUCHT = P('sucht', 'sucht', '🔍'), DMOND = P('dmond', 'den Mond', '🌙', 'm');

    /* Jeder Walzensatz: jede Kombination ist ein richtiger deutscher Satz (Wer im 1. Fall, Tu-Wort mit 4. Fall, Was im 4. Fall).
       Verschiedene Saetze brauchen verschiedene Buchstaben – gezeigt wird nur, was lesbar ist. */
    var WALZEN = [
        {   /* frueh: bestimmte Artikel, kein "ei" noetig */
            id: 'm1',
            wer: [OMA, OPA, MAMA, PAPA, LAMA, P('hase', 'Der Hase', '🐰', 'm')],
            tut: [MALT, HAT, HOLT, RUFT, MAG],
            was: [P('dlama', 'das Lama', '🦙', 'n'), P('dsofa', 'das Sofa', '🛋️', 'n'), DMOND, P('dufo', 'das Ufo', '🛸', 'n'),
                P('dhut', 'den Hut', '🎩', 'm'), P('dradio', 'das Radio', '📻', 'n')]
        },
        {   /* der Satz aus dem Konzept */
            id: 'm2',
            wer: [OMA, OPA, PIKO, LAMA, DINO],
            tut: [MALT, HOLT, SUCHT, HAT, RUFT],
            was: [P('elama', 'ein Lama', '🦙', 'n'), P('erose', 'eine Rose', '🌹', 'f'), DMOND, P('elimo', 'eine Limo', '🥤', 'f'),
                P('esofa', 'ein Sofa', '🛋️', 'n')]
        },
        {   /* Roboter, Ninja, Krakel */
            id: 'm3',
            wer: [P('roboter', 'Der Roboter', '🤖', 'm'), P('ninja', 'Der Ninja', '🥷', 'm'), KRAKEL, P('drache', 'Der Drache', '🐉', 'm'),
                P('hai', 'Der Hai', '🦈', 'm')],
            tut: [P('baut', 'baut', '🔨'), P('waescht', 'wäscht', '🧼'), P('kuesst', 'küsst', '💋'), P('kauft', 'kauft', '💰'), P('wiegt', 'wiegt', '⚖️')],
            was: [P('erakete', 'eine Rakete', '🚀', 'f'), P('ekeks', 'einen Keks', '🍪', 'm'), P('esocke', 'eine Socke', '🧦', 'f'),
                P('ekaktus', 'einen Kaktus', '🌵', 'm'), P('eufo', 'ein Ufo', '🛸', 'n')]
        },
        {   /* Tiere */
            id: 'm4',
            wer: [P('hund', 'Der Hund', '🐶', 'm'), P('katze', 'Die Katze', '🐱', 'f'), P('affe', 'Der Affe', '🐵', 'm'), P('kuh', 'Die Kuh', '🐮', 'f'),
                P('igel', 'Der Igel', '🦔', 'm')],
            tut: [P('frisst', 'frisst', '🍴'), P('sieht', 'sieht', '👀'), P('hoert', 'hört', '👂'), P('badet', 'badet', '🛁'), P('liebt', 'liebt', '❤️')],
            was: [P('ebanane', 'eine Banane', '🍌', 'f'), P('eapfel', 'einen Apfel', '🍎', 'm'), P('epizza', 'eine Pizza', '🍕', 'f'),
                P('eeis', 'ein Eis', '🍦', 'n'), P('etrommel', 'eine Trommel', '🥁', 'f')]
        },
        {   /* ohne Artikel: kurze Stuecke fuer wenige Buchstaben */
            id: 'm5',
            wer: [MAMA, PAPA, DINO, P('maus', 'Die Maus', '🐭', 'f'), P('tiger', 'Der Tiger', '🐯', 'm')],
            tut: [MALT, MAG, HOLT, P('kocht', 'kocht', '🍳'), SUCHT],
            was: [P('limo', 'Limo', '🥤', 'x'), P('salat', 'Salat', '🥗', 'x'), P('tomaten', 'Tomaten', '🍅', 'x'), P('rosen', 'Rosen', '🌹', 'x'),
                P('socken', 'Socken', '🧦', 'x'), P('honig', 'Honig', '🍯', 'x')]
        },
        {   /* noch frueher (Buchstabenheft 2, ab dem P): Mehrzahl ohne Artikel */
            id: 'm6',
            wer: [OMA, OPA, MAMA, PAPA, PIKO],
            tut: [MALT, RUFT, P('filmt', 'filmt', '🎥'), HOLT],
            was: [P('enten', 'Enten', '🦆', 'x'), P('elefanten', 'Elefanten', '🐘', 'x'), P('lamas', 'Lamas', '🦙', 'x'), P('wale', 'Wale', '🐋', 'x'), P('rosen', 'Rosen', '🌹', 'x')]
        }

    ];
    var ANSAGE = 'Dreh die Walzen, bis der Satz zum Bild passt. Dann zieh den Hebel!';
    var HUSTEN = ['Hust, hust! Das Bild sieht anders aus.', 'Puff! Das war ein anderes Bild.', 'Huch! So sieht das Bild oben nicht aus.'];

    function satz(p) { return p[0].t + ' ' + p[1].t + ' ' + p[2].t + '.'; }
    function lesbare(set) {
        return ROLLEN.map(function (r) { return set[r].filter(function (p) { return LB.lernen.lesbar(p.t); }); });
    }
    /* Walzensaetze, bei denen jede Walze mindestens drei lesbare Stuecke hat */
    function spielbar() {
        var aus = [];
        WALZEN.forEach(function (set) {
            var l = lesbare(set);
            if (l.every(function (x) { return x.length >= 3; })) { aus.push({ set: set, l: l }); }
        });
        return aus;
    }
    /* Alle lesbaren Saetze als Eintraege fuer LB.lernen.zieh */
    function kombis(sp) {
        var aus = [];
        sp.forEach(function (s) {
            s.l[0].forEach(function (w) {
                s.l[1].forEach(function (t) {
                    s.l[2].forEach(function (o) {
                        var p = [w, t, o], text = satz(p);
                        aus.push({ id: 'mx-' + w.id + '-' + t.id + '-' + o.id, g: LB.inhalt.braucht(text), text: text, p: p, l: s.l, set: s.set.id });
                    });
                });
            });
        });
        return aus;
    }
    /* Wie viele Stuecke zeigt eine Walze? Erst drei, mit der Uebung vier und fuenf; nach mehreren Pannen wieder eins weniger. */
    function breite() {
        var M = LB.stand.mixer || {}, n = M.selbst || 0, v = (LB.stand.lernen.verlauf['mixer:satz'] || []).slice(-6);
        var b = n < 5 ? 3 : (n < 15 ? 4 : 5);
        if (v.length >= 6 && v.reduce(function (x, y) { return x + y; }, 0) <= 2) { b = Math.max(3, b - 1); }
        return b;
    }
    /* Stuecke fuer eine Walze: das Ziel und Nachbarn, moeglichst mit gleichem Anfangsbuchstaben */
    function waehle(les, ziel, n) {
        var andere = les.filter(function (x) { return x.id !== ziel.id; }), z0 = ziel.t.charAt(0).toLowerCase();
        var gleich = LB.misch(andere.filter(function (x) { return x.t.charAt(0).toLowerCase() === z0; })).slice(0, 2);
        var rest = LB.misch(andere.filter(function (x) { return gleich.indexOf(x) < 0; }));
        return LB.misch([ziel].concat(gleich, rest).slice(0, n));
    }
    function bild(p) {
        if (p.fig && LB.figur && LB.figur[p.fig]) { return '<span class="mx-fig">' + LB.figur[p.fig]() + '</span>'; }
        return LB.esc(p.b);
    }
    function szeneHtml(p, klasse) {
        return '<span class="' + klasse + ' wer">' + bild(p[0]) + '</span><span class="' + klasse + ' akt">' + bild(p[1]) +
            '</span><span class="' + klasse + ' was">' + bild(p[2]) + '</span>';
    }

    var lauf = null;   /* fuer die Testseite: Blick in die laufende Runde */

    LB.spiele.reg({
        id: 'mixer', art: 'lesen', n: 'Satz-Mixer', bild: '🎰', ab: 8,
        bereit: function () { return spielbar().length > 0; },
        test: { WALZEN: WALZEN, ROLLEN: ROLLEN, satz: satz, spielbar: spielbar, kombis: kombis, breite: breite, lauf: function () { return lauf; } },
        start: function (B) {
            var sp = spielbar();
            if (!sp.length) {
                B.innerHTML = '<div class="hinweis"><div class="gross">🔤</div><p>Es sind noch zu wenige Buchstaben freigegeben.</p>' +
                    '<p class="klein">Eltern: Zahnrad im Hangar → Buchstaben.</p><button class="knopf"><span class="ic">↩</span><span class="wort">Zurück</span></button></div>';
                B.addEventListener('click', function (e) { if (e.target.closest('button')) { LB.app.zeige('hangar'); } });
                return null;
            }
            var liste = kombis(sp), benutzt = {}, a = null, rollen = [], zu = true, tipp = false, letzte = null;
            var R = LB.runde.neu(B, {
                spiel: 'mixer', neu: neu, hilfe: zeigeTipp,
                intro: 'Krakel hat den Satz-Mixer verdreht! Dreh die Walzen, bis der Satz zum Bild passt. Dann zieh den Hebel.'
            });
            R.mitte.innerHTML = '<div class="mx-ziel"><div class="mx-monitor"></div></div>';
            R.feld.innerHTML = '<div class="mx-maschine"><div class="mx-schlot"></div><div class="mx-dach"><i></i><i></i><i></i><b></b><i></i><i></i><i></i></div>' +
                '<div class="mx-buehne"><div class="mx-szene"></div><div class="mx-satz lesetafel lesetext" hidden></div></div>' +
                '<div class="mx-unten"><div class="mx-walzen">' + [0, 1, 2].map(function (i) {
                    return '<div class="mx-walze" data-w="' + i + '"><button class="mx-pfeil hoch" data-d="-1" aria-label="Zurück drehen">▲</button>' +
                        '<button class="mx-fenster" data-d="1" aria-label="Weiter drehen"></button>' +
                        '<button class="mx-pfeil runter" data-d="1" aria-label="Weiter drehen">▼</button></div>';
                }).join('') + '</div><button class="mx-hebel"><span class="mx-schlitz"><i class="mx-griff"></i></span><span class="wort">Mixen</span></button></div></div>';
            var maschine = LB.q('.mx-maschine', B), monitor = LB.q('.mx-monitor', B), buehne = LB.q('.mx-buehne', B), szene = LB.q('.mx-szene', B);
            var schild = LB.q('.mx-satz', B), hebel = LB.q('.mx-hebel', B), schlot = LB.q('.mx-schlot', B), walzenEl = LB.q('.mx-walzen', B);
            var fenster = LB.qa('.mx-fenster', B), walze = LB.qa('.mx-walze', B);

            /* Schrift so gross wie moeglich; das laengste Stueck muss in das Fenster passen (mindestens 28 px) */
            function passeSchrift() {
                var breit = fenster[0].clientWidth - 8, max = 0, px;
                var faktor = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--lesefaktor')) || 1;
                walzenEl.classList.remove('eng');
                walzenEl.style.setProperty('--mx-schrift', '50px');
                LB.qa('.mx-stueck > span', walzenEl).forEach(function (s) { if (s.offsetWidth > max) { max = s.offsetWidth; } });
                px = max && breit > 0 ? Math.floor(50 * Math.min(1, breit / max)) : 40;
                walzenEl.style.setProperty('--mx-schrift', Math.max(28, Math.min(Math.round(46 * faktor), px)) + 'px');
                if (px < 28) { walzenEl.classList.add('eng'); }   /* sehr schmaler Bildschirm: lange Stuecke in zwei Zeilen statt kleiner */
            }
            function stell(i) {
                var w = rollen[i], band = fenster[i].firstChild;
                band.style.transform = 'translateY(calc(var(--mx-h) * ' + (-w.pos) + '))';
                walze[i].classList.toggle('passt', tipp && w.liste[w.pos].id === a.ziel[i].id);
            }
            function leere() { szene.innerHTML = ''; szene.className = 'mx-szene'; schild.hidden = true; buehne.className = 'mx-buehne'; }

            function neu() {
                var kand = liste, z, n = breite(), i, gleich, versuch = 0;
                if (letzte) {   /* Abwechslung: lieber ein Satz, der kein Stueck mit dem letzten teilt */
                    var frisch = liste.filter(function (x) { return x.p.every(function (p, k) { return p.id !== letzte[k].id; }); });
                    if (frisch.length >= 6) { kand = frisch; }
                }
                z = LB.lernen.zieh(kand, benutzt);
                benutzt[z.id] = 1; letzte = z.p; tipp = false;
                a = LB.lernen.eigene({ spiel: 'mixer', stufe: 'satz', art: 'mixer', item: z.id, zielText: z.text, g: z.g, optionen: [{ text: z.text, ok: true }] });
                a.ziel = z.p;
                rollen = z.p.map(function (p, k) { return { liste: waehle(z.l[k], p, n), pos: 0 }; });
                do {   /* Start: hoechstens eine Walze steht schon passend */
                    gleich = 0;
                    for (i = 0; i < 3; i++) {
                        rollen[i].pos = LB.ganz(rollen[i].liste.length);
                        if (rollen[i].liste[rollen[i].pos].id === z.p[i].id) { gleich += 1; }
                    }
                } while (gleich > 1 && ++versuch < 30);
                monitor.innerHTML = szeneHtml(z.p, 'mx-b');
                leere(); maschine.classList.remove('hilfe');
                for (i = 0; i < 3; i++) {
                    fenster[i].innerHTML = '<span class="mx-band">' + rollen[i].liste.map(function (p) {
                        return '<span class="mx-stueck lesetext" data-id="' + p.id + '"><span>' + LB.esc(p.t) + '</span></span>';
                    }).join('') + '</span>';
                    stell(i);
                }
                passeSchrift();
                lauf = { R: R, a: a, rollen: rollen, n: n };
                a.start = LB.jetzt(); zu = false;
                R.aufgabe(a, ANSAGE);
            }
            function dreh(i, d) {
                var w = rollen[i];
                w.pos = (w.pos + d + w.liste.length) % w.liste.length;
                stell(i); LB.ton.spiel('ziel');
            }
            /* Hilfe: Die passenden Stuecke leuchten auf den Walzen; wo noch gedreht werden muss, blinkt der Pfeil. */
            function zeigeTipp() {
                var i;
                tipp = true; maschine.classList.add('hilfe');
                for (i = 0; i < 3; i++) {
                    LB.qa('.mx-stueck', fenster[i]).forEach(function (s) { s.classList.toggle('tipp', s.dataset.id === a.ziel[i].id); });
                    stell(i);
                }
                LB.fx.sag('Schau mal, was auf den Walzen leuchtet!', { dauer: 2400 });
            }
            function spiele(wahl, text, recht) {
                szene.innerHTML = szeneHtml(wahl, 'mx-f');
                szene.className = 'mx-szene spielt ' + (recht ? 'recht' : 'quatsch');
                buehne.className = 'mx-buehne ' + (recht ? 'gut' : 'schief');
                schild.textContent = text; schild.hidden = false;
            }
            function mixen() {
                if (zu || !a) { return; }
                zu = true;
                var wahl = rollen.map(function (w) { return w.liste[w.pos]; }), text = satz(wahl), meine = a, hilfe;
                var recht = R.versuch(a, { text: text, ok: wahl.every(function (p, i) { return p.id === meine.ziel[i].id; }) });
                hebel.classList.add('unten'); maschine.classList.add('mixt'); LB.ton.spiel('greifer');
                R.spaeter(function () {
                    hebel.classList.remove('unten'); maschine.classList.remove('mixt'); LB.ton.spiel('einrasten');
                    spiele(wahl, text, recht);
                    if (recht) {
                        LB.ton.spiel('stern');
                        if (R.geschafft(meine, buehne, { zeichen: [wahl[0].b, wahl[1].b, wahl[2].b, '✨', '⭐'], pause: 3200 })) {
                            LB.stand.mixer = LB.stand.mixer || { selbst: 0 }; LB.stand.mixer.selbst += 1;
                        }
                        R.spaeter(function () { LB.ton.sprich(text); }, 1300);   /* der fertige Satz zum Hoeren */
                        return;
                    }
                    /* Quatsch-Szene laeuft kurz, dann hustet die Maschine Rauch */
                    R.spaeter(function () {
                        hilfe = R.fehl(meine, null, LB.wahl(HUSTEN));
                        LB.fx.funkenAn(schlot, ['💨', '💨', '☁️'], 10); LB.fx.funkenAn(buehne, ['💨', '☁️'], 6); LB.fx.ruettel(maschine);
                        buehne.classList.add('rauch');
                    }, 1500);
                    R.spaeter(function () {
                        leere(); zu = false;
                        if (hilfe) { zeigeTipp(); }
                    }, 3600);
                }, 450);
            }
            R.feld.addEventListener('click', function (e) {
                var k = e.target.closest('button'); if (!k || R.tot()) { return; }
                if (k.classList.contains('mx-hebel')) { return mixen(); }
                if (k.dataset.d && !zu) { dreh(parseInt(k.parentNode.dataset.w, 10), parseInt(k.dataset.d, 10)); }
            });
            R.start();
            return R.aufraeumen;
        }
    });
})();
