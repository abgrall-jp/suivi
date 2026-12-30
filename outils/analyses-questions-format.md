# Analyses de Suivi : choix « Je réponds / Je questionne » (état du 30/12)

## Ce que Suivi lit
Chaque application (Séquenceur, Edubot, Eval IA) doit exposer, derrière la clé de liaison de Suivi (comme `/api/suivi/sessions`) :

`GET /api/suivi/questions?email=<enseignant>` → les lignes de `questionsEleves` de CET enseignant, SANS nom d'élève :

```json
{ "questions": [{ "seanceId": "…", "seance": "titre de la séance", "classe": "401", "eleveId": "…", "itemId": "…",
  "choix": "reponds | questionne | les_deux", "reponseCorrecte": true, "date": "ISO",
  "question": { "niveau": "factuelle|procedurale|conceptuelle|metacognitive", "evolution": "premiere|monte|stable|baisse", "date": "ISO" } }] }
```
`question` est null quand `choix = reponds`. Le texte de la question, `gain` et `eleveNom` ne sont pas demandés (le barème n'est pas validé ; le nom n'a rien à faire dans Suivi).

## Ce que Suivi renvoie à l'écran : `GET /api/analyses/questions`
`seances[]` (par application, séance, classe : élèves, part des choix, part des questions qui montent de niveau, réussite à la réponse classique selon le choix) et `sequences[]` (début/fin de séquence par application et classe, première et dernière question de chaque élève, comparées à lui-même seulement). Rien n'est renvoyé sous 5 élèves. Aucun identifiant d'élève ni texte de question ne sort de Suivi.

## État
- Suivi (`outils/analyses-questions.cjs` + `.js`) : prêt, testé hors ligne, NON installé.
- Applications : route `/api/suivi/questions` à ajouter (demandée au fil « Valoriser les questions »).
