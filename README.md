# Suivi Véhicules

PWA personnelle, 100 % locale (IndexedDB), pour suivre entretien, réparations, frais et valeur de revente de ses véhicules.

- Bilan par véhicule : prix d'achat, coûts, valeur de revente estimée (modèle de décote âge/km/type/état), bénéfice ou perte, coût au km.
- Historique filtrable avec factures en pièces jointes, rappels par date ou kilométrage.
- Paramètres : thème et couleur, devise, affichage du bilan, seuils de rappel, catégories personnalisables, et réglage complet du modèle de décote (par type de véhicule, état, kilométrage, bonus d'entretien).
- Export / import JSON : seule sauvegarde, les données restent sur l'appareil.

```
npm install
npm run dev      # développement
npm test         # tests du modèle de valeur
npm run build    # production (dist/)
```

L'estimation de valeur n'est pas une cote officielle : `src/lib/valuation.ts` est isolé pour brancher plus tard une vraie source de cote.
