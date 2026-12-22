/* Tagesauftrag: jeden Kalendertag eine besondere Mission, im Hangar als leuchtende Marke. Geschafft → auf dem Abschluss-Bildschirm
   der naechsten Runde eine kleine Zugabe (eine Energiezelle) und der Orden "Tagesauftrag geschafft".
   Keine Serie, kein Zaehler ueber Tage, nichts geht verloren: wer einen Tag nicht spielt, bekommt am naechsten einfach einen neuen.
   Daten: LB.stand.tag = { tag, art, spiel, ziel, fort, merk, fertig, bonus, bild, text }. Ereignisse: tagesauftrag (neu / geschafft / zugabe).
   Im Demo-Betrieb (?demo=…, Bilder und Tests anderer Dateien) ruht er – die Zugabe wuerde deren Zaehlungen verschieben;
   &auftrag=1 oder LB.tagesauftrag.an(true) schaltet ihn dort ein. */
(function () {
    'use strict';
    var LB = window.LB;
    if (LB.tagesauftrag) { return; }    /* nie doppelt (dev.html?mit=… neben der Dateiliste): sonst gaebe es die Zugabe zweimal */
    var P = new URLSearchParams(location.search);
    var ein = !(location.protocol === 'file:' && P.get('demo') && !P.get('auftrag'));

    function hash(text) { var h = 7, i; for (i = 0; i < text.length; i++) { h = (h * 31 + text.charCodeAt(i)) >>> 0; } return h; }
    function X() { return LB.extras && LB.extras.stand ? LB.extras.stand() : null; }
    function huete(x) { return x.besitz.filter(function (id) { return /^hut-/.test(id); }); }

    /* Was heute moeglich ist: nur Auftraege, die mit den gerade angebotenen Lese-Spielen und dem Stand des Kindes zu schaffen sind */
    function kandidaten() {
        var S = LB.stand, spiele = LB.spiele.lesespiele(), aus = [], x = X(), frei, h;
        spiele.forEach(function (g) {
            aus.push({ art: 'spiel', spiel: g.id, ziel: 1, bild: g.bild, text: 'Tagesauftrag: Schaff heute einen Einsatz bei ' + g.n + '!' });
        });
        if (spiele.length) {
            aus.push({ art: 'runden', ziel: 2, bild: '🚀', text: 'Tagesauftrag: Schaff heute zwei Einsätze!' });
            aus.push({ art: 'selbst', ziel: 5, bild: '🎯', text: 'Tagesauftrag: Triff fünfmal gleich beim ersten Griff!' });
            if (S.bauplan && S.bauplan.bedarf - S.bauplan.fort <= 2 * S.einstellungen.runde) {
                aus.push({ art: 'teil', ziel: 1, bild: '🔧', text: 'Tagesauftrag: Bau heute dein neues Teil fertig!', merk: { n: S.teileGebaut } });
            }
            if (x && LB.extras.anzahl) {
                frei = LB.inhalt.woerter(LB.lernen.bekannt()).filter(function (w) { return !x.album[w.id]; }).length;
                if (frei >= 6) { aus.push({ art: 'album', ziel: 3, bild: '📒', text: 'Tagesauftrag: Finde drei neue Bilder für dein Album!', merk: { n: LB.extras.anzahl() } }); }
            }
        }
        if (x) {
            h = huete(x);
            if (h.length >= 2 || (h.length === 1 && !x.hut)) {
                aus.push({ art: 'hut', ziel: 1, bild: '🎩', text: x.hut ? 'Tagesauftrag: Setz deinem Roboter einen anderen Hut auf!' : 'Tagesauftrag: Setz deinem Roboter einen Hut auf!', merk: { hut: x.hut || '' } });
            }
        }
        return aus;
    }
    /* Auswahl nach dem Datum: erst die Sorte (nicht dieselbe wie beim letzten Mal, wenn es anderes gibt), dann – bei "spiel" – welches */
    function waehle(datum, nichtArt) {
        var alle = kandidaten(), rnd = LB.zufall(hash(datum)), arten = [], art, topf;
        alle.forEach(function (k) { if (arten.indexOf(k.art) < 0) { arten.push(k.art); } });
        if (!arten.length) { return null; }
        if (arten.length > 1 && nichtArt) { arten = arten.filter(function (a) { return a !== nichtArt; }); }
        art = arten[LB.ganz(arten.length, rnd)];
        topf = alle.filter(function (k) { return k.art === art; });
        return topf[LB.ganz(topf.length, rnd)] || null;
    }
    function setze(k, datum, offen) {
        var S = LB.stand;
        S.tag = { tag: datum, art: k.art, spiel: k.spiel || null, ziel: k.ziel, fort: 0, merk: k.merk || {}, fertig: 0, bonus: offen || 0, bild: k.bild, text: k.text };
        LB.speicher.ereignis('tagesauftrag', { was: 'neu', art: k.art, spiel: k.spiel || null, tag: datum });
        LB.speicher.sichern();
        return S.tag;
    }
    /* Der Auftrag von heute; legt ihn an, wenn der Tag neu ist. Eine noch nicht abgeholte Zugabe von frueher bleibt erhalten. */
    function heute() {
        var S = LB.stand, t = S.tag, d = LB.tag(), k;
        if (!ein || !S.grapheme.eingerichtet) { return null; }
        if (t && t.tag === d) {
            /* das genannte Spiel wird nicht mehr angeboten (Buchstaben geaendert): neuen Auftrag suchen */
            if (t.art === 'spiel' && !t.fertig && !LB.spiele.lesespiele().some(function (g) { return g.id === t.spiel; })) {
                k = waehle(d + '+', 'spiel');
                return k ? setze(k, d, t.bonus) : t;
            }
            return t;
        }
        k = waehle(d, t ? t.art : null);
        if (!k) { return null; }
        return setze(k, d, t ? t.bonus : 0);
    }
    function laufend() { var t = LB.stand && LB.stand.tag; return ein && t && t.tag === LB.tag() && !t.fertig ? t : null; }

    /* Fortschritt nachsehen; ist das Ziel erreicht: merken, dass eine Zugabe wartet */
    function schau() {
        var S = LB.stand, t = laufend(), x = X(), f;
        if (!t) { return; }
        f = t.fort;
        if (t.art === 'album' && x && LB.extras.anzahl) { f = LB.extras.anzahl() - (t.merk.n || 0); }
        if (t.art === 'hut' && x) { f = x.hut && x.hut !== t.merk.hut ? 1 : 0; }
        if (t.art === 'teil') { f = S.teileGebaut - (t.merk.n || 0); }
        t.fort = LB.klemm(Math.max(t.fort, f), 0, t.ziel);
        if (t.fort >= t.ziel) {
            t.fertig = LB.jetzt(); t.bonus = (t.bonus || 0) + 1;
            LB.speicher.ereignis('tagesauftrag', { was: 'geschafft', art: t.art, spiel: t.spiel, tag: t.tag });
            LB.speicher.sichern();
            malMarke();
        }
    }
    LB.an('lesemoment', function (d) {
        var t = laufend();
        if (t && t.art === 'selbst' && d && d.selbst) { t.fort += 1; }
        schau();
    });
    LB.an('runde', function (d) {
        var t = laufend();
        if (t && (t.art === 'runden' || (t.art === 'spiel' && d && d.spiel === t.spiel))) { t.fort += 1; }
        schau();
    });

    /* ---------- Hangar: die Marke ---------- */
    function markeHtml(t) {
        var p = '', i;
        if (t.ziel > 1) { for (i = 0; i < t.ziel; i++) { p += '<i class="' + (i < t.fort ? 'voll' : '') + '"></i>'; } }
        return '<span class="ta-stern">' + (t.fertig ? '✔' : '⭐') + '</span><span class="ta-bild">' + t.bild + '</span>' + (p ? '<span class="ta-punkte">' + p + '</span>' : '');
    }
    function malMarke() {
        var m = LB.q('.ta-marke'), t = LB.stand.tag;
        if (m && t) { m.innerHTML = markeHtml(t); m.classList.toggle('fertig', !!t.fertig); }
    }
    function sag() {
        var t = LB.stand.tag;
        if (!t) { return; }
        LB.fx.sag(t.fertig ? 'Tagesauftrag geschafft! Morgen kommt ein neuer.' : t.text, { dauer: 4600 });
    }
    LB.hangar.deko(function () {
        var t = heute();
        if (!t) { return ''; }
        schau();        /* z. B. der Hut aus der Werkstatt */
        return '<button class="ta-marke' + (t.fertig ? ' fertig' : '') + '" aria-label="Tagesauftrag">' + markeHtml(t) + '</button>';
    });
    /* Die Marke liegt in der Schmuck-Schicht des Hangars; ein Horcher fuer die ganze Seite genuegt (er reagiert nur auf die Marke) */
    document.addEventListener('click', function (e) {
        if (e.target && e.target.closest && e.target.closest('.ta-marke')) { sag(); }
    });
    /* Beim ersten Hangar-Besuch des Tages sagt Piko den Auftrag an (nicht, wenn der Roboter schlaeft oder schon jemand spricht) */
    LB.an('schirm', function (d) {
        var t;
        schau();
        if (!d || d.name !== 'hangar') { return; }
        t = laufend();
        if (!t || t.gesagt || (LB.heute && LB.heute.muede())) { return; }
        t.gesagt = 1;
        setTimeout(function () { if (LB.app.aktuell() === 'hangar' && !LB.q('.fx-blase') && laufend() === t) { sag(); } }, 1600);
    });

    /* ---------- Abschluss-Bildschirm: Zugabe ---------- */
    LB.app.abschlussKarte(function () {
        var t = LB.stand.tag, n, i, teil = null;
        if (!ein || !t || !(t.bonus > 0)) { return null; }
        n = t.bonus; t.bonus = 0;
        for (i = 0; i < n; i++) { teil = LB.belohnung.schritt() || teil; }       /* je eine Energiezelle; wird ein Teil fertig, zeigt es der Bildschirm gleich mit */
        LB.speicher.ereignis('tagesauftrag', { was: 'zugabe', art: t.art, zellen: n, teil: teil });
        LB.speicher.sichern();
        return { rang: 80, html: '<span class="eg-bild"><span class="ta-orden">⭐</span></span><span class="wort">Tagesauftrag geschafft</span><span class="ta-plus">+' + n + '<i></i></span>' };
    });

    LB.tagesauftrag = {
        heute: heute, schau: schau, kandidaten: kandidaten, waehle: waehle, sag: sag,
        /* an(true / false): ein- oder ausschalten (im Demo-Betrieb ist er aus);  setze(auftrag): fuer Tests einen bestimmten Auftrag vorgeben */
        an: function (b) { if (b !== undefined) { ein = !!b; } return ein; },
        setze: function (k) { return setze(k, LB.tag(), (LB.stand.tag && LB.stand.tag.bonus) || 0); }
    };
})();
