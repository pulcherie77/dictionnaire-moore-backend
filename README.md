# Backend - Dictionnaire Ontologique Mooré

API REST pour le dictionnaire ontologique Mooré-Français-Anglais utilisant Apache Jena Fuseki.

## 📋 Table des matières

- [Prérequis](#prérequis)
- [Installation](#installation)
- [Configuration](#configuration)
- [Démarrage](#démarrage)
- [API Endpoints](#api-endpoints)
- [Tests](#tests)
- [Structure du projet](#structure-du-projet)
- [Technologies utilisées](#technologies-utilisées)

## 🔧 Prérequis

- Node.js (v14 ou supérieur)
- npm ou yarn
- Apache Jena Fuseki (en cours d'exécution)
- Git

## 📦 Installation

1. **Cloner le repository (si applicable)**
```bash
git clone <url-du-repo>
cd dictionnaire-moore-backend
```

2. **Installer les dépendances**
```bash
npm install
```

3. **Configurer les variables d'environnement**

Créer un fichier `.env` à la racine du projet :

```env
# Configuration du serveur
PORT=3000
NODE_ENV=development

# URL de Jena Fuseki
FUSEKI_URL=http://localhost:3030
FUSEKI_DATASET=moore

# JWT Secret (à changer en production)
JWT_SECRET=votre-secret-tres-complexe-a-changer-en-production

# CORS Origin (optionnel)
CORS_ORIGIN=*
```

## ⚙️ Configuration

### Configuration de Fuseki

Assurez-vous que Jena Fuseki est démarré avec un dataset nommé "moore" :

```bash
# Démarrer Fuseki (exemple)
./fuseki-server --update --mem /moore
```

### Vérification de la connexion

Testez la connexion à Fuseki :

```bash
curl http://localhost:3030/$/ping
```

## 🚀 Démarrage

### Mode développement (avec rechargement automatique)

```bash
npm run dev
```

### Mode production

```bash
npm start
```

Le serveur démarrera sur `http://localhost:3000` (ou le port configuré dans `.env`)

## 📡 API Endpoints

### Santé du serveur

#### Health Check
```http
GET /health
```

**Réponse :**
```json
{
  "success": true,
  "status": "healthy",
  "uptime": 1234.56,
  "timestamp": "2025-02-11T12:00:00.000Z",
  "environment": "development",
  "fuseki": {
    "url": "http://localhost:3030",
    "dataset": "moore"
  }
}
```

### Recherche (`/api/search`)

#### Recherche simple
```http
GET /api/search?term=bonjour&lang=fr
```

**Paramètres :**
- `term` (requis) : Terme à rechercher
- `lang` (optionnel) : Langue source (moore, fr, en) - défaut: moore
- `targetLang` (optionnel) : Langue cible

**Réponse :**
```json
{
  "success": true,
  "count": 1,
  "data": [
    {
      "entry": "http://www.example.org/moore#entry_123",
      "mooreTerm": "n kɩɩsã",
      "frenchTerm": "bonjour",
      "englishTerm": "hello",
      "definition": "Salutation du matin",
      "category": "salutations"
    }
  ]
}
```

#### Recherche avancée
```http
POST /api/search/advanced
Content-Type: application/json

{
  "term": "manger",
  "category": "alimentation",
  "partOfSpeech": "verbe",
  "hasExample": true,
  "langs": ["fr", "en"]
}
```

#### Suggestions (Autocomplétion)
```http
GET /api/search/suggestions?prefix=bon&lang=fr&limit=5
```

**Réponse :**
```json
{
  "success": true,
  "data": ["bonjour", "bonsoir", "bonheur", "bon", "bonne"]
}
```

#### Détails d'une entrée
```http
GET /api/search/entry/http://www.example.org/moore#entry_123
```

#### Liste des catégories
```http
GET /api/search/categories
```

### Visualisation (`/api/visualization`)

#### Statistiques du dictionnaire
```http
GET /api/visualization/stats
```

**Réponse :**
```json
{
  "success": true,
  "data": {
    "totalEntries": 1500,
    "byCategory": [
      { "category": "salutations", "count": 50 },
      { "category": "alimentation", "count": 200 }
    ],
    "byPartOfSpeech": [
      { "partOfSpeech": "nom", "count": 800 },
      { "partOfSpeech": "verbe", "count": 500 }
    ]
  }
}
```

#### Relations sémantiques
```http
GET /api/visualization/relations/:id
```

#### Graphe de relations
```http
GET /api/visualization/graph?term=manger&depth=2
```

**Paramètres :**
- `term` (requis) : Terme central
- `depth` (optionnel) : Profondeur (1-3) - défaut: 2

#### Taxonomie hiérarchique
```http
GET /api/visualization/taxonomy?category=animaux
```

#### Exemples d'utilisation
```http
GET /api/visualization/examples?limit=10&category=salutations
```

### Administration (`/api/admin`)

**Note :** Ces endpoints nécessitent une authentification (Bearer token).

#### Créer une entrée
```http
POST /api/admin/entries
Authorization: Bearer <token>
Content-Type: application/json

{
  "mooreTerm": "n kɩɩsã",
  "frenchTranslation": "bonjour",
  "englishTranslation": "hello",
  "definition": "Salutation du matin",
  "example": "N kɩɩsã! Fo yĩŋa?",
  "exampleTranslation": "Bonjour! Comment vas-tu?",
  "category": "salutations",
  "partOfSpeech": "expression",
  "pronunciation": "n kiisa"
}
```

#### Lister les entrées (avec pagination)
```http
GET /api/admin/entries?page=1&limit=50&sortBy=mooreTerm
```

#### Modifier une entrée
```http
PUT /api/admin/entries/:id
Authorization: Bearer <token>
Content-Type: application/json

{
  "definition": "Nouvelle définition",
  "category": "nouvelle-catégorie"
}
```

#### Supprimer une entrée
```http
DELETE /api/admin/entries/:id
Authorization: Bearer <token>
```

#### Créer une relation
```http
POST /api/admin/relations
Authorization: Bearer <token>
Content-Type: application/json

{
  "sourceId": "http://www.example.org/moore#entry_1",
  "targetId": "http://www.example.org/moore#entry_2",
  "relationType": "synonym"
}
```

**Types de relations :**
- `synonym` : Synonyme
- `antonym` : Antonyme
- `related` : Relation générale
- `broader` : Terme plus général
- `narrower` : Terme plus spécifique

#### Supprimer une relation
```http
DELETE /api/admin/relations
Authorization: Bearer <token>
Content-Type: application/json

{
  "sourceId": "http://www.example.org/moore#entry_1",
  "targetId": "http://www.example.org/moore#entry_2",
  "relationType": "synonym"
}
```

#### Import en masse
```http
POST /api/admin/import
Authorization: Bearer <token>
Content-Type: application/json

{
  "entries": [
    {
      "mooreTerm": "terme1",
      "frenchTranslation": "traduction1",
      "englishTranslation": "translation1",
      "category": "catégorie1"
    },
    {
      "mooreTerm": "terme2",
      "frenchTranslation": "traduction2",
      "englishTranslation": "translation2",
      "category": "catégorie2"
    }
  ]
}
```

## 🧪 Tests

Pour tester l'API, vous pouvez utiliser :

### cURL
```bash
# Test de santé
curl http://localhost:3000/health

# Recherche
curl "http://localhost:3000/api/search?term=bonjour&lang=fr"

# Statistiques
curl http://localhost:3000/api/visualization/stats
```

### Postman ou Insomnia

Importez la collection d'endpoints (à créer) ou utilisez directement les URLs ci-dessus.

## 📁 Structure du projet

```
dictionnaire-moore-backend/
├── src/
│   ├── config/           # Fichiers de configuration
│   │   └── fuseki.js     # Configuration Fuseki
│   ├── controllers/      # Logique métier
│   │   ├── searchController.js
│   │   ├── visualizationController.js
│   │   └── adminController.js
│   ├── services/         # Services externes
│   │   └── sparqlService.js
│   ├── middleware/       # Middlewares Express
│   │   ├── authMiddleware.js
│   │   └── errorMiddleware.js
│   ├── routes/           # Définition des routes
│   │   ├── searchRoutes.js
│   │   ├── visualizationRoutes.js
│   │   └── adminRoutes.js
│   └── server.js         # Point d'entrée
├── .env                  # Variables d'environnement
├── .gitignore           # Fichiers ignorés par Git
├── package.json         # Dépendances npm
└── README.md            # Ce fichier
```

## 🛠️ Technologies utilisées

- **Node.js** : Environnement d'exécution JavaScript
- **Express** : Framework web
- **Axios** : Client HTTP pour les requêtes à Fuseki
- **JWT** : Authentification par tokens
- **Apache Jena Fuseki** : Base de données RDF/SPARQL
- **Helmet** : Sécurité HTTP
- **CORS** : Gestion des requêtes cross-origin
- **Morgan** : Logging des requêtes
- **express-rate-limit** : Limitation du taux de requêtes

## 📝 Notes importantes

1. **Sécurité** : En production, changez absolument le `JWT_SECRET` dans `.env`
2. **CORS** : Configurez les origines autorisées pour la production
3. **Rate limiting** : Les limites de requêtes sont configurables dans `server.js`
4. **Authentification** : Les routes admin sont actuellement commentées pour faciliter le développement. Décommentez `authMiddleware.verifyToken` avant de passer en production.

## 🐛 Dépannage

### Erreur de connexion à Fuseki
- Vérifiez que Fuseki est démarré : `curl http://localhost:3030/$/ping`
- Vérifiez l'URL et le dataset dans `.env`

### Port déjà utilisé
- Changez le PORT dans `.env` ou arrêtez le processus qui l'utilise

### Erreurs SPARQL
- Vérifiez la syntaxe des requêtes dans les contrôleurs
- Consultez les logs du serveur pour plus de détails

## 📞 Support

Pour toute question ou problème, consultez la documentation ou contactez l'équipe de développement.

---

**Dernière mise à jour :** Février 2026