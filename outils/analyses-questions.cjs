// Suivi : Analyses, choix « Je réponds / Je questionne » (lecture seule, agrégats).
// À charger : require("./analyses-questions.cjs")(app, { exigerEnseignant, route, ensDe, fiche, appParId, porte })
// Source : la « porte de liaison » de chaque application, GET /api/suivi/questions?email=… (à installer côté application),
// qui renvoie les lignes de la collection questionsEleves de CET enseignant, sans nom d'élève :
//   { questions: [{ seanceId, seance, classe, eleveId, itemId, choix, reponseCorrecte, date, question: { texte, niveau, evolution, gain } | null }] }
// Aucune ligne, aucun identifiant d'élève ni texte n'est conservé ici : seuls des agrégats sortent.
const NIVEAUX = ["factuelle", "procedurale", "conceptuelle", "metacognitive"];
const APPS = ["sequenceur", "evalia", "edubot"];
const SEUIL = 5;

/** lignes : [{app, seanceId, seance, classe, eleveId, choix, reponseCorrecte, date, question}] -> agrégats par application, séance et classe. */
function agreger(lignes, seuil = SEUIL) {
  const groupes = new Map();
  for (const l of lignes) {
    const cle = [l.app, l.seanceId, l.classe].join("|");
    (groupes.get(cle) || groupes.set(cle, []).get(cle)).push(l);
  }
  const seances = [];
  for (const g of groupes.values()) {
    const eleves = new Set(g.map((l) => l.eleveId));
    const choix = { reponds: 0, questionne: 0, deux: 0 };
    for (const l of g) { if (l.choix === "reponds") choix.reponds++; else if (l.choix === "questionne") choix.questionne++; else if (l.choix === "les_deux") choix.deux++; }
    const avec = g.filter((l) => l.question && NIVEAUX.includes(l.question.niveau));
    const evol = avec.filter((l) => ["monte", "stable", "baisse"].includes(l.question.evolution));
    const taux = (liste) => (liste.length ? Math.round((100 * liste.filter((l) => l.reponseCorrecte === true).length) / liste.length) : null);
    const deux = g.filter((l) => l.choix === "les_deux" && typeof l.reponseCorrecte === "boolean"), reponds = g.filter((l) => l.choix === "reponds" && typeof l.reponseCorrecte === "boolean");
    const ok = eleves.size >= seuil;
    seances.push({
      app: g[0].app, seanceId: g[0].seanceId, seance: g[0].seance || "Séance", classe: g[0].classe, n: eleves.size, items: g.length,
      choix: ok ? choix : null,
      questionsMontent: ok && evol.length ? Math.round((100 * evol.filter((l) => l.question.evolution === "monte").length) / evol.length) : null,
      reussite: ok && deux.length >= seuil && reponds.length >= seuil ? { deux: taux(deux), reponds: taux(reponds) } : null,
    });
  }
  seances.sort((a, b) => (a.app + a.classe + a.seance).localeCompare(b.app + b.classe + b.seance));
  return seances;
}

/** Début / fin de séquence : première et dernière question de chaque élève sur toutes les séances d'une application et d'une classe
 *  (chaque élève n'est comparé qu'à lui-même, jamais aux autres). Affiché si au moins `seuil` élèves ont posé 2 questions ou plus. */
function niveauxParClasse(lignes, seuil = SEUIL) {
  const groupes = new Map();
  for (const l of lignes) if (l.question && NIVEAUX.includes(l.question.niveau)) { const c = l.app + "|" + l.classe; (groupes.get(c) || groupes.set(c, []).get(c)).push(l); }
  const sortie = [];
  for (const [c, g] of groupes) {
    const parEleve = new Map();
    for (const l of g) (parEleve.get(l.eleveId) || parEleve.set(l.eleveId, []).get(l.eleveId)).push(l);
    const debut = {}, fin = {}; NIVEAUX.forEach((k) => { debut[k] = 0; fin[k] = 0; });
    let n = 0;
    for (const qs of parEleve.values()) {
      if (qs.length < 2) continue;
      qs.sort((a, b) => String(a.question.date || a.date || "").localeCompare(String(b.question.date || b.date || "")));
      debut[qs[0].question.niveau]++; fin[qs[qs.length - 1].question.niveau]++; n++;
    }
    if (n >= seuil) { const [app, classe] = c.split("|"); sortie.push({ app, classe, eleves: n, debut, fin }); }
  }
  return sortie.sort((a, b) => (a.app + a.classe).localeCompare(b.app + b.classe));
}

module.exports = function (app, ctx) {
  const cache = new Map();
  app.get("/api/analyses/questions", ctx.exigerEnseignant(), ctx.route(async (req, res) => {
    const e = ctx.ensDe(req);
    res.set("Cache-Control", "no-store");
    const hit = cache.get(e.uid);
    if (hit && Date.now() - hit.at < 10 * 6e4 && req.query.frais !== "1") return res.json(hit.data);
    const f = await ctx.fiche(e), lignes = [], messages = [];
    for (const id of APPS) {
      const a = ctx.appParId(id), email = f.apps?.[id]?.email;
      if (!a || !email) continue;
      try {
        const d = await ctx.porte(a, "/api/suivi/questions?email=" + encodeURIComponent(email));
        for (const q of Array.isArray(d.questions) ? d.questions : []) {
          if (!q || !q.eleveId || !q.seanceId) continue;
          // Edubot n'a pas de séance (seanceId vient du navigateur) : une ligne de résultats par classe.
          lignes.push({ app: id, seanceId: id === "edubot" ? "edubot" : String(q.seanceId), seance: id === "edubot" ? "Dialogues Edubot" : String(q.seance || ""), classe: String(q.classe || ""), eleveId: String(q.eleveId), choix: String(q.choix || ""), reponseCorrecte: q.reponseCorrecte, date: q.date || null,
            question: q.question ? { niveau: q.question.niveau, evolution: q.question.evolution, date: q.question.date } : null });
        }
      } catch (err) { messages.push((a.nom || id) + " : " + String(err?.message || err)); }
    }
    const data = { seuil: SEUIL, seances: agreger(lignes), sequences: niveauxParClasse(lignes), messages };
    cache.set(e.uid, { at: Date.now(), data });
    res.json(data);
  }));
};
module.exports.agreger = agreger;
module.exports.niveauxParClasse = niveauxParClasse;
