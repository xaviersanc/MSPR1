// Données de DÉMONSTRATION de l’application (M3), copie de services/api/demoData.js, extraites de db/seed-data.json (HAC-DATA-001).
// Contenu volontairement limité : les 6 défis (communs à tous) et les données d’Alex Martin.
// Aucun compte, aucun mot de passe, aucune donnée d’un autre salarié.
// Fichier GÉNÉRÉ : ne pas modifier à la main. À supprimer quand les API de M2 sont livrées.
export const DEMO_DATA = {
  "challenges": [
    {
      "challengeId": "chl-001",
      "title": "10 000 pas ensemble",
      "category": "ACTIVITE",
      "description": "Atteindre 10 000 pas par jour pendant la période du défi",
      "unit": "pas/jour",
      "status": "OPEN",
      "createdBy": "adm-10001",
      "startDate": "2026-02-01",
      "endDate": "2026-02-28",
      "targetValue": 10000
    },
    {
      "challengeId": "chl-002",
      "title": "Défi hydratation 7 jours",
      "category": "HYDRATATION",
      "description": "Boire au moins 1,8 L d’eau par jour pendant 7 jours",
      "unit": "L/jour",
      "status": "OPEN",
      "createdBy": "adm-10001",
      "startDate": "2026-02-10",
      "endDate": "2026-02-16",
      "targetValue": 1.8
    },
    {
      "challengeId": "chl-003",
      "title": "Semaine sommeil régulier",
      "category": "SOMMEIL",
      "description": "Atteindre au moins 7 heures de sommeil par nuit",
      "unit": "h/nuit",
      "status": "UPCOMING",
      "createdBy": "adm-10001",
      "startDate": "2026-03-02",
      "endDate": "2026-03-08",
      "targetValue": 7
    },
    {
      "challengeId": "chl-004",
      "title": "Pause respiration",
      "category": "STRESS",
      "description": "Réaliser deux séances de respiration guidée par jour",
      "unit": "séances/jour",
      "status": "CLOSED",
      "createdBy": "adm-10001",
      "startDate": "2026-01-12",
      "endDate": "2026-01-18",
      "targetValue": 2
    },
    {
      "challengeId": "chl-005",
      "title": "5 fruits et légumes",
      "category": "NUTRITION",
      "description": "Atteindre cinq portions de fruits et légumes par jour",
      "unit": "portions/jour",
      "status": "OPEN",
      "createdBy": "adm-10001",
      "startDate": "2026-02-15",
      "endDate": "2026-02-28",
      "targetValue": 5
    },
    {
      "challengeId": "chl-006",
      "title": "Bouger 30 minutes",
      "category": "ACTIVITE",
      "description": "Cumuler au moins 30 minutes d’activité physique par jour",
      "unit": "min/jour",
      "status": "UPCOMING",
      "createdBy": "adm-10001",
      "startDate": "2026-03-15",
      "endDate": "2026-03-21",
      "targetValue": 30
    }
  ],
  "users": {
    "usr-10027": {
      "preferences": {
        "preferenceId": "pref-001",
        "themePrioritaire": "ACTIVITE",
        "notifications": true,
        "frequenceRappel": "QUOTIDIEN",
        "momentPrefere": "MATIN",
        "participationDefis": true
      },
      "goals": [
        {
          "goalId": "goal-001",
          "category": "ACTIVITE",
          "label": "Atteindre 8000 pas par jour",
          "unit": "pas/jour",
          "status": "ACTIVE",
          "targetValue": 8000,
          "currentValue": 6250,
          "startDate": "2026-01-05",
          "endDate": "2026-03-31"
        },
        {
          "goalId": "goal-002",
          "category": "SOMMEIL",
          "label": "Dormir au moins 7 h 30 par nuit",
          "unit": "h/nuit",
          "status": "ACTIVE",
          "targetValue": 7.5,
          "currentValue": 7.1,
          "startDate": "2026-01-10",
          "endDate": "2026-03-15"
        },
        {
          "goalId": "goal-009",
          "category": "STRESS",
          "label": "Faire 10 minutes de respiration par jour",
          "unit": "min/jour",
          "status": "CLOSED",
          "targetValue": 10,
          "currentValue": 10,
          "startDate": "2026-01-01",
          "endDate": "2026-01-31"
        }
      ],
      "participations": [
        {
          "participationId": "part-001",
          "challengeId": "chl-001",
          "joinedAt": "2026-02-01",
          "progressValue": 7800,
          "status": "ACTIVE"
        },
        {
          "participationId": "part-006",
          "challengeId": "chl-002",
          "joinedAt": "2026-02-11",
          "progressValue": 1.7,
          "status": "LEFT"
        },
        {
          "participationId": "part-007",
          "challengeId": "chl-004",
          "joinedAt": "2026-01-12",
          "progressValue": 2,
          "status": "COMPLETED"
        }
      ],
      "metrics": [
        {
          "metricId": "met-001",
          "periodStart": "2026-02-09",
          "periodEnd": "2026-02-15",
          "metricType": "WEEKLY_ACTIVE_DAYS",
          "label": "Jours avec activité enregistrée",
          "value": 5,
          "unit": "jours"
        },
        {
          "metricId": "met-002",
          "periodStart": "2026-02-09",
          "periodEnd": "2026-02-15",
          "metricType": "STREAK_DAYS",
          "label": "Série de suivi en cours",
          "value": 4,
          "unit": "jours"
        }
      ]
    }
  }
};
