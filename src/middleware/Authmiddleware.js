/**
 * Middleware d'authentification JWT
 */
const jwt = require('jsonwebtoken');

class AuthMiddleware {
  /**
   * Vérifier le token JWT
   */
  verifyToken(req, res, next) {
    try {
      // Récupérer le token depuis le header Authorization
      const authHeader = req.headers.authorization;

      if (!authHeader) {
        return res.status(401).json({
          success: false,
          message: 'Token d\'authentification manquant'
        });
      }

      // Le format attendu est: "Bearer TOKEN"
      const parts = authHeader.split(' ');
      
      if (parts.length !== 2 || parts[0] !== 'Bearer') {
        return res.status(401).json({
          success: false,
          message: 'Format du token invalide. Utilisez: Bearer <token>'
        });
      }

      const token = parts[1];

      // Vérifier et décoder le token
      const decoded = jwt.verify(token, process.env.JWT_SECRET);

      // Ajouter les informations de l'utilisateur à la requête
      req.user = decoded;

      next();

    } catch (error) {
      if (error.name === 'JsonWebTokenError') {
        return res.status(401).json({
          success: false,
          message: 'Token invalide'
        });
      }

      if (error.name === 'TokenExpiredError') {
        return res.status(401).json({
          success: false,
          message: 'Token expiré'
        });
      }

      return res.status(500).json({
        success: false,
        message: 'Erreur lors de la vérification du token',
        error: error.message
      });
    }
  }

  /**
   * Vérifier que l'utilisateur est un administrateur
   */
  verifyAdmin(req, res, next) {
    if (!req.user || req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Accès refusé. Droits administrateur requis.'
      });
    }

    next();
  }

  /**
   * Générer un token JWT
   * @param {Object} payload - Données à encoder dans le token
   * @param {string} expiresIn - Durée de validité (ex: '24h', '7d')
   */
  generateToken(payload, expiresIn = '24h') {
    return jwt.sign(payload, process.env.JWT_SECRET, { expiresIn });
  }

  /**
   * Middleware optionnel: ajoute l'utilisateur si le token est présent
   * mais ne bloque pas si absent
   */
  optionalAuth(req, res, next) {
    try {
      const authHeader = req.headers.authorization;

      if (authHeader) {
        const parts = authHeader.split(' ');
        
        if (parts.length === 2 && parts[0] === 'Bearer') {
          const token = parts[1];
          const decoded = jwt.verify(token, process.env.JWT_SECRET);
          req.user = decoded;
        }
      }

      next();

    } catch (error) {
      // En cas d'erreur, on continue sans bloquer
      next();
    }
  }
}

module.exports = new AuthMiddleware();