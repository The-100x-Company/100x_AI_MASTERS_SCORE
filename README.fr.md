# AI Score by The 100x Company

[English](README.md) · [Español](README.es.md) · [Português](README.pt.md) · **Français**

AI Score est un mod de Claude Code qui mesure à quel point chaque personne utilise bien Claude et le présente sous forme de score, de niveau et de carte de points forts. Tout est calculé sur l'ordinateur de la personne et envoyé chiffré avec une clé qui appartient à son entreprise ; les prompts ne sortent jamais.

Il tourne dans Claude Code (terminal et onglet **Code** de l'app de bureau). Il ne touche ni l'onglet Chat, ni Cowork, ni claude.ai.

![Mon niveau : score, niveau réel face au niveau du moment, ADN de talent et Spiderweb Charts](docs/img/ai-score-my-level.png)

![Classement de l'équipe avec filtre par niveau et colonnes niveau réel, niveau du moment, ADN et profil](docs/img/ai-score-ranking.png)

![Vue 100x : organisations comparées avec des données anonymes](docs/img/ai-score-100x-organizations.png)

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
- **Coups de pouce quotidiens** rédigés par Sonnet sur le travail de la veille, centrés sur les habitudes qui font le plus bouger le score.

## Confidentialité et chiffrement

- **Les prompts ne quittent jamais l'ordinateur.** Ni leur texte, ni des phrases isolées. Un modèle Claude, via votre propre session, lit des extraits pour les noter, comme pour n'importe quel message que vous envoyez à Claude. Personne d'autre ne les reçoit.
- **Tout ce qui est envoyé est chiffré sur l'ordinateur** avec la clé de votre entreprise (XChaCha20-Poly1305). Le serveur ne stocke que du texte chiffré. Qui accède à la base, 100x compris, ne peut lire ni noms, ni scores, ni textes. Seul celui qui détient la clé de l'entreprise les ouvre.
- **Les e-mails ne sortent jamais.** La base identifie la personne par un HMAC calculé avec la clé de l'entreprise : impossible de l'inverser ou de le recalculer à partir d'un e-mail sans cette clé. Le domaine reste en clair.
- **Ce qui reste en clair :** identifiant de l'entreprise, l'identifiant HMAC de la personne, outil (`claude-code`), dates, version du mod et identifiant de la clé.
- **Preuve de la clé à l'enregistrement.** La base ne remet un jeton d'accès qu'à une installation qui prouve détenir la clé de l'entreprise (une preuve calculée avec la clé ; la clé n'est jamais envoyée). 100x charge un vérificateur de la clé de chaque entreprise (ce n'est pas la clé et il n'ouvre rien). Tant que le vérificateur d'une entreprise n'est pas chargé, personne de cette entreprise ne peut s'enregistrer.
- **Une clé par organisation.** Un ordinateur avec des comptes de deux entreprises chiffre chaque compte avec la clé de sa propre organisation, jamais avec celle de l'autre.
- **Copie anonyme pour 100x, toujours active et déclarée à l'installation.** Elle est chiffrée avec la clé publique de 100x, donc seule 100x l'ouvre. Elle contient : nom de l'organisation, un pseudonyme stable par personne, score, niveau, niveau réel, ADN de talent, expertise par domaine et la date. Elle ne contient ni nom, ni e-mail, ni résumé, ni recommandations, ni consommation. Elle sert à comparer des organisations, pas des personnes. On ne peut pas la désactiver.
- **Le résumé, les recommandations et la consommation de jetons du mod lui-même** voyagent dans une enveloppe distincte que le serveur ne remet qu'à ceux qui déclarent un rôle d'owner ou d'admin.

Le contrat complet : [docs/0A_DISENO_CIFRADO_X100_MASTERS_070.md](docs/0A_DISENO_CIFRADO_X100_MASTERS_070.md) (en espagnol).

## Installation

Un seul prompt, le même pour tous. Collez-le dans Claude Code ; l'agent lit le compte et pose les questions nécessaires.

```text
Install the mod "AI Score by The 100x Co". Follow the instructions at:
https://raw.githubusercontent.com/The-100x-Company/100x_AI_MASTERS_SCORE/main/docs/0D_AGENTE_INSTALAR_X100_MASTERS_EN.md
```

**Organisation** (un Owner de l'organisation Claude, une seule fois). Collez le prompt dans Claude et répondez à quelques questions (domaines de l'entreprise, personnes hors de ces domaines qui doivent entrer). L'agent crée la clé de l'entreprise sur cet ordinateur et prépare un JSON. L'admin range la clé dans son gestionnaire de mots de passe, colle le JSON dans claude.ai sous **Organization settings > Claude Code > Managed settings** et envoie à 100x un message d'enregistrement avec le vérificateur de la clé (ce n'est pas la clé) et sans e-mails. Ensuite, chaque personne de l'entreprise reçoit le mod toute seule.

**Individu** (compte personnel, membre sans rôle d'owner). Une ligne : collez le même prompt. L'agent installe le plugin et vous collez vous-même la ligne `/masters-llave …` que votre admin vous a donnée, dans une nouvelle session, puis tapez `/clear`. L'agent ne demande jamais la clé dans le chat et ne l'écrit dans aucun fichier.

Prérequis : Claude Code 2.1.286 ou ultérieur et `git` (l'agent l'installe s'il manque).

Guides (en anglais) : [docs/0C_INSTALAR_X100_MASTERS_OTRA_EMPRESA_EN.md](docs/0C_INSTALAR_X100_MASTERS_OTRA_EMPRESA_EN.md) (ce que fait chacun, rotation et récupération de la clé) et [docs/0D_AGENTE_INSTALAR_X100_MASTERS_EN.md](docs/0D_AGENTE_INSTALAR_X100_MASTERS_EN.md) (les étapes de l'agent).

## Langues

Dans cette version le mod parle espagnol et anglais. Il choisit la langue d'après le réglage de langue de Claude et celle du système, avec l'espagnol en repli. Le panneau, le portail, la bande au-dessus du prompt et les coups de pouce la suivent. Portugais et français : bientôt, sans date. Qui a un système dans une autre langue voit le mod en espagnol.

## Limites connues

- Il mesure uniquement Claude Code : terminal et onglet Code de l'app de bureau.
- Le mobile et le cloud ne se voient que par traces locales : jours avec des sessions pilotées par Remote Control, et sessions cloud, routines et tâches planifiées lancées ou gérées depuis cet ordinateur. Ce qui se passe entièrement hors de l'ordinateur n'est pas vu. Sans trace, la métrique affiche « non mesuré » et reste hors de la moyenne.
- Le domaine et le rôle d'owner ou d'admin sont déclarés par le mod ; la base ne peut pas les vérifier auprès d'Anthropic. Qui s'enregistre sans la clé de l'entreprise reçoit des enveloppes qu'il ne peut pas ouvrir.
- Qui détient la clé de l'entreprise lit tout ce qui concerne cette entreprise. Elle ne se transmet que par un canal privé.
- Les listes que charge 100x (individus acceptés, admins, profils rattachés) utilisent le SHA-256 simple de chaque e-mail : qui connaît un e-mail peut vérifier s'il figure dans ces listes. À chaque enregistrement le serveur reçoit ce hash simple uniquement pour le chercher et ne le conserve pas. Partout ailleurs la personne est l'identifiant HMAC.
- `claude --safe-mode` désactive tous les mods.

## Questions fréquentes

**Mon manager voit-il mes prompts ?** Non. Les prompts ne quittent jamais votre ordinateur. Votre manager voit ce que voit n'importe qui dans le classement de l'entreprise : score, niveaux, ADN et profil. Les owners et admins voient en plus les graphiques de l'équipe et le détail de chaque personne (avec résumé et recommandations).

**Que se passe-t-il si nous perdons la clé ?** Les données déjà envoyées deviennent illisibles pour toujours, pour l'entreprise comme pour 100x : il n'y a ni copie ni récupération chez 100x. Un Owner peut relire la clé dans Managed settings. Si elle n'existe plus nulle part, l'admin crée une nouvelle clé (`k2`), elle est distribuée comme d'habitude et chaque ordinateur renvoie son historique local. L'historique qui était sur le serveur est perdu. Détails dans le guide 0C, section « Récupérer la clé ».

**100x voit-elle mon entreprise ?** 100x voit la copie anonyme : nom de l'organisation, un pseudonyme par personne, scores et niveaux. Elle ne peut lire ni noms, ni e-mails, ni résumés, ni recommandations, ni consommation, et ne sait pas qui se cache derrière un pseudonyme.

**Cela fonctionne-t-il avec plusieurs comptes ou organisations sur un même ordinateur ?** Oui. Chaque compte utilise la clé de sa propre organisation ; elles ne se mélangent jamais. Si une personne a des comptes dans plusieurs entreprises, 100x peut les relier dans un profil combiné (voir plus bas). Le classement de chaque entreprise affiche alors le résultat combiné avec une petite icône.

**Que suppose le rattachement de comptes ?** Les compteurs d'usage de ces comptes sont additionnés et le meilleur niveau de texte est conservé. Pour les personnes rattachées, 100x voit aussi leurs compteurs d'activité, jamais les prompts.

**Comment le désinstaller ?** Individu : `claude plugin uninstall x100-masters@ism-mods`, et supprimez `~/.claude/x100-score-keys.json` pour retirer la clé enregistrée. Organisation : un Owner retire l'entrée `x100-masters@ism-mods` (et `X100_SCORE_KEY`) de Managed settings ; un plugin activé par Managed settings ne peut pas être désactivé depuis l'ordinateur.

## Development

Utilisez le CLI fourni avec l'app de bureau (le `claude` du terminal doit être en 2.1.286 ou ultérieur) :

```powershell
claude plugin validate .
claude plugin test plugins/x100-masters
python -I scripts/build.py --check
```

Publier une version : augmentez `version` dans `plugins/<mod>/.claude-plugin/plugin.json`, faites un commit sur `main`, puis lancez `.\scripts\0A_PUBLICAR.ps1 -Mod <mod>`. Il vérifie, pousse `main`, déplace `release` et pose le tag `<mod>-v<version>`. Les ordinateurs la reçoivent à leur session suivante ou avec `/reload-plugins`. Sans nouvelle version personne ne se met à jour. `release` est la production : protégez-la sur GitHub.

Le JSON de Managed settings ne porte pas de version et ne change jamais : [deploy/managed-settings.ism-mods.json](deploy/managed-settings.ism-mods.json) est le générique, et ceux de [100x](deploy/managed-settings.100x.json) et d'[ISMO](deploy/managed-settings.ismo.json) sont prêts à coller une fois la clé copiée depuis Bitwarden.

<sub>Autres mods de ce dépôt</sub>

| <sub>Mod</sub> | <sub>Ce qu'il fait</sub> |
|---|---|
| <sub>`x100-org-badge`</sub> | <sub>Affiche `ISMO` dans la bande au-dessus du prompt et parmi les étiquettes de mode.</sub> |
| <sub>`x100-solo-resultado`</sub> | <sub>Réponses en quatre parties (étapes, résultats, alertes, prochaines actions) et fil sans étapes. `/solo-resultado` le coupe par session.</sub> |
