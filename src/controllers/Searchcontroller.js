/**
 * Contrôleur pour les opérations de recherche dans le dictionnaire
 * MODIFIÉ : Recherche trilingue automatique (Mooré + Français + Anglais)
 */
const sparqlService = require('../services/sparqlService');

class SearchController {
  /**
   * Rechercher un mot dans le dictionnaire
   * NOUVEAU : Recherche automatique dans les 3 langues simultanément
   * @route GET /api/search
   * @param {string} req.query.term - Terme à rechercher
   */
  async searchWord(req, res) {
  try {
    const { term, lang } = req.query;  // ✅ Récupère lang

    if (!term) {
      return res.status(400).json({
        success: false,
        message: 'Le terme de recherche est requis'
      });
    }

    const escapedTerm = sparqlService.escapeString(term);

    // ✅ CORRECTION : Construire le FILTER selon la langue
    let filterCondition = '';
    
    // Normaliser lang (vide, undefined, null → recherche trilingue)
    const searchLang = lang && lang.trim() !== '' ? lang.toLowerCase().trim() : null;
    
    if (searchLang === 'moore') {
      // Chercher UNIQUEMENT dans mooreTerm
      filterCondition = `(BOUND(?mooreTerm) && CONTAINS(LCASE(?mooreTerm), LCASE("${escapedTerm}")))`;
    } else if (searchLang === 'fr' || searchLang === 'french' || searchLang === 'francais') {
      // Chercher UNIQUEMENT dans frenchTerm
      filterCondition = `(BOUND(?frenchTerm) && CONTAINS(LCASE(?frenchTerm), LCASE("${escapedTerm}")))`;
    } else if (searchLang === 'en' || searchLang === 'english' || searchLang === 'anglais') {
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
      searchedIn: searchLang || 'all',
      searchedLangs: searchLang ? [searchLang] : ['mooré', 'français', 'anglais']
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
        hasExample
      } = req.body;

      let filters = [];
      
      // NOUVEAU : Si term fourni, chercher dans les 3 langues
      if (term) {
        filters.push(`(
          CONTAINS(LCASE(?mooreTerm), LCASE("${term}")) ||
          CONTAINS(LCASE(?frenchTerm), LCASE("${term}")) ||
          CONTAINS(LCASE(STR(?englishTerm)), LCASE("${term}"))
        )`);
      }
      
      if (category) {
        filters.push(`?category = "${category}"`);
      }
      
      if (partOfSpeech) {
        filters.push(`?partOfSpeech = "${partOfSpeech}"`);
      }

      const filterString = filters.length > 0 ? `FILTER(${filters.join(' && ')})` : '';

      const sparqlQuery = `
        PREFIX moore: <http://www.example.org/moore/ontology#>
        
        SELECT DISTINCT ?entry ?mooreTerm ?frenchTerm ?englishTerm ?definition ?example ?exampleTranslation ?category ?partOfSpeech ?pronunciation
        WHERE {
          ?entry a moore:LexicalEntry .
          
          OPTIONAL { ?entry moore:mooreTerm ?mooreTerm }
          OPTIONAL { ?entry moore:frenchTranslation ?frenchTerm }
          OPTIONAL { ?entry moore:englishTranslation ?englishTerm }
          OPTIONAL { ?entry moore:definition ?definition }
          OPTIONAL { ?entry moore:example ?example }
          OPTIONAL { ?entry moore:exampleTranslation ?exampleTranslation }
          OPTIONAL { ?entry moore:category ?category }
          OPTIONAL { ?entry moore:partOfSpeech ?partOfSpeech }
          OPTIONAL { ?entry moore:pronunciation ?pronunciation }
          
          ${hasExample ? '?entry moore:example ?example .' : ''}
          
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
      
      const sparqlQuery = `
        PREFIX moore: <http://www.example.org/moore/ontology#>
        
        SELECT ?entry ?mooreTerm ?frenchTerm ?englishTerm ?definition ?example ?exampleTranslation ?category ?partOfSpeech ?pronunciation
        WHERE {
          BIND(<${entryId}> AS ?entry)
          
          ?entry a moore:LexicalEntry .
          
          OPTIONAL { ?entry moore:mooreTerm ?mooreTerm }
          OPTIONAL { ?entry moore:frenchTranslation ?frenchTerm }
          OPTIONAL { ?entry moore:englishTranslation ?englishTerm }
          OPTIONAL { ?entry moore:definition ?definition }
          OPTIONAL { ?entry moore:example ?example }
          OPTIONAL { ?entry moore:exampleTranslation ?exampleTranslation }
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

      res.json({
        success: true,
        data: results[0]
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
      
      const sparqlQuery = `
        PREFIX moore: <http://www.example.org/moore/ontology#>
        
        SELECT ?entry ?mooreTerm ?frenchTerm ?englishTerm ?definition ?category ?partOfSpeech ?pronunciation
        WHERE {
          ?entry a moore:LexicalEntry ;
                 moore:category ?category .
          
          FILTER(?category = "${category}")
          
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
   * NOUVEAU : Suggestions trilingues
   * @route GET /api/search/suggest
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

    // Construire le FILTER selon la langue
    let filterCondition = '';
    
    const searchLang = lang && lang.trim() !== '' ? lang.toLowerCase().trim() : null;
    
    if (searchLang === 'moore') {
      filterCondition = `(BOUND(?mooreTerm) && CONTAINS(LCASE(?mooreTerm), LCASE("${escapedTerm}")))`;
    } else if (searchLang === 'fr' || searchLang === 'french') {
      filterCondition = `(BOUND(?frenchTerm) && CONTAINS(LCASE(?frenchTerm), LCASE("${escapedTerm}")))`;
    } else if (searchLang === 'en' || searchLang === 'english') {
      filterCondition = `(BOUND(?englishTerm) && CONTAINS(LCASE(?englishTerm), LCASE("${escapedTerm}")))`;
    } else {
      // Trilingue par défaut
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
          (COUNT(DISTINCT ?example) as ?entriesWithExamples)
        WHERE {
          ?entry a moore:LexicalEntry .
          OPTIONAL { ?entry moore:category ?category }
          OPTIONAL { ?entry moore:example ?example }
        }
      `;

      const results = await sparqlService.query(statsQuery);

      res.json({
        success: true,
        data: results[0] || {}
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