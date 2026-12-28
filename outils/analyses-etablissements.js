/* Suivi : comparaison des analyses par établissement (script autonome, à charger après analyses-suivi.js).
   Ajoute dans l'onglet Analyses une liste « Comparer les établissements » ; chiffres regroupés, aucun nom d'élève. */
(function () {
  if (window.__analysesEtab) return; window.__analysesEtab = 1;
  var AUTH = null, of = window.fetch, DONNEES = null, CHARGE = false, CHOIX = "";
  window.fetch = function (u, o) {
    try { var h = new Headers((o && o.headers) || (u && u.headers) || {}); var a = h.get("authorization"); if (a && a.indexOf("Bearer") === 0) AUTH = a; } catch (e) {}
    return of.apply(this, arguments);
  };
  var APPS = { evalia: "Eval IA", edubot: "Edubot", textetrous: "Texte à trous", motscroises: "Mots croisés", concentre: "Concentré", memoriser: "Mémoriser", sequenceur: "Séquenceur" };
  var SEL = "background:var(--carte,#1e1f20);color:var(--texte,#e3e3e3);border:1px solid var(--bord,#3c4043);border-radius:8px;padding:7px 10px";
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function pc(x) { return x === null || x === undefined ? "–" : String(x).replace(".", ",") + " %"; }
  function charger() {
    if (CHARGE || !AUTH) return; CHARGE = true;
    of.call(window, "/api/analyses/etablissements", { headers: { Authorization: AUTH }, cache: "no-store" })
      .then(function (r) { return r.ok ? r.json() : null; }).then(function (j) { DONNEES = j; dessiner(); }).catch(function () { DONNEES = { etablissements: [] }; dessiner(); });
  }
  function tableau(e) {
    var cles = Object.keys(e.apps).sort();
    if (!cles.length) return "<p>Pas encore de données pour cet établissement.</p>";
    var th = "text-align:left;padding:6px 10px;border-bottom:1px solid var(--bord,#3c4043)";
    return '<table data-etab-table style="border-collapse:collapse;margin:8px 0"><thead><tr>' + ["Application", "Essais", "Exercices notés", "1er essai (moy. /100)", "Meilleur essai (moy. /100)", "Gain en recommençant", "Reprise après échec"].map(function (t) { return '<th style="' + th + '">' + t + "</th>"; }).join("") + "</tr></thead><tbody>" +
      cles.map(function (k) { var a = e.apps[k]; return "<tr>" + [esc(APPS[k] || k), a.essais, a.exercicesNotes, a.premierEssai === null ? "–" : a.premierEssai, a.meilleurEssai === null ? "–" : a.meilleurEssai, pc(a.gainRelatif), pc(a.repriseApresEchec)].map(function (t) { return '<td style="' + th + '">' + t + "</td>"; }).join("") + "</tr>"; }).join("") + "</tbody></table>";
  }
  function dessiner() {
    var z = document.querySelector("[data-z]"); if (!z) return;
    var ancre = z.querySelector("select[data-f=classe]"); if (!ancre) return;
    if (!DONNEES) { charger(); return; }
    var liste = DONNEES.etablissements || []; if (!liste.length) return;
    if (z.querySelector("[data-etab]")) return;
    var s = document.createElement("select"); s.setAttribute("data-etab", "1"); s.style.cssText = SEL;
    s.innerHTML = '<option value="">Comparer les établissements…</option>' + liste.map(function (e) { return "<option" + (CHOIX === e.etablissement ? " selected" : "") + ' value="' + esc(e.etablissement) + '">' + esc(e.etablissement) + (e.petit ? " (moins de " + DONNEES.seuil + " enseignants)" : "") + "</option>"; }).join("");
    s.onchange = function () { CHOIX = s.value; var b = z.querySelector("[data-etab-bloc]"); if (b) b.innerHTML = bloc(); };
    ancre.parentNode.insertBefore(s, ancre.nextSibling);
    var b = document.createElement("div"); b.setAttribute("data-etab-bloc", "1"); b.innerHTML = bloc();
    z.appendChild(b);
  }
  function bloc() {
    if (!CHOIX) return "";
    var e = (DONNEES.etablissements || []).filter(function (x) { return x.etablissement === CHOIX; })[0]; if (!e) return "";
    return '<h3 style="margin-top:20px">' + esc(e.etablissement) + "</h3><p>" + e.enseignants + " enseignant" + (e.enseignants > 1 ? "s" : "") + " ayant accepté le regroupement · " + e.eleves + " élèves · chiffres regroupés, sans aucun nom.</p>" + tableau(e);
  }
  setInterval(dessiner, 1500);
  new MutationObserver(function () { dessiner(); }).observe(document.body, { childList: true, subtree: true });
})();
