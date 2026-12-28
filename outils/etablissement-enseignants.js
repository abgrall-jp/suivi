/* Suivi : invite « Votre établissement » (enseignants) et liste de correction (administrateur). Script autonome. */
(function () {
  if (window.__etabEns) return; window.__etabEns = 1;
  var AUTH = null, of = window.fetch, DEMANDE = false, ADMIN = false;
  window.fetch = function (u, o) {
    try { var h = new Headers((o && o.headers) || (u && u.headers) || {}); var a = h.get("authorization"); if (a && a.indexOf("Bearer") === 0) AUTH = a; } catch (e) {}
    return of.apply(this, arguments);
  };
  var CS = "background:var(--carte,#1e1f20);color:var(--texte,#e3e3e3);border:1px solid var(--bord,#3c4043);border-radius:12px;padding:16px";
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function api(chemin, corps) {
    return of.call(window, chemin, { method: corps ? "POST" : "GET", headers: Object.assign({ Authorization: AUTH }, corps ? { "Content-Type": "application/json" } : {}), body: corps ? JSON.stringify(corps) : undefined, cache: "no-store" })
      .then(function (r) { return r.json().then(function (j) { if (!r.ok) throw new Error(j.error || "Erreur " + r.status); return j; }); });
  }
  function invite() {
    if (document.querySelector("[data-etab-invite]")) return;
    var d = document.createElement("div"); d.setAttribute("data-etab-invite", "1");
    d.style.cssText = CS + ";position:fixed;right:16px;bottom:16px;max-width:380px;z-index:9999;box-shadow:0 4px 24px #0008";
    d.innerHTML = "<b>Votre établissement</b><p>Indiquez-le pour que les analyses puissent être comparées par établissement (aucun nom d'élève).</p>" +
      '<input data-v maxlength="120" placeholder="Ex. : Saint-Gabriel" style="width:100%;box-sizing:border-box;padding:7px;border-radius:8px;border:1px solid var(--bord,#3c4043);background:transparent;color:inherit">' +
      '<p><label><input type="checkbox" data-p> J\'accepte que les chiffres de mes analyses, sans aucun nom d\'élève, soient regroupés par établissement. Modifiable à tout moment.</label></p>' +
      '<button data-ok style="cursor:pointer;padding:7px 14px;border-radius:8px">Enregistrer</button> <button data-plus-tard style="cursor:pointer;padding:7px 14px;border-radius:8px;background:transparent;color:inherit;border:1px solid var(--bord,#3c4043)">Plus tard</button><p data-m style="color:#f87171"></p>';
    d.querySelector("[data-plus-tard]").onclick = function () { d.remove(); };
    d.querySelector("[data-ok]").onclick = function () {
      var v = d.querySelector("[data-v]").value.trim(); if (!v) return;
      api("/api/etablissement", { etablissement: v, partageAnalyses: d.querySelector("[data-p]").checked }).then(function () { d.remove(); }).catch(function (e) { d.querySelector("[data-m]").textContent = e.message; });
    };
    document.body.appendChild(d);
  }
  function liste() {
    api("/api/admin/etablissements").then(function (j) {
      var o = document.createElement("div"); o.setAttribute("data-etab-liste", "1");
      o.style.cssText = "position:fixed;inset:0;background:#000a;z-index:10000;overflow:auto;padding:24px";
      o.innerHTML = '<div style="' + CS + ';max-width:760px;margin:auto"><div style="display:flex;justify-content:space-between"><h3 style="margin:0">Établissement des enseignants</h3><button data-fermer style="cursor:pointer">Fermer</button></div><datalist id="etab-l">' + j.etablissements.map(function (x) { return '<option value="' + esc(x) + '">'; }).join("") + "</datalist><table style='width:100%;margin-top:12px'>" +
        j.enseignants.map(function (x) { return "<tr><td>" + esc(x.nom || x.email) + "<br><small>" + esc(x.email) + (x.partageAnalyses ? " · accord de partage" : " · pas d'accord") + '</small></td><td><input list="etab-l" data-uid="' + esc(x.uid) + '" value="' + esc(x.etablissement) + '" maxlength="120" style="padding:6px;border-radius:8px;border:1px solid var(--bord,#3c4043);background:transparent;color:inherit"></td></tr>'; }).join("") + "</table><p data-m></p></div>";
      o.querySelector("[data-fermer]").onclick = function () { o.remove(); };
      o.addEventListener("change", function (ev) {
        var uid = ev.target.getAttribute("data-uid"); if (!uid) return;
        api("/api/admin/etablissements", { uid: uid, etablissement: ev.target.value }).then(function () { o.querySelector("[data-m]").textContent = "Enregistré."; }).catch(function (e) { o.querySelector("[data-m]").textContent = e.message; });
      });
      document.body.appendChild(o);
    }).catch(function () {});
  }
  function bouton() {
    if (!ADMIN || document.querySelector("[data-etab-bouton]")) return;
    var bs = document.querySelectorAll("button"), ref = null;
    for (var i = 0; i < bs.length; i++) if ((bs[i].textContent || "").trim() === "Établissement") ref = bs[i];
    if (!ref) return;
    var b = ref.cloneNode(false); b.setAttribute("data-etab-bouton", "1"); b.textContent = "Établissements des enseignants"; b.className = ref.className.replace(/\bactif\b/, "").trim();
    b.onclick = function (ev) { ev.preventDefault(); ev.stopPropagation(); liste(); };
    ref.parentNode.insertBefore(b, ref.nextSibling);
  }
  function tour() {
    if (!AUTH) return;
    if (!DEMANDE) {
      DEMANDE = true;
      api("/api/etablissement").then(function (j) { if (!j.etablissement) invite(); }).catch(function () {});
      api("/api/admin/etablissements").then(function () { ADMIN = true; }).catch(function () {});
    }
    bouton();
  }
  setInterval(tour, 1500);
})();
