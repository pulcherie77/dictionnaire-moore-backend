/**
 * Routes pour les opérations de recherche
 */
const express = require('express');
const router = express.Router();
const searchController = require('../controllers/searchController');

/**
 * @route   GET /api/search
 * @desc    Rechercher un mot dans le dictionnaire
 * @query   term - Terme à rechercher
 * @query   lang - Langue source (moore, fr, en)
 * @query   targetLang - Langue cible (optionnel)
 * @access  Public
 */
router.get('/', searchController.searchWord);

/**
 * @route   POST /api/search/advanced
 * @desc    Recherche avancée avec filtres multiples
 * @body    term, category, partOfSpeech, hasExample, langs
 * @access  Public
 */
router.post('/advanced', searchController.advancedSearch);

/**
 * @route   GET /api/search/suggestions
 * @desc    Obtenir des suggestions d'autocomplétion
 * @query   prefix - Préfixe pour l'autocomplétion
 * @query   lang - Langue (moore, fr, en)
 * @query   limit - Nombre maximum de suggestions
 * @access  Public
 */
router.get('/suggestions', searchController.getSuggestions);

/**
 * @route   GET /api/search/entry/:id
 * @desc    Obtenir les détails complets d'une entrée
 * @param   id - ID de l'entrée
 * @access  Public
 */
router.get('/entry/:id', searchController.getEntryDetails);

/**
 * @route   GET /api/search/categories
 * @desc    Obtenir toutes les catégories disponibles
 * @access  Public
 */
router.get('/categories', searchController.getCategories);

module.exports = router;