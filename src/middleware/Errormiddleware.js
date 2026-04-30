/**
 * Middleware de gestion des erreurs
 */

/**
 * Middleware pour les erreurs 404 (route non trouvée)
 */
const notFound = (req, res, next) => {
  const error = new Error(`Route non trouvée - ${req.originalUrl}`);
  res.status(404);
  next(error);
};

/**
 * Middleware de gestion globale des erreurs
 */
const errorHandler = (err, req, res, next) => {
  // Déterminer le code de statut
  const statusCode = res.statusCode === 200 ? 500 : res.statusCode;

  // Logger l'erreur en détail pour le débogage
  console.error('=== ERREUR ===');
  console.error('Message:', err.message);
  console.error('Stack:', err.stack);
  console.error('Route:', req.originalUrl);
  console.error('Méthode:', req.method);
  console.error('Body:', req.body);
  console.error('==============');

  // Réponse JSON standardisée
  res.status(statusCode).json({
    success: false,
    message: err.message,
    stack: process.env.NODE_ENV === 'development' ? err.stack : undefined,
    path: req.originalUrl,
    method: req.method,
    timestamp: new Date().toISOString()
  });
};

/**
 * Middleware pour valider les requêtes SPARQL
 */
const validateSparqlQuery = (req, res, next) => {
  try {
    // Vérifier que la requête contient les paramètres nécessaires
    const { query } = req.query;
    
    if (query && typeof query !== 'string') {
      return res.status(400).json({
        success: false,
        message: 'Le paramètre query doit être une chaîne de caractères'
      });
    }

    next();
  } catch (error) {
    next(error);
  }
};

/**
 * Middleware de logging des requêtes
 */
const requestLogger = (req, res, next) => {
  const start = Date.now();

  // Logger au début de la requête
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.originalUrl}`);

  // Logger à la fin de la requête
  res.on('finish', () => {
    const duration = Date.now() - start;
    console.log(
      `[${new Date().toISOString()}] ${req.method} ${req.originalUrl} - ` +
      `${res.statusCode} - ${duration}ms`
    );
  });

  next();
};

/**
 * Middleware de limitation du taux de requêtes (rate limiting)
 */
const rateLimit = require('express-rate-limit');

const createRateLimiter = (options = {}) => {
  return rateLimit({
    windowMs: options.windowMs || 15 * 60 * 1000, // 15 minutes par défaut
    max: options.max || 100, // 100 requêtes par fenêtre par défaut
    message: {
      success: false,
      message: 'Trop de requêtes. Veuillez réessayer plus tard.'
    },
    standardHeaders: true,
    legacyHeaders: false,
    ...options
  });
};

/**
 * Middleware de validation du corps de la requête
 */
const validateBody = (schema) => {
  return (req, res, next) => {
    const { error } = schema.validate(req.body);
    
    if (error) {
      return res.status(400).json({
        success: false,
        message: 'Validation échouée',
        details: error.details.map(detail => ({
          field: detail.path.join('.'),
          message: detail.message
        }))
      });
    }

    next();
  };
};

/**
 * Middleware pour capturer les erreurs asynchrones
 */
const asyncHandler = (fn) => {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
};

/**
 * Middleware CORS personnalisé
 */
const corsMiddleware = (req, res, next) => {
  // Origines autorisées (à adapter selon vos besoins)
  const allowedOrigins = [
    'http://localhost:3000',
    'http://localhost:3001',
    'http://localhost:5173', // Vite
    'http://localhost:4200'  // Angular
  ];

  const origin = req.headers.origin;

  if (allowedOrigins.includes(origin) || process.env.NODE_ENV === 'development') {
    res.setHeader('Access-Control-Allow-Origin', origin || '*');
  }

  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.setHeader('Access-Control-Allow-Credentials', 'true');

  // Répondre aux requêtes preflight
  if (req.method === 'OPTIONS') {
    return res.sendStatus(200);
  }

  next();
};

module.exports = {
  notFound,
  errorHandler,
  validateSparqlQuery,
  requestLogger,
  createRateLimiter,
  validateBody,
  asyncHandler,
  corsMiddleware
};