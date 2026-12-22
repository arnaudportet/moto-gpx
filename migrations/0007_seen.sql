-- dernière visite de chaque compte (mise à jour au plus toutes les 10 minutes), pour les statistiques du gestionnaire
ALTER TABLE users ADD COLUMN seen INTEGER;
