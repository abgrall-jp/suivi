/* Suivi : Analyses, vue « Questions des élèves » (script autonome, à charger après analyses-suivi.js).
   Lit GET /api/analyses/questions (format : outils/analyses-questions-format.md). Tant que cette route n'existe pas
   (réponse 404), le bouton n'apparaît pas. Essai avec données fictives : window.__questionsDemo = true avant le chargement.
   Agrégats seulement : aucun classement entre élèves, aucune part affichée sous le seuil d'effectif. */
(function () {
  if (window.__analysesQuestions) return; window.__analysesQuestions = 1;
  var AUTH = null, of = window.fetch, DONNEES = null, ETAT = "", OUVERT = false;
  window.fetch = function (u, o) {
    try { var h = new Headers((o && o.headers) || (u && u.headers) || {}); var a = h.get("authorization"); if (a && a.indexOf("Bearer") === 0) AUTH = a; } catch (e) {}
    return of.apply(this, arguments);
  };
  var APPS = { sequenceur: "Séquenceur", evalia: "Eval IA", edubot: "Edubot" };
  var NIV = [["factuelle", "Factuelle"], ["procedurale", "Procédurale"], ["conceptuelle", "Conceptuelle"], ["metacognitive", "Métacognitive"]];
  var CS = "background:var(--carte,#1e1f20);color:var(--texte,#e3e3e3);border:1px solid var(--bord,#3c4043);border-radius:12px;padding:14px;margin:12px 0";
  var TH = "text-align:left;padding:6px 10px;border-bottom:1px solid var(--bord,#3c4043)";
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function pc(x, n) { return x === null || x === undefined || n === 0 ? "–" : Math.round(100 * x / n) + " %"; }
  var DEMO = { seuil: 5, seances: [
    { app: "sequenceur", seanceId: "s4", seance: "Séance 4", classe: "401", n: 24, items: 24, choix: { reponds: 12, questionne: 3, deux: 9 }, questionsMontent: 41, reussite: { deux: 78, reponds: 64 } },
    { app: "sequenceur", seanceId: "s5", seance: "Séance 5", classe: "401", n: 23, items: 23, choix: { reponds: 8, questionne: 4, deux: 11 }, questionsMontent: 55, reussite: { deux: 81, reponds: 66 } },
    { app: "evalia", seanceId: "q1", seance: "Quiz réseaux", classe: "401", n: 22, items: 22, choix: { reponds: 15, questionne: 2, deux: 5 }, questionsMontent: 30, reussite: null },
    { app: "edubot", seanceId: "c3", seance: "Compétence 3", classe: "402", n: 3, items: 3, choix: null, questionsMontent: null, reussite: null }
  ], sequences: [
    { app: "sequenceur", classe: "401", eleves: 21, debut: { factuelle: 14, procedurale: 4, conceptuelle: 2, metacognitive: 1 }, fin: { factuelle: 6, procedurale: 5, conceptuelle: 8, metacognitive: 2 } }
  ] };
  function charger() {
    if (ETAT) return; ETAT = "attente";
    if (window.__questionsDemo) { DONNEES = DEMO; ETAT = "ok"; return; }
    if (!AUTH) { ETAT = ""; return; }
    of.call(window, "/api/analyses/questions", { headers: { Authorization: AUTH }, cache: "no-store" })
      .then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (j) { DONNEES = j; ETAT = "ok"; }).catch(function () { ETAT = "absent"; });
  }
  function bloc() {
    var d = DONNEES, seuil = d.seuil || 5, h = '<h3 style="margin-top:20px">Questions des élèves</h3><p style="margin:4px 0 10px">Choix « Je réponds », « Je questionne » ou les deux, par séance. Chaque élève est comparé à sa propre question précédente, jamais aux autres. Rien n\'est détaillé sous ' + seuil + " élèves.</p>";
    var lignes = d.seances || [];
    if (!lignes.length) return h + "<p>Aucune séance avec questions pour le moment.</p>";
    h += '<div style="' + CS + ';overflow:auto"><table style="border-collapse:collapse;width:100%"><thead><tr>' + ["Application", "Séance", "Classe", "Élèves", "Je réponds", "Je questionne", "Les deux", "Questions qui montent de niveau"].map(function (t) { return '<th style="' + TH + '">' + t + "</th>"; }).join("") + "</tr></thead><tbody>";
    lignes.forEach(function (s) {
      var c = s.choix;
      h += "<tr>" + [esc(APPS[s.app] || s.app), esc(s.seance), esc(s.classe), s.n, c ? pc(c.reponds, s.items) : "–", c ? pc(c.questionne, s.items) : "–", c ? pc(c.deux, s.items) : "–", s.questionsMontent === null || s.questionsMontent === undefined ? "–" : s.questionsMontent + " %"].map(function (t) { return '<td style="' + TH + '">' + t + "</td>"; }).join("") + "</tr>";
    });
    h += "</tbody></table></div>";
    (d.sequences || []).forEach(function (q) {
      var td = 0, tf = 0; NIV.forEach(function (k) { td += q.debut[k[0]] || 0; tf += q.fin[k[0]] || 0; });
      h += '<div style="' + CS + '"><b>Niveau des questions, début et fin de séquence : ' + esc(APPS[q.app] || q.app) + ", classe " + esc(q.classe) + " (" + q.eleves + " élèves)</b><table style=\"border-collapse:collapse;margin-top:8px\"><thead><tr><th style=\"" + TH + '">Niveau</th><th style="' + TH + '">Début</th><th style="' + TH + '">Fin</th></tr></thead><tbody>' +
        NIV.map(function (k) { return "<tr><td style='" + TH + "'>" + k[1] + "</td><td style='" + TH + "'>" + pc(q.debut[k[0]], td) + "</td><td style='" + TH + "'>" + pc(q.fin[k[0]], tf) + "</td></tr>"; }).join("") + "</tbody></table></div>";
    });
    var cr = lignes.filter(function (s) { return s.reussite; });
    if (cr.length) h += '<div style="' + CS + '"><b>Réussite à la réponse classique</b><p style="margin:6px 0 0">' + cr.map(function (s) { return esc(s.seance) + " : « les deux » " + s.reussite.deux + " %, « je réponds » seul " + s.reussite.reponds + " %"; }).join(" · ") + "</p><p style='font-size:13px;margin:6px 0 0'>Lecture prudente : c'est une corrélation, pas une cause.</p></div>";
    if ((d.messages || []).length) h += '<p style="color:#fbbf24">' + d.messages.map(esc).join("<br>") + "</p>";
    return h;
  }
  function dessiner() {
    var z = document.querySelector("[data-z]"), ancre = z && z.querySelector("select[data-f=classe]");
    if (!ancre) { OUVERT = false; return; }
    charger(); if (ETAT !== "ok" || z.querySelector("[data-q-bouton]")) return;
    var b = document.createElement("button"); b.type = "button"; b.setAttribute("data-q-bouton", "1"); b.textContent = OUVERT ? "Masquer les questions des élèves" : "Questions des élèves";
    b.style.cssText = "cursor:pointer;border-radius:8px;padding:7px 12px;border:1px solid var(--bord,#3c4043);background:transparent;color:var(--texte,#e3e3e3);margin-left:8px";
    b.onclick = function (ev) { ev.preventDefault(); ev.stopPropagation(); OUVERT = !OUVERT; b.textContent = OUVERT ? "Masquer les questions des élèves" : "Questions des élèves"; maj(z); };
    ancre.parentNode.appendChild(b); maj(z);
  }
  function maj(z) { var c = z.querySelector("[data-q-bloc]"); if (!OUVERT) { if (c) c.remove(); return; } if (!c) { c = document.createElement("div"); c.setAttribute("data-q-bloc", "1"); z.appendChild(c); } c.innerHTML = bloc(); }
  setInterval(dessiner, 1500);
  new MutationObserver(function () { dessiner(); }).observe(document.body, { childList: true, subtree: true });
})();
