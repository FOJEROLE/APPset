 Points d'attention / Affinements possibles
Performance des tests d'intégration avec Testcontainers

Lancer PostgreSQL, NATS et Redis pour chaque suite peut devenir lent (plusieurs minutes) si mal géré.

Recommandation : Utiliser le reuse de conteneurs de Testcontainers (mode withReuse(true)) ou exécuter les tests d'intégration en parallèle par module. Prévoir une étape de CI dédiée aux tests longs.

Pact Broker

Nécessite une infrastructure dédiée (le broker, stockage des contrats).

Pour la V1 : On peut démarrer avec le broker open source auto-hébergé ou utiliser pactflow (SaaS) pour simplifier. À préciser dans le plan d'implémentation.

Tests E2E avec Playwright

Excellents pour les parcours critiques, mais peuvent devenir flaky (timing, réseau) sans discipline.

Bonne pratique : Les exécuter sur un environnement dédié (staging), avec des retries automatiques en CI, et ne pas bloquer le merge si un E2E échoue de manière isolée (analyse manuelle requise).

k6 pour les tests de charge

1000 utilisateurs simultanés est une bonne cible de validation.

Précision : Ces tests sont généralement exécutés périodiquement (ex: avant chaque release) plutôt qu'à chaque PR, pour éviter de surcharger l'infra de test.

Chaos testing en V1 minimal

La documentation manuelle des scénarios est suffisante pour démarrer.

On peut automatiser quelques vérifications simples dans les tests d'intégration (ex: await pgContainer.stop(); await sleep(1000); await expect(db.query).resolves... pour tester la reconnexion).

SonarQube self-hosted

Ajoute une charge opérationnelle (maintenance du serveur).

Alternative V1 : Utiliser les intégrations natives GitHub/GitLab (Code Scanning, Quality) ou SonarCloud (SaaS gratuit pour OSS). Pour un projet privé, SonarCloud est payant mais évite l'infra.

🔵 Cohérence avec l'architecture globale
Les tests RLS valident directement la couche 6 (Données) de la section Sécurité.

Les tests de contrat valident la communication inter-services définie en Section 2.

L'outillage de scan (Trivy, Semgrep) est aligné avec les exigences de la couche 5 (Applicative) et couche 10 (Observabilité).

La pyramide de tests est parfaitement adaptée à une architecture en microservices avec isolation forte.