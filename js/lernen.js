/* Lernen: waehlt Lesestoff passend zum Buchstabenstand, merkt sich je Eintrag den Verlauf, passt die Stufe an.
   Stufen: buchstabe -> silbe -> wort. Alles, was hier herausgeht, ist mit den freigegebenen Zeichen lesbar. */
(function () {
    'use strict';
    var LB = window.LB;
    var STUFEN = ['buchstabe', 'silbe', 'wort'];
    var STUFENNAME = { buchstabe: 'Buchstaben', silbe: 'Silben', wort: 'Wörter', satz: 'Sätze', text: 'Texte', schreiben: 'Schreiben' };

    function bekannt() { return (LB.stand && LB.stand.grapheme.bekannt) || []; }

    function vorrat(stufe) {
        var b = bekannt();
        if (stufe === 'buchstabe') { return LB.inhalt.buchstaben(b); }
        if (stufe === 'silbe') { return LB.inhalt.silben(b); }
        return LB.inhalt.woerter(b);
    }
    function moeglich() {
        var aus = [];
        if (vorrat('buchstabe').length >= 3) { aus.push('buchstabe'); }
        if (vorrat('silbe').length >= 4) { aus.push('silbe'); }
        if (vorrat('wort').length >= 5) { aus.push('wort'); }
        return aus;
    }
    function stufe(spiel) {
        var m = moeglich(), fest = LB.stand.einstellungen.lesestufe, s;
        if (!m.length) { return null; }
        if (fest !== 'auto' && m.indexOf(fest) >= 0) { return fest; }
        s = LB.stand.lernen.stufe[spiel];
        if (!s || m.indexOf(s) < 0) { s = m[m.length - 1]; LB.stand.lernen.stufe[spiel] = s; }
        return s;
    }

    /* Wie oft soll ein Eintrag drankommen? Neues und zuletzt Verfehltes oefter, Sicheres seltener;
       Eintraege mit einem Fokus-Zeichen (Elternbereich) dreimal so oft. x = { id, g: [Zeichen] } */
    function gewicht(x) {
        var it = LB.stand.lernen.items[x.id], w, fokus = LB.stand.grapheme.fokus || [];
        if (!it || !it.n) { w = 3; } else if (it.s === 0) { w = 5; } else if (it.s < 3) { w = 3; } else { w = 1; }
        if (fokus.length && (x.g || []).some(function (g) { return fokus.indexOf(g) >= 0; })) { w *= 3; }
        return w;
    }
    /* Einen Eintrag aus einer Liste ziehen (auch fuer eigene Listen der Spiele). gesperrt = { id: 1 } der Runde */
    function zieh(liste, gesperrt, rnd) {
        gesperrt = gesperrt || {};
        var frei = liste.filter(function (x) { return !gesperrt[x.id]; });
        if (!frei.length) { frei = liste; }
        var summe = 0, i, r;
        frei.forEach(function (x) { summe += gewicht(x); });
        r = (rnd || LB.rnd)() * summe;
        for (i = 0; i < frei.length; i++) { r -= gewicht(frei[i]); if (r <= 0) { return frei[i]; } }
        return frei[frei.length - 1];
    }
    /* Eigene Leseaufgabe eines Spiels: o = { spiel, stufe, art, item: feste ID, zielText: was gelesen werden muss,
       optionen: [{ text, ok }] (fuer versuch(a, index)), zettel?: beliebig }. Laeuft danach wie jede Aufgabe ueber versuch / geschafft. */
    function eigene(o) {
        return {
            uid: LB.id(), spiel: o.spiel, stufe: o.stufe || 'satz', art: o.art || o.spiel, item: o.item, zielText: o.zielText,
            g: o.g || LB.inhalt.braucht(o.zielText), zettel: o.zettel || {}, optionen: o.optionen || [{ text: o.zielText, ok: true }],
            versuche: 0, hilfe: false, start: LB.jetzt()
        };
    }
    function lesbar(text) { return LB.inhalt.lesbar(text, bekannt()); }
    function gross(t) { return t.charAt(0).toUpperCase() + t.slice(1); }

    /* Eine Leseaufgabe bauen. benutzt = { id: 1 } der Eintraege dieser Runde. Rueckgabe null, wenn nichts lesbar ist. */
    function aufgabe(spiel, benutzt, rnd) {
        rnd = rnd || LB.rnd; benutzt = benutzt || {};
        var st = stufe(spiel), liste, ziel, opt = [], art, andere, n = 4;
        if (!st) { return null; }
        liste = vorrat(st);
        ziel = zieh(liste, benutzt, rnd);
        if (st === 'buchstabe') {
            art = rnd() < 0.5 ? 'gross-klein' : 'klein-gross';
            andere = LB.misch(liste.filter(function (x) { return x.id !== ziel.id; }), rnd).slice(0, n - 1);
            opt = [ziel].concat(andere).map(function (x) {
                return { text: art === 'gross-klein' ? x.text : x.text.toUpperCase(), ok: x.id === ziel.id };
            });
            return fertigBauen(spiel, st, art, ziel, { text: art === 'gross-klein' ? ziel.text.toUpperCase() : ziel.text, sprich: null }, opt, rnd);
        }
        if (st === 'silbe') {
            art = 'silbe';
            var k = ziel.g[0], v = ziel.g[1];
            var nah = liste.filter(function (x) { return x.id !== ziel.id && (x.g[0] === k || x.g[1] === v); });
            var fern = liste.filter(function (x) { return x.id !== ziel.id && x.g[0] !== k && x.g[1] !== v; });
            andere = LB.misch(nah, rnd).slice(0, 2).concat(LB.misch(fern, rnd)).slice(0, n - 1);
            opt = [{ text: ziel.text, ok: true }].concat(andere.map(function (x) { return { text: x.text, ok: false }; }));
            if (k.length === 1 && v.length === 1 && rnd() < 0.5 && opt.length > 2) { opt[opt.length - 1] = { text: v + k, ok: false }; }
            return fertigBauen(spiel, st, art, ziel, { text: ziel.text.toUpperCase(), sprich: ziel.text }, opt, rnd);
        }
        /* Woerter: Bild auf dem Zettel und Woerter auf den Kisten – oder umgekehrt */
        art = rnd() < 0.6 ? 'bild-wort' : 'wort-bild';
        var kand = liste.filter(function (x) {
            return x.id !== ziel.id && !LB.inhalt.verwechselbar(ziel.text, x.text);
        });
        var gleich = kand.filter(function (x) { return x.text.charAt(0) === ziel.text.charAt(0); });
        var rest = kand.filter(function (x) { return x.text.charAt(0) !== ziel.text.charAt(0); });
        rest.sort(function (a, b) { return Math.abs(a.text.length - ziel.text.length) - Math.abs(b.text.length - ziel.text.length); });
        var topf = LB.misch(gleich, rnd).slice(0, 2).concat(LB.misch(rest.slice(0, 8), rnd));
        andere = [];
        topf.forEach(function (x) {
            if (andere.length >= n - 1) { return; }
            if (andere.some(function (y) { return LB.inhalt.verwechselbar(x.text, y.text); })) { return; }
            andere.push(x);
        });
        opt = [ziel].concat(andere).map(function (x) {
            return art === 'bild-wort' ? { text: x.text, ok: x.id === ziel.id } : { bild: x.bild, text: x.text, ok: x.id === ziel.id };
        });
        return fertigBauen(spiel, st, art, ziel,
            art === 'bild-wort' ? { bild: ziel.bild, sprich: null } : { text: ziel.text, sprich: null }, opt, rnd);
    }
    function fertigBauen(spiel, st, art, ziel, zettel, opt, rnd) {
        return {
            uid: LB.id(), spiel: spiel, stufe: st, art: art, item: ziel.id, zielText: ziel.text, g: ziel.g.slice(),
            zettel: zettel, optionen: LB.misch(opt, rnd), versuche: 0, hilfe: false, start: LB.jetzt()
        };
    }

    /* Jeder einzelne Griff (auch der falsche) – fuer die Auswertung */
    function versuch(a, index) {
        /* index = Nummer der gewaehlten Option ODER { text, ok } bei freier Eingabe (getippte Woerter) */
        var o = (index && typeof index === 'object') ? index : (a.optionen[index] || { text: String(index), ok: false }), okIdx = -1;
        if (index && typeof index === 'object') { index = -1; }
        a.optionen.forEach(function (x, i) { if (x.ok) { okIdx = i; } });
        a.versuche += 1;
        LB.speicher.ereignis('versuch', {
            spiel: a.spiel, stufe: a.stufe, art: a.art, item: a.item, ziel: a.zielText, wahl: o.text, ok: !!o.ok,
            nr: a.versuche, hilfe: a.hilfe, ms: LB.jetzt() - a.start, pos: index, posOk: okIdx, anz: a.optionen.length, g: a.g
        });
        return !!o.ok;
    }
    /* Lesemoment abgeschlossen (am Ende immer geloest, notfalls mit Hilfe) */
    function geschafft(a) {
        var L = LB.stand.lernen, it = L.items[a.item] || (L.items[a.item] = { n: 0, ok: 0, s: 0, z: 0 });
        var selbst = a.versuche === 1 && !a.hilfe, key = a.spiel + ':' + a.stufe;
        it.n += 1; it.z = LB.jetzt();
        if (selbst) { it.ok += 1; it.s += 1; } else { it.s = 0; }
        (L.verlauf[key] = L.verlauf[key] || []).push(selbst ? 1 : 0);
        if (L.verlauf[key].length > 12) { L.verlauf[key].shift(); }
        LB.stand.zaehler.lesemomente += 1;
        LB.speicher.ereignis('lesemoment', {
            spiel: a.spiel, stufe: a.stufe, art: a.art, item: a.item, ziel: a.zielText, selbst: selbst,
            versuche: a.versuche, hilfe: a.hilfe, ms: LB.jetzt() - a.start, g: a.g
        });
        LB.melde('lesemoment', { aufgabe: a, selbst: selbst });
        return selbst;
    }
    /* Nach einer Runde: Stufe hoch oder runter (nur bei Einstellung "auto") */
    function rundeEnde(spiel) {
        var L = LB.stand.lernen, st, m = moeglich(), v, i, neu = null, letzte;
        if (!L.stufe[spiel]) { return null; }          /* Spiel ohne eigene Buchstaben-/Silben-/Wort-Stufe (Satzspiele) */
        st = stufe(spiel);
        if (!st || LB.stand.einstellungen.lesestufe !== 'auto') { return null; }
        v = L.verlauf[spiel + ':' + st] || []; i = m.indexOf(st);
        letzte = v.slice(-6);
        var summe = letzte.reduce(function (a, b) { return a + b; }, 0);
        if (v.length >= 5 && v.slice(-5).reduce(function (a, b) { return a + b; }, 0) >= 4 && i < m.length - 1) { neu = m[i + 1]; }
        else if (letzte.length >= 6 && summe <= 2 && i > 0) { neu = m[i - 1]; }
        if (neu) {
            L.stufe[spiel] = neu; L.verlauf[spiel + ':' + neu] = [];
            LB.speicher.ereignis('stufe', { spiel: spiel, von: st, nach: neu });
        }
        return neu;
    }

    LB.lernen = {
        STUFEN: STUFEN, STUFENNAME: STUFENNAME,
        moeglich: moeglich, stufe: stufe, vorrat: vorrat, aufgabe: aufgabe, eigene: eigene, zieh: zieh, lesbar: lesbar, bekannt: bekannt, versuch: versuch, geschafft: geschafft, rundeEnde: rundeEnde, gross: gross
    };
})();
