/* Lese-Spiel "Robo-Programmierer": Krakel hat die Schraubenkiste fallen lassen. Der eigene Roboter holt sie – aber nur,
   wenn das Programm stimmt. Unten liegen Befehls-Karten mit einem Wort. Das Bild der Bewegung steht darunter, bis das Kind das Wort dreimal
   erfolgreich benutzt hat (LB.stand.programm.wort); beim Antippen liest Piko das Wort vor und sagt am Anfang dazu, was es bedeutet. Karten in die Plaetze tippen,
   "Start" druecken, der Roboter faehrt das Programm Schritt fuer Schritt ab. Lesen ist hier Programmieren.
   Ob ein Programm ankommt, rechnet ein kleiner Simulator aus (nichts ist fest verdrahtet): jedes Programm, das die Kiste
   erreicht, gilt. Die Ablenk-Karten werden so gewaehlt, dass sie keinen zweiten Weg oeffnen.
   Rahmen: LB.runde (README, "Game contract"). Ein Lesemoment = ein Kurs, ein Versuch = ein Druck auf Start. */
(function () {
    'use strict';
    var LB = window.LB;
    var MIN = 6;                                         /* so viele spielbare Kurse braucht das Spiel */
    var ANSAGE = 'Dein Roboter soll zur Kiste. Leg die Karten in die Reihe und drück auf Start.';
    var INTRO = 'Krakel hat die Schrauben fallen lassen! Leg die Karten in die Reihe und drück auf Start.';

    /* ---------- Befehle: id bleibt fuer immer gleich, w steht auf der Karte ---------- */
    var BEFEHLE = [
        { id: 'los', w: 'los', s: 'Er fährt ganz weit.' },            /* faehrt geradeaus, bis etwas im Weg ist (bremst von selbst) */
        { id: 'vor', w: 'vor', s: 'Ein Schritt nach vorn.' },            /* ein Feld in Blickrichtung */
        { id: 'zurueck', w: 'zurück', s: 'Ein Schritt nach hinten.' },     /* ein Feld rueckwaerts */
        { id: 'rum', w: 'rum', s: 'Er dreht sich um.' },            /* dreht sich um */
        { id: 'hoch', w: 'hoch', s: 'Er klettert hinauf.' },          /* klettert eine Stufe hinauf */
        { id: 'runter', w: 'runter', s: 'Er klettert hinunter.' },      /* klettert eine Stufe hinunter */
        { id: 'huepf', w: 'hüpf', s: 'Er springt darüber.' },         /* huepft ueber ein Feld */
        { id: 'roll', w: 'roll', s: 'Er rollt hinunter.' },          /* rollt die Rampe hinunter */
        { id: 'links', w: 'links', s: 'Ein Schritt nach links.' },        /* ein Feld nach links (dreht sich dorthin) */
        { id: 'rechts', w: 'rechts', s: 'Ein Schritt nach rechts.' },      /* ein Feld nach rechts */
        { id: 'halt', w: 'halt', s: 'Er bleibt stehen.' },          /* bleibt stehen: das Programm ist zu Ende */
        { id: 'dreh', w: 'dreh', s: 'Er dreht sich im Kreis.' },          /* dreht sich einmal im Kreis – sonst nichts */
        { id: 'tut', w: 'tut', s: 'Er hupt laut.' },            /* hupt – sonst nichts */
        { id: 'um', w: 'um', s: 'Er fällt um.' }               /* faellt um */
    ];
    var VON = {};
    BEFEHLE.forEach(function (b) { VON[b.id] = b; });
    function wort(id) { return VON[id].w; }
    /* Bild der Bewegung (64 x 36): Kopf = der Roboter, Pfeil = was er tut */
    function kopf(x, y, dreh, blass) { return '<g transform="translate(' + x + ',' + y + ') ' + (dreh === 'm' ? 'scale(-1,1)' : 'rotate(' + (dreh || 0) + ')') + '"' + (blass ? ' opacity=".35"' : '') + '><rect x="-7" y="-7" width="14" height="14" rx="4" fill="#e53935" stroke="#0e1420" stroke-width="2"/><rect x="-1" y="-4" width="7" height="5" rx="2" fill="#29e6ff"/></g>'; }
    function pfeil(d, spitze) { return '<path d="' + d + '" fill="none" stroke="#1e5fd0" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>' + (spitze ? '<path d="M-6,-6 L4,0 L-6,6Z" fill="#1e5fd0" stroke="#1e5fd0" stroke-width="2" stroke-linejoin="round" transform="translate(' + spitze[0] + ',' + spitze[1] + ') rotate(' + (spitze[2] || 0) + ')"/>' : ''); }
    function boden(d) { return '<path d="' + d + '" fill="none" stroke="#0e1420" stroke-width="3" stroke-linejoin="round"/>'; }
    var FLACH = 'M2,33 L62,33', BILD = {
        los: boden('M2,33 L59,33 L59,12') + kopf(11, 24) + pfeil('M23,17 L46,17', [48, 17]) + pfeil('M23,27 L46,27', [48, 27]),
        vor: boden(FLACH) + kopf(18, 24) + pfeil('M31,24 L42,24', [45, 24]),
        zurueck: boden(FLACH) + kopf(46, 24) + pfeil('M33,24 L22,24', [19, 24, 180]),
        rum: boden(FLACH) + kopf(20, 24) + pfeil('M32,27 C54,27 54,9 30,9', [27, 9, 180]),
        hoch: boden('M2,33 L34,33 L34,20 L62,20') + kopf(16, 24) + pfeil('M16,12 C20,5 34,3 44,6', [47, 9, 50]),
        runter: boden('M2,20 L30,20 L30,33 L62,33') + kopf(16, 11) + pfeil('M28,6 C40,4 48,10 48,18', [48, 22, 90]),
        huepf: boden('M2,33 L24,33 M40,33 L62,33') + '<ellipse cx="32" cy="34" rx="7" ry="2.5" fill="#25b864"/>' + kopf(12, 24) + pfeil('M14,12 C24,0 42,0 50,18', [51, 22, 70]),
        roll: boden('M2,14 L16,14 L44,33 L62,33') + kopf(20, 8, 30) + pfeil('M32,10 L48,20', [51, 22, 33]),
        links: boden(FLACH) + kopf(46, 24, 'm') + pfeil('M33,24 L12,24', [9, 24, 180]),
        rechts: boden(FLACH) + kopf(18, 24) + pfeil('M31,24 L52,24', [55, 24]),
        halt: boden(FLACH) + kopf(18, 24) + '<path d="M40,6 L50,6 L57,13 L57,22 L50,29 L40,29 L33,22 L33,13Z" fill="#e53935" stroke="#0e1420" stroke-width="2"/><rect x="38" y="15" width="14" height="5" fill="#fff"/>',
        dreh: kopf(32, 18) + pfeil('M46,8 A17,15 0 1 1 20,8', [17, 11, 130]),
        tut: boden(FLACH) + kopf(16, 24) + pfeil('M30,18 Q34,24 30,30 M38,13 Q45,24 38,33 M46,8 Q56,24 46,33'),
        um: boden(FLACH) + kopf(16, 24, 0, true) + pfeil('M20,8 C32,2 44,8 46,14', [47, 16, 70]) + kopf(46, 26, 90)
    };
    function bildVon(id) { return '<svg class="pg-bild" viewBox="0 0 64 36" aria-hidden="true">' + BILD[id] + '</svg>'; }
    var SITZT = 3;                                       /* so oft muss ein Wort zum Ziel gefuehrt haben, dann verschwindet das Bild von der Karte */
    function kennt(id) { return (meins().wort[id] || 0) >= SITZT; }

    /* ---------- Kurse ----------
       b = Bahn von links nach rechts, ein Zeichen je Feld: Ziffer = Hoehe des Bodens, o = Loch mit Pfuetze,
           > = Rampe, die nach rechts hinunterfuehrt, < = Rampe, die nach links hinunterfuehrt
       s = Startfeld, f = Blickrichtung am Start (1 rechts, -1 links), z = Feld mit der Kiste,
       l = gedachte Loesung (Befehls-IDs), d = Ablenk-Karten, die bevorzugt dazukommen.
       Die Schwierigkeit ist die Zahl der Befehle: 2, 3 oder 4. Die IDs stehen in der Auswertung – nie aendern. */
    var KURSE = [
        /* --- 2 Befehle --- */
        { id: 'a1', b: '000000', s: 2, f: -1, z: 5, l: ['rum', 'los'] },
        { id: 'a2', b: '11110', s: 0, z: 4, l: ['los', 'runter'] },
        { id: 'a3', b: '100000', s: 0, z: 5, l: ['runter', 'los'] },
        { id: 'a4', b: '22100', s: 1, z: 3, l: ['runter', 'runter'] },
        { id: 'a5', b: '01111', s: 1, z: 0, l: ['rum', 'runter'] },
        { id: 'b1', b: '1111>0', s: 0, z: 5, l: ['los', 'roll'] },
        { id: 'b2', b: '1>0000', s: 0, z: 5, l: ['roll', 'los'] },
        { id: 'c1', b: '00011', s: 1, z: 3, l: ['vor', 'hoch'] },
        { id: 'c2', b: '00110', s: 1, z: 3, l: ['hoch', 'vor'] },
        { id: 'c3', b: '00122', s: 1, z: 3, l: ['hoch', 'hoch'] },
        { id: 'd1', b: '0o0000', s: 0, z: 5, l: ['huepf', 'los'] },
        { id: 'd2', b: '000o0', s: 1, z: 4, l: ['vor', 'huepf'] },
        { id: 'd3', b: '0o0o0', s: 0, z: 4, l: ['huepf', 'huepf'] },
        { id: 'e1', b: '00000', s: 2, z: 0, l: ['links', 'links'], d: ['rechts'] },
        { id: 'e2', b: '000o0', s: 2, z: 0, l: ['zurueck', 'zurueck'], d: ['vor'] },
        /* --- 3 Befehle --- */
        { id: 'a6', b: '111000', s: 0, z: 5, l: ['los', 'runter', 'los'] },
        { id: 'a7', b: '111110', s: 1, f: -1, z: 5, l: ['rum', 'los', 'runter'] },
        { id: 'a8', b: '211110', s: 0, z: 5, l: ['runter', 'los', 'runter'] },
        { id: 'a9', b: '000001', s: 5, z: 0, l: ['rum', 'runter', 'los'] },
        { id: 'b3', b: '111>000', s: 0, z: 6, l: ['los', 'roll', 'los'] },
        { id: 'b4', b: '11111>0', s: 2, f: -1, z: 6, l: ['rum', 'los', 'roll'] },
        { id: 'b5', b: '2>1000', s: 0, z: 5, l: ['roll', 'runter', 'los'] },
        { id: 'c4', b: '00111', s: 0, z: 3, l: ['vor', 'hoch', 'vor'] },
        { id: 'c5', b: '01122', s: 0, z: 3, l: ['hoch', 'vor', 'hoch'] },
        { id: 'c6', b: '01222', s: 0, z: 3, l: ['hoch', 'hoch', 'vor'] },
        { id: 'c7', b: '01100', s: 0, z: 3, l: ['hoch', 'vor', 'runter'] },
        { id: 'd4', b: '00o00', s: 0, z: 4, l: ['vor', 'huepf', 'vor'] },
        { id: 'd5', b: '0o011', s: 0, z: 4, l: ['huepf', 'hoch', 'vor'] },
        { id: 'd6', b: '01o11', s: 0, z: 4, l: ['hoch', 'huepf', 'vor'] },
        { id: 'e3', b: '00011', s: 1, f: -1, z: 4, l: ['rechts', 'hoch', 'rechts'], d: ['links'] },
        /* --- 4 Befehle --- */
        { id: 'a10', b: '000011', s: 5, z: 0, l: ['rum', 'los', 'runter', 'los'] },
        { id: 'a11', b: '2221110', s: 0, z: 6, l: ['los', 'runter', 'los', 'runter'] },
        { id: 'a12', b: '2111000', s: 0, z: 6, l: ['runter', 'los', 'runter', 'los'] },
        { id: 'b6', b: '222>110', s: 0, z: 6, l: ['los', 'roll', 'los', 'runter'] },
        { id: 'b7', b: '0001<2', s: 5, z: 0, l: ['rum', 'roll', 'runter', 'los'] },
        { id: 'c8', b: '001122', s: 0, z: 4, l: ['vor', 'hoch', 'vor', 'hoch'] },
        { id: 'c9', b: '01210', s: 0, z: 4, l: ['hoch', 'hoch', 'runter', 'runter'] },
        { id: 'd7', b: '00o001', s: 0, z: 5, l: ['vor', 'huepf', 'vor', 'hoch'] },
        { id: 'd8', b: '0o01o10', s: 0, z: 6, l: ['huepf', 'hoch', 'huepf', 'runter'] },
        { id: 'd9', b: '0000o00', s: 0, f: -1, z: 6, l: ['rum', 'los', 'huepf', 'los'] },
        { id: 'e4', b: '00011', s: 4, z: 0, l: ['links', 'runter', 'links', 'links'], d: ['rechts'] }
    ];

    /* ---------- Simulator ---------- */
    var AUS = { art: 'aus' };
    function feld(k, c) {
        if (c < 0 || c >= k.b.length) { return AUS; }
        var z = k.b.charAt(c);
        if (z === 'o') { return { art: 'loch' }; }
        if (z === '>') { return { art: 'rampe', r: 1 }; }
        if (z === '<') { return { art: 'rampe', r: -1 }; }
        return { art: 'boden', h: parseInt(z, 10) };
    }
    /* Ein Befehl aus dem Zustand st = { x, f }. Ergebnis e: art 'ok' (hat geklappt), 'nix' (harmlos, nichts passiert),
       'panne' (Missgeschick, Programm zu Ende), 'halt'; wie = was zu sehen ist; x / f = Zustand danach; bei = Feld des Missgeschicks */
    function schritt(k, st, bef) {
        var x = st.x, f = st.f, h = feld(k, x).h, e = { bef: bef, art: 'ok', wie: bef, von: x, x: x, f: f, r: f }, t, t2;
        function panne(wie, bei) { e.art = 'panne'; e.wie = wie; if (bei != null) { e.bei = bei; } }
        function geh(r) {
            e.r = r; e.wie = 'geh'; t = feld(k, x + r);
            if (t.art === 'aus') { panne('rand'); }
            else if (t.art === 'loch') { panne('loch', x + r); }
            else if (t.art === 'rampe') { panne('rutsch', x + r); }
            else if (t.h > h) { panne('wand'); }
            else if (t.h < h) { panne('kante', x + r); }
            else { e.x = x + r; }
        }
        switch (bef) {
        case 'vor': geh(f); break;
        case 'zurueck': geh(-f); break;
        case 'links': e.f = -1; geh(-1); break;
        case 'rechts': e.f = 1; geh(1); break;
        case 'los':
            for (;;) {
                t = feld(k, e.x + f);
                if (t.art !== 'boden' || t.h !== h) { break; }
                e.x += f;
                if (e.x === k.z) { break; }
            }
            if (e.x === x) { e.art = 'nix'; }
            break;
        case 'hoch':
            t = feld(k, x + f);
            if (t.art === 'boden' && t.h === h + 1) { e.x = x + f; } else { e.art = 'nix'; }
            break;
        case 'runter':
            t = feld(k, x + f);
            if (t.art === 'loch') { panne('loch', x + f); }
            else if (t.art === 'boden' && t.h === h - 1) { e.x = x + f; }
            else { e.art = 'nix'; }
            break;
        case 'huepf':
            t = feld(k, x + f); t2 = feld(k, x + 2 * f);
            if (t.art === 'boden' && t.h > h) { panne('wand'); }
            else if (t2.art === 'aus') { panne('rand'); }
            else if (t2.art === 'loch') { panne('loch', x + 2 * f); }
            else if (t2.art === 'rampe') { panne('rutsch', x + 2 * f); }
            else if (t2.h > h) { panne('wand'); }
            else if (t2.h < h) { panne('kante', x + 2 * f); }
            else { e.x = x + 2 * f; }
            break;
        case 'roll':
            t = feld(k, x + f); t2 = feld(k, x + 2 * f);
            if (t.art === 'rampe' && t.r === f && t2.art === 'loch') { panne('loch', x + 2 * f); }
            else if (t.art === 'rampe' && t.r === f && t2.art === 'boden') { e.x = x + 2 * f; }
            else { e.art = 'nix'; }
            break;
        case 'rum': e.f = -f; break;
        case 'halt': e.art = 'halt'; break;
        case 'um': panne('um'); break;
        default: e.art = 'nix';                           /* dreh, tut */
        }
        return e;
    }
    /* Ein ganzes Programm. Der Lauf endet an der Kiste, bei einem Missgeschick, bei "halt" oder wenn die Karten aus sind. */
    function simuliere(k, prog) {
        var st = { x: k.s, f: k.f || 1 }, aus = { schritte: [], ziel: false, ende: 'offen', wie: '' }, i, e;
        for (i = 0; i < prog.length; i++) {
            e = schritt(k, st, prog[i]); aus.schritte.push(e);
            if (e.art === 'panne' || e.art === 'halt') { aus.ende = e.art; aus.wie = e.wie; break; }
            st = { x: e.x, f: e.f };
            if (st.x === k.z) { aus.ziel = true; aus.ende = 'ziel'; break; }
        }
        aus.x = st.x; aus.f = st.f;
        return aus;
    }
    /* Alle Programme aus diesen Karten mit hoechstens max Befehlen, die an der Kiste enden (jedes nur bis zur Kiste gezaehlt) */
    function loesungen(k, ids, max) {
        var aus = [];
        (function tiefer(st, weg) {
            var i, e;
            for (i = 0; i < ids.length; i++) {
                e = schritt(k, st, ids[i]);
                if (e.art === 'panne' || e.art === 'halt') { continue; }
                if (e.x === k.z) { aus.push(weg.concat([ids[i]])); continue; }
                if (weg.length + 1 < max) { tiefer({ x: e.x, f: e.f }, weg.concat([ids[i]])); }
            }
        })({ x: k.s, f: k.f || 1 }, []);
        return aus;
    }
    function zaehle(k, ids, max) { return loesungen(k, ids, max).length; }

    /* ---------- Karten austeilen ---------- */
    function einzeln(l) { var aus = []; l.forEach(function (x) { if (aus.indexOf(x) < 0) { aus.push(x); } }); return aus; }
    function stufeVon(k) { return k.l.length - 1; }      /* 1, 2, 3 */
    /* Loesungs-Karten + Ablenk-Karten (4, 5 oder 6 Stueck). Nur lesbare Woerter; eine Ablenk-Karte darf keinen weiteren Weg
       zur Kiste oeffnen. Bevorzugt: gleiche Anfangsbuchstaben wie die Loesung, damit der erste Buchstabe nicht reicht. */
    function verteile(k, rnd) {
        var loes = einzeln(k.l), max = k.l.length, soll = 3 + stufeVon(k), aus = loes.slice(), basis, vorn, gleich, rest, kand;
        if (!loes.every(function (id) { return LB.lernen.lesbar(wort(id)); })) { return []; }
        basis = zaehle(k, loes, max);
        kand = BEFEHLE.map(function (b) { return b.id; }).filter(function (id) { return loes.indexOf(id) < 0 && LB.lernen.lesbar(wort(id)); });
        vorn = (k.d || []).filter(function (id) { return kand.indexOf(id) >= 0; });
        gleich = kand.filter(function (id) {
            return vorn.indexOf(id) < 0 && loes.some(function (x) { return wort(x).charAt(0) === wort(id).charAt(0); });
        });
        rest = kand.filter(function (id) { return vorn.indexOf(id) < 0 && gleich.indexOf(id) < 0; });
        if (rnd) { gleich = LB.misch(gleich, rnd); rest = LB.misch(gleich.slice(2).concat(rest), rnd); gleich = gleich.slice(0, 2); }
        vorn.concat(gleich, rest).forEach(function (id) {
            if (aus.length < soll && zaehle(k, aus.concat([id]), max) === basis) { aus.push(id); }
        });
        return aus;
    }
    /* Welche Kurse gehen mit den freigegebenen Zeichen? (gemerkt, bis sich die Zeichen aendern) */
    var merk = { key: null, liste: [] };
    function spielbare() {
        var key = LB.lernen.bekannt().join(',');
        if (merk.key !== key) {
            merk.key = key;
            merk.liste = KURSE.filter(function (k) { return verteile(k, null).length >= 4; });
        }
        return merk.liste;
    }
    function eintrag(k) { return { id: 'pg-' + k.id, g: LB.inhalt.braucht(k.l.map(wort).join(' ')), k: k }; }

    /* ---------- Eigener Stand: wie schwer darf es sein? (1 = zwei Befehle … 3 = vier Befehle) ---------- */
    function meins() {
        var S = LB.stand;
        if (!S.programm || typeof S.programm !== 'object') { S.programm = { st: 1 }; }
        if (!(S.programm.st >= 1 && S.programm.st <= 3)) { S.programm.st = 1; }
        if (!S.programm.wort) { S.programm.wort = {}; }
        return S.programm;
    }
    /* Innerhalb einer Runde wird es schwerer; die Runde beginnt leicht */
    function stufeFuer(nr, n) {
        var L = meins().st, p = n ? nr / n : 0;
        if (L <= 1) { return p < 0.6 ? 1 : 2; }
        if (L === 2) { return p < 0.2 ? 1 : (p < 0.7 ? 2 : 3); }
        return p < 0.3 ? 2 : 3;
    }
    LB.an('runde', function (d) {
        if (!d || d.spiel !== 'programm' || !LB.stand || !d.n) { return; }
        var P = meins(), q = d.selbst / d.n;
        if (q >= 0.7 && P.st < 3) { P.st += 1; } else if (q <= 0.3 && P.st > 1) { P.st -= 1; }
    });

    var PANNE = {
        loch: ['Platsch! Mitten in die Pfütze!', 'Platsch! Das war nass!'],
        wand: ['Rums! Da geht es nicht weiter.', 'Boing! Da ist etwas im Weg.'],
        rand: ['Rums! Da ist die Halle zu Ende.'],
        kante: ['Hoppla! Runtergepurzelt!', 'Plumps! Das war tief.'],
        rutsch: ['Hui! Ausgerutscht!'],
        um: ['Plumps! Umgefallen!'],
        halt: ['Dein Roboter macht Pause.'],
        offen: ['Die Kiste ist noch weit weg!', 'Noch nicht bei der Kiste!']
    };
    var jetzt = null;                                     /* fuer die Test-Seite: Blick in das laufende Spiel */

    LB.spiele.reg({
        id: 'programm', art: 'lesen', n: 'Robo-Programmierer', bild: '🕹️', ab: 2,
        bereit: function () { return spielbare().length >= MIN; },
        start: function (B, daten) {
            if (spielbare().length < MIN) {
                B.innerHTML = '<div class="hinweis"><div class="gross">🔤</div><p>Es sind noch zu wenige Buchstaben freigegeben.</p>' +
                    '<p class="klein">Eltern: Zahnrad im Hangar → Buchstaben.</p><button class="knopf"><span class="ic">↩</span><span class="wort">Zurück</span></button></div>';
                B.addEventListener('click', function (e) { if (e.target.closest('button')) { LB.app.zeige('hangar'); } });
                return null;
            }
            var benutzt = {}, a = null, kurs = null, karten = [], prog = [], laeuft = false, hilfeAn = false, blick = 1;
            var erst = daten && daten.id ? String(daten.id) : '';            /* dev.html?…&id=c4 zeigt zuerst diesen Kurs */
            var M = { zw: 100, lv: 40, base: 40, rh: 120, rw: 90 };          /* Masse der Bahn in Pixeln */
            var KRAKEL = LB.figur ? LB.figur.krakel() : '';
            var R = LB.runde.neu(B, { spiel: 'programm', neu: neu, hilfe: function () { zeigeHilfe(); }, intro: INTRO });

            R.mitte.innerHTML = '<div class="pg-funk"><span class="pg-fk">' + KRAKEL + '</span><span class="pg-fw">💨</span>' +
                '<span class="pg-fz">🔩</span></div>';
            R.feld.innerHTML = '<div class="pg"><div class="pg-bahn"><div class="pg-boden"></div><div class="pg-welt"></div></div>' +
                '<div class="pg-pult"><div class="pg-slots"></div>' +
                '<button class="knopf los pg-start"><span class="ic">▶</span><span class="wort">Start</span></button></div>' +
                '<div class="pg-karten"></div></div>';
            var wurzel = LB.q('.pg', B), bahn = LB.q('.pg-bahn', B), welt = LB.q('.pg-welt', B), slots = LB.q('.pg-slots', B);
            var tray = LB.q('.pg-karten', B), startKnopf = LB.q('.pg-start', B), rob = null, dir = null, fig = null, kiste = null, krakel = null;

            /* ----- Bahn ----- */
            function hoehe(c) {                            /* Hoehe, auf der man in Feld c zu sehen ist */
                var t = feld(kurs, c), l, r;
                if (t.art === 'boden') { return t.h; }
                if (t.art === 'rampe') { l = feld(kurs, c - 1); r = feld(kurs, c + 1); return Math.min(l.h == null ? 9 : l.h, r.h == null ? 9 : r.h); }
                return 0;
            }
            function neu() {
                var st = stufeFuer(R.nr, R.n), alle = spielbare().map(eintrag), pool = [], reihe = [st, st - 1, st + 1, st - 2, st + 2], i, x = null;
                for (i = 0; i < reihe.length && !pool.length; i++) {
                    pool = alle.filter(function (e) { return stufeVon(e.k) === reihe[i]; });
                }
                if (!pool.length) { return R.ende(); }
                if (erst) { x = alle.filter(function (e) { return e.k.id === erst; })[0] || null; erst = ''; }
                /* allererster Kurs: zwei verschiedene Karten und kein Umdrehen – damit klar wird, wie es geht */
                if (!x && !LB.stand.gesehen.programm && !R.nr) {
                    x = pool.filter(function (e) { return e.k.l.indexOf('rum') < 0 && einzeln(e.k.l).length === e.k.l.length && (e.k.f || 1) === 1; })[0] || null;
                }
                if (!x) { x = LB.lernen.zieh(pool, benutzt); }
                benutzt[x.id] = 1; kurs = x.k;
                karten = verteile(kurs, LB.rnd);
                if (karten.length < 4) { karten = verteile(kurs, null); }
                karten = LB.misch(karten);
                prog = kurs.l.map(function () { return null; });
                laeuft = false; hilfeAn = false; wurzel.classList.remove('laeuft');
                a = LB.lernen.eigene({
                    spiel: 'programm', stufe: 'wort', art: 'programm', item: x.id, zielText: kurs.l.map(wort).join(' '),
                    zettel: { kurs: kurs.id, karten: karten.map(wort) }
                });
                baue();
                R.aufgabe(a, ANSAGE);
            }
            function baue() {
                var n = kurs.b.length, s = '', c, i, t, h;
                function lage(c2, i2) { return ' style="--c:' + c2 + ';--i:' + i2 + '"'; }
                for (c = 0; c < n; c++) {
                    t = feld(kurs, c);
                    if (t.art === 'loch') { s += '<div class="pg-loch"' + lage(c, 0) + '></div><div class="pg-pfuetze"' + lage(c, 0) + '><i></i><i></i></div>'; continue; }
                    h = hoehe(c);
                    s += '<div class="pg-platte"' + lage(c, 0) + '></div>' + (c === kurs.s ? '<div class="pg-pad"' + lage(c, h) + '></div>' : '');
                    for (i = 0; i < h; i++) { s += '<div class="pg-block' + (i === h - 1 && t.art === 'boden' ? ' oben' : '') + '"' + lage(c, i) + '></div>'; }
                    if (t.art === 'rampe') {
                        s += '<svg class="pg-rampe' + (t.r < 0 ? ' li' : '') + '"' + lage(c, h) + ' viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">' +
                            '<polygon points="0,0 100,100 0,100"/><line x1="10" y1="16" x2="92" y2="98"/></svg>';
                    }
                }
                s += '<div class="pg-krakel"' + lage(kurs.z, hoehe(kurs.z)) + '>' + KRAKEL + '</div>' +
                    '<div class="pg-kiste"' + lage(kurs.z, hoehe(kurs.z)) + '><span>🔩</span></div>' +
                    '<div class="pg-rob"><div class="pg-dir"><i class="pg-strahl"></i><div class="pg-fig">' +
                    LB.robot.svg(LB.stand.robot, { klasse: 'rb-idle' }) + '</div></div></div>';
                welt.innerHTML = s;
                rob = LB.q('.pg-rob', welt); dir = LB.q('.pg-dir', welt); fig = LB.q('.pg-fig', welt);
                kiste = LB.q('.pg-kiste', welt); krakel = LB.q('.pg-krakel', welt);
                slots.innerHTML = kurs.l.map(function (x, j) { return '<button class="pg-slot" data-i="' + j + '"></button>'; }).join('');
                tray.innerHTML = karten.map(function (id) {
                    return '<button class="pg-karte" data-k="' + id + '"><span class="lesetext">' + LB.esc(wort(id)) + '</span>' + (kennt(id) ? '' : bildVon(id)) + '</button>';
                }).join('');
                wurzel.style.setProperty('--nk', karten.length);
                wurzel.style.setProperty('--nkh', karten.length > 4 ? 3 : karten.length);
                wurzel.style.setProperty('--ns', kurs.l.length);
                malProg();
                mass();
            }
            /* Masse aus dem Platz berechnen (auch nach dem Drehen des Tablets) */
            function mass() {
                if (!kurs || !rob) { return; }
                var W = bahn.clientWidth, H = bahn.clientHeight, n = kurs.b.length, maxH = 0, c, lang = 1, innen, lf, gr;
                for (c = 0; c < n; c++) { maxH = Math.max(maxH, hoehe(c)); }
                M.zw = Math.floor(Math.min(170, (W - 16) / n));
                M.base = Math.round(LB.klemm(H * 0.11, 24, 54));
                M.rh = Math.round(Math.min(H * 0.44, M.zw * 1.3, 200));
                M.rw = Math.round(M.rh * 400 / 530);
                M.lv = Math.round(LB.klemm((H - M.base - M.rh * 1.32) / Math.max(2, maxH), 18, M.zw * 0.46));
                bahn.style.setProperty('--zw', M.zw + 'px'); bahn.style.setProperty('--lv', M.lv + 'px');
                bahn.style.setProperty('--base', M.base + 'px'); bahn.style.setProperty('--rh', M.rh + 'px'); bahn.style.setProperty('--rw', M.rw + 'px');
                welt.style.width = (n * M.zw) + 'px';
                /* Schrift: so gross wie moeglich, aber das laengste Wort muss auf die Karte passen (nie unter 32 px) */
                karten.forEach(function (id) { lang = Math.max(lang, wort(id).length); });
                innen = Math.min(tray.firstChild ? tray.firstChild.clientWidth : 180, slots.firstChild ? slots.firstChild.clientWidth : 180) - 18;
                lf = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--lesefaktor')) || 1;
                gr = Math.floor(innen / (lang * 0.63));
                wurzel.style.setProperty('--pgs', Math.max(32, Math.min(Math.round(44 * lf), gr)) + 'px');
                if (!laeuft) { stell(); }
            }
            /* Roboter an eine Stelle setzen: x = Feld (auch halbe), lvl = Hoehe in Stufen, hub = Pixel darueber */
            function ort(x, lvl, hub, ms, kurve) {
                rob.style.transition = ms ? 'transform ' + ms + 'ms ' + (kurve || 'ease-in-out') : 'none';
                rob.style.transform = 'translate(' + Math.round(x * M.zw + (M.zw - M.rw) / 2) + 'px,' + (-Math.round(M.base + lvl * M.lv + (hub || 0))) + 'px)';
            }
            function figur(t, ms) { fig.style.transition = ms ? 'transform ' + ms + 'ms ease-in-out' : 'none'; fig.style.transform = t || ''; }
            function schau(f, sofort) { blick = f; dir.style.transition = sofort ? 'none' : ''; dir.style.transform = 'scaleX(' + f + ')'; }
            function stell() { ort(kurs.s, hoehe(kurs.s), 0, 0); schau(kurs.f || 1, true); figur('', 0); }
            function funken(z, n) { LB.fx.funkenAn(rob, z, n); }

            /* ----- Programm-Leiste ----- */
            function malProg() {
                LB.qa('.pg-slot', slots).forEach(function (el, i) {
                    var id = prog[i];
                    el.classList.toggle('voll', !!id);
                    el.innerHTML = id ? '<span class="lesetext">' + LB.esc(wort(id)) + '</span>' + bildVon(id) : '<span class="pg-nr">' + (i + 1) + '</span>';
                });
                startKnopf.classList.toggle('bereit', prog.every(function (x) { return !!x; }));
                malHilfe();
            }
            function entmarke() { LB.qa('.pg-slot', slots).forEach(function (el) { el.classList.remove('dran', 'hakt'); }); }
            function lege(id) {
                var i = prog.indexOf(null);
                if (i < 0) { LB.ton.spiel('ziel'); LB.fx.ruettel(slots); return; }
                prog[i] = id; entmarke(); malProg();
                LB.ton.spiel('einrasten');
                sagen(id);
                var el = slots.children[i]; el.classList.remove('neu'); void el.offsetWidth; el.classList.add('neu');
            }
            /* Piko liest die Karte vor und sagt dazu, was der Roboter dann tut – solange das Wort noch nicht sitzt */
            function sagen(id) { LB.ton.sprich(LB.lernen.gross(wort(id)) + '!' + (kennt(id) ? '' : ' ' + VON[id].s)); }
            function nimm(i) {
                if (!prog[i]) { return; }
                prog[i] = null; entmarke(); malProg(); LB.ton.spiel('klick');
            }

            /* ----- Hilfe: die noetigen Karten leuchten der Reihe nach, legen muss das Kind selbst ----- */
            function zeigeHilfe() {
                hilfeAn = true;
                if (laeuft) { return; }                    /* kommt nach dem Lauf */
                malHilfe();
                LB.fx.sag('Schau mal, was leuchtet!', { dauer: 2200 });
            }
            function malHilfe() {
                var i, k;
                LB.qa('.tipp', wurzel).forEach(function (el) { el.classList.remove('tipp'); });
                if (!hilfeAn || laeuft || !kurs) { return; }
                for (i = 0; i < kurs.l.length && prog[i] === kurs.l[i]; i++) { /* erste Stelle, die noch nicht passt */ }
                if (i >= kurs.l.length) { startKnopf.classList.add('tipp'); return; }
                if (prog[i]) { slots.children[i].classList.add('tipp'); return; }          /* diese Karte muss erst wieder weg */
                k = LB.q('.pg-karte[data-k="' + kurs.l[i] + '"]', tray);
                if (k) { k.classList.add('tipp'); }
            }

            /* ----- Start: Programm ausrechnen, dann zeigen ----- */
            function starte() {
                var leer = prog.indexOf(null), erg;
                if (laeuft) { return; }
                if (leer >= 0) {
                    LB.ton.spiel('ziel'); LB.fx.ruettel(slots.children[leer]);
                    LB.fx.sag('Da ist noch ein Platz frei.', { dauer: 2000 });
                    return;
                }
                laeuft = true; entmarke(); malHilfe();
                wurzel.classList.add('laeuft');
                erg = simuliere(kurs, prog);
                R.versuch(a, { text: prog.map(wort).join(' '), ok: erg.ziel });
                LB.ton.spiel('akku');
                R.spaeter(function () { spiele(erg, 0); }, 350);
            }
            function spiele(erg, i) {
                var e = erg.schritte[i], ms;
                entmarke();
                if (!e) { return fertig(erg, -1); }
                slots.children[i].classList.add('dran');
                ms = zeige(e);
                R.spaeter(function () {
                    if (e.art === 'panne' || e.art === 'halt') { return fertig(erg, i); }
                    if (e.x === kurs.z) { return fertig(erg, i); }
                    spiele(erg, i + 1);
                }, ms + 200);
            }
            /* Einen Schritt zeigen; liefert die Dauer in Millisekunden */
            function zeige(e) {
                var hv = hoehe(e.von), hx = hoehe(e.x), n;
                if (e.f !== blick) { schau(e.f); }
                if (e.art === 'panne') {
                    if (e.wie === 'wand' || e.wie === 'rand') {
                        ort(e.von + e.r * 0.3, hv, e.bef === 'huepf' ? M.rh * 0.2 : 0, 150, 'ease-in');
                        R.spaeter(function () {
                            LB.ton.spiel('bumm'); funken(['💥', '⭐', '💥'], 9); LB.fx.ruettel(bahn);
                            ort(e.von, hv, 0, 240, 'ease-out'); figur('rotate(-14deg)', 200);
                        }, 150);
                        return 520;
                    }
                    if (e.wie === 'loch') {
                        ort(e.bei, hv, e.bef === 'huepf' ? M.rh * 0.3 : 0, 260);
                        R.spaeter(function () { ort(e.bei, -0.9 * M.base / M.lv, 0, 230, 'ease-in'); }, 260);
                        R.spaeter(function () { LB.ton.spiel('puff'); funken(['💦', '💧', '💦'], 12); }, 470);
                        return 640;
                    }
                    if (e.wie === 'kante') {
                        ort(e.bei, hv, 0, 240);
                        R.spaeter(function () { ort(e.bei, hoehe(e.bei), 0, 220, 'ease-in'); figur('rotate(96deg)', 240); }, 240);
                        R.spaeter(function () { LB.ton.spiel('bumm'); funken(['💫', '⭐'], 9); }, 460);
                        return 640;
                    }
                    if (e.wie === 'rutsch') {
                        ort(e.bei, hoehe(e.bei) + 0.4, 0, 280); figur('rotate(200deg)', 420);
                        R.spaeter(function () { LB.ton.spiel('panne'); funken(['💫', '💨'], 9); }, 300);
                        return 640;
                    }
                    figur('rotate(-90deg)', 260);                                             /* um */
                    R.spaeter(function () { LB.ton.spiel('bumm'); funken(['💥', '💫'], 9); }, 240);
                    return 600;
                }
                if (e.art === 'halt') { LB.ton.spiel('puff'); funken(['💤'], 5); figur('rotate(-6deg) scaleY(.94)', 300); return 650; }
                if (e.art === 'nix') {
                    if (e.bef === 'los') { LB.ton.spiel('puff'); funken(['💨'], 6); LB.fx.ruettel(fig); return 520; }
                    if (e.bef === 'hoch') {
                        LB.ton.spiel('ziel'); ort(e.von, hv, M.rh * 0.3, 190, 'ease-out');
                        R.spaeter(function () { ort(e.von, hv, 0, 200, 'ease-in'); }, 190);
                        return 460;
                    }
                    if (e.bef === 'runter') {
                        LB.ton.spiel('ziel'); figur('scaleY(.68)', 170);
                        R.spaeter(function () { figur('', 190); }, 190);
                        return 460;
                    }
                    if (e.bef === 'roll' || e.bef === 'dreh') {
                        LB.ton.spiel('stern'); figur(e.bef === 'roll' ? 'rotate(360deg)' : 'rotateY(360deg)', 480);
                        R.spaeter(function () { figur('', 0); funken(e.bef === 'roll' ? ['💫'] : ['✨'], 6); }, 500);
                        return 620;
                    }
                    LB.ton.spiel('troete'); funken(['🎺', '🎵', '🎶'], 7); figur('scale(1.12)', 150);   /* tut */
                    R.spaeter(function () { figur('', 180); }, 200);
                    return 650;
                }
                switch (e.wie) {
                case 'geh':
                    LB.ton.spiel('ziel'); ort(e.x, hx, 0, 380);
                    return 420;
                case 'los':
                    n = Math.abs(e.x - e.von);
                    LB.ton.spiel('turbo'); funken(['💨'], 4); ort(e.x, hx, 0, 140 * n + 180, 'cubic-bezier(.5,0,.2,1)');
                    return 140 * n + 220;
                case 'hoch':
                    LB.ton.spiel('greifer'); ort(e.von, hx + 0.12, 0, 220, 'ease-out');
                    R.spaeter(function () { ort(e.x, hx, 0, 230); }, 220);
                    return 490;
                case 'runter':
                    LB.ton.spiel('greifer'); ort(e.x, hv, 0, 230);
                    R.spaeter(function () { ort(e.x, hx, 0, 200, 'ease-in'); }, 230);
                    return 470;
                case 'huepf':
                    LB.ton.spiel('schraube'); ort((e.von + e.x) / 2, hv, M.rh * 0.4, 230, 'ease-out');
                    R.spaeter(function () { ort(e.x, hx, 0, 230, 'ease-in'); }, 230);
                    R.spaeter(function () { LB.ton.spiel('ziel'); }, 460);
                    return 500;
                case 'roll':
                    LB.ton.spiel('turbo'); figur('rotate(360deg)', 520); ort((e.von + e.x) / 2, (hv + hx) / 2, 0, 260, 'ease-in');
                    R.spaeter(function () { ort(e.x, hx, 0, 260, 'ease-out'); }, 260);
                    R.spaeter(function () { figur('', 0); }, 540);
                    return 580;
                default:                                                                      /* rum */
                    LB.ton.spiel('einrasten');
                    return 400;
                }
            }
            /* Lauf zu Ende: an der Kiste – oder ein Missgeschick, dann zurueck zum Start und das Programm bleibt liegen */
            function fertig(erg, i) {
                var text, hilfe, svg = LB.q('svg', fig);
                if (erg.ziel) {
                    entmarke();
                    kiste.classList.add('hoch'); krakel.classList.add('weg');
                    if (svg) { svg.setAttribute('class', 'rb rb-jubel'); }
                    figur('', 0);
                    LB.ton.spiel('stern');
                    if (!a.hilfe) { einzeln(prog.filter(Boolean)).forEach(function (id) { meins().wort[id] = (meins().wort[id] || 0) + 1; }); }
                    R.geschafft(a, kiste, { zeichen: ['🔩', '✨', '⭐', '🔩'] });
                    return;
                }
                text = LB.wahl(PANNE[erg.ende === 'panne' ? erg.wie : erg.ende] || PANNE.offen);
                if (erg.ende === 'offen') { funken(['❓'], 5); }
                if (i >= 0 && slots.children[i]) { slots.children[i].classList.remove('dran'); slots.children[i].classList.add('hakt'); }
                krakel.classList.add('lacht');
                hilfe = R.fehl(a, null, text);
                R.spaeter(function () {                                                       /* zurueck zum Start */
                    krakel.classList.remove('lacht');
                    figur('', 200); schau(kurs.f || 1);
                    ort(kurs.s, hoehe(kurs.s), 0, 420);
                }, 2100);
                R.spaeter(function () {
                    laeuft = false; wurzel.classList.remove('laeuft');
                    if (hilfe || hilfeAn) { zeigeHilfe(); }
                }, 2600);
            }

            R.feld.addEventListener('click', function (e) {
                var k = e.target.closest('button'); if (!k || R.tot() || !kurs) { return; }
                if (k.classList.contains('pg-start')) { return starte(); }
                if (laeuft) { return; }
                if (k.classList.contains('pg-karte')) { return lege(k.dataset.k); }
                if (k.classList.contains('pg-slot')) { return nimm(parseInt(k.dataset.i, 10)); }
            });
            window.addEventListener('resize', mass);
            jetzt = function () { return { kurs: kurs, karten: karten.slice(), prog: prog.slice(), laeuft: laeuft, hilfe: hilfeAn, a: a, nr: R.nr, n: R.n, tot: R.tot() }; };
            R.start();
            return function () { window.removeEventListener('resize', mass); jetzt = null; R.aufraeumen(); };
        }
    });

    /* Fuer die Test-Seite (tests/t-programm.js) und fuer neugierige Blicke in der Konsole */
    LB.programm = { bildVon: bildVon,
        BEFEHLE: BEFEHLE, KURSE: KURSE, wort: wort, feld: feld, schritt: schritt, simuliere: simuliere, loesungen: loesungen, zaehle: zaehle,
        verteile: verteile, spielbare: spielbare, stufeVon: stufeVon, jetzt: function () { return jetzt ? jetzt() : null; }
    };
})();
