/* Lese-Spiel "Buchstaben-Funk" (fuer den fruehen Stand): Der Funkzettel zeigt einen Buchstaben gross, die Sender zeigen
   Buchstaben klein (oder umgekehrt); mit offenen Silben genauso. Sender antippen (der Zeiger faehrt hin), dann "Senden".
   Passt es: die Antenne leuchtet und jemand aus dem Team winkt auf dem Bildschirm. Passt es nicht: nur Rauschen.
   Angeboten wird das Spiel nur, solange weniger als 12 Woerter lesbar sind. Rahmen: LB.runde (README, "Game contract"). */
(function () {
    'use strict';
    var LB = window.LB;
    var GRENZE = 12;                                    /* ab so vielen lesbaren Woertern wird das Spiel nicht mehr angeboten */
    /* Buchstaben, die Kinder leicht verwechseln: stehen moeglichst zusammen zur Wahl */
    var AEHNLICH = [['b', 'd', 'p', 'q', 'g'], ['m', 'n', 'u', 'w', 'v'], ['i', 'l', 'j', 't', 'f'], ['h', 'k', 'r', 'n'],
        ['a', 'e', 'o', 'c'], ['s', 'z', 'x', 'y'], ['a', 'ä'], ['o', 'ö'], ['u', 'ü']];
    var CREW = [['#1e88e5', '#29e6ff'], ['#fb8c00', '#ffd23c'], ['#8e24aa', '#ff6bf0'], ['#43a047', '#7dff5a']];   /* Kora, Volt, Nox, Terra */
    var RAUSCHEN = ['Krrrk! Nur Rauschen!', 'Chrrr! Keiner da!', 'Pfffft! Funkstille!', 'Knister! Nur Schnee im Bild!'];
    var ANSAGE = {
        silbe: 'Finde die gleiche Silbe. Tippe den Sender an und drück auf Senden.',
        buchstabe: 'Finde den gleichen Buchstaben. Tippe den Sender an und drück auf Senden.'
    };
    var WELLE = '<svg class="fk-welle" viewBox="0 0 400 100" preserveAspectRatio="none" aria-hidden="true">' +
        '<path d="M0,50 Q25,4 50,50 T100,50 T150,50 T200,50 T250,50 T300,50 T350,50 T400,50"/></svg>';

    function buchstaben() { return LB.inhalt.buchstaben(LB.lernen.bekannt()); }
    function bereit() { return buchstaben().length >= 3 && LB.inhalt.woerter(LB.lernen.bekannt()).length < GRENZE; }

    /* Eigene Aufgaben (wenn die Stufe des Kindes schon "Wort" waere): gleiche Eintraege wie in LB.lernen (b-m, s-ma) */
    function buchstabenAufgabe(liste, benutzt) {
        var ziel = LB.lernen.zieh(liste, benutzt), art = LB.rnd() < 0.5 ? 'gross-klein' : 'klein-gross', gruppe = {}, nah, fern, andere;
        AEHNLICH.forEach(function (gr) { if (gr.indexOf(ziel.text) >= 0) { gr.forEach(function (c) { gruppe[c] = 1; }); } });
        nah = liste.filter(function (x) { return x.id !== ziel.id && gruppe[x.text]; });
        fern = liste.filter(function (x) { return x.id !== ziel.id && !gruppe[x.text]; });
        andere = LB.misch(nah).slice(0, 2).concat(LB.misch(fern)).slice(0, 3);
        function zeig(t, zettel) { return (art === 'gross-klein') === zettel ? t.toUpperCase() : t; }
        return LB.lernen.eigene({
            spiel: 'funk', stufe: 'buchstabe', art: art, item: ziel.id, zielText: ziel.text, g: ziel.g.slice(),
            zettel: { text: zeig(ziel.text, true), sprich: null },
            optionen: LB.misch([ziel].concat(andere).map(function (x) { return { text: zeig(x.text, false), ok: x.id === ziel.id }; }))
        });
    }
    function silbenAufgabe(liste, benutzt) {
        var ziel = LB.lernen.zieh(liste, benutzt), k = ziel.g[0], v = ziel.g[1], nah, fern, opt;
        nah = liste.filter(function (x) { return x.id !== ziel.id && (x.g[0] === k || x.g[1] === v); });
        fern = liste.filter(function (x) { return x.id !== ziel.id && x.g[0] !== k && x.g[1] !== v; });
        opt = [{ text: ziel.text, ok: true }].concat(LB.misch(nah).slice(0, 2).concat(LB.misch(fern)).slice(0, 3).map(function (x) { return { text: x.text, ok: false }; }));
        /* "am" neben "ma" – nur, wenn es lesbar bleibt ("ah" neben "ha" braeuchte das Dehnungs-h) und nicht schon dasteht */
        if (k.length === 1 && v.length === 1 && LB.rnd() < 0.5 && opt.length > 2 && LB.lernen.lesbar(v + k) &&
                !opt.some(function (o) { return o.text === v + k; })) { opt[opt.length - 1] = { text: v + k, ok: false }; }
        opt = opt.filter(function (o) { return o.ok || LB.lernen.lesbar(o.text); });      /* jede Moeglichkeit muss lesbar sein */
        return LB.lernen.eigene({
            spiel: 'funk', stufe: 'silbe', art: 'silbe', item: ziel.id, zielText: ziel.text, g: ziel.g.slice(),
            zettel: { text: ziel.text.toUpperCase(), sprich: ziel.text }, optionen: LB.misch(opt)
        });
    }
    /* Jemand aus dem Team: Standard-Roboter mit anderem Kopf und anderer Farbe, nur Kopf und Schultern im Bild */
    function crewBild(nr) {
        var c = LB.robot.standard(), f = CREW[nr % CREW.length], J = LB.robot.jePlatz;
        ['kopf', 'visier', 'torso', 'kern'].forEach(function (p) { if (J[p] && J[p].length) { c.teile[p] = LB.wahl(J[p]).id; } });
        c.farben = { c1: f[0], c2: '#eceff4', c3: f[1] };
        return LB.robot.svg(c, { klasse: 'rb-wink' }).replace('viewBox="-200 -260 400 530"', 'viewBox="-190 -262 380 300"');
    }

    LB.spiele.reg({
        id: 'funk', art: 'lesen', n: 'Buchstaben-Funk', bild: '📻', ab: 0,
        bereit: bereit,
        start: function (B) {
            if (buchstaben().length < 3 || !LB.lernen.stufe('funk')) {
                B.innerHTML = '<div class="hinweis"><div class="gross">🔤</div><p>Es sind noch zu wenige Buchstaben freigegeben.</p>' +
                    '<p class="klein">Eltern: Zahnrad im Hangar → Buchstaben.</p><button class="knopf"><span class="ic">↩</span><span class="wort">Zurück</span></button></div>';
                B.addEventListener('click', function (e) { if (e.target.closest('button')) { LB.app.zeige('hangar'); } });
                return null;
            }
            var benutzt = {}, a = null, ziel = -1, zu = false, nr = 0;
            var R = LB.runde.neu(B, { spiel: 'funk', neu: neu, hilfe: zeigeTipp, intro: 'Krakel hat alle Sender verdreht! Finde den passenden Sender und funk dein Team an.' });
            R.mitte.innerHTML = '<div class="fk-zettel"><span class="fk-ztext lesetext"></span><button class="rund laut" hidden aria-label="Anhören">🔊</button></div>';
            R.feld.innerHTML = '<div class="fk-raum"><div class="fk-kasten"><div class="fk-krakel">' + (LB.figur ? LB.figur.krakel() : '') + '</div><i></i><i></i></div>' +
                '<div class="fk-monitor"><div class="fk-glas">' + WELLE + '<div class="fk-crew"></div><div class="fk-schnee"></div></div>' +
                '<div class="fk-leiste"><i></i><i></i><i></i><b></b></div></div>' +
                '<div class="fk-mast"><i class="fk-ring r3"></i><i class="fk-ring r2"></i><i class="fk-ring r1"></i><i class="fk-kugel"></i><i class="fk-stab"></i><i class="fk-fuss"></i></div></div>' +
                '<div class="fk-pult"><div class="fk-wahl"><div class="fk-skala"><div class="fk-zeiger"></div></div><div class="fk-reihe"></div></div>' +
                '<button class="knopf los fk-senden"><span class="ic">📡</span><span class="wort">Senden</span></button></div>';
            var ztext = LB.q('.fk-ztext', B), laut = LB.q('.laut', B), monitor = LB.q('.fk-monitor', B), crew = LB.q('.fk-crew', B), mast = LB.q('.fk-mast', B);
            var skala = LB.q('.fk-skala', B), zeiger = LB.q('.fk-zeiger', B), reihe = LB.q('.fk-reihe', B), krakel = LB.q('.fk-krakel', B);

            function naechste() {
                var st = LB.lernen.stufe('funk'), sil;
                if (st === 'buchstabe' || st === 'silbe') { return LB.lernen.aufgabe('funk', benutzt); }
                /* Stufe "Wort" (oder von den Eltern fest eingestellt): hier trotzdem Buchstaben, dazwischen Silben */
                sil = LB.inhalt.silben(LB.lernen.bekannt());
                return (nr % 2 === 1 && sil.length >= 4) ? silbenAufgabe(sil, benutzt) : buchstabenAufgabe(buchstaben(), benutzt);
            }
            function neu() {
                var zuletzt = a ? a.item : null, i;
                for (i = 0; i < 6; i++) { a = naechste(); if (!a || a.item !== zuletzt) { break; } }   /* nie zweimal dasselbe hintereinander */
                if (!a) { return R.ende(); }
                nr += 1; benutzt[a.item] = 1; ziel = -1; zu = false;
                ztext.textContent = a.zettel.text; laut.hidden = !a.zettel.sprich;
                reihe.innerHTML = a.optionen.map(function (o, i) {
                    return '<button class="fk-sender" data-i="' + i + '"><i class="fk-led"></i><span class="fk-schild lesetext">' + LB.esc(o.text) + '</span></button>';
                }).join('');
                zeiger.style.left = ''; mast.classList.remove('an', 'funkt'); monitor.classList.remove('da', 'rauscht', 'sucht'); crew.innerHTML = '';
                masse();
                a.start = LB.jetzt();
                R.aufgabe(a, a.stufe === 'silbe' ? ANSAGE.silbe : ANSAGE.buchstabe);
            }
            /* Schrift so gross wie moeglich, die laengste Silbe muss auf das Schild passen; Zeiger nachstellen (auch nach dem Drehen des Tablets) */
            function masse() {
                var maxLen = 1, f, breit, px;
                if (!a) { return; }
                a.optionen.forEach(function (o) { if (o.text.length > maxLen) { maxLen = o.text.length; } });
                f = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--lesefaktor')) || 1;
                breit = Math.min(240, (reihe.clientWidth - 12 * (a.optionen.length - 1)) / a.optionen.length) - 56;
                px = Math.max(28, Math.min(Math.round(80 * f), Math.floor(breit / (maxLen * 0.62))));
                reihe.style.setProperty('--fs', px + 'px');
                if (ziel >= 0) { stelle(reihe.children[ziel]); }
            }
            function stelle(k) {
                var r = k.getBoundingClientRect(), s = skala.getBoundingClientRect();
                zeiger.style.left = (r.left + r.width / 2 - s.left - skala.clientLeft) + 'px';
            }
            function zeigeTipp() {
                if (!a || R.tot()) { return; }
                if (zu) { R.spaeter(zeigeTipp, 2800); return; }
                LB.qa('.fk-sender', reihe).forEach(function (x, i) { if (a.optionen[i].ok) { x.classList.add('tipp'); } });
                LB.fx.sag('Schau mal, der leuchtet!', { dauer: 2200 });
            }
            function peile(i) {
                var k = reihe.children[i]; if (!k || k.disabled) { return; }
                ziel = i;
                LB.qa('.fk-sender', reihe).forEach(function (x) { x.classList.toggle('ziel', x === k); });
                stelle(k);
                LB.ton.spiel('ziel');
            }
            function sende() {
                if (zu) { return; }
                if (ziel < 0) { LB.fx.sag('Tippe erst auf einen Sender.', { dauer: 2200 }); LB.fx.ruettel(reihe); LB.ton.spiel('ziel'); return; }
                zu = true;
                var k = reihe.children[ziel];
                LB.ton.spiel('turbo'); mast.classList.add('funkt'); monitor.classList.add('sucht');
                R.spaeter(function () { werte(k); }, 600);
            }
            function werte(k) {
                var hilfe;
                mast.classList.remove('funkt'); monitor.classList.remove('sucht');
                if (R.versuch(a, ziel)) {
                    mast.classList.add('an'); crew.innerHTML = crewBild(R.nr + LB.stand.zaehler.leseRunden); monitor.classList.add('da');
                    k.classList.remove('tipp', 'ziel'); k.classList.add('gut');
                    LB.ton.spiel('stern');
                    R.geschafft(a, monitor, { zeichen: ['📡', '✨', '⭐'], pause: 1900 });
                    return;
                }
                monitor.classList.add('rauscht'); krakel.classList.add('lacht'); LB.ton.spiel('puff');
                hilfe = R.fehl(a, monitor, LB.wahl(RAUSCHEN));
                R.spaeter(function () {
                    monitor.classList.remove('rauscht'); krakel.classList.remove('lacht');
                    k.classList.remove('ziel'); k.classList.add('leer'); k.disabled = true;
                    ziel = -1; zeiger.style.left = ''; zu = false;
                    if (hilfe) { zeigeTipp(); }
                }, 2500);
            }
            R.feld.addEventListener('click', function (e) {
                var k = e.target.closest('button'); if (!k || R.tot()) { return; }
                if (k.classList.contains('fk-sender')) { if (!zu) { peile(parseInt(k.dataset.i, 10)); } return; }
                if (k.classList.contains('fk-senden')) { sende(); }
            });
            laut.addEventListener('click', function () { if (a && a.zettel.sprich && !R.tot()) { LB.ton.sprich(a.zettel.sprich); } });
            window.addEventListener('resize', masse);
            R.start();
            return function () { window.removeEventListener('resize', masse); R.aufraeumen(); };
        }
    });
})();
