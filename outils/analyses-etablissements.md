# Comparaison des analyses par établissement : installation (non faite)

Sauvegarder d'abord `~/suivi/dist/server.cjs` et `~/suivi/dist/index.html` (copies `*.avant-etablissements-AAAAMMJJ`).

1. Copier `analyses-etablissements.cjs` dans `~/suivi/dist/` et `analyses-etablissements.js` dans `~/suivi/dist/` (servi à la racine comme `analyses-suivi.js`).
2. Dans `server.cjs`, juste après la ligne qui charge `analyses-suivi.cjs` (l. 945) : `require("./analyses-etablissements.cjs")(app, {exigerEnseignant, route, ensDe, db});`
3. Dans `index.html`, une ligne `<script src="/analyses-etablissements.js" defer></script>` après celle d'`analyses-suivi.js`.
4. `touch ~/suivi/tmp/restart.txt`.
5. Les champs `etablissement` et `partageAnalyses` (PR 16, `server.ts` et interface) doivent aussi être en ligne : sans eux, personne n'a d'établissement. Ils passent par le même procédé (module + une ligne), pas par le remplacement de `server.cjs`.

Lecture seule : aucune donnée d'élève n'est écrite ni modifiée. Retour arrière : recopier les sauvegardes et redémarrer.
