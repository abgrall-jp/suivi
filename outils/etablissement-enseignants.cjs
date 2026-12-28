// Suivi : établissement de l'enseignant et accord de partage des analyses (même logique que server.ts, en module).
// À charger : require("./etablissement-enseignants.cjs")(app, { exigerEnseignant, route, ensDe, fiche, db })
const nettoyer = (v) => String(v ?? "").replace(/\s+/g, " ").trim().slice(0, 120);
module.exports = function (app, ctx) {
  app.get("/api/etablissement", ctx.exigerEnseignant(), ctx.route(async (req, res) => {
    const f = await ctx.fiche(ctx.ensDe(req));
    res.set("Cache-Control", "no-store");
    res.json({ etablissement: String(f.etablissement || ""), partageAnalyses: f.partageAnalyses === true });
  }));
  app.post("/api/etablissement", ctx.exigerEnseignant(), ctx.route(async (req, res) => {
    const e = ctx.ensDe(req), etablissement = nettoyer(req.body?.etablissement);
    await ctx.fiche(e);
    await ctx.db.doc(`enseignants/${e.uid}`).set({ etablissement, partageAnalyses: req.body?.partageAnalyses === true, etablissementPar: "enseignant", etablissementLe: new Date().toISOString() }, { merge: true });
    res.json({ ok: true, etablissement });
  }));
  app.get("/api/admin/etablissements", ctx.exigerEnseignant(), ctx.route(async (req, res) => {
    if (!ctx.ensDe(req).isAdmin) return res.status(403).json({ error: "Réservé à l'administrateur." });
    const snap = await ctx.db.collection("enseignants").select("email", "nom", "etablissement", "partageAnalyses").get();
    const enseignants = snap.docs.map((d) => ({ uid: d.id, email: String(d.get("email") || ""), nom: String(d.get("nom") || ""), etablissement: String(d.get("etablissement") || ""), partageAnalyses: d.get("partageAnalyses") === true }))
      .sort((a, b) => a.email.localeCompare(b.email));
    res.json({ enseignants, etablissements: [...new Set(enseignants.map((x) => x.etablissement).filter(Boolean))].sort() });
  }));
  app.post("/api/admin/etablissements", ctx.exigerEnseignant(), ctx.route(async (req, res) => {
    if (!ctx.ensDe(req).isAdmin) return res.status(403).json({ error: "Réservé à l'administrateur." });
    const uid = String(req.body?.uid || "");
    if (!uid || uid.includes("/")) return res.status(400).json({ error: "Enseignant manquant." });
    const ref = ctx.db.doc(`enseignants/${uid}`);
    if (!(await ref.get()).exists) return res.status(404).json({ error: "Enseignant introuvable." });
    const etablissement = nettoyer(req.body?.etablissement);
    await ref.set({ etablissement, etablissementPar: "administrateur", etablissementLe: new Date().toISOString() }, { merge: true });
    res.json({ ok: true, etablissement });
  }));
};
