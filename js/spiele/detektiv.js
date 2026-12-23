/* Lese-Spiel "Funk-Detektiv": Krakels Helfer stehen in Kabinen nebeneinander, einer hat die Schrauben. Ueber Funk kommen kurze
   Hinweise als Zettel ("Er ist rot." "Er hat einen Hut." "Er ist nicht groß."). Das Kind tippt den Roboter an, auf den alle
   Hinweise passen: Das Netz faellt, er grinst und gibt die Schrauben zurueck. Ein anderer zeigt ein Alibi und scheidet aus.
   Die Faelle entstehen aus den Merkmalen der Roboter; der Code prueft, dass genau EIN Roboter passt und jeder Hinweis noetig ist.
   Stufen: 1 Hinweis / 3 Roboter → 2 / 4 → 3 mit einer Verneinung / 5. Vertrag: README, "Game contract". */
(function () {
    'use strict';
    var LB = window.LB;

    var FARBEN = { rot: ['#e8392f', '#a9241c'], blau: ['#2f7de8', '#1b54ad'], gruen: ['#35b34a', '#1f7a30'], gelb: ['#ffd21f', '#c99a00'],
        lila: ['#9a4bd8', '#6a2ca8'], rosa: ['#ff8ac4', '#d9578f'] };
    var WERTE = { farbe: ['rot', 'blau', 'gruen', 'gelb', 'lila', 'rosa'], hut: [true, false], gross: [true, false], rad: [true, false], rose: [true, false], auge: [1, 2],
        nase: [true, false], limo: [true, false], hose: [true, false] };
    var MERKMALE = Object.keys(WERTE);
    /* Funksprueche: id bleibt fuer immer gleich. m = Merkmal, w = Wert, nicht = Verneinung (der Roboter hat diesen Wert NICHT) */
    var FUNK = [
        { id: 'rot', m: 'farbe', w: 'rot', t: 'Er ist rot.' }, { id: 'blau', m: 'farbe', w: 'blau', t: 'Er ist blau.' },
        { id: 'gruen', m: 'farbe', w: 'gruen', t: 'Er ist grün.' }, { id: 'gelb', m: 'farbe', w: 'gelb', t: 'Er ist gelb.' },
        { id: 'nrot', m: 'farbe', w: 'rot', nicht: true, t: 'Er ist nicht rot.' }, { id: 'nblau', m: 'farbe', w: 'blau', nicht: true, t: 'Er ist nicht blau.' },
        { id: 'ngruen', m: 'farbe', w: 'gruen', nicht: true, t: 'Er ist nicht grün.' }, { id: 'ngelb', m: 'farbe', w: 'gelb', nicht: true, t: 'Er ist nicht gelb.' },
        { id: 'hut', m: 'hut', w: true, t: 'Er hat einen Hut.' }, { id: 'nhut', m: 'hut', w: true, nicht: true, t: 'Er hat keinen Hut.' },
        { id: 'gross', m: 'gross', w: true, t: 'Er ist groß.' }, { id: 'klein', m: 'gross', w: false, t: 'Er ist klein.' },
        { id: 'ngross', m: 'gross', w: true, nicht: true, t: 'Er ist nicht groß.' }, { id: 'nklein', m: 'gross', w: false, nicht: true, t: 'Er ist nicht klein.' },
        { id: 'rad', m: 'rad', w: true, t: 'Er hat Räder.' }, { id: 'rollt', m: 'rad', w: true, t: 'Er rollt.' },
        { id: 'bein', m: 'rad', w: false, t: 'Er hat Beine.' },
        { id: 'nrad', m: 'rad', w: true, nicht: true, t: 'Er hat keine Räder.' }, { id: 'nbein', m: 'rad', w: false, nicht: true, t: 'Er hat keine Beine.' },
        { id: 'rose', m: 'rose', w: true, t: 'Er hat eine Rose.' }, { id: 'nrose', m: 'rose', w: true, nicht: true, t: 'Er hat keine Rose.' },
        { id: 'auge1', m: 'auge', w: 1, t: 'Er hat ein Auge.' }, { id: 'auge2', m: 'auge', w: 2, t: 'Er hat zwei Augen.' },
        /* frueh lesbar (Stand um Weihnachten der 1. Klasse), damit der Fall nicht erst mit ch, ck, ß und Umlauten beginnt */
        { id: 'lila', m: 'farbe', w: 'lila', t: 'Er ist lila.' }, { id: 'rosa', m: 'farbe', w: 'rosa', t: 'Er ist rosa.' },
        { id: 'nlila', m: 'farbe', w: 'lila', nicht: true, t: 'Er ist nicht lila.' }, { id: 'nrosa', m: 'farbe', w: 'rosa', nicht: true, t: 'Er ist nicht rosa.' },
        { id: 'nase', m: 'nase', w: true, t: 'Er hat eine Nase.' }, { id: 'nnase', m: 'nase', w: true, nicht: true, t: 'Er hat keine Nase.' },
        { id: 'limo', m: 'limo', w: true, t: 'Er hat eine Limo.' }, { id: 'nlimo', m: 'limo', w: true, nicht: true, t: 'Er hat keine Limo.' },
        { id: 'hose', m: 'hose', w: true, t: 'Er hat eine Hose.' }, { id: 'nhose', m: 'hose', w: true, nicht: true, t: 'Er hat keine Hose.' },
        /* noch frueher (Buchstabenheft 2, vor dem D und dem H): wie im Funk ganz kurz. Fallen weg, sobald der ganze Satz lesbar ist */
        { id: 'krose', m: 'rose', w: true, t: 'Er ist mit Rose.', kurz: 'rose' }, { id: 'klimo', m: 'limo', w: true, t: 'Er ist mit Limo.', kurz: 'limo' },
        { id: 'knase', m: 'nase', w: true, t: 'Er ist mit Nase.', kurz: 'nase' }
    ];

    var ALIBI = [
        { z: '🛁', t: 'Der war in der Wanne!' }, { z: '😴', t: 'Der hat tief geschlafen!' }, { z: '🍕', t: 'Der war Pizza essen!' },
        { z: '🎣', t: 'Der war angeln!' }, { z: '🚽', t: 'Der saß auf dem Klo!' }, { z: '🎂', t: 'Der war auf einem Geburtstag!' },
        { z: '⚽', t: 'Der war beim Fußball!' }, { z: '🎪', t: 'Der war im Zirkus!' }
    ];
    var ANSAGE = 'Wer hat die Schrauben? Schau, was auf den Funk-Zetteln steht, und tippe den Roboter an.';
    var ANZAHL = [3, 4, 5];

    function passt(c, r) { return (r[c.m] === c.w) !== !!c.nicht; }
    function lesbare() {
        var l = FUNK.filter(function (c) { return LB.lernen.lesbar(c.t); });
        return l.filter(function (c) { return !c.kurz || !l.some(function (x) { return x.id === c.kurz; }); });
    }

    function merkmale(K) { var m = {}; K.forEach(function (c) { m[c.m] = 1; }); return Object.keys(m); }
    function maxStufe(K) { return Math.min(3, merkmale(K).length); }
    function schluessel(r) { return MERKMALE.map(function (m) { return r[m]; }).join('|'); }
    function zufallBot(rnd) { var r = {}; MERKMALE.forEach(function (m) { r[m] = LB.wahl(WERTE[m], rnd); }); return r; }
    /* Merkmal so setzen, dass der Hinweis c fuer den Roboter stimmt (soll = true) oder nicht stimmt */
    function setze(r, c, soll, rnd, meide) {
        var probe = {}, werte = WERTE[c.m].filter(function (v) { probe[c.m] = v; return passt(c, probe) === soll; }), frisch;
        if (meide) {   /* lieber ein Wert, den noch keiner hat (sonst waere der Taeter der einzige Bunte unter Gleichen) */
            frisch = werte.filter(function (v) { return meide.indexOf(v) < 0; });
            if (frisch.length) { werte = frisch; }
        }
        r[c.m] = LB.wahl(werte, rnd);
    }
    /* Hinweise fuer eine Stufe: je Merkmal hoechstens einer; Stufe 3 mit (moeglichst genau) einer Verneinung */
    function waehleHinweise(stufe, K, rnd, erst) {
        var hin = [], belegt = {}, misch = LB.misch(K, rnd);
        var pos = misch.filter(function (c) { return !c.nicht; }), neg = misch.filter(function (c) { return c.nicht; });
        function nimm(c) { if (c && !belegt[c.m] && hin.length < stufe) { hin.push(c); belegt[c.m] = 1; return true; } return false; }
        nimm(erst);
        if (stufe === 3 && !hin.some(function (c) { return c.nicht; })) { neg.some(nimm); }
        pos.forEach(nimm); misch.forEach(nimm);
        return hin.length === stufe ? LB.misch(hin, rnd) : null;
    }
    /* Pruefung: genau ein Roboter erfuellt alle Hinweise (der Taeter), und ohne jeden einzelnen Hinweis waeren es mehrere */
    function pruefe(f) {
        var treffer = f.bots.filter(function (b) { return f.hinweise.every(function (c) { return passt(c, b); }); });
        if (treffer.length !== 1 || treffer[0] !== f.bots[f.taeter]) { return false; }
        return f.hinweise.every(function (c, i) {
            return f.bots.filter(function (b) { return f.hinweise.every(function (c2, j) { return j === i || passt(c2, b); }); }).length > 1;
        });
    }
    /* Einen Fall bauen. stufe 1–3, K = lesbare Funksprueche, erst = Hinweis, der dabei sein soll (darf fehlen) */
    function fall(stufe, K, rnd, erst) {
        var n = ANZAHL[stufe - 1], runde, hin, t, bots, gesehen, gut, d, z, order, f;
        rnd = rnd || LB.rnd;
        function merk(b) { var k = schluessel(b); if (gesehen[k]) { return false; } gesehen[k] = 1; bots.push(b); return true; }
        /* nur Stufe 1: Werte, die schon einer hat (dort soll der Taeter nicht als einziger Bunter unter Gleichen auffallen) */
        function da(m) { return stufe === 1 ? bots.map(function (b) { return b[m]; }) : null; }
        for (runde = 0; runde < 80; runde++) {
            hin = waehleHinweise(stufe, K, rnd, erst);
            if (!hin) { return null; }
            t = zufallBot(rnd); hin.forEach(function (c) { setze(t, c, true, rnd); });
            bots = []; gesehen = {}; merk(t); gut = true;
            /* je Hinweis ein Roboter, der NUR an diesem Hinweis scheitert – so muss jeder Hinweis gelesen werden */
            hin.forEach(function (c, i) {
                z = 0;
                do { d = zufallBot(rnd); hin.forEach(function (c2, j) { setze(d, c2, j !== i, rnd, j === i ? da(c2.m) : null); }); } while (!merk(d) && ++z < 25);
                if (z >= 25) { gut = false; }
            });
            /* der Rest: irgendwer, der an mindestens einem Hinweis scheitert */
            z = 0;
            while (gut && bots.length < n && z++ < 60) {
                d = zufallBot(rnd);
                if (hin.every(function (c) { return passt(c, d); })) { setze(d, LB.wahl(hin, rnd), false, rnd); }
                hin.forEach(function (c) { if (!passt(c, d)) { setze(d, c, false, rnd, da(c.m)); } });
                merk(d);
            }
            if (!gut || bots.length < n) { continue; }
            order = LB.misch(bots, rnd);
            f = { stufe: stufe, hinweise: hin, bots: order, taeter: order.indexOf(t) };
            if (pruefe(f)) { return f; }
        }
        return null;
    }
    function beschreibe(r) {
        return [({ rot: 'rot', blau: 'blau', gruen: 'grün', gelb: 'gelb', lila: 'lila', rosa: 'rosa' })[r.farbe], r.gross ? 'groß' : 'klein', r.hut ? 'Hut' : 'ohne Hut',
            r.rad ? 'Räder' : 'Beine', r.rose ? 'Rose' : 'ohne Rose', r.auge === 1 ? '1 Auge' : '2 Augen']
            .concat(r.nase ? ['Nase'] : [], r.limo ? ['Limo'] : [], r.hose ? ['Hose'] : []).join(', ');
    }

    /* Ein Roboter als Bild. Boden bei y = 198, Mitte bei x = 60; kleine Roboter werden vom Boden aus verkleinert. */
    function botSvg(r) {
        var f = FARBEN[r.farbe], s = '<svg class="dt-svg" viewBox="-30 -4 180 212" preserveAspectRatio="xMidYMax meet" aria-hidden="true">';
        s += '<ellipse class="ohne" cx="60" cy="199" rx="' + (r.gross ? 50 : 36) + '" ry="6" fill="#0e1420" opacity=".3"/>';
        s += '<g' + (r.gross ? '' : ' transform="translate(60 198) scale(.7) translate(-60 -198)"') + '><g class="dt-fig">';
        if (r.rad) {
            s += '<rect x="32" y="138" width="56" height="20" rx="7" fill="#2a3342"/>' +
                '<circle cx="34" cy="174" r="23" fill="#1b2230"/><circle cx="34" cy="174" r="10" fill="#9aa7b8"/><circle class="ohne" cx="34" cy="174" r="3.5" fill="#1b2230"/>' +
                '<circle cx="86" cy="174" r="23" fill="#1b2230"/><circle cx="86" cy="174" r="10" fill="#9aa7b8"/><circle class="ohne" cx="86" cy="174" r="3.5" fill="#1b2230"/>';
        } else {
            s += '<rect x="38" y="140" width="16" height="46" fill="#9aa7b8"/><rect x="66" y="140" width="16" height="46" fill="#9aa7b8"/>' +
                '<rect x="27" y="182" width="31" height="16" rx="7" fill="#2a3342"/><rect x="62" y="182" width="31" height="16" rx="7" fill="#2a3342"/>';
        }
        s += '<rect x="6" y="88" width="16" height="48" rx="8" fill="' + f[1] + '"/><circle cx="14" cy="140" r="9" fill="#9aa7b8"/>';
        if (r.rose) {
            s += '<path d="M134 68 L134 32" fill="none" stroke-width="5" style="stroke:#1f7a30"/><path d="M134 52 Q147 44 150 55 Q141 60 134 52Z" fill="#35b34a"/>' +
                '<circle cx="134" cy="25" r="14" fill="#ff3f8e"/><path d="M127 25 Q134 13 141 25 Q135 32 131 26" fill="none" stroke-width="2.5" style="stroke:#8f0f45"/>' +
                '<g transform="rotate(-140 106 96)"><rect x="98" y="88" width="16" height="48" rx="8" fill="' + f[1] + '"/><circle cx="106" cy="140" r="9" fill="#9aa7b8"/></g>';
        } else {
            s += '<rect x="98" y="88" width="16" height="48" rx="8" fill="' + f[1] + '"/><circle cx="106" cy="140" r="9" fill="#9aa7b8"/>';
        }
        s += '<rect x="22" y="84" width="76" height="62" rx="12" fill="' + f[0] + '"/><rect class="ohne" x="28" y="89" width="26" height="7" rx="3.5" fill="#fff" opacity=".32"/>' +
            '<rect x="40" y="102" width="40" height="26" rx="6" fill="#1b2230"/><circle class="ohne" cx="50" cy="115" r="4" fill="#7df9ff"/>' +
            '<circle class="ohne" cx="60" cy="115" r="4" fill="#fff"/><circle class="ohne" cx="70" cy="115" r="4" fill="#7df9ff"/>' +
            (r.hose ? '<path d="M19 124 H101 L98 164 H66 L60 148 L54 164 H22 Z" fill="#fffdf2"/><rect x="19" y="121" width="82" height="9" rx="4" fill="#e8392f"/>' +
                '<circle class="ohne" cx="34" cy="142" r="4" fill="#e8392f"/><circle class="ohne" cx="48" cy="154" r="4" fill="#e8392f"/><circle class="ohne" cx="74" cy="140" r="4" fill="#e8392f"/><circle class="ohne" cx="88" cy="153" r="4" fill="#e8392f"/>' : '') +
            '<rect x="52" y="74" width="16" height="12" fill="#2a3342"/>' +
            '<rect x="17" y="45" width="12" height="18" rx="4" fill="#9aa7b8"/><rect x="91" y="45" width="12" height="18" rx="4" fill="#9aa7b8"/>' +
            '<rect x="26" y="30" width="68" height="48" rx="14" fill="' + f[0] + '"/><rect class="ohne" x="33" y="34" width="22" height="6" rx="3" fill="#fff" opacity=".35"/>' +
            '<rect x="35" y="40" width="50" height="24" rx="11" fill="#1b2230"/>';
        if (r.auge === 1) {
            s += '<circle class="ohne" cx="60" cy="52" r="10" fill="#7df9ff"/><circle class="ohne" cx="60" cy="52" r="4.5" fill="#0e1420"/><circle class="ohne" cx="57" cy="49" r="2" fill="#fff"/>';
        } else {
            s += '<circle class="ohne" cx="48" cy="52" r="6.5" fill="#7df9ff"/><circle class="ohne" cx="72" cy="52" r="6.5" fill="#7df9ff"/>' +
                '<circle class="ohne" cx="48" cy="52" r="2.5" fill="#0e1420"/><circle class="ohne" cx="72" cy="52" r="2.5" fill="#0e1420"/>';
        }
        s += '<rect class="dt-mund ohne" x="50" y="68" width="20" height="5" rx="2.5" fill="#1b2230"/><path class="dt-grins" d="M45 66 Q60 80 75 66Z" fill="#fff"/>';
        if (r.nase) { s += '<circle cx="60" cy="67" r="8.5" fill="#ff3b30"/><circle class="ohne" cx="57" cy="64" r="2.4" fill="#fff"/>'; }
        if (r.limo) {
            s += '<path d="M12 106 L18 86" fill="none" stroke-width="5" style="stroke:#e8392f"/><path d="M-8 112 H26 L21 152 H-3 Z" fill="#ff8a1e"/>' +
                '<rect x="-11" y="105" width="40" height="9" rx="4" fill="#fffdf2"/><circle cx="25" cy="132" r="8" fill="#9aa7b8"/>';
        }
        if (r.hut) {
            s += '<rect x="38" y="0" width="44" height="27" rx="4" fill="#6a3fb5"/><rect class="ohne" x="39.5" y="16" width="41" height="7" fill="#fff"/>' +
                '<rect x="25" y="24" width="70" height="10" rx="5" fill="#6a3fb5"/>';
        } else {
            s += '<path d="M60 30 L60 16" fill="none"/><circle cx="60" cy="11" r="6" fill="#dfe6f2"/>';
        }
        return s + '</g></g></svg>';
    }

    var lauf = null;   /* fuer die Testseite */

    LB.spiele.reg({
        id: 'detektiv', art: 'lesen', n: 'Funk-Detektiv', bild: '🕵️', ab: 10,
        bereit: function () { var K = lesbare(); return K.length >= 6 && merkmale(K).length >= 2; },
        test: { FUNK: FUNK, WERTE: WERTE, ANZAHL: ANZAHL, passt: passt, fall: fall, pruefe: pruefe, lesbare: lesbare, maxStufe: maxStufe, botSvg: botSvg,
            lauf: function () { return lauf; } },
        start: function (B) {
            var K = lesbare();
            if (K.length < 6 || merkmale(K).length < 2) {
                B.innerHTML = '<div class="hinweis"><div class="gross">🔤</div><p>Es sind noch zu wenige Buchstaben freigegeben.</p>' +
                    '<p class="klein">Eltern: Zahnrad im Hangar → Buchstaben.</p><button class="knopf"><span class="ic">↩</span><span class="wort">Zurück</span></button></div>';
                B.addEventListener('click', function (e) { if (e.target.closest('button')) { LB.app.zeige('hangar'); } });
                return null;
            }
            var D = LB.stand.detektiv || (LB.stand.detektiv = { stufe: 1, gut: 0, schlecht: 0 });
            var benutzt = {}, alibis = {}, a = null, f = null, zu = true;
            var R = LB.runde.neu(B, {
                spiel: 'detektiv', neu: neu, hilfe: zeigeTipp,
                intro: 'Krakel hat Helfer! Sie haben Schrauben geklaut. Der Funk verrät, wer es war. Tippe ihn an.'
            });
            R.mitte.innerHTML = '<div class="dt-akte"><span class="dt-krakel">' + (LB.figur ? LB.figur.krakel() : '👾') + '</span>' +
                '<span class="dt-sack">🔩🔩🔩</span><span class="dt-wer"><span>🤖</span><b>❓</b></span></div>';
            R.feld.innerHTML = '<div class="dt-raum"><div class="dt-funk"><div class="dt-geraet"><span>📻</span><i></i><i></i></div><div class="dt-zettel"></div></div>' +
                '<div class="dt-reihe"><div class="dt-gruppe"></div></div></div>';
            var raum = LB.q('.dt-raum', B), zettel = LB.q('.dt-zettel', B), reihe = LB.q('.dt-reihe', B), gruppe = LB.q('.dt-gruppe', B), geraet = LB.q('.dt-geraet', B);

            /* Kabinen so gross wie moeglich: beste Zahl von Spalten fuer Breite und Hoehe (im Hochformat zwei Reihen) */
            function ordne() {
                var n = gruppe.children.length, W = reihe.clientWidth, H = reihe.clientHeight, g = 10, best = 0, sp = n, c, z, w;
                if (!n || !W || !H) { return; }
                for (z = 1; z <= 3; z++) {   /* eine Reihe; zwei oder drei gleichmaessige Reihen nur, wenn die Kabinen dadurch deutlich groesser werden */
                    c = Math.ceil(n / z);
                    w = Math.min((W - (c - 1) * g) / c, ((H - (z - 1) * g) / z) / 1.3, 270);
                    if (w > best * 1.15) { best = w; sp = c; }
                }
                best = Math.floor(best);
                gruppe.style.setProperty('--dt-b', best + 'px');
                gruppe.style.width = (sp * best + (sp - 1) * g) + 'px';
            }
            function neu() {
                var st = Math.min(D.stufe, maxStufe(K)), pool = st === 1 ? K.filter(function (c) { return !c.nicht; }) : K, erst, ids, i;
                if (!pool.length) { pool = K; }
                erst = LB.lernen.zieh(pool.map(function (c) { return { id: 'dt-' + c.id, g: LB.inhalt.braucht(c.t), c: c }; }), benutzt).c;
                f = fall(st, K, LB.rnd, erst) || fall(st, K, LB.rnd) || fall(1, K, LB.rnd);
                if (!f) { return R.ende(); }
                ids = f.hinweise.map(function (c) { benutzt['dt-' + c.id] = 1; return c.id; }).sort();
                a = LB.lernen.eigene({
                    spiel: 'detektiv', stufe: 'text', art: 'detektiv', item: 'dt-' + ids.join('-'),
                    zielText: f.hinweise.map(function (c) { return c.t; }).join(' '),
                    optionen: f.bots.map(function (b, k) { return { text: beschreibe(b), ok: k === f.taeter }; })
                });
                zu = true; raum.className = 'dt-raum';
                zettel.innerHTML = f.hinweise.map(function (c) {
                    return '<div class="dt-hinweis lesetafel"><span class="dt-nr">📡</span><span class="lesetext">' + LB.esc(c.t) + '</span></div>';
                }).join('');
                gruppe.innerHTML = f.bots.map(function (b, k) {
                    return '<button class="dt-bot" data-i="' + k + '" aria-label="Roboter ' + (k + 1) + '"><span class="dt-lampe"></span>' + botSvg(b) +
                        '<span class="dt-netz"></span><span class="dt-alibi"></span><span class="dt-beute">🔩🔩🔩</span></button>';
                }).join('');
                ordne();
                lauf = { R: R, a: a, f: f, stufe: st };
                /* die Funksprueche kommen nacheinander an; erst wenn alle da sind, geht das Licht an */
                var meine = a;
                for (i = 0; i < f.hinweise.length; i++) {
                    (function (k) {
                        R.spaeter(function () {
                            if (a !== meine) { return; }
                            zettel.children[k].classList.add('da'); LB.ton.spiel('ziel');
                            geraet.classList.remove('funkt'); void geraet.offsetWidth; geraet.classList.add('funkt');
                        }, 500 + k * 1100);
                    })(i);
                }
                R.spaeter(function () {
                    if (a !== meine) { return; }
                    raum.classList.add('an'); LB.ton.spiel('einrasten'); zu = false; meine.start = LB.jetzt();
                }, 500 + (f.hinweise.length - 1) * 1100 + 600);
                R.aufgabe(a, ANSAGE);
            }
            /* Hilfe: Bei allen, auf die ein Hinweis nicht passt, geht das Licht aus */
            function zeigeTipp() {
                if (!f) { return; }
                LB.qa('.dt-bot', gruppe).forEach(function (el, k) {
                    if (!f.hinweise.every(function (c) { return passt(c, f.bots[k]); })) { el.classList.add('raus'); el.disabled = true; }
                });
                raum.classList.add('hilfe');
                LB.fx.sag('Schau mal, wer noch im Licht steht!', { dauer: 2400 });
            }
            function tippe(el) {
                var i = parseInt(el.dataset.i, 10), meine = a, al, hilfe, war;
                zu = true;
                if (R.versuch(a, i)) {
                    el.classList.add('gefasst'); raum.classList.add('fertig'); LB.ton.spiel('einrasten');
                    R.spaeter(function () { LB.ton.spiel('schraube'); LB.fx.funkenAn(el, ['🔩', '🔩', '⭐'], 10); }, 550);
                    war = R.geschafft(meine, el, { zeichen: ['🔩', '✨', '⭐'], pause: 2600 });
                    /* Stufe: zweimal hintereinander allein geschafft → schwerer; zweimal mit Panne oder Hilfe → leichter */
                    if (war) { D.gut += 1; D.schlecht = 0; if (D.gut >= 2 && D.stufe < 3) { D.stufe += 1; D.gut = 0; } }
                    else { D.schlecht += 1; D.gut = 0; if (D.schlecht >= 2 && D.stufe > 1) { D.stufe -= 1; D.schlecht = 0; } }
                    return;
                }
                al = LB.wahl(ALIBI.filter(function (x) { return !alibis[x.z]; })) || LB.wahl(ALIBI);
                alibis[al.z] = 1;
                hilfe = R.fehl(meine, null, al.t);
                LB.q('.dt-alibi', el).textContent = al.z; el.classList.add('alibi');
                LB.fx.funkenAn(el, [al.z, '💨'], 7); LB.fx.ruettel(el);
                R.spaeter(function () {
                    el.classList.add('raus'); el.disabled = true; zu = false;
                    if (hilfe) { zeigeTipp(); }
                }, 2400);
            }
            R.feld.addEventListener('click', function (e) {
                var k = e.target.closest('.dt-bot');
                if (!k || zu || R.tot() || k.disabled || k.classList.contains('raus')) { return; }
                tippe(k);
            });
            window.addEventListener('resize', ordne);
            R.start();
            return function () { window.removeEventListener('resize', ordne); R.aufraeumen(); };
        }
    });
})();
