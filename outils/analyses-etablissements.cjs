// Suivi : comparaison des analyses par établissement (lecture seule, chiffres seulement).
// À charger comme analyses-suivi.cjs : require("./analyses-etablissements.cjs")(app, { exigerEnseignant, route, ensDe, db })
// Source : l'instantané quotidien déjà écrit par analyses-suivi.cjs (collection analyses_historique : aucun nom, ids d'élèves jamais renvoyés).
// Seuls les enseignants qui ont donné leur accord (enseignants/{uid}.partageAnalyses === true) et renseigné leur établissement comptent.
// Un établissement n'est montré que s'il compte au moins SEUIL_ENSEIGNANTS enseignants (sauf à l'administrateur, qui le voit marqué « petit »).
const SEUIL_ENSEIGNANTS = 3;
const moy = (a) => (a.length ? a.reduce((s, x) => s + x, 0) / a.length : null);
const arrondi = (x) => (x === null ? null : Math.round(x * 10) / 10);

async function dernierInstantane(db, uid) {
  for (let j = 0; j < 14; j++) {
    const jour = new Date(Date.now() - j * 864e5).toISOString().slice(0, 10);
    const d = await db.doc(`analyses_historique/${uid}_${jour}`).get();
    if (d.exists) return d.data();
  }
  return null;
}

// Chiffres d'un instantané : paire = [élève, exercice, essais, premier, meilleur, dernier, nbNotes, …, échecs(13), abandons(14)].
function chiffres(inst) {
  const exos = Array.isArray(inst.exercices) ? inst.exercices : [];
  let paires = [];
  try { paires = JSON.parse(inst.paires || "[]"); } catch {}
  const par = {};
  for (const p of paires) {
    const app = String(exos[p[1]] || "").split("|")[0] || "autre";
    const x = par[app] || (par[app] = { essais: 0, notees: 0, premiers: [], meilleurs: [], gains: [], rates: 0, repris: 0 });
    x.essais += p[2] || 0;
    if (p[3] === null || p[3] === undefined) continue;
    x.notees++; x.premiers.push(p[3]); x.meilleurs.push(p[4]);
    if (p[6] >= 2 && p[3] < 100) x.gains.push((p[4] - p[3]) / (100 - p[3]));
    if (p[3] < 60) { x.rates++; if (p[2] > 1) x.repris++; }
  }
  return { eleves: Array.isArray(inst.eleves) ? inst.eleves.length : 0, par };
}

module.exports = function (app, ctx) {
  const cache = { at: 0, data: null };
  async function calculer() {
    const ens = await ctx.db.collection("enseignants").where("partageAnalyses", "==", true).select("etablissement").get();
    const groupes = new Map();
    for (const d of ens.docs) {
      const etab = String(d.get("etablissement") || "").trim();
      if (etab) (groupes.get(etab) || groupes.set(etab, []).get(etab)).push(d.id);
    }
    const sortie = [];
    for (const [etab, uids] of groupes) {
      const apps = {};
      let eleves = 0, avecDonnees = 0;
      for (const uid of uids) {
        const inst = await dernierInstantane(ctx.db, uid);
        if (!inst) continue;
        avecDonnees++;
        const c = chiffres(inst);
        eleves += c.eleves;
        for (const [a, x] of Object.entries(c.par)) {
          const t = apps[a] || (apps[a] = { essais: 0, notees: 0, premiers: [], meilleurs: [], gains: [], rates: 0, repris: 0 });
          t.essais += x.essais; t.notees += x.notees; t.rates += x.rates; t.repris += x.repris;
          t.premiers.push(...x.premiers); t.meilleurs.push(...x.meilleurs); t.gains.push(...x.gains);
        }
      }
      sortie.push({
        etablissement: etab, enseignants: uids.length, avecDonnees, eleves,
        apps: Object.fromEntries(Object.entries(apps).map(([a, t]) => [a, {
          essais: t.essais, exercicesNotes: t.notees,
          premierEssai: arrondi(moy(t.premiers)), meilleurEssai: arrondi(moy(t.meilleurs)),
          gainRelatif: t.gains.length ? arrondi(moy(t.gains) * 100) : null,
          repriseApresEchec: t.rates ? arrondi((t.repris / t.rates) * 100) : null,
        }])),
      });
    }
    return sortie.sort((a, b) => a.etablissement.localeCompare(b.etablissement));
  }
  app.get("/api/analyses/etablissements", ctx.exigerEnseignant(), ctx.route(async (req, res) => {
    res.set("Cache-Control", "no-store");
    if (!cache.data || Date.now() - cache.at > 10 * 6e4 || req.query.frais === "1") { cache.data = await calculer(); cache.at = Date.now(); }
    const admin = ctx.ensDe(req).isAdmin;
    const liste = cache.data.map((x) => ({ ...x, petit: x.enseignants < SEUIL_ENSEIGNANTS })).filter((x) => admin || !x.petit);
    res.json({ seuil: SEUIL_ENSEIGNANTS, etablissements: liste });
  }));
};
module.exports.chiffres = chiffres;
