/* Erfundene Spieldaten fuer ein Bild der Auswertung: dev.html?demo=1&mit=tests/demo-daten.js&schirm=eltern&id=auswertung
   Etwa zehn Monate, drei bis fuenf Spieltage je Woche. Mit fester Zufallszahl, also immer dasselbe Bild. */
(function () {
    'use strict';
    var LB = window.LB, rnd = LB.zufall(42), ev = [], jetzt = Date.now(), TAG = 86400000, d, s, i, t, sid;
    var W = LB.inhalt.WOERTER, schwer = { 'sch': 1, 'ei': 1, 'b': 1, 'd': 1, 'ie': 1 };
    function e(typ, t, sid, daten) { daten.t = t; daten.typ = typ; daten.sid = sid; ev.push(daten); }
    for (d = 300; d >= 0; d--) {
        if (rnd() > (d < 60 ? 0.7 : 0.5)) { continue; }
        t = jetzt - d * TAG - (rnd() * 3 + 5) * 3600000; sid = 's' + d;
        e('sitzung', t, sid, {});
        for (s = 0; s < 1 + Math.floor(rnd() * 3); s++) {
            var spiel = LB.wahl(['kran', 'kran', 'schmiede', 'labyrinth', 'programm'], rnd), stufe = d > 200 ? 'silbe' : 'wort', selbst = 0;
            for (i = 0; i < 5; i++) {
                var w = LB.wahl(W, rnd), hart = w.g.some(function (g) { return schwer[g]; }), ok = rnd() < (hart ? 0.45 : 0.86) + (300 - d) / 3000;
                var ziel = stufe === 'silbe' ? w.silben[0].toLowerCase() : w.text, andere = LB.wahl(W, rnd);
                if (!ok) { e('versuch', t, sid, { spiel: spiel, stufe: stufe, ziel: ziel, wahl: stufe === 'silbe' ? andere.silben[0].toLowerCase() : andere.text, ok: false, nr: 1, ms: rnd() < 0.3 ? 900 : 5000, pos: Math.floor(rnd() * 4), posOk: Math.floor(rnd() * 4) }); }
                e('versuch', t, sid, { spiel: spiel, stufe: stufe, ziel: ziel, wahl: ziel, ok: true, nr: ok ? 1 : 2, ms: 4000 + rnd() * 6000, pos: Math.floor(rnd() * 4), posOk: Math.floor(rnd() * 4) });
                e('lesemoment', t, sid, { spiel: spiel, stufe: stufe, art: stufe === 'silbe' ? 'silbe' : 'bild-wort', item: (stufe === 'silbe' ? 's-' : '') + (stufe === 'silbe' ? ziel : w.id), ziel: ziel, selbst: ok, versuche: ok ? 1 : 2, hilfe: !ok && rnd() < 0.3, ms: 4000 + rnd() * 7000, g: stufe === 'silbe' ? LB.inhalt.braucht(ziel) : w.g });
                if (ok) { selbst++; }
                if (rnd() < 0.08) { e('anleitung', t, sid, { spiel: spiel, auto: rnd() < 0.6 }); }
                if (rnd() < 0.04) { e('hilfe', t, sid, { spiel: spiel, stufe: stufe, grund: rnd() < 0.5 ? 'wartezeit' : 'fehlgriffe' }); }
                t += 9000;
            }
            e('runde', t, sid, { spiel: spiel, art: 'lesen', n: 5, selbst: selbst, ms: 120000 + rnd() * 90000, abbruch: rnd() < 0.08 });
            e('ansicht', t, sid, { name: spiel, art: 'lesen', ms: 130000 + rnd() * 90000 });
            if (rnd() < 0.8) {
                var f = LB.wahl(['jetpack', 'jetpack', 'regen', 'rennen', 'hockey'], rnd);
                e('spass', t + 60000, sid, { spiel: f, ms: 45000, punkte: Math.floor(8 + rnd() * 30), rempler: Math.floor(rnd() * 4), kapsel: rnd() < 0.5 });
                e('ansicht', t + 60000, sid, { name: f, art: 'spass', ms: 50000 + rnd() * 20000 });
            }
            if (rnd() < 0.5) { e('ansicht', t + 120000, sid, { name: 'werkstatt', art: 'bauen', ms: 40000 + rnd() * 120000 }); e('umbau', t + 121000, sid, { platz: LB.wahl(LB.robot.REIHE, rnd), stil: LB.wahl(Object.keys(LB.robot.STILE), rnd) }); }
            if (rnd() < 0.6) { e('teil', t + 100000, sid, { teil: 'x', woher: 'bauplan' }); }
            t += 400000;
        }
    }
    e('gebiet', jetzt - 150 * TAG, 's150', { gebiet: 'werkstatt', nr: 1 });
    e('stufe', jetzt - 200 * TAG, 's200', { spiel: 'kran', von: 'silbe', nach: 'wort' });
    LB.speicher.demo(ev);
})();
