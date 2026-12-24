/* Lese-Spiel "Roboter-Appell": Krakel hat die Namensschilder vertauscht. Vier Roboter stehen in ihren Toren; ihre Namen gibt es
   nirgends sonst ("Milo", "Tamula", "Nolon"). Warum: Einen erfundenen Namen kann man nicht am Bild oder am ersten Buchstaben
   erraten und nicht auswendig kennen – man muss ihn Silbe fuer Silbe lesen. Und schon aus fuenf Buchstaben entstehen viele Namen,
   wo es erst eine Handvoll echter Woerter gibt. (Erfundene Woerter nimmt man auch, um zu sehen, ob ein Kind wirklich erliest.)
   Drei Arten:
     ruf     Piko ruft einen Namen (Stimme), das Kind tippt das passende Schild an.                 hoeren → lesen
     stimme  Ein Schild haengt da, drei Roboter sagen ihren Namen: Wem gehoert das Schild?          lesen → hoeren
     schild  ohne deutsche Stimme: Der Zettel zeigt MILO, die Schilder zeigen Milo, Mila …          gross → klein
   Vier Stufen (LB.stand.namen): zwei Silben, weit auseinander / zwei Silben, zum Verwechseln / drei Silben / mit Mitlaut am Ende.
   Eintrag in der Auswertung: je Ziel-Silbe einer ('nm-mo'), Lesestufe 'name'. Vertrag: README, "Game contract". */
(function () {
    'use strict';
    var LB = window.LB;
    var MAX = 4, ENDEN = ['n', 'l', 's', 'r', 't', 'm'];
    /* Silben-Zufall kann Woerter bauen, die kein Roboter heissen soll */
    var NICHT = /(..)\1\1|pop[oie]|kak[aei]|pipi|pup[ue]|pusi|dupa|same|hode|buse|anal|kot|nig[aeo]|pisi|tit[iea]|nazi|homo|hure|nute|fi[kc]|fuk|mose|sado|neg[aeo]|jud[ea]|tot[e]?|tod|mord|leiche|dum|dof|doof|sau|arsch|laus|hitl|peni|pim[eo]|seko|suf|leid|heil|mist|gei/;
    var ECHT = {};
    LB.inhalt.WOERTER.forEach(function (w) { ECHT[w.text.toLowerCase()] = 1; });
    LB.inhalt.BLITZ.forEach(function (w) { ECHT[w.text] = 1; });
    ['name', 'dame', 'sahne', 'leise', 'reise', 'hase', 'lese', 'mode', 'mami', 'papi', 'omi', 'opi', 'nina', 'mimi', 'mama', 'papa', 'dino', 'reime', 'seite', 'weite', 'made', 'lade', 'rede', 'rate', 'hole', 'male'].forEach(function (t) { ECHT[t] = 1; });

    var ANSAGE = {
        ruf: 'Wen ruft Piko? Tippe das Schild mit dem Namen an.',
        stimme: 'Wem gehört das Schild? Tippe die Roboter an, dann sagen sie ihren Namen.',
        schild: 'Such den Roboter mit diesem Namen. Tippe sein Schild an.'
    };
    var INTRO = 'Krakel hat alle Namensschilder vertauscht! Hilf den Robotern beim Appell.';

    function gross(t) { return t.charAt(0).toUpperCase() + t.slice(1); }
    function stimmeDa() { return !!LB.ton.hatStimme() && !(LB.stand && LB.stand.einstellungen.sprache === false); }
    /* offene Silben mit einfachem Selbstlaut: daraus werden Namen */
    function silben() { return LB.inhalt.silben(LB.lernen.bekannt()).filter(function (s) { return s.g[1].length === 1 && 'aeiou'.indexOf(s.g[1]) >= 0; }); }
    function enden() { var b = LB.lernen.bekannt(); return ENDEN.filter(function (z) { return b.indexOf(z) >= 0; }); }
    function geht(t) { return !NICHT.test(t) && !ECHT[t] && !/^(st|sp)/.test(t) && LB.lernen.lesbar(t); }

    /* Ein Name als { teile: [Silben-Texte], ende } */
    function text(n) { return n.teile.join('') + (n.ende || ''); }
    function roh(n) { return n.teile.join('-') + (n.ende ? '+' + n.ende : ''); }           /* 'mi-sa+n': so steht er im Vorrat der Stimme */
    function zufallsName(vorrat, laenge, ende, fest, rnd) {
        var t, teile, i, x, wo;
        for (t = 0; t < 60; t++) {
            wo = fest ? LB.ganz(laenge, rnd) : -1; teile = [];
            for (i = 0; i < laenge; i++) {
                x = i === wo ? fest.text : LB.wahl(vorrat, rnd).text;
                if (i !== wo && teile.indexOf(x) >= 0) { x = LB.wahl(vorrat, rnd).text; }       /* lieber nicht zweimal dieselbe Silbe */
                teile.push(x);
            }
            x = { teile: teile, ende: ende ? LB.wahl(ende, rnd) : '' };
            if (geht(text(x))) { return x; }
        }
        return null;
    }
    /* Namen, die dem Ziel zum Verwechseln aehnlich sind: Silben vertauscht, ein Selbstlaut anders, ein Mitlaut anders, anderes Ende */
    function nahe(ziel, vorrat, rnd) {
        var aus = [], da = {}, V = {};
        vorrat.forEach(function (s) { V[s.text] = s; });
        da[text(ziel)] = 1;
        function dazu(teile, ende) { var n = { teile: teile, ende: ende }, t = text(n); if (!da[t] && geht(t)) { da[t] = 1; aus.push(n); } }
        ziel.teile.forEach(function (s, i) {
            var k = V[s] ? V[s].g[0] : s.slice(0, -1), v = s.slice(k.length);
            vorrat.forEach(function (x) {
                var neu = ziel.teile.slice();
                if (x.text === s) { return; }
                if (x.g[0] === k || x.g[1] === v) { neu[i] = x.text; dazu(neu, ziel.ende); }
            });
        });
        aus = LB.misch(aus, rnd);
        if (ziel.teile.length === 2) { var z = aus.length; dazu([ziel.teile[1], ziel.teile[0]], ziel.ende); if (aus.length > z) { aus.unshift(aus.pop()); } }
        if (ziel.ende) { enden().forEach(function (e) { if (e !== ziel.ende) { dazu(ziel.teile, e); } }); }
        return aus;
    }
    /* Pikos eingebaute Stimme kennt einen festen Vorrat an Namen (LB.clips.namen). Alle Namen kommen daraus, auch die falschen:
       Wer angetippt wird, stellt sich vor. Mit der Stimme des Geraets (oder ohne Vorrat) gibt es jeden Namen. */
    var vorratAus = null, vorratListe = [];
    function gesprochen() {
        var C = LB.clips;
        if (!C || !C.namen || !LB.ton.eingebaut()) { return null; }
        if (vorratAus !== C) {
            vorratAus = C;
            vorratListe = C.namen.split('|').map(function (r) { var t = r.split('+'); return { teile: t[0].split('-'), ende: t[1] || '' }; });
        }
        return vorratListe.filter(function (x) { return geht(text(x)); });
    }
    function abstand(a, b) {           /* 1 = eine Silbe oder das Ende ist anders */
        if (a.teile.length !== b.teile.length) { return 9; }
        return a.teile.reduce(function (n, s, i) { return n + (s === b.teile[i] ? 0 : (s.slice(0, -1) === b.teile[i].slice(0, -1) || s.slice(-1) === b.teile[i].slice(-1) ? 1 : 2)); }, 0) + (a.ende === b.ende ? 0 : 1);
    }
    function bauGesprochen(P, S, stufe, anzahl, gesperrt, alle, rnd) {
        var L, fest, ziel, k, da = {}, andere = [], i, n = stufe >= 3 ? 3 : 2, w = rnd || LB.rnd;
        L = P.filter(function (x) { return stufe === 4 ? !!x.ende : (!x.ende && x.teile.length === n); });
        if (L.length < 8) { L = P.filter(function (x) { return !x.ende && x.teile.length === 2; }); }
        for (i = 0; i < 14 && !ziel; i++) {
            fest = LB.lernen.zieh(S.map(function (s) { return { id: 'nm-' + s.text, text: s.text, g: s.g }; }), gesperrt, rnd);
            k = fest && L.filter(function (x) { return x.teile.indexOf(fest.text) >= 0 && !zuletzt[text(x)]; });
            ziel = k && k.length ? LB.wahl(k, rnd) : null;
        }
        if (!ziel && L.length) {       /* keine der gezogenen Silben passt: lieber irgendein gesprochener Name als einer ohne Aufnahme */
            k = L.filter(function (x) { return !zuletzt[text(x)]; }); ziel = LB.wahl(k.length ? k : L, rnd); i = S.filter(function (s) { return ziel.teile.indexOf(s.text) >= 0; })[0]; fest = i ? { id: 'nm-' + i.text, text: i.text, g: i.g } : fest;
        }
        if (!ziel) { return null; }
        da[text(ziel)] = 1;
        if (alle || L.length >= 8) {   /* auch wer aus Versehen angetippt wird, sagt seinen Namen ('Nein! Ich bin …'): Nachbarn aus dem Vorrat, je Stufe naeher */
            L = LB.misch(L.filter(function (x) { return !da[text(x)]; }), rnd).map(function (x) { return { x: x, d: abstand(x, ziel) + (stufe === 1 ? w() * 6 : 0) }; });
            L.sort(function (a, b) { return a.d - b.d; });
            andere = L.slice(0, anzahl - 1).map(function (x) { return x.x; });
        } else {
            andere = nahe(ziel, S, rnd).slice(0, stufe >= 2 ? anzahl - 1 : 1);
            andere.forEach(function (x) { da[text(x)] = 1; });
            LB.misch(L, rnd).forEach(function (x) { if (andere.length < anzahl - 1 && !da[text(x)]) { da[text(x)] = 1; andere.push(x); } });
        }
        if (andere.length < anzahl - 1) { return null; }
        zuletzt[text(ziel)] = 1;
        return fertig(ziel, andere, fest, rnd);
    }
    var zuletzt = {};                  /* Ziele dieser Sitzung: kein Name zweimal */
    function fertig(ziel, andere, fest, rnd) {
        return {
            ziel: gross(text(ziel)), silbe: fest.text, item: fest.id,
            namen: LB.misch([{ t: gross(text(ziel)), r: roh(ziel), ok: true }].concat(andere.map(function (a) { return { t: gross(text(a)), r: roh(a), ok: false }; })), rnd)
        };
    }
    /* Eine Aufgabe: { ziel: 'Milo', silbe: 'mi', namen: [{ t, ok }] } oder null */
    function bau(stufe, anzahl, gesperrt, rnd, alle) {
        var P = gesprochen(), gut, S = silben(), fest, ziel, andere = [], n = stufe >= 3 ? 3 : 2, E = stufe >= 4 ? enden() : [], ende = E.length ? E : null, da = {}, x, i, t;
        if (stufe === 4) { n = (rnd || LB.rnd)() < 0.5 ? 2 : 3; }
        if (S.length < 6) { return null; }
        if (P) { gut = bauGesprochen(P, S, stufe, anzahl, gesperrt, alle, rnd); if (gut) { return gut; } zuletzt = {}; }
        for (i = 0; i < 12 && !ziel; i++) {
            fest = LB.lernen.zieh(S.map(function (s) { return { id: 'nm-' + s.text, text: s.text, g: s.g }; }), gesperrt, rnd);
            ziel = zufallsName(S, n, ende, fest, rnd);
        }
        if (!ziel) { return null; }
        da[text(ziel)] = 1;
        if (stufe >= 2) { andere = nahe(ziel, S, rnd).slice(0, anzahl - 1); }
        else { andere = nahe(ziel, S, rnd).slice(0, 1); }                       /* auch am Anfang einer, bei dem der erste Buchstabe nicht reicht */
        andere.forEach(function (a) { da[text(a)] = 1; });
        for (i = 0; i < 200 && andere.length < anzahl - 1; i++) {
            x = zufallsName(S, n, ende, null, rnd);
            t = x && text(x);
            if (t && !da[t]) { da[t] = 1; andere.push(x); }
        }
        if (andere.length < anzahl - 1) { return null; }
        return fertig(ziel, andere, fest, rnd);
    }

    /* ---------- Stufe ---------- */
    function stand() {
        var S = LB.stand;
        if (!S.namen || typeof S.namen !== 'object') { S.namen = { st: 1, v: [] }; }
        if (!(S.namen.st >= 1 && S.namen.st <= MAX)) { S.namen.st = 1; }
        if (!Array.isArray(S.namen.v)) { S.namen.v = []; }
        return S.namen;
    }
    function merke(selbst) {
        var N = stand(), v, gut, neu = 0;
        N.v.push(selbst ? 1 : 0); if (N.v.length > 10) { N.v.shift(); }
        v = N.v; gut = function (n) { return v.slice(-n).reduce(function (a, b) { return a + b; }, 0); };
        if (v.length >= 5 && gut(5) >= 4 && N.st < MAX) { neu = N.st + 1; } else if (v.length >= 6 && gut(6) <= 2 && N.st > 1) { neu = N.st - 1; }
        if (neu) { LB.speicher.ereignis('stufe', { spiel: 'namen', von: N.st, nach: neu }); N.st = neu; N.v = []; }
    }

    /* Irgendein Roboter aus den 300 Teilen */
    var BUNT = [['#1e88e5', '#eceff4', '#29e6ff'], ['#43a047', '#fff3c4', '#ffe14d'], ['#fb8c00', '#37474f', '#ffd23c'], ['#8e24aa', '#eceff4', '#ff6bf0'], ['#00897b', '#ffe0b2', '#7dff5a'],
        ['#e53935', '#263238', '#ff8a1e'], ['#fdd835', '#5d4037', '#29e6ff'], ['#ec407a', '#eceff4', '#fff176']];
    function roboter(farbe) {
        var c = LB.robot.standard(), J = LB.robot.jePlatz;
        Object.keys(c.teile).forEach(function (p) {
            var id;
            if (p === 'ruecken' || !J[p] || !J[p].length) { if (p === 'ruecken') { c.teile[p] = null; } return; }
            id = LB.wahl(J[p]).id; c.teile[p] = Array.isArray(c.teile[p]) ? [id, id] : id;
        });
        c.farben = { c1: farbe[0], c2: farbe[1], c3: farbe[2] };
        return LB.robot.svg(c, { klasse: 'rb-idle' });
    }

    var blick = null;
    LB.spiele.reg({
        id: 'namen', art: 'lesen', n: 'Roboter-Appell', bild: '📛', ab: 1,
        bereit: function () { return silben().length >= 6 && !!bau(1, 4, {}); },
        intern: { silben: silben, gesprochen: gesprochen, bau: bau, nahe: nahe, geht: geht, NICHT: NICHT, stand: stand, merke: merke, jetzt: function () { return blick ? blick() : null; } },
        start: function (B) {
            if (silben().length < 6) {
                B.innerHTML = '<div class="hinweis"><div class="gross">🔤</div><p>Es sind noch zu wenige Buchstaben freigegeben.</p>' +
                    '<p class="klein">Eltern: Zahnrad im Hangar → Buchstaben.</p><button class="knopf"><span class="ic">↩</span><span class="wort">Zurück</span></button></div>';
                B.addEventListener('click', function (e) { if (e.target.closest('button')) { LB.app.zeige('hangar'); } });
                return null;
            }
            var a = null, auf = null, art = '', zu = false, wahl = -1, gesperrt = {}, wartet = 0;
            var R = LB.runde.neu(B, { spiel: 'namen', neu: neu, hilfe: function () { zeigeHilfe(); }, intro: INTRO });
            R.mitte.innerHTML = '<div class="nm-tafel"></div>';
            R.feld.innerHTML = '<div class="nm-halle"><div class="nm-reihe"></div></div><div class="nm-unten"><button class="knopf los nm-nimm" hidden><span class="ic">📛</span><span class="wort">Das ist er</span></button></div>';
            var tafel = LB.q('.nm-tafel', B), reihe = LB.q('.nm-reihe', B), nimm = LB.q('.nm-nimm', B);

            function neu() {
                var st = stand().st, n, farben;
                if (R.nr === 0 && st > 1) { st -= 1; }                       /* leicht anfangen */
                art = !stimmeDa() ? 'schild' : (R.nr % 2 === 1 ? 'stimme' : 'ruf');
                n = art === 'stimme' ? 3 : 4;
                auf = bau(st, n, gesperrt, null, art === 'stimme') || bau(1, n, {}, null, art === 'stimme');
                if (!auf) { return R.ende(); }
                gesperrt[auf.item] = 1; zu = false; wahl = -1;
                a = LB.lernen.eigene({
                    spiel: 'namen', stufe: 'name', art: art, item: auf.item, zielText: auf.ziel,
                    optionen: auf.namen.map(function (x) { return { text: x.t, ok: x.ok }; })
                });
                tafel.innerHTML = art === 'ruf'
                    ? '<div class="nm-piko">' + (LB.figur ? LB.figur.piko() : '') + '</div><button class="nm-ruf" aria-label="Noch einmal hören">📣</button>'
                    : '<div class="nm-schild gross lesetext">' + LB.esc(art === 'schild' ? auf.ziel.toUpperCase() : auf.ziel) + '</div>';
                farben = LB.misch(BUNT);
                reihe.className = 'nm-reihe n' + n + ' a-' + art;
                reihe.innerHTML = auf.namen.map(function (x, i) {
                    return '<button class="nm-tor" data-i="' + i + '"><span class="nm-bot">' + roboter(farben[i]) + '</span>' +
                        (art === 'stimme' ? '<span class="nm-schild ohr">🔊</span>' : '<span class="nm-schild lesetext">' + LB.esc(x.t) + '</span>') + '</button>';
                }).join('');
                nimm.hidden = art !== 'stimme'; nimm.classList.add('leer');
                masse();
                a.start = LB.jetzt();
                R.aufgabe(a, ANSAGE[art]);
                if (R.nr > 0) { LB.fx.sag(ANSAGE[art], { dauer: 2800 }); }
                if (art === 'ruf') { wennStill(R.nr === 0 ? 900 : 300); }
            }
            /* laengster Name bestimmt die Schrift: alle Schilder gleich gross, nie unter 28 px */
            function masse() {
                var lang = 1, tor = reihe.firstChild, f = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--lesefaktor')) || 1;
                if (!auf || !tor) { return; }
                auf.namen.forEach(function (x) { lang = Math.max(lang, x.t.length); });
                reihe.style.setProperty('--fs', Math.max(28, Math.min(56 * f, (tor.clientWidth - 34) / (lang * 0.6))) + 'px');
            }
            /* Den Namen rufen: nur mit der Stimme – in der Sprechblase stuende sonst die Loesung */
            function ruf() {
                var k = LB.q('.nm-ruf', B);
                if (!a || a.fertig || art !== 'ruf' || R.tot()) { return; }
                wartet += 1; a.gesagt = true;
                if (k) { k.classList.remove('spricht'); void k.offsetWidth; k.classList.add('spricht'); }
                LB.ton.sprich(auf.ziel + '!');
            }
            function wennStill(vorher) {
                var mein = a, nr = ++wartet, still = 0, leer = 0;
                (function schau(ms) {
                    R.spaeter(function () {
                        var redet = false, blase = !!LB.q('.fx-blase');
                        if (a !== mein || a.fertig || nr !== wartet) { return; }
                        redet = LB.ton.redet();
                        leer = (zu || blase) ? 0 : leer + 1; still = (zu || blase || redet) ? 0 : still + 1;
                        if (still >= 2 || leer >= 10) { return ruf(); }
                        schau(300);
                    }, ms);
                })(vorher || 300);
            }
            function zeigeHilfe() {
                var mein = a;
                if (!a || a.fertig || R.tot()) { return; }
                if (zu) { R.spaeter(function () { if (a === mein) { zeigeHilfe(); } }, 700); return; }
                LB.qa('.nm-tor', reihe).forEach(function (k, i) { if (auf.namen[i].ok) { k.classList.add('tipp'); } });
                LB.fx.sag('Schau mal, der leuchtet!', { dauer: 2000 });
                if (art === 'ruf') { wennStill(0); }
            }
            function pruefe(i) {
                var k = reihe.children[i], name = auf.namen[i].t, hilfe;
                if (zu || !a || a.fertig || k.disabled) { return; }
                zu = true; wartet += 1;
                if (R.versuch(a, i)) {
                    a.fertig = true;
                    LB.qa('.nm-tor', reihe).forEach(function (x) { x.classList.toggle('weg', x !== k); x.classList.remove('tipp', 'an'); });
                    k.classList.add('da');
                    k.querySelector('.nm-schild').className = 'nm-schild lesetext'; k.querySelector('.nm-schild').textContent = auf.ziel;
                    k.querySelector('svg').setAttribute('class', 'rb rb-jubel');
                    merke(R.geschafft(a, k, { zeichen: ['📛', '✨', '⭐'], lob: 'Hier! Ich bin | ' + auf.ziel + '!', pause: 2300 }));
                    return;
                }
                k.classList.add('nein');
                hilfe = R.fehl(a, k, art === 'stimme' || (LB.ton.eingebaut() && !LB.ton.teileFuer(name)) ? 'Nein, ich heiße anders!' : 'Nein! Ich bin | ' + name + '!', ['❓', '💨']);
                R.spaeter(function () {
                    k.classList.remove('nein', 'an'); k.classList.add('aus'); k.disabled = true; zu = false; wahl = -1; nimm.classList.add('leer');
                    if (hilfe) { zeigeHilfe(); } else if (art === 'ruf') { wennStill(0); }
                }, 2500);
            }
            R.feld.addEventListener('click', function (e) {
                var k = e.target.closest('button'), i;
                if (!k || R.tot() || zu || !a || a.fertig) { return; }
                if (k === nimm) {
                    if (wahl < 0) { LB.fx.ruettel(reihe); return LB.fx.sag('Tippe erst einen Roboter an.', { dauer: 2000 }); }
                    return pruefe(wahl);
                }
                if (!k.classList.contains('nm-tor') || k.disabled) { return; }
                i = parseInt(k.dataset.i, 10);
                if (art === 'ruf' && !a.gesagt) { return ruf(); }          /* erst hoeren, dann tippen */
                if (art !== 'stimme') { LB.ton.spiel('ziel'); return pruefe(i); }
                wahl = i; nimm.classList.remove('leer');
                LB.qa('.nm-tor', reihe).forEach(function (x) { x.classList.toggle('an', x === k); });
                LB.ton.sprich(auf.namen[i].t);
            });
            R.mitte.addEventListener('click', function (e) { if (e.target.closest('.nm-ruf') && !zu) { ruf(); } });
            var ansage = R.sage;
            R.sage = function (auto) { ansage(auto); if (art === 'ruf' && a && !a.fertig) { wennStill(0); } };
            window.addEventListener('resize', masse);
            blick = function () { return { a: a, auf: auf, art: art, zu: zu, wahl: wahl, nr: R.nr }; };
            R.start();
            return function () { window.removeEventListener('resize', masse); blick = null; R.aufraeumen(); };
        }
    });
})();
