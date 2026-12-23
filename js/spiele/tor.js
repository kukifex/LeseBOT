/* Lese-Spiel "Passwort-Tor" (Gebietsende, nur ueber die Karte): Krakel hockt auf einem riesigen, verriegelten Tor.
   Er kann seine eigenen Wort-Schloesser nicht entziffern. Je Lesemoment ein Schloss: Die Anzeige am Schloss zeigt, was es will,
   vier Schluesselkarten tragen die Moeglichkeiten. Schluessel ins Schloss ziehen oder antippen.
   Passt er: Schloss springt auf, Krakel wird nervoeser. Passt er nicht: Krakel kichert, harmlose Panne, noch einmal.
   Nach dem letzten Schloss: Ketten weg, Tor schwingt auf, Licht, Krakel flitzt davon. Kein Kampf, nur Austricksen. */
(function () {
    'use strict';
    var LB = window.LB;

    var ANSAGE = {
        'bild-wort': 'Welcher Schlüssel passt zum Bild? Steck ihn ins Schloss.',
        'wort-bild': 'Schau, was auf dem Schloss steht. Steck den passenden Schlüssel hinein.',
        'satz-bild': 'Was steht auf dem Schloss? Steck den passenden Schlüssel hinein.',
        silbe: 'Finde die gleiche Silbe. Steck den Schlüssel ins Schloss.',
        'gross-klein': 'Finde den gleichen Buchstaben. Steck den Schlüssel ins Schloss.',
        'klein-gross': 'Finde den gleichen Buchstaben. Steck den Schlüssel ins Schloss.'
    };
    /* Krakels Sprueche: je Stufe der Nervositaet eine Liste. Der erste ist immer derselbe. */
    var STAUNEN = [
        ['Hä? Wie machst du das?'],
        ['Das war nur Glück!', 'Hey! Das ist MEIN Schloss!', 'Woher weißt du das?', 'Das gibt es doch nicht!'],
        ['Oh oh …', 'Nicht noch eins!', 'Hilfe! Mein Tor!', 'Stopp! Stopp! Stopp!']
    ];
    var KICHERN = ['Hihihi!', 'Hähähä!', 'Kicher, kicher!', 'Ätsch!', 'Hohoho!'];
    var ABGANG = ['Uaaah! Ich bin dann mal weg!', 'Hilfe! Ich muss los!', 'Mein schönes Tor! Tschüss!', 'Ich komme wieder! Vielleicht!'];

    /* Krakel mit Zusaetzen fuer die Mimik (per CSS-Klasse ein- und ausgeblendet): Zunge, Zittermund, Schreck, Schweisstropfen */
    function krakelBild() {
        var flick = '<path class="a n" d="M-27,8 L29,6 L25,30 L-23,32Z"/>';
        var extra = '<g class="to-x to-zunge"><path d="M-6,25 q-1,14 6,14 q8,0 6,-14Z"/></g>' +
            '<g class="to-x to-zitter">' + flick + '<path class="k" d="M-20,21 l7,-6 l7,6 l7,-6 l7,6 l7,-6 l6,5"/></g>' +
            '<g class="to-x to-schreck">' + flick + '<ellipse class="d" cx="1" cy="20" rx="12" ry="10"/><ellipse class="r n" cx="1" cy="25" rx="6" ry="4"/>' +
            '<circle class="w" cx="-14" cy="-13" r="12"/><circle class="d n" cx="-13" cy="-12" r="3"/><circle class="w" cx="16" cy="-14" r="8"/><circle class="d n" cx="17" cy="-13" r="2"/></g>' +
            '<path class="to-x to-tr to-t1" d="M-52,-50 q-10,15 0,21 q10,-6 0,-21Z"/>' +
            '<path class="to-x to-tr to-t2" d="M55,-46 q-10,15 0,21 q10,-6 0,-21Z"/>' +
            '<path class="to-x to-tr to-t3" d="M-62,-20 q-8,12 0,17 q8,-5 0,-17Z"/>';
        return LB.figur.krakel().replace('</svg>', extra + '</svg>');
    }

    LB.spiele.reg({
        id: 'tor', art: 'lesen', n: 'Passwort-Tor', bild: '🚪', boss: true,
        bereit: function () { return !!LB.lernen.stufe('tor'); },
        start: function (B) {
            if (!LB.lernen.stufe('tor')) {
                B.innerHTML = '<div class="hinweis"><div class="gross">🔤</div><p>Es sind noch zu wenige Buchstaben freigegeben.</p>' +
                    '<p class="klein">Eltern: Zahnrad im Hangar → Buchstaben.</p><button class="knopf"><span class="ic">↩</span><span class="wort">Zurück</span></button></div>';
                B.addEventListener('click', function (e) { if (e.target.closest('button')) { LB.app.zeige('hangar'); } });
                return null;
            }
            var S = LB.stand, g = (LB.kampagne && LB.kampagne.aktuell()) || { id: 'frei', n: 'Tor', bild: '🚪', tor: 'Krakel hat das Tor verriegelt!' };
            var benutzt = {}, a = null, zu = false, geloest = false, zieh = null, zogZuletzt = 0, stufeK = 0, spruchTimer = 0, i, s;

            function zeigeTipp() {
                if (!a || geloest) { return; }             /* Schloss schon offen (Pause, Finale): nichts mehr zu zeigen */
                LB.qa('.to-key', keys).forEach(function (x, n) { if (a.optionen[n] && a.optionen[n].ok) { x.classList.add('tipp'); } });
                LB.fx.sag('Schau mal, der leuchtet!', { dauer: 2200 });
            }
            var R = LB.runde.neu(B, {
                spiel: 'tor', neu: neu, hilfe: zeigeTipp,
                n: g.stoerung ? Math.min(3, S.einstellungen.runde) : 0,      /* Stoerung = kleines Tor: drei Schloesser statt einer ganzen Runde */
                intro: (g.tor || 'Krakel hat das Tor verriegelt!') + ' Knack seine Schlösser mit dem passenden Schlüssel.'
            });

            R.mitte.innerHTML = '<div class="to-ort"><span class="to-obild">' + g.bild + '</span><b>' + LB.esc(g.n) + '</b></div>';
            s = '';
            for (i = 0; i < R.n; i++) { s += '<i class="to-klein"><b></b></i>'; }
            R.feld.innerHTML = '<div class="to-szene to-g-' + g.id + '"><div class="to-boden"></div>' +
                '<div class="to-tor"><div class="to-sturz"></div><div class="to-innen">' +
                '<div class="to-licht"><div class="to-strahl"></div><div class="to-held">' + LB.robot.svg(S.robot, { klasse: 'rb-jubel' }) + '</div></div>' +
                '<div class="to-fl l"><span>' + g.bild + '</span></div><div class="to-fl r"><span>' + g.bild + '</span></div>' +
                '<div class="to-ketten"><i></i><i></i><i></i><i></i></div>' +
                '<div class="to-riegel"><div class="to-reihe">' + s + '</div></div>' +
                '<div class="to-gross"><div class="to-gschloss"><div class="to-buegel"></div><div class="to-kasten">' +
                '<div class="to-anzeige lesetafel"><span class="to-ainhalt"></span><button class="rund laut" hidden aria-label="Anhören">🔊</button></div>' +
                '<div class="to-loch"><i></i></div></div></div></div>' +
                '</div></div>' +
                '<svg class="to-spur" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">' +
                '<path d="M50,16 C46,6 52,36 58,39 S62,19 66,19 S72,37 76,37 S82,17 86,17 S104,-2 118,-9"/></svg>' +
                '<div class="to-krakel n0"><div class="to-kfig">' + krakelBild() + '</div></div><div class="to-spruch" hidden></div>' +
                '</div><div class="to-keys"></div>';

            var szene = LB.q('.to-szene', B), tor = LB.q('.to-tor', B), innen = LB.q('.to-innen', B), ketten = LB.qa('.to-ketten i', B);
            var kleine = LB.qa('.to-klein', B), gross = LB.q('.to-gross', B), gschloss = LB.q('.to-gschloss', B), kasten = LB.q('.to-kasten', B);
            var anzeige = LB.q('.to-anzeige', B), ainhalt = LB.q('.to-ainhalt', B), laut = LB.q('.laut', B), loch = LB.q('.to-loch i', B);
            var krakel = LB.q('.to-krakel', B), spruch = LB.q('.to-spruch', B), keys = LB.q('.to-keys', B), spur = LB.q('.to-spur', B);

            /* Ketten: vier Arme von der Mitte des grossen Schlosses in die Ecken des Tors */
            function geometrie(weg) {
                /* Lage aus dem Layout (offset…), nicht aus dem Bild: das Schloss kann gerade in Bewegung sein */
                var w = innen.clientWidth, h = innen.clientHeight;
                if (!w || !h) { return; }
                var cx = w / 2, cy = gschloss.offsetHeight ? (gross.offsetTop + gschloss.offsetTop + gschloss.offsetHeight / 2) : h / 2;
                [[0, 0], [w, 0], [w, h], [0, h]].forEach(function (p, n) {
                    var dx = p[0] - cx, dy = p[1] - cy, el = ketten[n];
                    el.style.top = cy + 'px';
                    el.style.width = Math.round(Math.sqrt(dx * dx + dy * dy)) + 'px';
                    el.style.transform = 'rotate(' + (Math.atan2(dy, dx) * 180 / Math.PI).toFixed(1) + 'deg)' + (weg ? ' translateX(110%)' : '');
                });
            }
            /* Schrift so gross wie moeglich, aber das laengste Wort muss auf Schluessel und Anzeige passen */
            function schrift() {
                if (!a) { return; }
                var maxLen = 1, k0 = keys.children[0], zt = a.zettel.text || '';
                /* das Stilblatt rechnet die Schriftgroesse der Eltern (--lesefaktor) dazu: hier herausrechnen, damit es trotzdem passt */
                var lf = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--lesefaktor')) || 1;
                function passt(breite, zeichen, hoechstens) { return (Math.max(28, Math.min(hoechstens * lf, Math.floor(breite / (zeichen * 0.66)))) / lf).toFixed(1) + 'px'; }
                a.optionen.forEach(function (o) { if (!o.bild && o.text.length > maxLen) { maxLen = o.text.length; } });
                if (k0) { keys.style.setProperty('--kz', passt(k0.clientWidth - 104, maxLen, 54)); }
                if (zt && a.stufe === 'satz') {            /* ein Satz darf in zwei Zeilen stehen: so gross, wie er in die Anzeige passt */
                    var gs = 48;
                    do { gs -= 2; anzeige.style.setProperty('--az', gs / lf + 'px'); } while (gs > 22 && (ainhalt.scrollWidth > anzeige.clientWidth - 24 || ainhalt.offsetHeight > anzeige.clientHeight - 4));
                }
                else if (zt) { anzeige.style.setProperty('--az', passt(anzeige.clientWidth - (a.zettel.sprich ? 110 : 30), zt.length, 64)); }
            }
            function nervoes(n) {
                stufeK = n;
                krakel.className = krakel.className.replace(/\bn\d\b/, 'n' + n);
            }
            function sagKrakel(text, dauer, laut2) {
                clearTimeout(spruchTimer);
                spruch.textContent = text; spruch.hidden = false;
                spruch.classList.remove('plopp'); void spruch.offsetWidth; spruch.classList.add('plopp');
                if (laut2) { LB.ton.sprich(text); }
                spruchTimer = setTimeout(function () { spruch.hidden = true; }, dauer || 2200);
            }

            function neu() {
                a = LB.lernen.aufgabe('tor', benutzt);
                if (!a) { return R.ende(); }
                benutzt[a.item] = 1; zu = false; geloest = false; zieh = null;
                gschloss.classList.remove('offen', 'faellt', 'frisch'); void gschloss.offsetWidth; gschloss.classList.add('frisch');
                gross.classList.remove('ziel');
                kleine.forEach(function (x, n) { x.classList.toggle('dran', n === R.nr); });
                ainhalt.className = 'to-ainhalt ' + (a.zettel.bild ? 'bild' : 'text lesetext') + (a.stufe === 'satz' ? ' satz' : '');
                ainhalt.textContent = a.zettel.bild || a.zettel.text;
                laut.hidden = !a.zettel.sprich;
                keys.innerHTML = a.optionen.map(function (o, n) {
                    return '<button class="to-key" data-i="' + n + '"><span class="to-kt ' + (o.bild ? 'bild' : 'text lesetext') + (a.stufe === 'satz' ? ' satz' : '') + '">' + LB.esc(o.bild || o.text) + '</span></button>';
                }).join('');
                schrift(); geometrie(false);
                if (R.nr > 0) { LB.ton.spiel('ziel'); }
                a.start = LB.jetzt();
                R.aufgabe(a, ANSAGE[a.art] || ANSAGE['wort-bild']);
            }

            function ueberSchloss(x, y) {
                var r = gschloss.getBoundingClientRect(), m = 36;
                return x > r.left - m && x < r.right + m && y > r.top - m && y < r.bottom + m;
            }
            /* Schluessel fliegt ins Schluesselloch (auch von dort, wohin er gerade gezogen wurde), dann wird gewertet */
            function stecke(n) {
                var k = keys.children[n];
                if (!k || zu || k.disabled || R.tot()) { return; }
                zu = true;
                var alt = k.style.transform, b, l = loch.getBoundingClientRect();
                k.classList.add('zieh'); k.style.transform = '';
                b = k.getBoundingClientRect();
                k.style.transform = alt; void k.offsetWidth;
                k.classList.remove('zieh', 'tipp'); k.classList.add('fliegt');
                k.style.transform = 'translate(' + (l.left + l.width / 2 - b.left - b.width / 2) + 'px,' + (l.top + l.height / 2 - b.top - b.height / 2) + 'px) scale(.4) rotate(-8deg)';
                LB.ton.spiel('ziel');
                R.spaeter(function () { werte(k, n); }, 430);
            }
            function werte(k, n) {
                if (R.versuch(a, n)) { k.classList.add('drin'); return oeffne(); }
                /* passt nicht: Krakel kichert, Panne am Schloss, der Schluessel kommt verbogen zurueck */
                krakel.classList.add('kichert');
                sagKrakel(LB.wahl(KICHERN), 2000, false);
                var hilfe = R.fehl(a, kasten);
                R.spaeter(function () {
                    k.style.transform = ''; k.classList.remove('fliegt'); k.classList.add('krumm'); k.disabled = true;
                    krakel.classList.remove('kichert');
                    if (hilfe) { zeigeTipp(); }
                    zu = false;
                }, 2400);
            }
            function oeffne() {
                var nr = R.nr, letztes = nr + 1 >= R.n, wort = LB.inhalt.WOERTER.filter(function (w) { return w.id === a.item; })[0];
                geloest = true;
                gschloss.classList.add('offen');
                LB.ton.spiel('einrasten');
                if (kleine[nr]) { kleine[nr].classList.remove('dran'); kleine[nr].classList.add('offen'); }
                LB.fx.funkenAn(loch, ['✨', '⭐', '🔓'], 8);
                nervoes(letztes ? 3 : Math.min(3, Math.max(1, Math.ceil((nr + 1) / R.n * 3))));
                if (letztes) { return finale(); }
                R.geschafft(a, kasten, { zeichen: wort ? [wort.bild, '✨', '⭐'] : ['🔓', '✨', '⭐'], pause: 2500 });
                R.spaeter(function () { sagKrakel(nr === 0 ? STAUNEN[0][0] : LB.wahl(STAUNEN[Math.min(2, stufeK - 1)]), 2400, true); }, 800);
                R.spaeter(function () { gschloss.classList.add('faellt'); LB.ton.spiel('bumm'); }, 1700);
            }
            /* Das grosse Ende im Spielfeld; erst danach meldet das Spiel den letzten Lesemoment als geschafft */
            function finale() {
                zu = true; keys.classList.add('aus');
                sagKrakel('Oh nein! Mein Tor!', 1500, true);
                R.spaeter(function () {
                    szene.classList.add('los'); gschloss.classList.add('faellt'); geometrie(true);
                    LB.ton.spiel('bumm'); LB.fx.ruettel(tor);
                }, 700);
                R.spaeter(function () {
                    szene.classList.add('auf');
                    LB.ton.spiel('kapsel'); LB.ton.spiel('stern'); LB.fx.konfetti();
                    LB.fx.funkenAn(innen, ['✨', '⭐', '🌟', g.bild], 16);
                    sagKrakel(LB.wahl(ABGANG), 2600, true);
                }, 1300);
                R.spaeter(function () {
                    krakel.classList.add('flitzt'); spur.classList.add('an');
                    LB.ton.spiel('turbo');
                    R.spaeter(function () { LB.ton.spiel('troete'); }, 350);
                }, 2100);
                R.spaeter(function () {
                    LB.fx.konfetti();
                    R.aufgabe(a);                          /* Wartezeit des Rahmens neu starten: keine Ansage mitten in den Jubel */
                    R.geschafft(a, innen, { zeichen: ['⭐', '✨', '🎉', '🔓'], pause: 2000 });
                }, 3500);
            }

            /* Antippen = einstecken. Ziehen: Schluessel folgt dem Finger, ueber dem Schloss loslassen. */
            keys.addEventListener('pointerdown', function (e) {
                var k = e.target.closest('.to-key');
                if (!k || zu || k.disabled || R.tot() || zieh) { return; }
                zieh = { k: k, n: parseInt(k.dataset.i, 10), x: e.clientX, y: e.clientY, id: e.pointerId, weit: false };
                try { k.setPointerCapture(e.pointerId); } catch (err) { /* kuenstlicher Zeiger im Test */ }
            });
            B.addEventListener('pointermove', function (e) {
                if (!zieh || e.pointerId !== zieh.id || zu) { return; }
                var dx = e.clientX - zieh.x, dy = e.clientY - zieh.y;
                if (!zieh.weit && dx * dx + dy * dy < 196) { return; }
                zieh.weit = true;
                zieh.k.classList.add('zieh');
                zieh.k.style.transform = 'translate(' + dx + 'px,' + dy + 'px) scale(1.05)';
                gross.classList.toggle('ziel', ueberSchloss(e.clientX, e.clientY));
            });
            function lass(e) {
                if (!zieh || e.pointerId !== zieh.id) { return; }
                var z = zieh; zieh = null;
                gross.classList.remove('ziel');
                if (!z.weit) { return; }                       /* nur getippt: das click-Ereignis kommt gleich */
                zogZuletzt = LB.jetzt();
                if (e.type === 'pointerup' && ueberSchloss(e.clientX, e.clientY)) { return stecke(z.n); }
                z.k.classList.remove('zieh'); z.k.style.transform = '';
                LB.ton.spiel('klick');
            }
            B.addEventListener('pointerup', lass);
            B.addEventListener('pointercancel', lass);
            keys.addEventListener('click', function (e) {
                var k = e.target.closest('.to-key');
                if (!k || zu || k.disabled || R.tot() || LB.jetzt() - zogZuletzt < 400) { return; }
                stecke(parseInt(k.dataset.i, 10));
            });
            laut.addEventListener('click', function () { if (a && a.zettel.sprich) { LB.ton.sprich(a.zettel.sprich); } });

            /* Groesse geaendert (Geraet gedreht, Stilblatt erst jetzt da): Schrift und Ketten neu ausmessen */
            function beiGroesse() { if (!R.tot()) { schrift(); geometrie(szene.classList.contains('los')); } }
            var waechter = window.ResizeObserver ? new ResizeObserver(beiGroesse) : null;
            if (waechter) { waechter.observe(innen); waechter.observe(keys); }
            window.addEventListener('resize', beiGroesse);

            R.start();
            return function () { clearTimeout(spruchTimer); if (waechter) { waechter.disconnect(); } window.removeEventListener('resize', beiGroesse); R.aufraeumen(); };
        }
    });
})();
