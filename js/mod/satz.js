/* Kleine Saetze fuer Kran, Labyrinth und Tor (Stufe 'satz' in lernen.js): "Oma malt." · "Der Hase hat eine Rose." · "Opa ruft den Hund."
   Hoechstens fuenf Woerter. Der Zettel zeigt den Satz, die vier Moeglichkeiten sind Bilder: zwei Handelnde mal zwei Dinge (oder zwei Taten).
   Nur wer den ganzen Satz erfasst, trifft beim ersten Griff – das erste oder letzte Wort allein genuegt nie.
   Alle Woerter kommen aus seinem Vorrat (LB.lernen.pool), auch die Begleiter und Tunwoerter muessen mit den freigegebenen Zeichen lesbar sein.
   Dazu: LB.satz.kurz(text) – passt der Text zur eingestellten Satzlaenge (Einstellung satzMax: 5, 7 oder 0 = beliebig)? */
(function () {
    'use strict';
    var LB = window.LB;
    var FAMILIE = { 'w-oma': 1, 'w-opa': 1, 'w-mama': 1, 'w-papa': 1 };      /* ohne Begleiter: "Oma malt eine Rose." */
    /* mit wem oder was: form 'ein' = einen/eine/ein, 'den' = den/die/das; ziel: dinge | wer | alles */
    var MIT = [
        { w: 'hat', bild: '', form: 'ein', ziel: 'dinge' }, { w: 'malt', bild: '🎨', form: 'ein', ziel: 'alles' },
        { w: 'mag', bild: '❤️', form: 'den', ziel: 'alles' }, { w: 'sucht', bild: '🔍', form: 'den', ziel: 'alles' },
        { w: 'ruft', bild: '📣', form: 'den', ziel: 'wer' }
    ];
    /* ohne Ergaenzung; g = Gruppe, aus der nie zwei zugleich zur Wahl stehen (sehen aehnlich aus) */
    var OHNE = [
        { w: 'malt', bild: '🎨', g: 1 }, { w: 'badet', bild: '🛁', g: 2 }, { w: 'duscht', bild: '🚿', g: 2 }, { w: 'angelt', bild: '🎣', g: 3 }, { w: 'rudert', bild: '🛶', g: 2 },
        { w: 'rennt', bild: '💨', g: 4 }, { w: 'singt', bild: '🎵', g: 5 }, { w: 'trommelt', bild: '🥁', g: 5 }, { w: 'kocht', bild: '🍳', g: 6 }, { w: 'weint', bild: '😭', g: 7 },
        { w: 'lacht', bild: '😂', g: 7 }, { w: 'ruft', bild: '📣', g: 8 }, { w: 'schläft', bild: '💤', g: 9 }, { w: 'boxt', bild: '🥊', g: 10 }, { w: 'fegt', bild: '🧹', g: 11 }
    ];
    /* dasselbe Zeichen wie das Tunwort oder leicht damit zu verwechseln */
    var NIE = { sucht: { 'w-lupe': 1 }, ruft: { 'w-radio': 1 }, mag: { 'w-herz': 1 } };

    function woerter(text) { return String(text).split(/\s+/).filter(function (w) { return /[A-Za-zÄÖÜäöüß]/.test(w); }).length; }
    function max() { var m = LB.stand && LB.stand.einstellungen.satzMax; return m == null ? 5 : m; }
    /* jeder Satz des Textes hoechstens so lang wie eingestellt */
    function kurz(text, n) {
        n = n == null ? max() : n;
        return !n || String(text).split(/[.!?…:]+/).every(function (s) { return woerter(s) <= n; });
    }

    function gross(t) { return t.charAt(0).toUpperCase() + t.slice(1); }
    function wer(w) { return FAMILIE[w.id] ? w.text : gross(w.art) + ' ' + w.text; }
    function was(w, form) {
        if (FAMILIE[w.id]) { return w.text; }
        if (form === 'den') { return (w.art === 'der' ? 'den' : w.art) + ' ' + w.text; }
        return (w.art === 'der' ? 'einen' : (w.art === 'die' ? 'eine' : 'ein')) + ' ' + w.text;
    }

    /* Was geht mit seinen Zeichen? Gemerkt, bis sich Zeichen oder Wortvorrat aendern. */
    var merk = { key: '', s: null };
    function stoff() {
        var G = LB.extras && LB.extras.GRAMMATIK, P, key, s;
        if (!G) { return { wer: [], mit: [], ohne: [], n: 0 }; }
        P = LB.lernen.pool(); key = LB.lernen.bekannt().join(',') + '|' + P.length;
        if (merk.key === key) { return merk.s; }
        function les(t) { return LB.lernen.lesbar(t); }
        function baue(V) {
            var W = V.filter(function (w) { return G.WER[w.id] && les(wer(w)); }), n = 0, o, m;
            m = MIT.filter(function (v) { return les(v.w); }).map(function (v) {
                var d = V.filter(function (w) {
                    if (G.KOERPER[w.id] || G.SCHWACH[w.id] || (NIE[v.w] || {})[w.id] || !les(was(w, v.form))) { return false; }
                    if (v.form === 'ein' && (FAMILIE[w.id] || G.OHNE_EIN[w.id])) { return false; }
                    return v.ziel === 'wer' ? !!G.WER[w.id] : (v.ziel === 'dinge' ? !!G.HABBAR[w.id] : !!(G.HABBAR[w.id] || G.WER[w.id]));
                });
                return { v: v, d: d };
            }).filter(function (x) { return x.d.length >= 3; });
            o = OHNE.filter(function (v) { return les(v.w); });
            if (o.every(function (v) { return v.g === o[0].g; })) { o = []; }
            if (W.length < 2) { return { wer: W, mit: [], ohne: [], n: 0 }; }
            m.forEach(function (x) { n += W.length * x.d.length; });
            return { wer: W, mit: m, ohne: o, n: n + W.length * o.length };
        }
        s = baue(P);
        if (s.n < 12) { s = baue(LB.lernen.vorrat('wort')); }      /* der leichte Vorrat gibt zu wenig her: alle lesbaren Woerter */
        merk = { key: key, s: s };
        return s;
    }
    function geht() { return stoff().n >= 12; }

    function gleich(a, b) { return a.id === b.id || a.bild === b.bild || LB.inhalt.verwechselbar(a.text, b.text); }
    /* Ein Satz mit seinen vier Bildern. Liefert { id, text, bild, optionen: [{ bild, text, ok }], funde } oder null */
    function neu(benutzt, rnd) {
        var s = stoff(), wahl, i, a, b, x, y, v, text, id, opt;
        rnd = rnd || LB.rnd; benutzt = benutzt || {};
        if (s.n < 12) { return null; }
        function passt(liste, nicht) { return liste.filter(function (w) { return nicht.every(function (o) { return !gleich(o, w); }); }); }
        for (i = 0; i < 30; i++) {
            wahl = s.mit.concat(s.ohne.length ? [null] : []);
            wahl = wahl[LB.ganz(wahl.length, rnd)];
            a = LB.lernen.zieh(s.wer, benutzt, rnd); b = passt(s.wer, [a]);
            if (!b.length) { continue; }
            b = LB.wahl(b, rnd);
            if (wahl) {
                v = wahl.v; x = passt(wahl.d, [a, b]);
                if (x.length < 2) { continue; }
                x = LB.lernen.zieh(x, benutzt, rnd); y = passt(wahl.d, [a, b, x]);
                if (!y.length) { continue; }
                y = LB.wahl(y, rnd);
            } else {
                v = null; x = LB.wahl(s.ohne, rnd); y = s.ohne.filter(function (o) { return o.g !== x.g; });
                y = LB.wahl(y, rnd);
            }
            opt = [[a, x], [a, y], [b, x], [b, y]].map(function (p, n) {
                return { bild: p[0].bild + (v && v.bild ? ' ' + v.bild : '') + ' ' + p[1].bild,
                    text: wer(p[0]) + ' ' + (v ? v.w + ' ' + was(p[1], v.form) : p[1].w) + '.', ok: n === 0 };
            });
            text = opt[0].text;
            id = 'sa-' + (a.id + '-' + (v ? v.w + '-' + x.id : x.w)).replace(/w-/g, '');
            if (benutzt[id] || !kurz(text, 5)) { continue; }
            return { id: id, text: text, optionen: opt, funde: v ? [a.id, x.id] : [a.id] };
        }
        return null;
    }

    LB.satz = { kurz: kurz, woerter: woerter, max: max, geht: geht, stoff: stoff, neu: neu, MIT: MIT, OHNE: OHNE };
})();
