/**
 * Service pour interagir avec Jena Fuseki via SPARQL
 * CORRIGÉ : Mapping automatique frenchTerm → frenchTranslation
 */
const axios = require('axios');
const fusekiConfig = require('../config/fuseki');

class SparqlService {
  /**
   * Exécuter une requête SPARQL SELECT
   * @param {string} sparqlQuery - Requête SPARQL SELECT
   * @returns {Promise<Array>} Résultats de la requête
   */
  async query(sparqlQuery) {
    try {
      const response = await axios({
        method: 'POST',
        url: fusekiConfig.queryEndpoint,
        headers: {
          'Content-Type': 'application/sparql-query',
          'Accept': 'application/sparql-results+json'
        },
        data: sparqlQuery,
        timeout: fusekiConfig.timeout
      });

      // Transformer les résultats SPARQL en format simplifié
      return this._transformResults(response.data);

    } catch (error) {
      console.error('Erreur lors de l\'exécution de la requête SPARQL:', error.message);
      
      if (error.response) {
        console.error('Détails de l\'erreur:', error.response.data);
        throw new Error(`Erreur Fuseki: ${error.response.status} - ${error.response.statusText}`);
      }
      
      throw new Error(`Erreur de connexion à Fuseki: ${error.message}`);
    }
  }

  /**
   * Exécuter une requête SPARQL ASK
   * @param {string} sparqlQuery - Requête SPARQL ASK
   * @returns {Promise<boolean>} True si la condition est satisfaite
   */
  async ask(sparqlQuery) {
    try {
      const response = await axios({
        method: 'POST',
        url: fusekiConfig.queryEndpoint,
        headers: {
          'Content-Type': 'application/sparql-query',
          'Accept': 'application/sparql-results+json'
        },
        data: sparqlQuery,
        timeout: fusekiConfig.timeout
      });

      return response.data.boolean || false;

    } catch (error) {
      console.error('Erreur lors de l\'exécution de la requête ASK:', error.message);
      throw new Error(`Erreur lors de l'exécution de ASK: ${error.message}`);
    }
  }

  /**
   * Exécuter une requête SPARQL UPDATE (INSERT, DELETE, etc.)
   * @param {string} sparqlUpdate - Requête SPARQL UPDATE
   * @returns {Promise<void>}
   */
  async update(sparqlUpdate) {
    try {
      const response = await axios({
        method: 'POST',
        url: fusekiConfig.updateEndpoint,
        headers: {
          'Content-Type': 'application/sparql-update'
        },
        data: sparqlUpdate,
        timeout: fusekiConfig.timeout
      });

      return response.data;

    } catch (error) {
      console.error('Erreur lors de l\'exécution de la mise à jour SPARQL:', error.message);
      
      if (error.response) {
        console.error('Détails de l\'erreur:', error.response.data);
        throw new Error(`Erreur Fuseki UPDATE: ${error.response.status} - ${error.response.statusText}`);
      }
      
      throw new Error(`Erreur de connexion à Fuseki: ${error.message}`);
    }
  }

  /**
   * Exécuter une requête SPARQL CONSTRUCT
   * @param {string} sparqlQuery - Requête SPARQL CONSTRUCT
   * @returns {Promise<string>} Graphe RDF résultant
   */
  async construct(sparqlQuery) {
    try {
      const response = await axios({
        method: 'POST',
        url: fusekiConfig.queryEndpoint,
        headers: {
          'Content-Type': 'application/sparql-query',
          'Accept': 'text/turtle'
        },
        data: sparqlQuery,
        timeout: fusekiConfig.timeout
      });

      return response.data;

    } catch (error) {
      console.error('Erreur lors de l\'exécution de CONSTRUCT:', error.message);
      throw new Error(`Erreur lors de l'exécution de CONSTRUCT: ${error.message}`);
    }
  }

  /**
   * Exécuter une requête SPARQL DESCRIBE
   * @param {string} resourceUri - URI de la ressource à décrire
   * @returns {Promise<string>} Description RDF de la ressource
   */
  async describe(resourceUri) {
    try {
      const sparqlQuery = `DESCRIBE <${resourceUri}>`;
      
      const response = await axios({
        method: 'POST',
        url: fusekiConfig.queryEndpoint,
        headers: {
          'Content-Type': 'application/sparql-query',
          'Accept': 'text/turtle'
        },
        data: sparqlQuery,
        timeout: fusekiConfig.timeout
      });

      return response.data;

    } catch (error) {
      console.error('Erreur lors de l\'exécution de DESCRIBE:', error.message);
      throw new Error(`Erreur lors de l'exécution de DESCRIBE: ${error.message}`);
    }
  }

  /**
   * Uploader des données RDF dans Fuseki
   * @param {string} rdfData - Données RDF (Turtle, RDF/XML, etc.)
   * @param {string} format - Format des données (turtle, rdfxml, ntriples, etc.)
   * @returns {Promise<void>}
   */
  async uploadData(rdfData, format = 'turtle') {
    try {
      const contentTypeMap = {
        'turtle': 'text/turtle',
        'rdfxml': 'application/rdf+xml',
        'ntriples': 'application/n-triples',
        'nquads': 'application/n-quads',
        'jsonld': 'application/ld+json'
      };

      const contentType = contentTypeMap[format] || 'text/turtle';

      const response = await axios({
        method: 'POST',
        url: fusekiConfig.dataEndpoint,
        headers: {
          'Content-Type': contentType
        },
        data: rdfData,
        timeout: fusekiConfig.timeout
      });

      return response.data;

    } catch (error) {
      console.error('Erreur lors de l\'upload des données:', error.message);
      throw new Error(`Erreur lors de l'upload: ${error.message}`);
    }
  }

  /**
   * Vider le dataset (ATTENTION: Supprime toutes les données)
   * @returns {Promise<void>}
   */
  async clearDataset() {
    try {
      const sparqlUpdate = `
        DELETE {
          ?s ?p ?o
        }
        WHERE {
          ?s ?p ?o
        }
      `;

      return await this.update(sparqlUpdate);

    } catch (error) {
      console.error('Erreur lors du vidage du dataset:', error.message);
      throw new Error(`Erreur lors du vidage: ${error.message}`);
    }
  }

  /**
   * Compter le nombre de triples dans le dataset
   * @returns {Promise<number>}
   */
  async countTriples() {
    try {
      const sparqlQuery = `
        SELECT (COUNT(*) as ?count)
        WHERE {
          ?s ?p ?o
        }
      `;

      const results = await this.query(sparqlQuery);
      return parseInt(results[0]?.count || 0);

    } catch (error) {
      console.error('Erreur lors du comptage des triples:', error.message);
      throw new Error(`Erreur lors du comptage: ${error.message}`);
    }
  }

  /**
   * Tester la connexion à Fuseki
   * @returns {Promise<boolean>}
   */
  async testConnection() {
    try {
      const sparqlQuery = 'ASK { ?s ?p ?o }';
      await this.ask(sparqlQuery);
      return true;
    } catch (error) {
      console.error('Échec du test de connexion à Fuseki:', error.message);
      return false;
    }
  }

  /**
   * Transformer les résultats SPARQL JSON en format simplifié
   * CORRIGÉ : Mapping automatique des noms de variables
   * @private
   * @param {Object} sparqlResults - Résultats au format SPARQL JSON
   * @returns {Array} Tableau d'objets simplifiés
   */
  _transformResults(sparqlResults) {
    if (!sparqlResults.results || !sparqlResults.results.bindings) {
      return [];
    }

    return sparqlResults.results.bindings.map(binding => {
      const result = {};
      
      Object.keys(binding).forEach(variable => {
        const value = binding[variable].value;
        
        // CORRECTION : Mapper les noms de variables pour correspondre au frontend
        if (variable === 'frenchTerm') {
          result.frenchTranslation = value;  // Frontend attend frenchTranslation
        } else if (variable === 'englishTerm') {
          result.englishTranslation = value; // Frontend attend englishTranslation
        } else {
          result[variable] = value;          // Les autres restent inchangés
        }
      });

      return result;
    });
  }

  /**
   * Échapper les chaînes pour SPARQL
   * @param {string} str - Chaîne à échapper
   * @returns {string} Chaîne échappée
   */
  escapeString(str) {
    if (typeof str !== 'string') {
      return str;
    }

    return str
      .replace(/\\/g, '\\\\')
      .replace(/"/g, '\\"')
      .replace(/\n/g, '\\n')
      .replace(/\r/g, '\\r')
      .replace(/\t/g, '\\t');
  }

  /**
   * Valider une URI
   * @param {string} uri - URI à valider
   * @returns {boolean}
   */
  isValidUri(uri) {
    try {
      new URL(uri);
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Créer un namespace
   * @param {string} prefix - Préfixe du namespace
   * @param {string} uri - URI du namespace
   * @returns {string} Déclaration PREFIX SPARQL
   */
  createPrefix(prefix, uri) {
    return `PREFIX ${prefix}: <${uri}>`;
  }

  /**
   * Obtenir les statistiques du dataset
   * @returns {Promise<Object>}
   */
  async getDatasetStats() {
    try {
      const [
        totalTriples,
        totalSubjects,
        totalPredicates,
        totalClasses
      ] = await Promise.all([
        this.countTriples(),
        this._countDistinct('?s'),
        this._countDistinct('?p'),
        this._countClasses()
      ]);

      return {
        totalTriples,
        totalSubjects,
        totalPredicates,
        totalClasses
      };

    } catch (error) {
      console.error('Erreur lors de la récupération des statistiques:', error.message);
      throw error;
    }
  }

  /**
   * Compter les éléments distincts
   * @private
   */
  async _countDistinct(variable) {
    const sparqlQuery = `
      SELECT (COUNT(DISTINCT ${variable}) as ?count)
      WHERE {
        ?s ?p ?o
        BIND(?s AS ${variable})
      }
    `;

    const results = await this.query(sparqlQuery);
    return parseInt(results[0]?.count || 0);
  }

  /**
   * Compter les classes
   * @private
   */
  async _countClasses() {
    const sparqlQuery = `
      PREFIX rdf: <http://www.w3.org/1999/02/22-rdf-syntax-ns#>
      PREFIX rdfs: <http://www.w3.org/2000/01/rdf-schema#>
      
      SELECT (COUNT(DISTINCT ?class) as ?count)
      WHERE {
        { ?class a rdfs:Class }
        UNION
        { ?class a owl:Class }
      }
    `;

    try {
      const results = await this.query(sparqlQuery);
      return parseInt(results[0]?.count || 0);
    } catch {
      return 0;
    }
  }
}

module.exports = new SparqlService();