/**
 * Contrôleur pour la visualisation de l'ontologie et les statistiques
 */
const sparqlService = require('../services/sparqlService');

class VisualizationController {
  /**
   * Obtenir les statistiques générales du dictionnaire
   * @route GET /api/visualization/stats
   */
  async getStatistics(req, res) {
    try {
      const totalEntriesQuery = `
        PREFIX moore: <http://www.example.org/moore/ontology#>
        
        SELECT (COUNT(DISTINCT ?entry) as ?total)
        WHERE {
          ?entry a moore:LexicalEntry .
        }
      `;

      const categoriesQuery = `
        PREFIX moore: <http://www.example.org/moore/ontology#>
        
        SELECT ?category (COUNT(?entry) as ?count)
        WHERE {
          ?entry a moore:LexicalEntry ;
                 moore:category ?category .
        }
        GROUP BY ?category
        ORDER BY DESC(?count)
      `;

      const posQuery = `
        PREFIX moore: <http://www.example.org/moore/ontology#>
        
        SELECT ?partOfSpeech (COUNT(?entry) as ?count)
        WHERE {
          ?entry a moore:LexicalEntry ;
                 moore:partOfSpeech ?partOfSpeech .
        }
        GROUP BY ?partOfSpeech
        ORDER BY DESC(?count)
      `;

      const withExamplesQuery = `
        PREFIX moore: <http://www.example.org/moore/ontology#>
        
        SELECT (COUNT(DISTINCT ?entry) as ?total)
        WHERE {
          ?entry a moore:LexicalEntry ;
                 moore:example ?example .
        }
      `;

      const [totalResults, categoryResults, posResults, examplesResults] = await Promise.all([
        sparqlService.query(totalEntriesQuery),
        sparqlService.query(categoriesQuery),
        sparqlService.query(posQuery),
        sparqlService.query(withExamplesQuery)
      ]);

      res.json({
        success: true,
        data: {
          totalEntries: parseInt(totalResults[0]?.total || 0),
          withExamples: parseInt(examplesResults[0]?.total || 0),
          byCategory: categoryResults,
          byPartOfSpeech: posResults
        }
      });

    } catch (error) {
      console.error('Erreur lors de la récupération des statistiques:', error);
      res.status(500).json({
        success: false,
        message: 'Erreur lors de la récupération des statistiques',
        error: error.message
      });
    }
  }

  /**
   * Obtenir les relations sémantiques d'un terme
   * @route GET /api/visualization/relations/:id
   */
  async getRelations(req, res) {
    try {
      const { id } = req.params;
      const decodedId = decodeURIComponent(id);

      const sparqlQuery = `
        PREFIX moore: <http://www.example.org/moore/ontology#>
        PREFIX skos: <http://www.w3.org/2004/02/skos/core#>
        
        SELECT ?relationType ?relatedTerm ?relatedId
        WHERE {
          {
            <${decodedId}> ?relationType ?relatedId .
            ?relatedId a moore:LexicalEntry ;
                      moore:mooreTerm ?relatedTerm .
            FILTER(?relationType IN (
              moore:synonym, moore:antonym, moore:related,
              skos:broader, skos:narrower, skos:related
            ))
          }
          UNION
          {
            ?relatedId ?relationType <${decodedId}> .
            ?relatedId a moore:LexicalEntry ;
                      moore:mooreTerm ?relatedTerm .
            FILTER(?relationType IN (
              moore:synonym, moore:antonym, moore:related,
              skos:broader, skos:narrower, skos:related
            ))
          }
        }
      `;

      const results = await sparqlService.query(sparqlQuery);

      const relations = {
        synonyms: [],
        antonyms: [],
        related: [],
        broader: [],
        narrower: []
      };

      results.forEach(({ relationType, relatedTerm, relatedId }) => {
        const relation = { term: relatedTerm, id: relatedId };

        if (relationType.includes('synonym')) {
          relations.synonyms.push(relation);
        } else if (relationType.includes('antonym')) {
          relations.antonyms.push(relation);
        } else if (relationType.includes('broader')) {
          relations.broader.push(relation);
        } else if (relationType.includes('narrower')) {
          relations.narrower.push(relation);
        } else {
          relations.related.push(relation);
        }
      });

      res.json({
        success: true,
        data: relations
      });

    } catch (error) {
      console.error('Erreur lors de la récupération des relations:', error);
      res.status(500).json({
        success: false,
        message: 'Erreur lors de la récupération des relations',
        error: error.message
      });
    }
  }

  /**
   * Obtenir le graphe de relations pour visualisation
   * @route GET /api/visualization/graph
   */
  async getGraph(req, res) {
    try {
      const { term, depth = 2 } = req.query;

      if (!term) {
        return res.status(400).json({
          success: false,
          message: 'Le terme est requis'
        });
      }

      const findTermQuery = `
        PREFIX moore: <http://www.example.org/moore/ontology#>
        
        SELECT ?id
        WHERE {
          ?id a moore:LexicalEntry ;
              moore:mooreTerm "${term}" .
        }
        LIMIT 1
      `;

      const termResults = await sparqlService.query(findTermQuery);

      if (termResults.length === 0) {
        return res.status(404).json({
          success: false,
          message: 'Terme non trouvé'
        });
      }

      const termId = termResults[0].id;

      const graphQuery = `
        PREFIX moore: <http://www.example.org/moore/ontology#>
        PREFIX skos: <http://www.w3.org/2004/02/skos/core#>
        
        SELECT DISTINCT ?source ?sourceLabel ?relation ?target ?targetLabel
        WHERE {
          {
            <${termId}> ?relation ?target .
            <${termId}> moore:mooreTerm ?sourceLabel .
            ?target moore:mooreTerm ?targetLabel .
            FILTER(?relation IN (skos:related, skos:broader, skos:narrower, moore:synonym, moore:antonym))
            BIND(<${termId}> AS ?source)
          }
          UNION
          {
            ?source ?relation <${termId}> .
            ?source moore:mooreTerm ?sourceLabel .
            <${termId}> moore:mooreTerm ?targetLabel .
            FILTER(?relation IN (skos:related, skos:broader, skos:narrower, moore:synonym, moore:antonym))
            BIND(<${termId}> AS ?target)
          }
        }
      `;

      const graphResults = await sparqlService.query(graphQuery);

      const nodes = new Map();
      const links = [];

      nodes.set(termId, {
        id: termId,
        label: term,
        type: 'central'
      });

      graphResults.forEach(({ source, sourceLabel, relation, target, targetLabel }) => {
        if (!nodes.has(source)) {
          nodes.set(source, { id: source, label: sourceLabel, type: 'related' });
        }
        if (!nodes.has(target)) {
          nodes.set(target, { id: target, label: targetLabel, type: 'related' });
        }

        links.push({
          source,
          target,
          relation: relation.split('#').pop(),
          type: relation.split('#').pop()
        });
      });

      res.json({
        success: true,
        data: {
          nodes: Array.from(nodes.values()),
          links
        }
      });

    } catch (error) {
      console.error('Erreur lors de la génération du graphe:', error);
      res.status(500).json({
        success: false,
        message: 'Erreur lors de la génération du graphe',
        error: error.message
      });
    }
  }

  /**
   * Obtenir la hiérarchie taxonomique
   * @route GET /api/visualization/taxonomy
   */
  async getTaxonomy(req, res) {
    try {
      const { category } = req.query;

      let filterClause = '';
      if (category) {
        filterClause = `FILTER(?category = "${category}")`;
      }

      const sparqlQuery = `
        PREFIX moore: <http://www.example.org/moore/ontology#>
        PREFIX skos: <http://www.w3.org/2004/02/skos/core#>
        
        SELECT DISTINCT ?concept ?label ?parent ?parentLabel ?category
        WHERE {
          ?concept a moore:LexicalEntry ;
                   moore:mooreTerm ?label .
          
          OPTIONAL {
            ?concept skos:broader ?parent .
            ?parent moore:mooreTerm ?parentLabel .
          }
          
          OPTIONAL { ?concept moore:category ?category }
          
          ${filterClause}
        }
        ORDER BY ?parent ?label
      `;

      const results = await sparqlService.query(sparqlQuery);
      const tree = this._buildTree(results);

      res.json({
        success: true,
        data: tree
      });

    } catch (error) {
      console.error('Erreur lors de la récupération de la taxonomie:', error);
      res.status(500).json({
        success: false,
        message: 'Erreur lors de la récupération de la taxonomie',
        error: error.message
      });
    }
  }

  _buildTree(results) {
    const nodeMap = new Map();
    const roots = [];

    results.forEach(({ concept, label, parent, parentLabel, category }) => {
      if (!nodeMap.has(concept)) {
        nodeMap.set(concept, { id: concept, label, category, children: [] });
      }
      if (parent && !nodeMap.has(parent)) {
        nodeMap.set(parent, { id: parent, label: parentLabel, children: [] });
      }
    });

    results.forEach(({ concept, parent }) => {
      const node = nodeMap.get(concept);
      if (parent) {
        const parentNode = nodeMap.get(parent);
        if (parentNode) parentNode.children.push(node);
      } else {
        roots.push(node);
      }
    });

    return roots;
  }

  /**
   * Rechercher des exemples d'utilisation
   * @route GET /api/visualization/examples
   */
  async getExamples(req, res) {
    try {
      const { limit = 10, category } = req.query;

      let filterClause = '';
      if (category) {
        filterClause = `?entry moore:category "${category}" .`;
      }

      const sparqlQuery = `
        PREFIX moore: <http://www.example.org/moore/ontology#>
        
        SELECT ?term ?example ?translation
        WHERE {
          ?entry a moore:LexicalEntry ;
                 moore:mooreTerm ?term ;
                 moore:example ?example .
          
          ${filterClause}
          
          OPTIONAL { ?entry moore:exampleTranslation ?translation }
        }
        LIMIT ${limit}
      `;

      const results = await sparqlService.query(sparqlQuery);

      res.json({
        success: true,
        count: results.length,
        data: results
      });

    } catch (error) {
      console.error('Erreur lors de la récupération des exemples:', error);
      res.status(500).json({
        success: false,
        message: 'Erreur lors de la récupération des exemples',
        error: error.message
      });
    }
  }
}

module.exports = new VisualizationController();