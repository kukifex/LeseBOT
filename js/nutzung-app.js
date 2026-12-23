/* LeseBOT - usage statistics on this device (js/nutzung.js, same file in all kukifex web apps).
   Books the time per game / screen, counts finished rounds, and adds the tab "Nutzung" to the parents' area. */
(function () {
    if (!window.NUTZUNG) { return; }
    NUTZUNG.start('LeseBOT', { farbe: '#1c7ed6' });
    function spiel(id) { return LB.spiele && LB.spiele.hol ? LB.spiele.hol(id) : null; }
    function name(id) { var s = spiel(id); return s ? (s.bild ? s.bild + ' ' : '') + s.n : id.charAt(0).toUpperCase() + id.slice(1); }
    LB.an('schirm', function (s) { NUTZUNG.aktiv(spiel(s.name) ? 'spiel' : 'schirm', s.name, name(s.name)); });
    LB.an('runde', function (r) { NUTZUNG.ereignis('spiel', r.spiel, 'Runde fertig', name(r.spiel)); });
    if (LB.eltern && LB.eltern.reiter) { LB.eltern.reiter({ id: 'nutzung', n: 'Nutzung', mal: function (el) { NUTZUNG.mal(el); } }); }
})();