/**
 * Contrôleur pour l'administration du dictionnaire
 */
const sparqlService = require('../services/sparqlService');

class AdminController {
  /**
   * Créer une nouvelle entrée dans le dictionnaire
   * @route POST /api/admin/entries
   */
  async createEntry(req, res) {
    try {
      const {
        mooreTerm,
        frenchTranslation,
        englishTranslation,
        definition,
        example,
        exampleTranslation,
        category,
        partOfSpeech,
        pronunciation
      } = req.body;

      // Validation
      if (!mooreTerm || !frenchTranslation || !englishTranslation) {
        return res.status(400).json({
          success: false,
          message: 'Les termes en mooré, français et anglais sont requis'
        });
      }

      // Générer un ID unique pour l'entrée
      const entryId = `http://www.example.org/moore#entry_${Date.now()}`;

      // Construire la requête SPARQL INSERT
      const sparqlUpdate = `
        PREFIX moore: <http://www.example.org/moore#>
        PREFIX rdfs: <http://www.w3.org/2000/01/rdf-schema#>
        PREFIX xsd: <http://www.w3.org/2001/XMLSchema#>
        
        INSERT DATA {
          <${entryId}> a moore:LexicalEntry ;
                       moore:mooreTerm "${this._escapeString(mooreTerm)}" ;
                       moore:frenchTranslation "${this._escapeString(frenchTranslation)}" ;
                       moore:englishTranslation "${this._escapeString(englishTranslation)}" ;
                       ${definition ? `moore:definition "${this._escapeString(definition)}" ;` : ''}
                       ${example ? `moore:example "${this._escapeString(example)}" ;` : ''}
                       ${exampleTranslation ? `moore:exampleTranslation "${this._escapeString(exampleTranslation)}" ;` : ''}
                       ${category ? `moore:category "${this._escapeString(category)}" ;` : ''}
                       ${partOfSpeech ? `moore:partOfSpeech "${this._escapeString(partOfSpeech)}" ;` : ''}
                       ${pronunciation ? `moore:pronunciation "${this._escapeString(pronunciation)}" ;` : ''}
                       moore:createdAt "${new Date().toISOString()}"^^xsd:dateTime .
        }
      `;

      await sparqlService.update(sparqlUpdate);

      res.status(201).json({
        success: true,
        message: 'Entrée créée avec succès',
        data: {
          id: entryId,
          mooreTerm,
          frenchTranslation,
          englishTranslation
        }
      });

    } catch (error) {
      console.error('Erreur lors de la création de l\'entrée:', error);
      res.status(500).json({
        success: false,
        message: 'Erreur lors de la création de l\'entrée',
        error: error.message
      });
    }
  }

  /**
   * Mettre à jour une entrée existante
   * @route PUT /api/admin/entries/:id
   */
  async updateEntry(req, res) {
    try {
      const { id } = req.params;
      const updates = req.body;

      // Vérifier que l'entrée existe
      const checkQuery = `
        PREFIX moore: <http://www.example.org/moore#>
        
        ASK {
          <${id}> a moore:LexicalEntry .
        }
      `;

      const exists = await sparqlService.ask(checkQuery);

      if (!exists) {
        return res.status(404).json({
          success: false,
          message: 'Entrée non trouvée'
        });
      }

      // Construire la requête de suppression et d'insertion
      const deleteTriples = [];
      const insertTriples = [];

      Object.entries(updates).forEach(([key, value]) => {
        if (value !== undefined && value !== null) {
          const predicate = `moore:${key}`;
          deleteTriples.push(`<${id}> ${predicate} ?old${key} .`);
          insertTriples.push(`<${id}> ${predicate} "${this._escapeString(value)}" .`);
        }
      });

      const sparqlUpdate = `
        PREFIX moore: <http://www.example.org/moore#>
        PREFIX xsd: <http://www.w3.org/2001/XMLSchema#>
        
        DELETE {
          ${deleteTriples.join('\n          ')}
        }
        INSERT {
          ${insertTriples.join('\n          ')}
          <${id}> moore:updatedAt "${new Date().toISOString()}"^^xsd:dateTime .
        }
        WHERE {
          <${id}> a moore:LexicalEntry .
          ${deleteTriples.map((t, i) => `OPTIONAL { ${t} }`).join('\n          ')}
        }
      `;

      await sparqlService.update(sparqlUpdate);

      res.json({
        success: true,
        message: 'Entrée mise à jour avec succès',
        data: { id, ...updates }
      });

    } catch (error) {
      console.error('Erreur lors de la mise à jour de l\'entrée:', error);
      res.status(500).json({
        success: false,
        message: 'Erreur lors de la mise à jour de l\'entrée',
        error: error.message
      });
    }
  }

  /**
   * Supprimer une entrée
   * @route DELETE /api/admin/entries/:id
   */
  async deleteEntry(req, res) {
    try {
      const { id } = req.params;

      // Vérifier que l'entrée existe
      const checkQuery = `
        PREFIX moore: <http://www.example.org/moore#>
        
        ASK {
          <${id}> a moore:LexicalEntry .
        }
      `;

      const exists = await sparqlService.ask(checkQuery);

      if (!exists) {
        return res.status(404).json({
          success: false,
          message: 'Entrée non trouvée'
        });
      }

      // Supprimer toutes les triples liées à l'entrée
      const sparqlUpdate = `
        PREFIX moore: <http://www.example.org/moore#>
        
        DELETE {
          <${id}> ?p ?o .
          ?s ?p2 <${id}> .
        }
        WHERE {
          {
            <${id}> ?p ?o .
          }
          UNION
          {
            ?s ?p2 <${id}> .
          }
        }
      `;

      await sparqlService.update(sparqlUpdate);

      res.json({
        success: true,
        message: 'Entrée supprimée avec succès'
      });

    } catch (error) {
      console.error('Erreur lors de la suppression de l\'entrée:', error);
      res.status(500).json({
        success: false,
        message: 'Erreur lors de la suppression de l\'entrée',
        error: error.message
      });
    }
  }

  /**
   * Créer une relation entre deux entrées
   * @route POST /api/admin/relations
   */
  async createRelation(req, res) {
    try {
      const { sourceId, targetId, relationType } = req.body;

      // Validation
      if (!sourceId || !targetId || !relationType) {
        return res.status(400).json({
          success: false,
          message: 'sourceId, targetId et relationType sont requis'
        });
      }

      // Types de relations autorisés
      const validRelations = ['synonym', 'antonym', 'related', 'broader', 'narrower'];
      if (!validRelations.includes(relationType)) {
        return res.status(400).json({
          success: false,
          message: `Type de relation invalide. Types autorisés: ${validRelations.join(', ')}`
        });
      }

      // Vérifier que les deux entrées existent
      const checkQuery = `
        PREFIX moore: <http://www.example.org/moore#>
        
        ASK {
          <${sourceId}> a moore:LexicalEntry .
          <${targetId}> a moore:LexicalEntry .
        }
      `;

      const exist = await sparqlService.ask(checkQuery);

      if (!exist) {
        return res.status(404).json({
          success: false,
          message: 'Une ou plusieurs entrées n\'existent pas'
        });
      }

      // Créer la relation
      const sparqlUpdate = `
        PREFIX moore: <http://www.example.org/moore#>
        PREFIX skos: <http://www.w3.org/2004/02/skos/core#>
        
        INSERT DATA {
          ${relationType === 'broader' || relationType === 'narrower' 
            ? `<${sourceId}> skos:${relationType} <${targetId}> .`
            : `<${sourceId}> moore:${relationType} <${targetId}> .`
          }
        }
      `;

      await sparqlService.update(sparqlUpdate);

      res.status(201).json({
        success: true,
        message: 'Relation créée avec succès',
        data: { sourceId, targetId, relationType }
      });

    } catch (error) {
      console.error('Erreur lors de la création de la relation:', error);
      res.status(500).json({
        success: false,
        message: 'Erreur lors de la création de la relation',
        error: error.message
      });
    }
  }

  /**
   * Supprimer une relation
   * @route DELETE /api/admin/relations
   */
  async deleteRelation(req, res) {
    try {
      const { sourceId, targetId, relationType } = req.body;

      if (!sourceId || !targetId || !relationType) {
        return res.status(400).json({
          success: false,
          message: 'sourceId, targetId et relationType sont requis'
        });
      }

      const sparqlUpdate = `
        PREFIX moore: <http://www.example.org/moore#>
        PREFIX skos: <http://www.w3.org/2004/02/skos/core#>
        
        DELETE {
          ${relationType === 'broader' || relationType === 'narrower'
            ? `<${sourceId}> skos:${relationType} <${targetId}> .`
            : `<${sourceId}> moore:${relationType} <${targetId}> .`
          }
        }
        WHERE {
          ${relationType === 'broader' || relationType === 'narrower'
            ? `<${sourceId}> skos:${relationType} <${targetId}> .`
            : `<${sourceId}> moore:${relationType} <${targetId}> .`
          }
        }
      `;

      await sparqlService.update(sparqlUpdate);

      res.json({
        success: true,
        message: 'Relation supprimée avec succès'
      });

    } catch (error) {
      console.error('Erreur lors de la suppression de la relation:', error);
      res.status(500).json({
        success: false,
        message: 'Erreur lors de la suppression de la relation',
        error: error.message
      });
    }
  }

  /**
   * Import en masse (fichier CSV ou JSON)
   * @route POST /api/admin/import
   */
  async bulkImport(req, res) {
    try {
      const { entries } = req.body;

      if (!Array.isArray(entries) || entries.length === 0) {
        return res.status(400).json({
          success: false,
          message: 'Un tableau d\'entrées est requis'
        });
      }

      const insertStatements = entries.map((entry, index) => {
        const entryId = `http://www.example.org/moore#entry_${Date.now()}_${index}`;
        
        return `
          <${entryId}> a moore:LexicalEntry ;
                       moore:mooreTerm "${this._escapeString(entry.mooreTerm)}" ;
                       moore:frenchTranslation "${this._escapeString(entry.frenchTranslation)}" ;
                       moore:englishTranslation "${this._escapeString(entry.englishTranslation)}" ;
                       ${entry.definition ? `moore:definition "${this._escapeString(entry.definition)}" ;` : ''}
                       ${entry.category ? `moore:category "${this._escapeString(entry.category)}" ;` : ''}
                       ${entry.partOfSpeech ? `moore:partOfSpeech "${this._escapeString(entry.partOfSpeech)}" ;` : ''}
                       moore:createdAt "${new Date().toISOString()}"^^xsd:dateTime .
        `;
      }).join('\n');

      const sparqlUpdate = `
        PREFIX moore: <http://www.example.org/moore#>
        PREFIX xsd: <http://www.w3.org/2001/XMLSchema#>
        
        INSERT DATA {
          ${insertStatements}
        }
      `;

      await sparqlService.update(sparqlUpdate);

      res.status(201).json({
        success: true,
        message: `${entries.length} entrée(s) importée(s) avec succès`,
        count: entries.length
      });

    } catch (error) {
      console.error('Erreur lors de l\'import en masse:', error);
      res.status(500).json({
        success: false,
        message: 'Erreur lors de l\'import en masse',
        error: error.message
      });
    }
  }

  /**
   * Obtenir toutes les entrées (avec pagination)
   * @route GET /api/admin/entries
   */
  async getAllEntries(req, res) {
    try {
      const { page = 1, limit = 50, sortBy = 'mooreTerm' } = req.query;
      const offset = (page - 1) * limit;

      const sparqlQuery = `
        PREFIX moore: <http://www.example.org/moore#>
        
        SELECT ?id ?mooreTerm ?frenchTranslation ?englishTranslation 
               ?category ?partOfSpeech ?createdAt
        WHERE {
          ?id a moore:LexicalEntry ;
              moore:mooreTerm ?mooreTerm ;
              moore:frenchTranslation ?frenchTranslation ;
              moore:englishTranslation ?englishTranslation .
          
          OPTIONAL { ?id moore:category ?category }
          OPTIONAL { ?id moore:partOfSpeech ?partOfSpeech }
          OPTIONAL { ?id moore:createdAt ?createdAt }
        }
        ORDER BY ?${sortBy}
        LIMIT ${limit}
        OFFSET ${offset}
      `;

      const results = await sparqlService.query(sparqlQuery);

      res.json({
        success: true,
        page: parseInt(page),
        limit: parseInt(limit),
        count: results.length,
        data: results
      });

    } catch (error) {
      console.error('Erreur lors de la récupération des entrées:', error);
      res.status(500).json({
        success: false,
        message: 'Erreur lors de la récupération des entrées',
        error: error.message
      });
    }
  }

  /**
   * Échapper les chaînes pour SPARQL
   * @private
   */
  _escapeString(str) {
    return str
      .replace(/\\/g, '\\\\')
      .replace(/"/g, '\\"')
      .replace(/\n/g, '\\n')
      .replace(/\r/g, '\\r')
      .replace(/\t/g, '\\t');
  }
}

module.exports = new AdminController();