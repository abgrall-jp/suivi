# Format attendu par outils/analyses-questions.js (provisoire, à valider avec le fil « Valoriser les questions »)

`GET /api/analyses/questions` (enseignant connecté ; ses propres classes seulement) :

```json
{ "seuil": 5,
  "seances": [{ "app": "sequenceur|evalia|edubot", "seance": "Séance 4", "classe": "401", "n": 24,
    "choix": { "reponds": 12, "questionne": 3, "deux": 9 },
    "niveaux": { "debut": {"factuelle":14,"procedurale":6,"conceptuelle":3,"metacognitive":1}, "fin": {…} },
    "gainMoyen": 0.8,
    "reussite": { "deux": 78, "reponds": 64 } }],
  "meilleures": [{ "app": "…", "seance": "…", "niveau": "conceptuelle", "texte": "…" }] }
```
- `n` = élèves de la classe ayant fait la séance ; les parts ne sont affichées qu'à partir de `seuil`.
- `gainMoyen` = moyenne, sur les élèves, du changement de niveau par rapport à LEUR question précédente (jamais comparée aux autres).
- `reussite` = % de réussite à la réponse classique, selon le choix (corrélation).
- `meilleures` : textes de questions sans nom ni identifiant (donnée personnelle : à mentionner dans le « ? » et la mention RGPD).
- Aucun identifiant d'élève dans la réponse. Tant que la route renvoie 404, le bouton n'apparaît pas.

## Source des agrégats
Les agrégats ci-dessus se calculent côté serveur à partir des lignes d'enregistrement proposées dans `/mnt/project-files/analyse-globale/format-enregistrement-questions.md` (une ligne par item : app, seanceId, eleveId, classeId, etablissementId, periode, choix, question.niveau / evolution / gain, reponseCorrecte). Correspondances : `choix` = reponds | questionne | les_deux → `reponds` | `questionne` | `deux` ; `evolution` (monte/stable/baisse/premiere) → `gainMoyen` ; `reponseCorrecte` croisé avec `choix` → `reussite`. Aucun champ supplémentaire n'est nécessaire pour Suivi.
