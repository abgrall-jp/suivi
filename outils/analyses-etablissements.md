# Comparaison des analyses par établissement : installation (non faite)

Sauvegarder d'abord `~/suivi/dist/server.cjs` et `~/suivi/dist/index.html` (copies `*.avant-etablissements-AAAAMMJJ`).

1. Copier dans `~/suivi/dist/` : `analyses-etablissements.cjs`, `analyses-etablissements.js`, `etablissement-enseignants.cjs`, `etablissement-enseignants.js`.
2. Dans `server.cjs`, juste après la ligne qui charge `analyses-suivi.cjs` (l. 945) :
   `require("./analyses-etablissements.cjs")(app, {exigerEnseignant, route, ensDe, db});`
   `require("./etablissement-enseignants.cjs")(app, {exigerEnseignant, route, ensDe, fiche, db});`
3. Dans `index.html`, deux lignes après celle d'`analyses-suivi.js` :
   `<script src="/analyses-etablissements.js" defer></script>` et `<script src="/etablissement-enseignants.js" defer></script>`
4. `touch ~/suivi/tmp/restart.txt`.

Aucune reconstruction de Suivi : le code de `server.ts` / `src/` de la PR 16 sert de référence, mais n'est pas installé.
Lecture et écriture limitées aux champs `etablissement` et `partageAnalyses` de `enseignants/{uid}` ; aucune donnée d'élève n'est écrite ni modifiée.
Retour arrière : recopier les sauvegardes et redémarrer.
