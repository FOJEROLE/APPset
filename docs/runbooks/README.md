# Runbooks

Procédures opérationnelles pour l'administration et l'incident response.

## Organisation

Chaque runbook est un fichier markdown nommé par procédure, par exemple :

- `incident-cell-unreachable.md`
- `tenant-provisioning-failure.md`
- `rollback-deployment.md`

Chaque runbook suit la structure :

1. **Symptômes** : comment détecter ce cas
2. **Impact** : qui est affecté, quelle sévérité
3. **Diagnostic** : commandes/dashboards à consulter
4. **Mitigation** : actions immédiates pour stopper la crise
5. **Résolution** : actions pour résoudre la cause racine
6. **Post-mortem** : template de debrief

Les runbooks seront écrits au fil de l'eau à partir du Plan 3 (premier flux fonctionnel).
