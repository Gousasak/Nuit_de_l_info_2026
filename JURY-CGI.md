# Guide jury CGI · Musée du temps

**Objet du courriel** — Nuit de l’Info 2026 · Défi CGI · Musée du temps

Bonjour,

Notre projet est disponible sur la [forge GitHub, branche production](https://github.com/Gousasak/Nuit_de_l_info_2026/tree/production) et en [archive ZIP](https://github.com/Gousasak/Nuit_de_l_info_2026/archive/refs/heads/production.zip).

**Où tester.** Depuis l’accueil, ouvrez **Démo express → Mini-jeux → Machines à sous**. Vous pouvez aussi ouvrir **Labyrinthe libre**, choisir **2008** sur la frise puis conduire le tracteur dans le portail bleu qui mène au **Krach**. Le jeu est accessible sans compte en démonstration. Avec un compte joueur validé, le solde LeoMoney est partagé avec la boutique et les deux casinos.

**Mécanique retenue.** Les machines à sous utilisent trois rouleaux. Une paire rapporte deux fois la mise. Un trio rapporte un multiple qui dépend du symbole. Les symboles et les textes évoquent les subprimes, les banques et les renflouements. Dans le parcours connecté, les mises et les gains ont un effet sur le même solde que les récompenses de niveau et les achats de cosmétiques.

**IA et algorithme.** Le jeu n’appelle aucun modèle d’IA ni API d’IA. Spring Boot tire les symboles côté serveur avec `SecureRandom`, applique la table des gains et enregistre le résultat et le solde en base. Les démonstrations sans compte utilisent un tirage local. Si le défi exige une IA intégrée à la fonctionnalité, ce critère reste à couvrir.

**Autres références casino.** Le Krach propose aussi le blackjack avec un croupier nommé Lehman, la roulette « La bille de la Fed » et un renflouement « Plan Paulson » dans la démonstration. Le **Casino des échos** de 2024 propose un autre jeu de trois symboles. Le joueur choisit sa mise. Une paire rapporte deux fois la mise et un trio huit fois la mise. Tous les soldes sont fictifs.

**Lancement.** Avec Node.js, Docker et le JDK 27, lancez `./install --frontend`, puis `./run` à la racine du projet. Ouvrez [la démo locale](http://127.0.0.1:5173/#demo). Le [README](README.md) détaille les commandes et les parcours du jury.

L’équipe du Musée du temps
