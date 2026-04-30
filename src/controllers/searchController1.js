/**
 * Contrôleur pour les opérations de recherche dans le dictionnaire
 * CORRIGÉ FINAL : Support du filtre de langue dynamique
 */
const sparqlService = require('../services/sparqlService');

class SearchController {
  /**
   * Rechercher un mot dans le dictionnaire
   * CORRECTION : Utilise le paramètre lang pour filtrer par langue
   * @route GET /api/search
   * @param {string} req.query.term - Terme à rechercher
   * @param {string} req.query.lang - Langue de recherche (moore, fr, en, ou vide pour toutes)
   */
  async searchWord(req, res) {
    try {
      const { term, lang } = req.query;

      if (!term) {
        return res.status(400).json({
          success: false,
          message: 'Le terme de recherche est requis'
        });
      }

      const escapedTerm = sparqlService.escapeString(term);

      // CORRECTION : Construire le FILTER selon la langue
      let filterCondition = '';
      
      if (lang === 'moore') {
        // Chercher UNIQUEMENT dans mooreTerm
        filterCondition = `(BOUND(?mooreTerm) && CONTAINS(LCASE(?mooreTerm), LCASE("${escapedTerm}")))`;
      } else if (lang === 'fr' || lang === 'french' || lang === 'francais') {
        // Chercher UNIQUEMENT dans frenchTerm
        filterCondition = `(BOUND(?frenchTerm) && CONTAINS(LCASE(?frenchTerm), LCASE("${escapedTerm}")))`;
      } else if (lang === 'en' || lang === 'english' || lang === 'anglais') {
        // Chercher UNIQUEMENT dans englishTerm
        filterCondition = `(BOUND(?englishTerm) && CONTAINS(LCASE(?englishTerm), LCASE("${escapedTerm}")))`;
      } else {
        // Par défaut ou si lang vide : chercher dans TOUTES les langues (trilingue)
        filterCondition = `(
          (BOUND(?mooreTerm) && CONTAINS(LCASE(?mooreTerm), LCASE("${escapedTerm}"))) ||
          (BOUND(?frenchTerm) && CONTAINS(LCASE(?frenchTerm), LCASE("${escapedTerm}"))) ||
          (BOUND(?englishTerm) && CONTAINS(LCASE(?englishTerm), LCASE("${escapedTerm}")))
        )`;
      }

      const sparqlQuery = `
        PREFIX moore: <http://www.example.org/moore/ontology#>
        PREFIX rdfs: <http://www.w3.org/2000/01/rdf-schema#>
        PREFIX skos: <http://www.w3.org/2004/02/skos/core#>
        
        SELECT DISTINCT ?entry ?mooreTerm ?frenchTerm ?englishTerm ?definition ?category ?partOfSpeech ?pronunciation
        WHERE {
          ?entry a moore:LexicalEntry .
          
          OPTIONAL { ?entry moore:mooreTerm ?mooreTerm }
          OPTIONAL { ?entry moore:frenchTranslation ?frenchTerm }
          OPTIONAL { ?entry moore:englishTranslation ?englishTerm }
          OPTIONAL { ?entry moore:definition ?definition }
          OPTIONAL { ?entry moore:category ?category }
          OPTIONAL { ?entry moore:partOfSpeech ?partOfSpeech }
          OPTIONAL { ?entry moore:pronunciation ?pronunciation }
          
          FILTER(${filterCondition})
        }
        ORDER BY ?mooreTerm
        LIMIT 100
      `;

      const results = await sparqlService.query(sparqlQuery);

      res.json({
        success: true,
        count: results.length,
        data: results,
        searchedIn: lang || 'all',
        searchedLangs: lang ? [lang] : ['mooré', 'français', 'anglais']
      });

    } catch (error) {
      console.error('Erreur lors de la recherche:', error);
      res.status(500).json({
        success: false,
        message: 'Erreur lors de la recherche',
        error: error.message
      });
    }
  }

  /**
   * Recherche avancée avec filtres multiples
   * @route POST /api/search/advanced
   */
  async advancedSearch(req, res) {
    try {
      const { 
        term, 
        category, 
        partOfSpeech,
        langs // Array de langues à chercher
      } = req.body;

      let filters = [];
      
      if (term) {
        const escapedTerm = sparqlService.escapeString(term);
        
        // CORRECTION : Construire le filtre selon les langues demandées
        if (langs && Array.isArray(langs) && langs.length > 0) {
          let langFilters = [];
          
          if (langs.includes('moore')) {
            langFilters.push(`(BOUND(?mooreTerm) && CONTAINS(LCASE(?mooreTerm), LCASE("${escapedTerm}")))`);
          }
          if (langs.includes('fr') || langs.includes('french')) {
            langFilters.push(`(BOUND(?frenchTerm) && CONTAINS(LCASE(?frenchTerm), LCASE("${escapedTerm}")))`);
          }
          if (langs.includes('en') || langs.includes('english')) {
            langFilters.push(`(BOUND(?englishTerm) && CONTAINS(LCASE(?englishTerm), LCASE("${escapedTerm}")))`);
          }
          
          if (langFilters.length > 0) {
            filters.push(`(${langFilters.join(' || ')})`);
          }
        } else {
          // Par défaut : trilingue
          filters.push(`(
            (BOUND(?mooreTerm) && CONTAINS(LCASE(?mooreTerm), LCASE("${escapedTerm}"))) ||
            (BOUND(?frenchTerm) && CONTAINS(LCASE(?frenchTerm), LCASE("${escapedTerm}"))) ||
            (BOUND(?englishTerm) && CONTAINS(LCASE(?englishTerm), LCASE("${escapedTerm}")))
          )`);
        }
      }
      
      if (category) {
        const escapedCategory = sparqlService.escapeString(category);
        filters.push(`?category = "${escapedCategory}"`);
      }
      
      if (partOfSpeech) {
        const escapedPOS = sparqlService.escapeString(partOfSpeech);
        filters.push(`?partOfSpeech = "${escapedPOS}"`);
      }

      const filterString = filters.length > 0 ? `FILTER(${filters.join(' && ')})` : '';

      const sparqlQuery = `
        PREFIX moore: <http://www.example.org/moore/ontology#>
        
        SELECT DISTINCT ?entry ?mooreTerm ?frenchTerm ?englishTerm ?definition ?category ?partOfSpeech ?pronunciation
        WHERE {
          ?entry a moore:LexicalEntry .
          
          OPTIONAL { ?entry moore:mooreTerm ?mooreTerm }
          OPTIONAL { ?entry moore:frenchTranslation ?frenchTerm }
          OPTIONAL { ?entry moore:englishTranslation ?englishTerm }
          OPTIONAL { ?entry moore:definition ?definition }
          OPTIONAL { ?entry moore:category ?category }
          OPTIONAL { ?entry moore:partOfSpeech ?partOfSpeech }
          OPTIONAL { ?entry moore:pronunciation ?pronunciation }
          
          ${filterString}
        }
        ORDER BY ?mooreTerm
        LIMIT 100
      `;

      const results = await sparqlService.query(sparqlQuery);

      res.json({
        success: true,
        count: results.length,
        data: results
      });

    } catch (error) {
      console.error('Erreur recherche avancée:', error);
      res.status(500).json({
        success: false,
        message: 'Erreur lors de la recherche avancée',
        error: error.message
      });
    }
  }

  /**
   * Obtenir les détails d'une entrée spécifique
   * @route GET /api/entries/:id
   */
  async getEntryDetails(req, res) {
    try {
      const entryId = decodeURIComponent(req.params.id);
      
      if (!sparqlService.isValidUri(entryId)) {
        return res.status(400).json({
          success: false,
          message: 'URI invalide'
        });
      }
      
      const sparqlQuery = `
        PREFIX moore: <http://www.example.org/moore/ontology#>
        
        SELECT ?entry ?mooreTerm ?frenchTerm ?englishTerm ?definition ?category ?partOfSpeech ?pronunciation
        WHERE {
          BIND(<${entryId}> AS ?entry)
          
          ?entry a moore:LexicalEntry .
          
          OPTIONAL { ?entry moore:mooreTerm ?mooreTerm }
          OPTIONAL { ?entry moore:frenchTranslation ?frenchTerm }
          OPTIONAL { ?entry moore:englishTranslation ?englishTerm }
          OPTIONAL { ?entry moore:definition ?definition }
          OPTIONAL { ?entry moore:category ?category }
          OPTIONAL { ?entry moore:partOfSpeech ?partOfSpeech }
          OPTIONAL { ?entry moore:pronunciation ?pronunciation }
        }
        LIMIT 1
      `;

      const results = await sparqlService.query(sparqlQuery);

      if (results.length === 0) {
        return res.status(404).json({
          success: false,
          message: 'Entrée non trouvée'
        });
      }

      const entry = { ...results[0], id: entryId };

      res.json({
        success: true,
        data: entry
      });

    } catch (error) {
      console.error('Erreur détails entrée:', error);
      res.status(500).json({
        success: false,
        message: 'Erreur lors de la récupération des détails',
        error: error.message
      });
    }
  }

  /**
   * Obtenir toutes les catégories disponibles
   * @route GET /api/categories
   */
  async getCategories(req, res) {
    try {
      const sparqlQuery = `
        PREFIX moore: <http://www.example.org/moore/ontology#>
        
        SELECT ?category (COUNT(?entry) as ?count)
        WHERE {
          ?entry a moore:LexicalEntry ;
                 moore:category ?category .
        }
        GROUP BY ?category
        ORDER BY DESC(?count)
      `;

      const results = await sparqlService.query(sparqlQuery);

      res.json({
        success: true,
        data: results
      });

    } catch (error) {
      console.error('Erreur catégories:', error);
      res.status(500).json({
        success: false,
        message: 'Erreur lors de la récupération des catégories',
        error: error.message
      });
    }
  }

  /**
   * Obtenir les entrées par catégorie
   * @route GET /api/categories/:category/entries
   */
  async getEntriesByCategory(req, res) {
    try {
      const category = decodeURIComponent(req.params.category);
      const escapedCategory = sparqlService.escapeString(category);
      
      const sparqlQuery = `
        PREFIX moore: <http://www.example.org/moore/ontology#>
        
        SELECT ?entry ?mooreTerm ?frenchTerm ?englishTerm ?definition ?category ?partOfSpeech ?pronunciation
        WHERE {
          ?entry a moore:LexicalEntry ;
                 moore:category ?category .
          
          FILTER(?category = "${escapedCategory}")
          
          OPTIONAL { ?entry moore:mooreTerm ?mooreTerm }
          OPTIONAL { ?entry moore:frenchTranslation ?frenchTerm }
          OPTIONAL { ?entry moore:englishTranslation ?englishTerm }
          OPTIONAL { ?entry moore:definition ?definition }
          OPTIONAL { ?entry moore:partOfSpeech ?partOfSpeech }
          OPTIONAL { ?entry moore:pronunciation ?pronunciation }
        }
        ORDER BY ?mooreTerm
        LIMIT 100
      `;

      const results = await sparqlService.query(sparqlQuery);

      res.json({
        success: true,
        category: category,
        count: results.length,
        data: results
      });

    } catch (error) {
      console.error('Erreur entrées par catégorie:', error);
      res.status(500).json({
        success: false,
        message: 'Erreur lors de la récupération des entrées',
        error: error.message
      });
    }
  }

  /**
   * Autocomplete - Suggestions de recherche
   * CORRECTION : Support du filtre de langue
   * @route GET /api/search/suggestions
   */
  async getSuggestions(req, res) {
    try {
      const { prefix, lang, limit = 10 } = req.query;

      if (!prefix || prefix.length < 2) {
        return res.json({
          success: true,
          data: []
        });
      }

      const escapedTerm = sparqlService.escapeString(prefix);

      // CORRECTION : Construire le FILTER selon la langue
      let filterCondition = '';
      
      if (lang === 'moore') {
        filterCondition = `(BOUND(?mooreTerm) && CONTAINS(LCASE(?mooreTerm), LCASE("${escapedTerm}")))`;
      } else if (lang === 'fr' || lang === 'french') {
        filterCondition = `(BOUND(?frenchTerm) && CONTAINS(LCASE(?frenchTerm), LCASE("${escapedTerm}")))`;
      } else if (lang === 'en' || lang === 'english') {
        filterCondition = `(BOUND(?englishTerm) && CONTAINS(LCASE(?englishTerm), LCASE("${escapedTerm}")))`;
      } else {
        // Par défaut : trilingue
        filterCondition = `(
          (BOUND(?mooreTerm) && CONTAINS(LCASE(?mooreTerm), LCASE("${escapedTerm}"))) ||
          (BOUND(?frenchTerm) && CONTAINS(LCASE(?frenchTerm), LCASE("${escapedTerm}"))) ||
          (BOUND(?englishTerm) && CONTAINS(LCASE(?englishTerm), LCASE("${escapedTerm}")))
        )`;
      }

      const sparqlQuery = `
        PREFIX moore: <http://www.example.org/moore/ontology#>
        
        SELECT DISTINCT ?entry ?mooreTerm ?frenchTerm ?englishTerm ?category
        WHERE {
          ?entry a moore:LexicalEntry .
          
          OPTIONAL { ?entry moore:mooreTerm ?mooreTerm }
          OPTIONAL { ?entry moore:frenchTranslation ?frenchTerm }
          OPTIONAL { ?entry moore:englishTranslation ?englishTerm }
          OPTIONAL { ?entry moore:category ?category }
          
          FILTER(${filterCondition})
        }
        ORDER BY ?mooreTerm
        LIMIT ${parseInt(limit)}
      `;

      const results = await sparqlService.query(sparqlQuery);

      res.json({
        success: true,
        data: results
      });

    } catch (error) {
      console.error('Erreur suggestions:', error);
      res.status(500).json({
        success: false,
        message: 'Erreur lors de la récupération des suggestions',
        error: error.message
      });
    }
  }

  /**
   * Statistiques générales
   * @route GET /api/stats
   */
  async getStats(req, res) {
    try {
      const statsQuery = `
        PREFIX moore: <http://www.example.org/moore/ontology#>
        
        SELECT 
          (COUNT(DISTINCT ?entry) as ?totalEntries)
          (COUNT(DISTINCT ?category) as ?totalCategories)
        WHERE {
          ?entry a moore:LexicalEntry .
          OPTIONAL { ?entry moore:category ?category }
        }
      `;

      const results = await sparqlService.query(statsQuery);

      res.json({
        success: true,
        data: results[0] || {
          totalEntries: 0,
          totalCategories: 0
        }
      });

    } catch (error) {
      console.error('Erreur statistiques:', error);
      res.status(500).json({
        success: false,
        message: 'Erreur lors de la récupération des statistiques',
        error: error.message
      });
    }
  }
}

module.exports = new SearchController();