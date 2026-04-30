/**
 * Routes pour la visualisation de l'ontologie
 */
const express = require('express');
const router = express.Router();
const visualizationController = require('../controllers/visualizationController');

/**
 * @route   GET /api/visualization/stats
 * @desc    Obtenir les statistiques générales du dictionnaire
 * @access  Public
 */
router.get('/stats', visualizationController.getStatistics);

/**
 * @route   GET /api/visualization/relations/:id
 * @desc    Obtenir les relations sémantiques d'un terme
 * @param   id - ID de l'entrée
 * @access  Public
 */
router.get('/relations/:id', visualizationController.getRelations);

/**
 * @route   GET /api/visualization/graph
 * @desc    Obtenir le graphe de relations pour visualisation
 * @query   term - Terme central
 * @query   depth - Profondeur du graphe (1-3)
 * @access  Public
 */
router.get('/graph', visualizationController.getGraph);

/**
 * @route   GET /api/visualization/taxonomy
 * @desc    Obtenir la hiérarchie taxonomique
 * @query   category - Catégorie à filtrer (optionnel)
 * @access  Public
 */
router.get('/taxonomy', visualizationController.getTaxonomy);

/**
 * @route   GET /api/visualization/examples
 * @desc    Obtenir des exemples d'utilisation
 * @query   limit - Nombre d'exemples
 * @query   category - Catégorie à filtrer (optionnel)
 * @access  Public
 */
router.get('/examples', visualizationController.getExamples);

module.exports = router;