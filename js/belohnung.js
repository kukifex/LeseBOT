/* Belohnung: Besitz an Teilen, Wunsch-Bauplan, Energiezellen, Akku, Kapseln, freigeschaltete Spiele.
   Regel: Zellen gibt es nur fuer geloeste Lesemomente. Ein Akku = eine Runde Spass-Spiel. */
(function () {
    'use strict';
    var LB = window.LB;
    var START_STILE = ['hightech', 'ninja', 'dino'];

    /* Spiele. braucht = Teil, dessen BESITZ das Spiel freischaltet (Tragen ist nicht noetig). */
    /* Teile mit Faehigkeit (schalten ein Spass-Spiel frei) kommen in dieser Reihenfolge als erster Vorschlag */
    var VORRANG = ['ruecken-flieger-s', 'haende-ninja-a', 'fuesse-hightech-a', 'haende-baustelle-s', 'beine-hightech-a', 'haende-gigant-s', 'ruecken-hightech-a'];

    function R() { return LB.robot; }
    function hat(id) { return LB.stand.besitz.indexOf(id) >= 0; }
    function fehlend() { return Object.keys(R().alle).filter(function (id) { return !hat(id); }); }

    /* Erster Start: Starterteile, Roboter, erster Bauplan */
    function start() {
        var S = LB.stand, neu = false;
        if (!S.besitz.length) {
            Object.keys(R().alle).forEach(function (id) {
                var t = R().alle[id];
                if (t.se === 'S' && START_STILE.indexOf(t.st) >= 0) { S.besitz.push(id); }
            });
            neu = true;
        }
        if (!S.robot) { S.robot = R().standard(); neu = true; }
        /* Nach einer neuen Fassung: nichts behalten, was es im Katalog nicht mehr gibt */
        S.besitz = S.besitz.filter(function (id) { return !!R().teil(id); });
        if (S.bauplan && !R().teil(S.bauplan.id)) { S.bauplan = null; }
        S.zeigen = (S.zeigen || []).filter(function (id) { return !!R().teil(id); });
        /* Falls ein gespeichertes Teil nicht mehr existiert: auf das Standardteil zurueck */
        var std = R().standard();
        R().REIHE.forEach(function (p) {
            var v = S.robot.teile[p];
            if (Array.isArray(v)) { v.forEach(function (id, i) { if (!R().teil(id)) { v[i] = std.teile[p][i]; } }); }
            else if (!R().teil(v)) { S.robot.teile[p] = std.teile[p]; }
        });
        if (!S.bauplan && !S.angebot) {
            var erst = VORRANG.filter(function (id) { return R().teil(id) && !hat(id); })[0];
            if (erst && S.teileGebaut === 0) { S.bauplan = { id: erst, fort: 0, bedarf: 3 }; }
            else { angebot(); }
        }
        if (S.zellen == null) { S.zellen = 0; }
        if (neu) { LB.speicher.sichern(); }
    }

    function gewichtet(liste, rnd) {
        var topf = [];
        liste.forEach(function (id) {
            var se = R().alle[id].se, n = se === 'S' ? 6 : (se === 'A' ? 3 : 1), i;
            for (i = 0; i < n; i++) { topf.push(id); }
        });
        return topf.length ? LB.wahl(topf, rnd) : null;
    }

    /* Drei Vorschlaege aus verschiedenen Plaetzen; bleibt gespeichert, bis gewaehlt wurde */
    function angebot() {
        var S = LB.stand, frei = fehlend(), aus = [], plaetze = {}, id, n = 0;
        if (S.angebot && S.angebot.length && S.angebot.every(function (x) { return R().teil(x) && !hat(x); })) { return S.angebot; }
        VORRANG.forEach(function (v) { if (!aus.length && frei.indexOf(v) >= 0) { aus.push(v); plaetze[R().alle[v].platz] = 1; } });
        while (aus.length < 3 && n < 300) {
            n++;
            id = gewichtet(frei);
            if (!id) { break; }
            if (aus.indexOf(id) >= 0) { continue; }
            if (plaetze[R().alle[id].platz] && n < 200) { continue; }   /* moeglichst drei verschiedene Plaetze */
            aus.push(id); plaetze[R().alle[id].platz] = 1;
        }
        S.angebot = aus;
        return aus;
    }

    function waehle(id) {
        var S = LB.stand;
        if (!R().teil(id) || hat(id)) { return null; }
        S.bauplan = { id: id, fort: 0, bedarf: S.teileGebaut === 0 ? 3 : 5 };
        S.angebot = null;
        LB.speicher.ereignis('bauplan', { teil: id, platz: R().alle[id].platz, stil: R().alle[id].st });
        /* angesparte Zellen einsetzen */
        var fertig = null;
        while (S.zellen > 0 && S.bauplan) { S.zellen -= 1; fertig = zelleEinsetzen() || fertig; }
        LB.speicher.sichern();
        return fertig;
    }

    function zelleEinsetzen() {
        var S = LB.stand, b = S.bauplan, id;
        if (!b) { return null; }
        b.fort += 1;
        if (b.fort < b.bedarf) { return null; }
        id = b.id;
        if (!hat(id)) { S.besitz.push(id); }
        S.teileGebaut += 1; S.bauplan = null; S.neu = (S.neu || []).concat([id]); S.zeigen = (S.zeigen || []).concat([id]);
        LB.speicher.ereignis('teil', { teil: id, woher: 'bauplan', besitz: S.besitz.length });
        return id;
    }

    /* Ein geloester Lesemoment = eine Zelle. Rueckgabe: id des fertig gewordenen Teils oder null. */
    function schritt() {
        var S = LB.stand, fertig;
        if (S.bauplan) { fertig = zelleEinsetzen(); }
        else { S.zellen = (S.zellen || 0) + 1; fertig = null; }
        LB.speicher.sichern();
        return fertig;
    }

    function leseRundeFertig() {
        var S = LB.stand, E = S.einstellungen;
        S.zaehler.leseRunden += 1;
        S.akku = Math.min(E.akkuMax, S.akku + E.akkuJeRunde);
        LB.speicher.sichern();
    }
    function akkuNehmen() {
        var S = LB.stand;
        if (S.akku < 1) { return false; }
        S.akku -= 1; S.zaehler.spassRunden += 1; LB.speicher.sichern();
        return true;
    }

    /* Kapsel aus einem Spass-Spiel: ein zufaelliges Teil, das noch fehlt */
    function kapsel(woher) {
        var S = LB.stand, frei = fehlend().filter(function (id) { return !S.bauplan || S.bauplan.id !== id; }), id = gewichtet(frei);
        if (!id) { return null; }
        S.besitz.push(id); S.neu = (S.neu || []).concat([id]); S.zeigen = (S.zeigen || []).concat([id]);
        if (S.angebot && S.angebot.indexOf(id) >= 0) { S.angebot = null; }
        LB.speicher.ereignis('teil', { teil: id, woher: woher || 'kapsel', besitz: S.besitz.length });
        LB.speicher.sichern();
        return id;
    }

    function spiele() {
        return LB.spiele.alle().map(function (s) {
            return { id: s.id, art: s.art, n: s.n, bild: s.bild, braucht: s.braucht || null, frei: LB.spiele.offen(s) };
        });
    }
    function schaltetFrei(teilId) {
        return LB.spiele.alle().filter(function (s) { return s.braucht === teilId; })[0] || null;
    }

    LB.belohnung = {
        START_STILE: START_STILE, VORRANG: VORRANG,
        start: start, hat: hat, fehlend: fehlend, angebot: angebot, waehle: waehle, schritt: schritt,
        leseRundeFertig: leseRundeFertig, akkuNehmen: akkuNehmen, kapsel: kapsel, spiele: spiele, schaltetFrei: schaltetFrei
    };
})();
