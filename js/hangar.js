/* Hangar (Start), Werkstatt (Baukasten), Bauplan-Wahl und "Neues Teil". */
(function () {
    'use strict';
    var LB = window.LB;
    function R() { return LB.robot; }

    function akkuHtml() {
        var S = LB.stand, s = '', i;
        for (i = 0; i < S.einstellungen.akkuMax; i++) { s += '<i class="' + (i < S.akku ? 'voll' : '') + '"></i>'; }
        return '<div class="akku" title="Akku">' + s + '</div>';
    }
    function planHtml() {
        var S = LB.stand, b = S.bauplan, t, s = '', i;
        if (!b) { return ''; }
        t = R().teil(b.id);
        for (i = 0; i < b.bedarf; i++) { s += '<i class="' + (i < b.fort ? 'voll' : '') + '"></i>'; }
        return '<div class="plan"><div class="plan-bild">' + R().bild(b.id, S.robot.farben) + '</div><div class="plan-text"><b>' +
            LB.esc(t.n) + '</b><div class="zellen">' + s + '</div></div></div>';
    }

    /* Anmeldestellen fuer andere Dateien (damit niemand diese Datei aendern muss):
       LB.hangar.knopf({ bild, wort, klick(), sichtbar()?, marke()? })   kleiner Knopf im Hangar
       LB.werkstatt.reiter({ id, bild, wort, mal(listeElement, neuMalen) })   eigener Reiter in der Werkstatt */
    var hangarKnoepfe = [], werkReiter = [];
    LB.hangar = { knopf: function (k) { hangarKnoepfe.push(k); } };
    LB.werkstatt = { reiter: function (r) { werkReiter.push(r); } };

    /* ---------- Hangar ---------- */
    LB.app.registriere('hangar', function (B) {
        var S = LB.stand;
        var offeneSpass = LB.spiele.spassspiele().filter(function (s) { return LB.spiele.offen(s); }).length;
        /* kleine Knoepfe, die andere Dateien anmelden (Karte, Album, Funk …) */
        var klein = hangarKnoepfe.filter(function (k) { return !k.sichtbar || k.sichtbar(); }).map(function (k, i) {
            var m = k.marke ? k.marke() : '';
            return '<button class="knopf klein" data-extra="' + hangarKnoepfe.indexOf(k) + '"><span class="ic">' + k.bild + '</span><span class="wort">' + LB.esc(k.wort) + '</span>' +
                (m ? '<span class="neu">' + LB.esc(m) + '</span>' : '') + '</button>';
        }).join('');
        B.innerHTML =
            '<div class="hangar">' +
            '<div class="hg-oben">' + akkuHtml() + '<h1>Lese<span>BOT</span></h1><button class="zahnrad" aria-label="Eltern">⚙</button></div>' +
            '<div class="hg-mitte"><div class="hg-licht"></div><div class="hg-robot">' + R().svg(S.robot, { klasse: 'rb-idle' }) + '</div>' +
            '<div class="hg-seite">' + (planHtml() || '<button class="knopf klein" data-wahl="1"><span class="ic">📦</span><span class="wort">Neues Teil</span></button>') + '</div></div>' +
            '<div class="hg-unten">' +
            '<button class="knopf los" data-los="1"><span class="ic">▶</span><span class="wort">Los</span></button>' +
            '<button class="knopf bau" data-bau="1"><span class="ic">🔧</span><span class="wort">Bauen</span>' + ((S.neu || []).length ? '<span class="neu">Neu</span>' : '') + '</button>' +
            '<button class="knopf spass' + (S.akku > 0 ? '' : ' leer') + '" data-halle="1"><span class="ic">🎮</span><span class="wort">Spiele</span>' +
            (offeneSpass ? '<span class="preis">🔋</span>' : '') + '</button></div>' +
            '<div class="hg-klein">' + klein + '</div></div>';

        B.addEventListener('click', function (e) {
            var k = e.target.closest('button'); if (!k) { return; }
            LB.ton.spiel('klick');
            if (k.dataset.los) { return LB.app.zeige('mission'); }
            if (k.dataset.bau) { return LB.app.zeige('werkstatt'); }
            if (k.dataset.wahl) { return LB.app.zeige('wahl'); }
            if (k.dataset.halle) { return LB.app.zeige('spielhalle'); }
            if (k.dataset.extra) { return hangarKnoepfe[parseInt(k.dataset.extra, 10)].klick(); }
            if (k.classList.contains('zahnrad')) { return LB.app.zeige('eltern'); }
        });
        if (!S.gesehen.hangar) {
            S.gesehen.hangar = 1;
            setTimeout(function () { if (LB.app.aktuell() === 'hangar') { LB.fx.sag('Dein Roboter wartet! Bau ihn um oder drück auf Los.', { dauer: 4200 }); } }, 700);
        }
    });

    /* ---------- Werkstatt ---------- */
    LB.app.registriere('werkstatt', function (B) {
        var S = LB.stand, platz = 'kopf', seite = 2 /* 0 links, 1 rechts, 2 beide */, modus = 'teile';
        var ICON = { kopf: '🪖', visier: '👀', torso: '🛡️', kern: '💠', arme: '💪', haende: '🤲', schultern: '🔰', beine: '🦿', fuesse: '👟', ruecken: '🎒' };
        B.innerHTML =
            '<div class="werk">' +
            '<div class="wk-robot"><div class="hg-licht"></div><div class="wk-fig"></div><button class="knopf fertig"><span class="ic">✔</span><span class="wort">Fertig</span></button>' +
            '<button class="knopf klein test"><span class="ic">🎉</span><span class="wort">Test</span></button></div>' +
            '<div class="wk-rechts"><div class="wk-reiter"></div><div class="wk-seite"></div><div class="wk-liste"></div></div></div>';
        var fig = LB.q('.wk-fig', B), reiter = LB.q('.wk-reiter', B), liste = LB.q('.wk-liste', B), seiteBox = LB.q('.wk-seite', B);

        function malRobot(klasse) { fig.innerHTML = R().svg(S.robot, { klasse: klasse || 'rb-idle' }); }
        function malReiter() {
            reiter.innerHTML = R().REIHE.map(function (p) {
                var neu = (S.neu || []).some(function (id) { var t = R().teil(id); return t && t.platz === p; });
                return '<button class="reiter' + (modus === 'teile' && p === platz ? ' an' : '') + '" data-platz="' + p + '"><span class="ic">' + ICON[p] +
                    '</span><span class="wort">' + R().PLATZ[p].n + '</span>' + (neu ? '<span class="punkt"></span>' : '') + '</button>';
            }).join('') + '<button class="reiter' + (modus === 'farbe' ? ' an' : '') + '" data-farbe="1"><span class="ic">🎨</span><span class="wort">Farbe</span></button>' +
                werkReiter.map(function (r, i) {
                    return '<button class="reiter' + (modus === 'eigen' + i ? ' an' : '') + '" data-eigen="' + i + '"><span class="ic">' + r.bild + '</span><span class="wort">' + LB.esc(r.wort) + '</span></button>';
                }).join('');
        }
        function malListe() {
            var P = R().PLATZ[platz], alle = R().jePlatz[platz] || [], meine, fremd, s = '';
            if (modus === 'farbe') { seiteBox.innerHTML = ''; return malFarben(); }
            if (modus.indexOf('eigen') === 0) { seiteBox.innerHTML = ''; liste.innerHTML = ''; return werkReiter[parseInt(modus.slice(5), 10)].mal(liste, alles); }
            seiteBox.innerHTML = P.seiten ? ['Links', 'Rechts', 'Beide'].map(function (n, i) {
                return '<button class="seite' + (seite === i ? ' an' : '') + '" data-seite="' + i + '">' + n + '</button>';
            }).join('') : '';
            meine = alle.filter(function (t) { return LB.belohnung.hat(t.id); });
            fremd = alle.filter(function (t) { return !LB.belohnung.hat(t.id); });
            meine.forEach(function (t) {
                var an = P.seiten ? (S.robot.teile[platz][0] === t.id || S.robot.teile[platz][1] === t.id) : S.robot.teile[platz] === t.id;
                var neu = (S.neu || []).indexOf(t.id) >= 0;
                s += '<button class="karte' + (an ? ' an' : '') + '" data-teil="' + t.id + '">' + R().bild(t.id, S.robot.farben) +
                    '<span class="wort">' + LB.esc(t.n) + '</span>' + (neu ? '<span class="neu">Neu</span>' : '') + '</button>';
            });
            if (fremd.length) { s += '<div class="noch"><span class="ic">🔒</span> noch ' + fremd.length + '</div>'; }
            /* Baupläne: zeigen, was es noch zu holen gibt – nur zum Ansehen */
            fremd.forEach(function (t) {
                var ziel = S.bauplan && S.bauplan.id === t.id;
                s += '<button class="karte zu' + (ziel ? ' wunsch' : '') + '" data-zu="' + t.id + '">' + R().bild(t.id, S.robot.farben) +
                    '<span class="schloss">' + (ziel ? '⭐' : '🔒') + '</span></button>';
            });
            liste.innerHTML = s;
            /* gesehene neue Teile dieses Platzes abhaken */
            if (S.neu && S.neu.length) {
                S.neu = S.neu.filter(function (id) { var t = R().teil(id); return t && t.platz !== platz; });
                LB.speicher.sichern();
            }
        }
        function malFarben() {
            function reihe(titel, key, werte) {
                return '<div class="farbreihe"><b>' + titel + '</b>' + werte.map(function (f) {
                    return '<button class="farbe' + (S.robot.farben[key] === f[0] ? ' an' : '') + '" data-key="' + key + '" data-wert="' + f[0] +
                        '" style="background:' + f[0] + '" aria-label="' + f[1] + '"></button>';
                }).join('') + '</div>';
            }
            liste.innerHTML = reihe('Farbe', 'c1', R().FARBEN) + reihe('Zweite Farbe', 'c2', R().FARBEN) + reihe('Licht', 'c3', R().LICHT);
        }
        function alles() { malRobot(); malReiter(); malListe(); }

        B.addEventListener('click', function (e) {
            var k = e.target.closest('button'); if (!k) { return; }
            if (k.dataset.platz) { platz = k.dataset.platz; modus = 'teile'; LB.ton.spiel('klick'); malReiter(); return malListe(); }
            if (k.dataset.farbe) { modus = 'farbe'; LB.ton.spiel('klick'); malReiter(); return malListe(); }
            if (k.dataset.eigen) { modus = 'eigen' + k.dataset.eigen; LB.ton.spiel('klick'); malReiter(); return malListe(); }
            if (k.dataset.seite) { seite = parseInt(k.dataset.seite, 10); LB.ton.spiel('klick'); return malListe(); }
            if (k.dataset.zu) {
                LB.fx.ruettel(k); LB.ton.spiel('ziel');
                LB.speicher.ereignis('wunsch', { teil: k.dataset.zu, stil: R().teil(k.dataset.zu).st, platz: platz });
                return LB.fx.sag(S.bauplan && S.bauplan.id === k.dataset.zu ? 'Das bauen wir gerade!' : 'Das kannst du dir verdienen!', { dauer: 1800 });
            }
            if (k.dataset.teil) {
                var id = k.dataset.teil, P = R().PLATZ[platz], t = R().teil(id);
                if (!LB.belohnung.hat(id)) { return; }
                if (P.seiten) {
                    if (seite === 2) { S.robot.teile[platz] = [id, id]; } else { S.robot.teile[platz][seite] = id; }
                } else { S.robot.teile[platz] = id; }
                LB.speicher.ereignis('umbau', { platz: platz, teil: id, stil: t.st, serie: t.se, seite: P.seiten ? seite : null });
                LB.ton.spiel('einrasten');
                malRobot(); malListe();
                var ziel = LB.q(platz === 'visier' ? '.rb-kopfanker' : ({ kopf: '.rb-kopfanker', torso: '.rb-torso', kern: '.rb-kern', beine: '.rb-beine', fuesse: '.rb-fussL', ruecken: '.rb-ruecken', arme: '.rb-armL', haende: '.rb-armL', schultern: '.rb-armL' })[platz], fig);
                LB.fx.funkenAn(ziel || fig, ['✨', '⚡', '🔩'], 8);
                return;
            }
            if (k.dataset.key) {
                S.robot.farben[k.dataset.key] = k.dataset.wert;
                LB.speicher.ereignis('farbe', { was: k.dataset.key, wert: k.dataset.wert });
                LB.ton.spiel('zelle'); malRobot(); return malListe();
            }
            if (k.classList.contains('test')) {
                malRobot('rb-jubel'); LB.ton.spiel('jubel'); LB.fx.funkenAn(fig, null, 14);
                setTimeout(function () { if (LB.app.aktuell() === 'werkstatt') { malRobot(); } }, 2200);
                return;
            }
            if (k.classList.contains('fertig')) { LB.ton.spiel('klick'); LB.speicher.sichern(true); return LB.app.zeige('hangar'); }
        });
        alles();
    });

    /* ---------- Bauplan waehlen ---------- */
    LB.app.registriere('wahl', function (B) {
        var S = LB.stand, ang = LB.belohnung.angebot();
        if (!ang.length) { return LB.app.zeige('hangar'); }
        B.innerHTML = '<div class="wahl"><h2>Was bauen wir?</h2><div class="wahl-reihe">' + ang.map(function (id) {
            var t = R().teil(id), sp = LB.belohnung.schaltetFrei(id);
            return '<button class="wahlkarte" data-id="' + id + '">' + R().bild(id, S.robot.farben) + '<span class="wort">' + LB.esc(t.n) + '</span>' +
                '<span class="ort">' + R().PLATZ[t.platz].n + '</span>' + (sp ? '<span class="frei">' + sp.bild + ' ' + LB.esc(sp.n) + '</span>' : '') + '</button>';
        }).join('') + '</div></div>';
        setTimeout(function () { if (LB.app.aktuell() === 'wahl') { LB.fx.sag('Such dir ein Teil aus!'); } }, 400);
        B.addEventListener('click', function (e) {
            var k = e.target.closest('.wahlkarte'); if (!k) { return; }
            LB.ton.spiel('einrasten'); LB.fx.funkenAn(k);
            LB.belohnung.waehle(k.dataset.id);
            setTimeout(function () { LB.app.weiter(); }, 500);
        });
    });

    /* ---------- Neues Teil ---------- */
    LB.app.registriere('teil', function (B, daten) {
        var S = LB.stand, id = daten.id, t = R().teil(id), sp = LB.belohnung.schaltetFrei(id);
        function ab() { S.zeigen = (S.zeigen || []).filter(function (x) { return x !== id; }); LB.speicher.sichern(); }
        if (!t) { ab(); return LB.app.weiter(); }
        B.innerHTML = '<div class="teilneu"><div class="strahlen"></div><h2>Neues Teil!</h2><div class="teilbild rb-einbau">' + R().bild(id, S.robot.farben) +
            '</div><div class="teilname">' + LB.esc(t.n) + '</div>' + (sp ? '<div class="frei gross">' + sp.bild + ' Neues Spiel: ' + LB.esc(sp.n) + '</div>' : '') +
            '<div class="reihe"><button class="knopf los" data-an="1"><span class="ic">🔧</span><span class="wort">Anbauen</span></button>' +
            '<button class="knopf" data-sp="1"><span class="ic">▶</span><span class="wort">Weiter</span></button></div></div>';
        LB.ton.spiel('kapsel'); LB.fx.konfetti();
        setTimeout(function () { if (LB.app.aktuell() === 'teil') { LB.ton.sprich(sp ? 'Neues Spiel!' : 'Neues Teil!'); } }, 600);
        B.addEventListener('click', function (e) {
            var k = e.target.closest('button'); if (!k) { return; }
            ab();
            if (k.dataset.an) {
                var P = R().PLATZ[t.platz];
                S.robot.teile[t.platz] = P.seiten ? [id, id] : id;
                S.neu = (S.neu || []).filter(function (x) { return x !== id; });
                LB.speicher.ereignis('umbau', { platz: t.platz, teil: id, stil: t.st, serie: t.se, sofort: true });
                LB.ton.spiel('einrasten');
            }
            LB.app.weiter();
        });
    });
})();
