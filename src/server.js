/**
 * Serveur principal de l'API du dictionnaire mooré
 */
require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');

// Import des routes
const searchRoutes = require('./routes/searchRoutes');
const visualizationRoutes = require('./routes/visualizationRoutes');
const adminRoutes = require('./routes/adminRoutes');

// Import des middlewares
const {
  notFound,
  errorHandler,
  requestLogger,
  createRateLimiter,
  corsMiddleware
} = require('./middleware/errorMiddleware');

// Initialisation de l'application Express
const app = express();

// ============================================
// CONFIGURATION DES MIDDLEWARES GLOBAUX
// ============================================

// Sécurité HTTP avec Helmet
app.use(helmet());

// CORS - Autoriser les requêtes cross-origin
app.use(cors({
  origin: process.env.CORS_ORIGIN || '*',
  credentials: true
}));

// Alternative: CORS personnalisé (décommentez si besoin)
// app.use(corsMiddleware);

// Parser le corps des requêtes JSON
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Logging des requêtes HTTP
if (process.env.NODE_ENV === 'development') {
  app.use(morgan('dev'));
} else {
  app.use(morgan('combined'));
}

// Logger personnalisé
app.use(requestLogger);

// Rate limiting global (100 requêtes par 15 minutes)
const globalLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 100,
  message: {
    success: false,
    message: 'Trop de requêtes. Veuillez réessayer dans 15 minutes.'
  }
});
app.use('/api/', globalLimiter);

// Rate limiting spécifique pour les recherches (plus permissif)
const searchLimiter = createRateLimiter({
  windowMs: 1 * 60 * 1000, // 1 minute
  max: 30,
  message: {
    success: false,
    message: 'Trop de recherches. Veuillez patienter une minute.'
  }
});

// Rate limiting strict pour l'administration
const adminLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 50,
  message: {
    success: false,
    message: 'Trop de requêtes administratives. Veuillez réessayer plus tard.'
  }
});

// ============================================
// ROUTES
// ============================================

// Route de test (health check)
app.get('/', (req, res) => {
  res.json({
    success: true,
    message: 'API du dictionnaire ontologique Mooré',
    version: '1.0.0',
    status: 'operational',
    endpoints: {
      search: '/api/search',
      visualization: '/api/visualization',
      admin: '/api/admin'
    },
    documentation: '/api/docs',
    timestamp: new Date().toISOString()
  });
});

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({
    success: true,
    status: 'healthy',
    uptime: process.uptime(),
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV,
    fuseki: {
      url: process.env.FUSEKI_URL,
      dataset: process.env.FUSEKI_DATASET
    }
  });
});

// Routes de l'API
app.use('/api/search', searchLimiter, searchRoutes);
app.use('/api/visualization', visualizationRoutes);
app.use('/api/admin', adminLimiter, adminRoutes);

// Documentation de l'API (simple)
app.get('/api/docs', (req, res) => {
  res.json({
    success: true,
    title: 'Documentation de l\'API Dictionnaire Mooré',
    version: '1.0.0',
    baseUrl: `http://localhost:${process.env.PORT || 3000}/api`,
    endpoints: {
      search: {
        'GET /search': {
          description: 'Rechercher un mot',
          params: { term: 'string', lang: 'moore|fr|en', targetLang: 'string (optional)' }
        },
        'POST /search/advanced': {
          description: 'Recherche avancée',
          body: { term: 'string', category: 'string', partOfSpeech: 'string', hasExample: 'boolean', langs: 'array' }
        },
        'GET /search/suggestions': {
          description: 'Autocomplétion',
          params: { prefix: 'string', lang: 'moore|fr|en', limit: 'number' }
        },
        'GET /search/entry/:id': {
          description: 'Détails d\'une entrée',
          params: { id: 'string (URI)' }
        },
        'GET /search/categories': {
          description: 'Liste des catégories'
        }
      },
      visualization: {
        'GET /visualization/stats': {
          description: 'Statistiques du dictionnaire'
        },
        'GET /visualization/relations/:id': {
          description: 'Relations sémantiques',
          params: { id: 'string (URI)' }
        },
        'GET /visualization/graph': {
          description: 'Graphe de relations',
          params: { term: 'string', depth: 'number (1-3)' }
        },
        'GET /visualization/taxonomy': {
          description: 'Hiérarchie taxonomique',
          params: { category: 'string (optional)' }
        },
        'GET /visualization/examples': {
          description: 'Exemples d\'utilisation',
          params: { limit: 'number', category: 'string (optional)' }
        }
      },
      admin: {
        'POST /admin/entries': {
          description: 'Créer une entrée',
          auth: 'Bearer token',
          body: { mooreTerm: 'string', frenchTranslation: 'string', englishTranslation: 'string', definition: 'string', category: 'string' }
        },
        'GET /admin/entries': {
          description: 'Liste des entrées',
          auth: 'Bearer token',
          params: { page: 'number', limit: 'number', sortBy: 'string' }
        },
        'PUT /admin/entries/:id': {
          description: 'Modifier une entrée',
          auth: 'Bearer token',
          params: { id: 'string (URI)' }
        },
        'DELETE /admin/entries/:id': {
          description: 'Supprimer une entrée',
          auth: 'Bearer token',
          params: { id: 'string (URI)' }
        },
        'POST /admin/relations': {
          description: 'Créer une relation',
          auth: 'Bearer token',
          body: { sourceId: 'string', targetId: 'string', relationType: 'synonym|antonym|related|broader|narrower' }
        },
        'DELETE /admin/relations': {
          description: 'Supprimer une relation',
          auth: 'Bearer token',
          body: { sourceId: 'string', targetId: 'string', relationType: 'string' }
        },
        'POST /admin/import': {
          description: 'Import en masse',
          auth: 'Bearer token',
          body: { entries: 'array of objects' }
        }
      }
    }
  });
});

// ============================================
// GESTION DES ERREURS
// ============================================

// Route non trouvée (404)
app.use(notFound);

// Gestionnaire d'erreurs global
app.use(errorHandler);

// ============================================
// DÉMARRAGE DU SERVEUR
// ============================================

const PORT = process.env.PORT || 3000;

const server = app.listen(PORT, () => {
  console.log('=================================');
  console.log('🚀 Serveur démarré avec succès !');
  console.log('=================================');
  console.log(`📍 Port: ${PORT}`);
  console.log(`🌍 Environnement: ${process.env.NODE_ENV || 'development'}`);
  console.log(`🔗 URL locale: http://localhost:${PORT}`);
  console.log(`📚 Documentation: http://localhost:${PORT}/api/docs`);
  console.log(`💚 Health check: http://localhost:${PORT}/health`);
  console.log('');
  console.log('Configuration Fuseki:');
  console.log(`  URL: ${process.env.FUSEKI_URL}`);
  console.log(`  Dataset: ${process.env.FUSEKI_DATASET}`);
  console.log('=================================');
});

// Gestion de l'arrêt gracieux du serveur
const gracefulShutdown = (signal) => {
  console.log(`\n${signal} reçu. Arrêt du serveur...`);
  server.close(() => {
    console.log('✅ Serveur arrêté proprement');
    process.exit(0);
  });

  // Force l'arrêt après 10 secondes
  setTimeout(() => {
    console.error('❌ Arrêt forcé du serveur');
    process.exit(1);
  }, 10000);
};

// Écouter les signaux d'arrêt
process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));

// Gestion des erreurs non capturées
process.on('unhandledRejection', (reason, promise) => {
  console.error('❌ Unhandled Rejection at:', promise, 'reason:', reason);
});

process.on('uncaughtException', (error) => {
  console.error('❌ Uncaught Exception:', error);
  gracefulShutdown('UNCAUGHT_EXCEPTION');
});

module.exports = app;