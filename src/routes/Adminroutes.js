/**
 * Routes pour l'administration du dictionnaire
 */
const express = require('express');
const router = express.Router();
const adminController = require('../controllers/adminController');
const authMiddleware = require('../middleware/authMiddleware');

/**
 * Note: Toutes les routes admin sont protégées par authentification
 * Décommentez authMiddleware.verifyToken pour activer la protection
 */

/**
 * @route   POST /api/admin/entries
 * @desc    Créer une nouvelle entrée
 * @body    mooreTerm, frenchTranslation, englishTranslation, definition, etc.
 * @access  Private (Admin)
 */
router.post('/entries', /* authMiddleware.verifyToken, */ adminController.createEntry);

/**
 * @route   GET /api/admin/entries
 * @desc    Obtenir toutes les entrées avec pagination
 * @query   page, limit, sortBy
 * @access  Private (Admin)
 */
router.get('/entries', /* authMiddleware.verifyToken, */ adminController.getAllEntries);

/**
 * @route   PUT /api/admin/entries/:id
 * @desc    Mettre à jour une entrée existante
 * @param   id - ID de l'entrée
 * @body    Champs à mettre à jour
 * @access  Private (Admin)
 */
router.put('/entries/:id', /* authMiddleware.verifyToken, */ adminController.updateEntry);

/**
 * @route   DELETE /api/admin/entries/:id
 * @desc    Supprimer une entrée
 * @param   id - ID de l'entrée
 * @access  Private (Admin)
 */
router.delete('/entries/:id', /* authMiddleware.verifyToken, */ adminController.deleteEntry);

/**
 * @route   POST /api/admin/relations
 * @desc    Créer une relation entre deux entrées
 * @body    sourceId, targetId, relationType
 * @access  Private (Admin)
 */
router.post('/relations', /* authMiddleware.verifyToken, */ adminController.createRelation);

/**
 * @route   DELETE /api/admin/relations
 * @desc    Supprimer une relation
 * @body    sourceId, targetId, relationType
 * @access  Private (Admin)
 */
router.delete('/relations', /* authMiddleware.verifyToken, */ adminController.deleteRelation);

/**
 * @route   POST /api/admin/import
 * @desc    Import en masse (CSV ou JSON)
 * @body    entries - Tableau d'entrées
 * @access  Private (Admin)
 */
router.post('/import', /* authMiddleware.verifyToken, */ adminController.bulkImport);

module.exports = router;