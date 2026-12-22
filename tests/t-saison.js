/* Test fuer js/mod/saison.js. Aufruf (README, "Testing a game"):
   dev.html?demo=1&mit=js/mod/saison.js,css/s-saison.css,tests/t-saison.js&schirm=hangar          -> ganzer Durchlauf mit LB.testlog
   …&szene=bild&tag=2026-12-24 (&still=1 = Effekte aus)                                            -> Hangar an diesem Tag, fuer ein Bild */
(function () {
    'use strict';
    var LB = window.LB, p = new URLSearchParams(location.search), szene = p.get('szene');
    var fehler = 0;
    function t(text, ok, info) { if (!ok) { fehler += 1; } LB.testlog(text + (ok || info == null ? '' : ' → ' + info), !!ok); }
    function B() { return document.getElementById('buehne'); }
    function tag(s) { var a = s.split('-'); return new Date(parseInt(a[0], 10), parseInt(a[1], 10) - 1, parseInt(a[2], 10), 12); }
    function hangar(s) { LB.saison.datum = tag(s); LB.app.zeige('hangar'); return LB.q('.hg-deko .ss', B()); }
    function bewegt(el) { return [el].concat(LB.qa('*', el)).filter(function (x) { return getComputedStyle(x).animationName !== 'none'; }).length; }

    if (szene === 'bild' && p.get('tag')) { LB.saison.datum = tag(p.get('tag')); }

    function alles() {
        var S = LB.stand, H = LB.saison.heute, s, m, k, n, e;
        S.einstellungen.sprache = false; S.einstellungen.effekte = true; S.gesehen.hangar = 1;

        /* 1 heute() */
        [
            ['2026-12-22', 'winter'], ['2026-12-06', 'winter,nikolaus'], ['2026-12-07', 'winter'], ['2026-12-24', 'winter,weihnachten'],
            ['2026-12-26', 'winter,weihnachten'], ['2026-12-27', 'winter'], ['2026-12-31', 'winter,feuerwerk'], ['2027-01-01', 'winter,feuerwerk'],
            ['2027-02-28', 'winter'], ['2027-03-01', 'fruehling'],
            ['2026-04-05', 'fruehling,ostern'], ['2026-04-06', 'fruehling,ostern'], ['2026-04-07', 'fruehling'],
            ['2027-03-28', 'fruehling,ostern'], ['2027-03-29', 'fruehling,ostern'], ['2027-04-05', 'fruehling'],
            ['2026-06-01', 'sommer'], ['2026-07-15', 'sommer'], ['2026-08-31', 'sommer'],
            ['2026-09-01', 'herbst'], ['2026-10-30', 'herbst'], ['2026-10-31', 'herbst,kuerbis'], ['2026-11-30', 'herbst']
        ].forEach(function (z) { var r = H(tag(z[0])).join(','); t('heute(' + z[0] + ') = ' + z[1], r === z[1], r); });
        m = [[2008, '23.3.'], [2025, '20.4.'], [2026, '5.4.'], [2027, '28.3.'], [2028, '16.4.'], [2030, '21.4.'], [2038, '25.4.']];
        t('Ostersonntag ' + m.map(function (x) { return x[0] + ': ' + x[1]; }).join(', '), m.every(function (x) { var o = LB.saison.ostern(x[0]); return o.getDate() + '.' + (o.getMonth() + 1) + '.' === x[1]; }),
            m.map(function (x) { var o = LB.saison.ostern(x[0]); return o.getDate() + '.' + (o.getMonth() + 1) + '.'; }).join(' '));
        LB.saison.datum = null;
        t('heute() ohne Datum nimmt den heutigen Tag', H().join(',') === H(new Date()).join(',') && H().length >= 1, H().join(','));

        /* 2 Schicht im Hangar */
        s = hangar('2026-12-22');
        t('Hangar: Schicht liegt in .hg-deko, vor dem Roboter im Dokument (also dahinter im Bild)', !!s && s.classList.contains('ss-winter') &&
            !!(LB.q('.hg-deko', B()).compareDocumentPosition(LB.q('.hg-robot', B())) & Node.DOCUMENT_POSITION_FOLLOWING));
        t('Winter: Schnee (' + LB.qa('.ss-flocke', s).length + ' Flocken) und Eiskristalle (' + LB.qa('.ss-kristall', s).length + ')', LB.qa('.ss-flocke', s).length >= 12 && LB.qa('.ss-kristall', s).length >= 3);
        t('Schicht fängt keine Tipper', getComputedStyle(s).pointerEvents === 'none');
        m = LB.qa('.hangar button', B()).filter(function (b) {
            var q = b.getBoundingClientRect(), el = document.elementFromPoint(q.left + q.width / 2, q.top + q.height / 2);
            return !el || el.closest('button') !== b;
        });
        t('Kein Knopf ist verdeckt (' + LB.qa('.hangar button', B()).length + ' Knöpfe geprüft)', !m.length, m.map(function (b) { return b.textContent; }).join(' | '));
        k = LB.q('.hg-mitte', B()).getBoundingClientRect(); n = s.getBoundingClientRect();
        t('Schicht bleibt im Mittelteil des Hangars', n.top >= k.top - 1 && n.bottom <= k.bottom + 1 && getComputedStyle(s).overflow === 'hidden');
        t('Effekte an: Schnee bewegt sich (' + bewegt(s) + ' bewegte Teile, Animation ' + getComputedStyle(LB.q('.ss-flocke', s)).animationName + ')', s.classList.contains('ss-lauf') && getComputedStyle(LB.q('.ss-flocke', s)).animationName === 'ss-fall' && bewegt(s) >= 12);
        e = LB.q('.ss-flocke', s);
        t('Schnee fällt langsam (' + getComputedStyle(e).animationDuration + ' je Weg)', parseFloat(getComputedStyle(e).animationDuration) >= 12);

        s = hangar('2026-04-20'); t('Frühling: Zweig mit Blüten, Blütenblätter', !!LB.q('.ss-zweig', s) && LB.qa('.ss-blueteblatt', s).length >= 8 && LB.qa('.ss-flach', s).length === 2);
        s = hangar('2026-07-15'); t('Sommer: Sonne mit Strahlen und Wasserball', LB.qa('.ss-sonne .ss-strahlen path', s).length === 12 && !!LB.q('.ss-ball', s));
        s = hangar('2026-10-10'); t('Herbst: fallende Blätter (' + LB.qa('.ss-blatt', s).length + ')', LB.qa('.ss-blatt', s).length >= 10 && getComputedStyle(LB.q('.ss-blatt', s)).animationName === 'ss-fall');
        s = hangar('2026-12-06'); t('6.12.: Stiefel mit Nuss, dazu Winter', s.classList.contains('ss-nikolaus') && LB.qa('.ss-ding', s).length === 1 && LB.qa('.ss-flocke', s).length >= 12);
        s = hangar('2026-12-24'); t('24.12.: Bäumchen mit Lichtern (' + LB.qa('.ss-licht', s).length + ')', s.classList.contains('ss-weihnachten') && LB.qa('.ss-licht', s).length >= 6);
        s = hangar('2026-12-31'); t('31.12.: Feuerwerk (' + LB.qa('.ss-knall', s).length + ')', LB.qa('.ss-knall', s).length >= 3);
        s = hangar('2027-03-28'); t('Ostersonntag 2027: Eier, die Blumen links machen Platz', s.classList.contains('ss-ostern') && LB.qa('.ss-ding.ss-links', s).length === 1 && LB.qa('.ss-flach', s).length === 1);
        s = hangar('2026-10-31'); t('31.10.: Kürbis', s.classList.contains('ss-kuerbis') && !!LB.q('.ss-glut', s));

        /* 3 Effekte aus = stehendes Bild */
        S.einstellungen.effekte = false;
        ['2026-12-24', '2026-12-31', '2026-04-05', '2026-07-15', '2026-10-31'].forEach(function (d) {
            s = hangar(d);
            n = s.getAnimations ? s.getAnimations({ subtree: true }).length : 0;
            t('Effekte aus (' + d + '): nichts bewegt sich', s.classList.contains('ss-still') && bewegt(s) === 0 && n === 0, bewegt(s) + ' / ' + n);
        });
        s = hangar('2026-12-22'); m = {};
        LB.qa('.ss-flocke', s).forEach(function (f) { m[Math.round(f.getBoundingClientRect().top / 40)] = 1; });
        t('Effekte aus: der Schnee steht verteilt im Bild (' + Object.keys(m).length + ' Höhen)', Object.keys(m).length >= 6);
        S.einstellungen.effekte = true;
        s = hangar('2026-12-22'); n = LB.qa('.ss-flocke', s).map(function (f) { return f.style.cssText; }).join('|');
        s = hangar('2026-12-22');
        t('Am selben Tag liegt alles am selben Platz', n === LB.qa('.ss-flocke', s).map(function (f) { return f.style.cssText; }).join('|'));
        LB.saison.datum = null;
        t('Keine Programmfehler', !LB.fehler.length, LB.fehler.join(' | '));
        LB.testlog(fehler ? 'FEHLER: ' + fehler : 'ALLES GRÜN', !fehler);
    }

    function start() {
        if (!LB.stand || !LB.app.aktuell()) { return setTimeout(start, 50); }
        LB.stand.gesehen.hangar = 1;
        if (!szene) { try { alles(); } catch (x) { t('Durchlauf abgebrochen', false, x.message + ' ' + String(x.stack || '').split('\n')[1]); } return; }
        LB.stand.einstellungen.sprache = false;
        if (p.get('still')) { LB.stand.einstellungen.effekte = false; }
        LB.app.zeige('hangar');
    }
    window.addEventListener('load', function () { setTimeout(start, 200); });
})();
