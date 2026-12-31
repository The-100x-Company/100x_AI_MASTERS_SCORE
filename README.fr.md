# Tu AI Score by The 100x Co

[English](README.md) · [Español](README.es.md) · [Português](README.pt.md) · **Français**

Tu AI Score est un mod de Claude Code qui mesure à quel point chaque personne utilise bien Claude et le présente sous forme de score, de niveau et de carte de points forts. Le score est calculé sur l'ordinateur de la personne. Ce qui va au classement y est d'abord chiffré. Les prompts ne sont jamais envoyés.

Il tourne dans Claude Code (terminal et onglet **Code** de l'app de bureau). Il lit aussi Cowork sur l'ordinateur et, si vous le demandez, l'export de votre chat claude.ai.

> Cette page décrit la 0.12. La 0.12 est **en revue, non publiée**.

![Mon niveau : score, niveau réel face au niveau du moment, ADN de talent et Spiderweb Charts](docs/img/ai-score-my-level.png)

![Classement de l'équipe avec filtre par niveau et colonnes niveau réel, niveau du moment, ADN et profil](docs/img/ai-score-ranking.png)

![Vue 100x : organisations comparées](docs/img/ai-score-100x-organizations.png)

## Ouvert à tous (depuis la 0.9.0)

Aucune clé ni aucun code pour commencer. Installez le plugin et vous avez votre propre score. Une entreprise active son classement tout de suite : un Owner ou un Admin le crée dans `/masters`. Une personne seule envoie la copie pour 100x et une enveloppe qu'elle seule peut ouvrir. Détails : [guide d'installation](docs/0C_INSTALAR_X100_MASTERS_OTRA_EMPRESA_EN.md) (en anglais).

## Nouveautés de la 0.12 (en revue, non publiée)

- **Évolution :** graphiques en aires empilées dans le temps sur chaque graphique de Mon niveau, du classement de l'entreprise et de 100x. Il faut deux jours de données.
- **Domaines métier dans le temps :** Occupation et Expertise, un graphique chacun. Un clic sur un domaine montre ses sous-domaines.
- **Courbe en cloche :** une surface 3D dans le temps.
- **Classement :** une icône par colonne, 15 lignes au départ.
- **Impact :** résultats métier comparés à leur propre valeur de départ. En publier un demande un changement côté serveur (`0016`) en attente d'approbation.
- **Tout Claude :** Claude Code, Cowork et l'export du chat claude.ai comptent.
- **Bande :** un nouveau message toutes les 20 minutes.
- **Artefact privé :** votre page s'ouvre depuis le cloud ou votre téléphone.

Les semaines passées des autres personnes dans Évolution demandent un changement côté serveur (`0017`) en attente d'approbation.

## Ce qu'il mesure

- **41 métriques en 4 catégories**, chacune notée sur une échelle de séniorité allant de « sans preuve » à « référence » et convertie en score de 0 à 100. Pondérations : usage de l'outil 30 %, structuration et élaboration 30 %, systématisation et récursivité 20 %, valeur métier 20 %.
  - *Outil :* combien et jusqu'où vous utilisez Claude (fréquence, journée, profondeur, variété, skills, connecteurs, bureau, mobile, artefacts, cloud).
  - *Structure :* comment vous cadrez et conduisez le travail (objectif, contexte, critères de fin, exceptions, questions, vérification).
  - *Système :* si vous transformez ce que vous faites en système (mémoire, SOP, commandes, boucles, automatisations, agents).
  - *Valeur :* si vous travaillez sur ce qui fait avancer l'entreprise (KPI, cibles, point de départ, retour, priorité, bouclage).
- **Qui note quoi.** Le code compte ce qui se compte (20 métriques). Haiku lit chaque fenêtre de 10 prompts et Sonnet fait une évaluation complète une fois par jour et rédige les recommandations (les 21 autres métriques). Les deux passent par la propre session Claude de la personne.
- **Dix niveaux nommés** pour le score de 0 à 100.
- **Niveau réel et niveau du moment.** Le *niveau réel* est le plus haut atteint sur au moins 10 jours parmi les 60 derniers, dont 3 dans une même période de 15 jours consécutifs ; il reste acquis 180 jours, donc des vacances ne le font pas baisser. Le *niveau du moment* suit votre activité récente.
- **Domaines métier.** 8 domaines et 44 sous-domaines (growth et marketing, ventes et revenus, produit et design, ingénierie et données, opérations, talents, finance et juridique, R&D). Chaque sous-domaine reçoit deux lectures sur tout votre historique : *Occupation* (faites-vous ce type de travail) et *Expertise* (pensez-vous comme quelqu'un de ce domaine). Elles montrent si vous êtes spécialiste ou généraliste.
- **ADN de talent.** 11 archétypes (10 plus Learner) ; votre ADN est le duo qui vous décrit le mieux, avec un partenaire idéal et un maître idéal dans votre équipe.
- **Coups de pouce** rédigés par Sonnet une fois par jour sur le travail de la veille. La bande au-dessus du prompt change de message toutes les 20 minutes.
- **Tout Claude.** Claude Code compte en direct. Cowork compte une fois par jour. Le chat et les projets comptent si vous ajoutez votre export. Ajouter une source ne fait jamais baisser un chiffre. Claude in Chrome et Office ne comptent pas.

## Commandes

| Commande | Ce qu'elle fait |
|---|---|
| `/masters` | Ouvre votre panneau. |
| `/masters report` | Ouvre la page complète dans le navigateur. |
| `/masters chat [chemin du ZIP]` | Ajoute votre chat claude.ai depuis votre export. `/masters chat remove` le retire. |
| `/masters artefacto no` | Arrête l'artefact privé. `/masters artefacto` le relance. |
| `/masters-empresa [all\|organization\|anonymous] [nom]` | Owner ou Admin : crée le classement ou copie la ligne de l'équipe. Aussi `managed` et `domains`. |
| `/masters-llave [clé] [todo\|organizacion\|anonimo]` | Enregistre la clé de l'entreprise. Sans rien : d'où la clé est lue. |
| `/masters-datos [100x anonimo\|todo]` | Montre le dernier envoi. Une personne seule choisit ce que 100x voit. |
| `/masters-pausa [estado]` | Arrête ou reprend les envois. |
| `/masters-enlazar [code\|salir\|oculto\|visible]` | Relie vos comptes, 2 au plus. |
| `/masters-visores [e-mails]` | Owner ou Admin : qui d'autre voit toute l'organisation. |

## Confidentialité et chiffrement

- **Les prompts ne sont jamais envoyés.** Ni leur texte, ni des phrases isolées. Un modèle Claude, via votre propre session, lit des extraits pour les noter, comme pour tout message envoyé à Claude.
- **Cowork est lu une fois par jour** sur votre ordinateur.
- **Le chat Claude n'est lu que si vous le demandez.** `/masters chat` lit l'export officiel de claude.ai que vous téléchargez. Il est lu sur votre ordinateur et la copie décompressée est effacée. Votre ZIP reste.
- **Votre page est publiée comme votre artefact privé.** Une fois par jour, votre ordinateur la publie sur votre compte claude.ai. Vous seul pouvez l'ouvrir, tant que vous ne le partagez pas. Il n'est pas chiffré avec la clé de l'entreprise.
  - Il contient votre propre vue : vos conseils et les résultats métier que vous avez publiés. Il ne contient pas les notes de la radiographie.
  - Il contient le classement que vous voyez déjà, sans les données réservées aux admins et sans l'onglet 100x.
  - Coupez-le avec `/masters artefacto no`. Un artefact existant reste jusqu'à ce que vous le supprimiez sur claude.ai.
  - Non vérifié sur un compte réel.
- **Ce qui va au serveur est chiffré sur votre ordinateur** (XChaCha20-Poly1305). Une entreprise utilise la clé de l'entreprise. Une personne seule utilise une clé personnelle. Le serveur stocke du texte chiffré.
- **100x reçoit sa propre copie**, chiffrée avec la clé publique de 100x. La copie ne se coupe pas. `/masters-pausa` arrête tous les envois.
  - `todo` (par défaut) : organisation, votre nom (après l'avis) et scores.
  - `organizacion` : organisation et scores, sans nom.
  - `anonimo` : scores, sans organisation et sans nom.
  - Scores veut dire : un pseudonyme stable, score, niveau, métriques, catégories, niveau réel, ADN de talent, expertise par domaine, leur historique (score, niveau réel, catégories), le score combiné des comptes reliés et la date.
  - Elle ne contient jamais d'e-mail, de résumé, de conseils, de consommation, d'occupation ni de phrases.
  - Une entreprise : la personne qui la crée choisit pour tous. Une personne seule : `/masters-datos 100x anonimo` ou `/masters-datos 100x todo`.
- **Le résumé et les conseils ne sont pas envoyés au serveur.** Les owners et admins ne reçoivent que la consommation de jetons du mod et le rôle.
- **Les résultats métier** n'arrivent à l'entreprise que lorsque vous les publiez, chiffrés avec la clé de l'entreprise.
- **Les e-mails ne sortent jamais.** La base identifie la personne par un HMAC calculé avec la clé. Impossible de l'inverser sans cette clé. Le domaine de l'e-mail reste en clair.
- **En clair :** identifiant et nom de l'entreprise, l'identifiant HMAC de la personne, outil (`claude-code`), dates, version du mod et identifiant de la clé.
- **Preuve de la clé à l'enregistrement.** La base conserve un vérificateur de la clé de l'entreprise, envoyé à la création de l'entreprise. Ce n'est pas la clé et il n'ouvre rien. Seule une installation qui prouve détenir la clé reçoit un jeton d'accès.
- **Une clé par organisation.** Un ordinateur avec des comptes de deux entreprises chiffre chaque compte avec la clé de sa propre organisation.

Le contrat : [docs/0A_DISENO_CIFRADO_X100_MASTERS_070.md](docs/0A_DISENO_CIFRADO_X100_MASTERS_070.md) (en espagnol).

## Installation

Il faut Claude Code 2.1.275 ou ultérieur (la version que `claude plugin validate` indique pour ce type d'installation).

**Avant de coller :** si votre organisation vous fournit déjà le mod via Managed settings, ne collez pas la ligne. Vous auriez le mod deux fois.

**Une personne.** Collez cette ligne dans Claude Code (terminal ou onglet Code de l'app). Pas besoin de `git`.

```text
Install Tu AI Score: run claude plugin install x100-masters --marketplace https://raw.githubusercontent.com/The-100x-Company/100x_AI_MASTERS_SCORE/release/instala/marketplace.json (instead of "claude" use the executable in the CLAUDE_CODE_EXECPATH variable, if it is set) and then tell me to open a new session and type /masters.
```

Vous pouvez ignorer l'avis «1 userConfig option not yet set».

**Votre entreprise.** Un Owner ou un Admin installe avec la ligne ci-dessus, tape `/masters` et choisit ce que 100x voit. Le mod crée la clé sur cet ordinateur et copie la ligne de l'équipe. Chaque personne colle cette ligne et entre dans le classement.

**Sans que personne ne colle rien** (Team ou Enterprise). L'Owner clique sur "Copy the JSON for claude.ai" et l'ajoute dans **Organization settings > Claude Code > Managed settings**. Ne supprimez pas les réglages déjà présents.

- La ligne de l'équipe contient la clé de l'entreprise. Envoyez-la par un canal privé et gardez-la dans votre gestionnaire de mots de passe.
- La ligne reste dans l'historique de la conversation où elle est collée. Supprimez ensuite cette conversation.
- Un compte personnel n'entre pas seul dans le classement de l'entreprise : la personne clique sur "Join with this account".
- Nouvelle version : le mod prévient et se met à jour en un clic. Avec Managed settings elle arrive toute seule.

Les versions précédentes ont été testées avec Claude Code 2.1.332 et 2.1.358 sous Windows. Non vérifié : macOS, l'installation en une ligne depuis la branche publiée, l'artefact sur un compte réel.

## Langues

Dans cette version le mod parle espagnol et anglais. Il choisit la langue d'après le réglage de langue de Claude et celle du système, avec l'espagnol en repli. Le panneau, le portail, la bande au-dessus du prompt et les coups de pouce la suivent. Portugais et français : bientôt, sans date. Qui a un système dans une autre langue voit le mod en espagnol.

## Limites connues

- Il lit Claude Code, Cowork et l'export du chat. Il ne peut pas lire claude.ai tout seul. Claude in Chrome et Office ne comptent pas.
- Les formats de Cowork et de l'export du chat ne sont pas documentés. Non vérifié avec une session réelle ni un export réel.
- Le mobile et le cloud ne se voient que par traces locales : jours avec des sessions pilotées par Remote Control, et sessions cloud, routines et tâches planifiées lancées ou gérées depuis cet ordinateur. Sans trace, la métrique affiche « non mesuré » et reste hors de la moyenne.
- Le domaine et le rôle d'owner ou d'admin sont déclarés par le mod. La base ne peut pas les vérifier auprès d'Anthropic. Qui s'enregistre sans la clé de l'entreprise reçoit des enveloppes qu'il ne peut pas ouvrir.
- Qui détient la clé de l'entreprise lit tout ce qui concerne cette entreprise. Elle ne se transmet que par un canal privé.
- Les listes que charge 100x (individus acceptés, admins, profils rattachés) utilisent le SHA-256 simple de chaque e-mail : qui connaît un e-mail peut vérifier s'il figure dans ces listes. À chaque enregistrement le serveur reçoit ce hash simple uniquement pour le chercher et ne le conserve pas.
- `claude --safe-mode` désactive tous les mods.

## Questions fréquentes

**Mon manager voit-il mes prompts ?** Non. Les prompts ne sont jamais envoyés. Votre manager voit ce que voit n'importe qui dans le classement de l'entreprise : score, niveaux, ADN et profil. Les owners et admins voient en plus les graphiques de l'équipe et le détail de chaque personne. Ils ne reçoivent ni votre résumé ni vos conseils.

**Que voit 100x ?** Sa propre copie, au niveau choisi : `todo` (par défaut, avec votre nom), `organizacion` ou `anonimo`. Voir Confidentialité.

**Que se passe-t-il si nous perdons la clé ?** Les données déjà envoyées deviennent illisibles pour toujours. Un Owner peut relire la clé dans Managed settings. Si elle n'existe plus nulle part, l'admin crée une nouvelle clé (`k2`), elle est partagée comme d'habitude et chaque ordinateur renvoie son historique local. L'historique du serveur est perdu. Exception : si 100x a inscrit votre entreprise par la voie du zip, 100x a créé la clé et en garde une copie. Détails dans le guide 0C, section « Recovering the key ».

**Cela fonctionne-t-il avec plusieurs comptes ou organisations sur un même ordinateur ?** Oui. Chaque compte utilise la clé de sa propre organisation.

**Que fait le rattachement de comptes ?** `/masters-enlazar` réunit jusqu'à 2 comptes d'une personne en un score combiné. Vos ordinateurs le calculent. Votre entreprise le voit, sauf si vous tapez `/masters-enlazar oculto`.

**Comment le désinstaller ?**

- Installé avec la ligne : `claude plugin uninstall x100-masters@ai-score`.
- Fourni par Managed settings : un Owner retire `x100-masters@ai-score` (ou `x100-masters@ism-mods` dans les anciennes configurations) et `X100_SCORE_KEY`. On ne peut pas le couper depuis son ordinateur.
- Importé en zip dans claude.ai (`x100-masters@synced`) : un Owner y retire le plugin.
- Pour retirer la clé enregistrée, supprimez `~/.claude/x100-score-keys.json`. Pour retirer l'artefact, supprimez-le sur claude.ai.

## Development

Utilisez le CLI fourni avec l'app de bureau (le `claude` du terminal doit être en 2.1.286 ou ultérieur) :

```powershell
claude plugin validate .
claude plugin test plugins/x100-masters
python -I scripts/build.py --check
```

Publier une version : augmentez `version` dans `plugins/<mod>/.claude-plugin/plugin.json`, faites un commit sur `main`, puis lancez `.\scripts\0A_PUBLICAR.ps1 -Mod <mod>`. Il vérifie, pousse `main`, déplace `release` et pose le tag `<mod>-v<version>`. Les ordinateurs la reçoivent à leur session suivante ou avec `/reload-plugins`. Sans nouvelle version personne ne se met à jour. `release` est la production : protégez-la sur GitHub.

Le JSON de Managed settings ne porte pas de version et ne change jamais : [deploy/managed-settings.ism-mods.json](deploy/managed-settings.ism-mods.json) est le générique, et ceux de [100x](deploy/managed-settings.100x.json) et d'[ISMO](deploy/managed-settings.ismo.json) sont prêts à ajouter à Managed settings une fois la clé copiée depuis Bitwarden. Ajoutez-les ; ne supprimez pas l'existant.

<sub>Autres mods de ce dépôt</sub>

| <sub>Mod</sub> | <sub>Ce qu'il fait</sub> |
|---|---|
| <sub>`x100-org-badge`</sub> | <sub>Affiche `ISMO` dans la bande au-dessus du prompt et parmi les étiquettes de mode.</sub> |
| <sub>`x100-solo-resultado`</sub> | <sub>Réponses en quatre parties (étapes, résultats, alertes, prochaines actions) et fil sans étapes. `/solo-resultado` le coupe par session.</sub> |
