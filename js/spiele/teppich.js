/* Lese-Spiel "Silben-Teppich": Krakel hat die Bruecke ueber die Schlucht abgeschaltet. Uebrig ist ein Teppich aus
   Leuchtplatten, drei je Reihe, auf jeder steht eine Silbe. In jeder Reihe traegt nur EINE Platte – Piko nennt sie:
   mit der Stimme des Geraets (Lautsprecher-Knopf = noch einmal; auf der Fahne steht dann nichts Geschriebenes), oder,
   wenn das Geraet keine deutsche Stimme hat oder die Sprache abgeschaltet ist, als GROSSE Silbe auf Pikos Fahne.
   Der eigene Roboter huepft Reihe fuer Reihe hinueber. Falsche Platte: sie flackert aus, er wackelt zurueck, die Platte ist weg.
   Warum: Die Silbe ist der Dreh- und Angelpunkt im ersten Schuljahr – Silben sollen so sicher werden, dass sie von selbst gehen.
   Eine Reihe = ein Lesemoment, eine Runde = so viele Reihen wie Lesemomente, dann die andere Seite mit der Schraubenkiste.
   Rahmen: LB.runde (README, "Game contract"). */
(function () {
    'use strict';
    var LB = window.LB;
    var MIN = 6;                                  /* so viele Silben braucht das Spiel */
    var UMKEHR = 'mlnrstpfk';                     /* mit diesen Mitlauten ist die umgedrehte Silbe gut lesbar (am, ol, ik) */
    var NACHBAR = { b: 'dp', d: 'bt', p: 'b', m: 'n', n: 'm', g: 'k', k: 'g', t: 'd', f: 'w', w: 'f', s: 'z', z: 's' };   /* sehen oder klingen aehnlich */
    var ANSAGE = {
        hoeren: 'Hör zu, welche Silbe Piko sagt. Tippe auf die Platte mit dieser Silbe.',
        fahne: 'Schau auf Pikos Fahne. Tippe auf die Platte mit der gleichen Silbe.'
    };
    var INTRO = {
        hoeren: 'Krakel hat die Brücke abgeschaltet! In jeder Reihe hält nur eine Platte. Hör zu, welche Silbe Piko sagt.',
        fahne: 'Krakel hat die Brücke abgeschaltet! In jeder Reihe hält nur eine Platte. Pikos Fahne zeigt dir die Silbe.'
    };
    var PATZER = ['Zzzt! Die Platte geht aus!', 'Brzzl! Kurzschluss!', 'Huch! Die wackelt ja!', 'Bzzz! Kein Strom!'];
    var WELLE = '<svg class="tp-welle" viewBox="0 0 64 48" aria-hidden="true"><path class="tp-w0" d="M6,18 L16,18 L28,8 L28,40 L16,30 L6,30Z"/>' +
        '<path d="M36,16 Q42,24 36,32"/><path d="M43,10 Q53,24 43,38"/><path d="M50,4 Q64,24 50,44"/></svg>';
    var blick = null;                             /* fuer die Test-Seite: Blick in das laufende Spiel */

    function vorrat() { return LB.inhalt.silben(LB.lernen.bekannt()); }
    /* Nennt Piko die Silbe mit der Stimme? Sonst steht sie auf der Fahne. */
    function mitStimme() { return LB.ton.hatStimme() && LB.stand.einstellungen.sprache !== false; }

    /* Eine Reihe: die tragende Platte und zwei andere. Die anderen teilen den Mitlaut (ma – mo) oder den Selbstlaut (ma – la),
       ab und zu liegt das umgedrehte Paar dabei (ma – am). Reihenfolge gemischt: der Platz verraet nichts. */
    function reihe(ziel, liste, rnd) {
        rnd = rnd || LB.rnd;
        var k = ziel.g[0], v = ziel.g[1], kons = [], vok = [], rest = [], nah, f1, f2, opt, um = v + k;
        liste.forEach(function (x) {
            if (x.id === ziel.id) { return; }
            if (x.g[0] === k) { kons.push(x); } else if (x.g[1] === v) { vok.push(x); } else { rest.push(x); }
        });
        kons = LB.misch(kons, rnd); vok = LB.misch(vok, rnd); rest = LB.misch(rest, rnd);
        nah = vok.filter(function (x) { return (NACHBAR[k] || '').indexOf(x.g[0]) >= 0; });
        if (nah.length && rnd() < 0.6) { vok = nah.concat(vok.filter(function (x) { return nah.indexOf(x) < 0; })); }
        f1 = kons.shift() || vok.shift() || rest.shift();
        f2 = vok.shift() || kons.shift() || rest.shift();
        opt = [{ text: ziel.text, ok: true }, { text: f1.text, ok: false }, { text: f2.text, ok: false }];
        if (k.length === 1 && v.length === 1 && UMKEHR.indexOf(k) >= 0 && LB.lernen.lesbar(um) && rnd() < 0.3) {
            opt[rnd() < 0.5 ? 1 : 2] = { text: um, ok: false, um: true };
        }
        return LB.misch(opt, rnd);
    }
    /* Der ganze Teppich fuer eine Runde: n Reihen, jede mit einer anderen Silbe (schwache und Fokus-Silben oefter) */
    function plane(n) {
        var liste = vorrat(), benutzt = {}, aus = [], i, z;
        for (i = 0; i < n; i++) {
            z = LB.lernen.zieh(liste, benutzt); benutzt[z.id] = 1;
            aus.push({ ziel: z, opt: reihe(z, liste) });
        }
        return aus;
    }

    LB.spiele.reg({
        id: 'teppich', art: 'lesen', n: 'Silben-Teppich', bild: '🟦', ab: 1,
        bereit: function () { return vorrat().length >= MIN; },
        start: function (B) {
            if (vorrat().length < MIN) {
                B.innerHTML = '<div class="hinweis"><div class="gross">🔤</div><p>Es sind noch zu wenige Buchstaben freigegeben.</p>' +
                    '<p class="klein">Eltern: Zahnrad im Hangar → Buchstaben.</p><button class="knopf"><span class="ic">↩</span><span class="wort">Zurück</span></button></div>';
                B.addEventListener('click', function (e) { if (e.target.closest('button')) { LB.app.zeige('hangar'); } });
                return null;
            }
            var S = LB.stand, a = null, zu = true, hilfeAn = false, stimme = mitStimme(), sagT = 0, wo = null, beob = null;
            var KRAKEL = LB.figur ? LB.figur.krakel() : '', PIKO = LB.figur ? LB.figur.piko() : '🤖';
            var R = LB.runde.neu(B, { spiel: 'teppich', neu: neu, hilfe: function () { zeigeTipp(); }, intro: stimme ? INTRO.hoeren : INTRO.fahne });
            var reihen = plane(R.n), h = '', i;

            R.mitte.innerHTML = '<div class="tp-funk"><span class="tp-piko">' + PIKO + '</span><span class="tp-mast"></span>' +
                '<button class="tp-fahne" aria-label="Noch einmal hören"></button><button class="rund laut tp-laut" aria-label="Noch einmal hören">🔊</button></div>';
            for (i = reihen.length - 1; i >= 0; i--) {          /* die fernste Reihe steht oben */
                h += '<div class="tp-reihe" data-r="' + i + '">' + reihen[i].opt.map(function (o, j) {
                    return '<button class="tp-platte" data-r="' + i + '" data-i="' + j + '"><span class="lesetext">' + LB.esc(o.text) + '</span></button>';
                }).join('') + '</div>';
            }
            R.feld.innerHTML = '<div class="tp"><div class="tp-wand li"></div><div class="tp-wand re"></div><div class="tp-welt">' +
                '<div class="tp-drueben"><div class="tp-tor"></div><div class="tp-krakel">' + KRAKEL + '</div><div class="tp-kiste"><span>🔩</span></div><i class="tp-platz"></i></div>' +
                '<div class="tp-bruecke">' + h + '</div>' +
                '<div class="tp-start"><i class="tp-pad"></i></div>' +
                '<div class="tp-rob"><div class="tp-fig">' + LB.robot.svg(S.robot, { klasse: 'rb-idle' }) + '</div></div></div></div>';
            var tp = LB.q('.tp', B), welt = LB.q('.tp-welt', B), rob = LB.q('.tp-rob', B), fig = LB.q('.tp-fig', B), pad = LB.q('.tp-pad', B);
            var kiste = LB.q('.tp-kiste', B), krakel = LB.q('.tp-krakel', B), platz = LB.q('.tp-platz', B);
            var fahne = LB.q('.tp-fahne', B), laut = LB.q('.tp-laut', B);

            function reiheEl(r) { return LB.q('.tp-reihe[data-r="' + r + '"]', welt); }
            function sichere(r) {
                var j = -1; reihen[r].opt.forEach(function (o, n) { if (o.ok) { j = n; } });
                return LB.q('.tp-platte[data-r="' + r + '"][data-i="' + j + '"]', welt);
            }

            /* ----- Wo steht der Roboter? Alles in Koordinaten der Welt, die als Ganzes verschoben wird ----- */
            /* offsetTop zaehlt ab der Innenkante des Rahmens: der Rand der Zwischen-Elemente kommt dazu */
            function oben(el) { var y = 0, e = el; while (e && e !== welt) { y += e.offsetTop; e = e.offsetParent; if (e && e !== welt) { y += e.clientTop; } } return y; }
            function links(el) { var x = 0, e = el; while (e && e !== welt) { x += e.offsetLeft; e = e.offsetParent; if (e && e !== welt) { x += e.clientLeft; } } return x; }
            /* wo.vor = wo er davor stand: dorthin wackelt er nach einer falschen Platte zurueck */
            function stelle(el, art, sofort) {
                var x = links(el) + el.offsetWidth / 2, y = oben(el) + el.offsetHeight - (art === 'platte' ? 7 : 0);
                if (!wo || wo.el !== el) { wo = { el: el, art: art, vor: wo ? { el: wo.el, art: wo.art } : null }; }
                rob.style.transition = sofort ? 'none' : '';
                rob.style.transform = 'translate(' + Math.round(x - rob.offsetWidth / 2) + 'px,' + Math.round(y - rob.offsetHeight) + 'px)';
            }
            function huepf(el, art) {
                fig.classList.remove('hop'); void fig.offsetWidth; fig.classList.add('hop');
                stelle(el, art, false);
            }
            /* Die Welt so schieben, dass die Reihe, auf der er steht, unten im Bild liegt (nur noetig, wenn nicht alles hineinpasst) */
            function kamera(sofort) {
                var WH = welt.offsetHeight, VH = tp.clientHeight, s = 0, fuss;
                if (WH > VH + 1 && wo && wo.art !== 'start') {
                    fuss = wo.art === 'ziel' ? WH : WH - (oben(wo.el) + wo.el.offsetHeight);
                    s = LB.klemm(fuss - 14, 0, WH - VH);
                }
                welt.style.transition = sofort ? 'none' : '';
                welt.style.transform = 'translateY(' + Math.round(s) + 'px)';
            }
            /* Masse aus dem Platz (auch nach dem Drehen des Tablets): Hoehe einer Platte */
            function mass() {
                var H = tp.clientHeight, rh = LB.klemm(Math.floor((H - 96 - 124 - 16) / R.n) - 12, 76, 124);   /* 96 = Startplatte, 124 = andere Seite, 16 + 12 = Raender */
                tp.style.setProperty('--rh', rh + 'px');
                if (wo) { stelle(wo.el, wo.art, true); kamera(true); }
            }

            /* ----- Piko nennt die Silbe ----- */
            function spricht() { try { return !!(window.speechSynthesis && window.speechSynthesis.speaking); } catch (e) { return false; } }
            /* Die Silbe sagen, sobald die Stimme frei ist (die Ansage und Pikos Sprueche sollen nicht abgeschnitten werden) */
            function sagSilbe(ms) {
                var meine = a, t0 = LB.jetzt();
                clearTimeout(sagT);
                if (!stimme || !a) { return; }
                (function warte(d) {
                    sagT = setTimeout(function () {
                        if (R.tot() || a !== meine) { return; }
                        if (spricht() && LB.jetzt() - t0 < 9000) { return warte(300); }
                        LB.ton.sprich(meine.zielText);
                        fahne.classList.remove('ruft'); void fahne.offsetWidth; fahne.classList.add('ruft');
                    }, d);
                })(ms || 0);
            }
            function nochmal() {
                if (!a || !stimme || R.tot()) { return; }
                clearTimeout(sagT);
                LB.ton.sprich(a.zielText);
                fahne.classList.remove('ruft'); void fahne.offsetWidth; fahne.classList.add('ruft');
                LB.speicher.ereignis('anhoeren', { spiel: 'teppich', item: a.item, stufe: a.stufe });
            }
            function malFahne() {
                fahne.classList.toggle('schrift', !stimme);
                fahne.innerHTML = stimme ? WELLE : '<span class="lesetext">' + LB.esc(a ? a.zielText.toUpperCase() : '') + '</span>';
                fahne.disabled = !stimme; laut.hidden = !stimme;
            }
            /* Sagt Piko etwas anderes (Ansage, Panne, Hilfe), nennt er die Silbe danach noch einmal */
            if (window.MutationObserver) {
                beob = new MutationObserver(function (liste) {
                    if (!a || !stimme || R.tot()) { return; }
                    var blase = liste.some(function (m) {
                        return Array.prototype.some.call(m.addedNodes, function (k) { return k.classList && k.classList.contains('fx-blase'); });
                    });
                    if (blase) { sagSilbe(700); }
                });
                beob.observe(document.body, { childList: true });
            }

            /* ----- Eine Reihe = ein Lesemoment ----- */
            function neu() {
                var r = R.nr, x = reihen[r];
                if (!x) { return R.ende(); }
                stimme = mitStimme();
                a = LB.lernen.eigene({
                    spiel: 'teppich', stufe: 'silbe', art: 'teppich', item: x.ziel.id, zielText: x.ziel.text, g: x.ziel.g.slice(),
                    optionen: x.opt, zettel: { stimme: stimme }
                });
                LB.qa('.tp-reihe', welt).forEach(function (el) { el.classList.toggle('dran', +el.dataset.r === r); });
                hilfeAn = false; zu = false;
                malFahne(); kamera();
                R.aufgabe(a, stimme ? ANSAGE.hoeren : ANSAGE.fahne);
                sagSilbe(900);
            }
            function zeigeTipp() {
                hilfeAn = true;
                if (zu || !a) { return; }                  /* kommt, sobald er wieder steht */
                sichere(R.nr).classList.add('tipp');
                LB.fx.sag('Schau mal, die Platte leuchtet!', { dauer: 2200 });
            }
            function tippe(el) {
                var r = +el.dataset.r, j = +el.dataset.i, ok;
                if (zu || !a || R.tot() || el.classList.contains('weg')) { return; }
                if (r !== R.nr) {                           /* nur die naechste Reihe ist in Sprungweite */
                    LB.ton.spiel('ziel'); if (r > R.nr) { LB.fx.ruettel(reiheEl(R.nr)); }
                    return;
                }
                zu = true;
                ok = R.versuch(a, j);
                LB.ton.spiel('schraube');
                huepf(el, 'platte');
                R.spaeter(function () { if (ok) { lande(el, r); } else { kippe(el); } }, 430);
            }
            /* Die Platte haelt: sie leuchtet auf, die anderen der Reihe gehen aus */
            function lande(el, r) {
                var war = a, letzte = r + 1 >= R.n, z = reiheEl(r);
                a = null; clearTimeout(sagT);
                el.classList.remove('tipp'); el.classList.add('fest');
                z.classList.remove('dran'); z.classList.add('durch');
                pad.classList.add('aus');
                LB.ton.spiel('einrasten');
                R.geschafft(war, el, { zeichen: ['✨', '⭐', '💠', '✨'], pause: letzte ? 2700 : 1300 });
                R.spaeter(function () { kamera(); }, 300);
                if (letzte) { R.spaeter(ankunft, 800); }
            }
            /* Die Platte haelt nicht: flackert, geht aus, er wackelt zurueck auf seinen Platz */
            function kippe(el) {
                var zurueck = wo.vor, hilfe;
                el.classList.add('flackert'); fig.classList.add('wackel');
                hilfe = R.fehl(a, el, LB.wahl(PATZER), ['⚡', '💨', '⚡']);
                R.spaeter(function () {
                    el.classList.remove('flackert'); el.classList.add('weg'); el.disabled = true;
                    LB.ton.spiel('puff');
                    huepf(zurueck.el, zurueck.art);
                }, 950);
                R.spaeter(function () {
                    fig.classList.remove('wackel');
                    zu = false;
                    if (hilfe || hilfeAn) { zeigeTipp(); }
                }, 2300);
            }
            /* Drueben: die Schraubenkiste, Krakel macht sich davon */
            function ankunft() {
                var svg = LB.q('svg', fig);
                LB.ton.spiel('schraube');
                huepf(platz, 'ziel'); kamera();
                R.spaeter(function () {
                    if (svg) { svg.setAttribute('class', 'rb rb-jubel'); }
                    kiste.classList.add('offen'); krakel.classList.add('weg');
                    LB.ton.spiel('stern'); LB.fx.funkenAn(kiste, ['🔩', '✨', '⭐', '🔩'], 14);
                }, 460);
            }

            R.feld.addEventListener('click', function (e) {
                var k = e.target.closest('.tp-platte'); if (k) { tippe(k); }
            });
            R.mitte.addEventListener('click', function (e) { if (e.target.closest('.tp-fahne, .tp-laut')) { nochmal(); } });
            window.addEventListener('resize', mass);
            wo = { el: pad, art: 'start', vor: null };
            mass();
            blick = function () { return { reihen: reihen, nr: R.nr, n: R.n, a: a, zu: zu, stimme: stimme, hilfe: hilfeAn, wo: wo ? wo.art : '', tot: R.tot() }; };
            R.start();
            return function () {
                clearTimeout(sagT); if (beob) { beob.disconnect(); }
                window.removeEventListener('resize', mass); blick = null; R.aufraeumen();
            };
        }
    });

    /* Fuer die Test-Seite (tests/t-teppich.js) */
    LB.teppich = { MIN: MIN, vorrat: vorrat, reihe: reihe, plane: plane, mitStimme: mitStimme, jetzt: function () { return blick ? blick() : null; } };
})();
