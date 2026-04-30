/**
 * Configuration de la connexion à Apache Jena Fuseki
 */

const FUSEKI_URL = process.env.FUSEKI_URL || 'http://localhost:3030';
const FUSEKI_DATASET = process.env.FUSEKI_DATASET || 'moore';

const fusekiConfig = {
  // URL de base de Fuseki
  baseUrl: FUSEKI_URL,
  
  // Nom du dataset
  dataset: FUSEKI_DATASET,
  
  // Endpoints SPARQL
  queryEndpoint: `${FUSEKI_URL}/${FUSEKI_DATASET}/sparql`,
  updateEndpoint: `${FUSEKI_URL}/${FUSEKI_DATASET}/update`,
  dataEndpoint: `${FUSEKI_URL}/${FUSEKI_DATASET}/data`,
  uploadEndpoint: `${FUSEKI_URL}/${FUSEKI_DATASET}/upload`,
  
  // Options de requête
  timeout: 30000, // 30 secondes
  maxRetries: 3,
  retryDelay: 1000, // 1 seconde
  
  // Préfixes par défaut pour les requêtes SPARQL
  defaultPrefixes: {
    moore: 'http://www.example.org/moore/ontology#',
    rdf: 'http://www.w3.org/1999/02/22-rdf-syntax-ns#',
    rdfs: 'http://www.w3.org/2000/01/rdf-schema#',
    owl: 'http://www.w3.org/2002/07/owl#',
    skos: 'http://www.w3.org/2004/02/skos/core#',
    xsd: 'http://www.w3.org/2001/XMLSchema#',
    dc: 'http://purl.org/dc/elements/1.1/',
    dcterms: 'http://purl.org/dc/terms/'
  },
  
  /**
   * Générer la chaîne de préfixes SPARQL
   */
  getPrefixesString() {
    return Object.entries(this.defaultPrefixes)
      .map(([prefix, uri]) => `PREFIX ${prefix}: <${uri}>`)
      .join('\n');
  },
  
  /**
   * Vérifier si Fuseki est accessible
   */
  async checkConnection() {
    try {
      const axios = require('axios');
      const response = await axios.get(`${this.baseUrl}/$/ping`, {
        timeout: 5000
      });
      return response.status === 200;
    } catch (error) {
      console.error('Impossible de se connecter à Fuseki:', error.message);
      return false;
    }
  },
  
  /**
   * Obtenir les informations du serveur Fuseki
   */
  async getServerInfo() {
    try {
      const axios = require('axios');
      const response = await axios.get(`${this.baseUrl}/$/server`, {
        timeout: 5000,
        headers: {
          'Accept': 'application/json'
        }
      });
      return response.data;
    } catch (error) {
      console.error('Erreur lors de la récupération des infos serveur:', error.message);
      throw error;
    }
  },
  
  /**
   * Obtenir les informations d'un dataset
   */
  async getDatasetInfo() {
    try {
      const axios = require('axios');
      const response = await axios.get(`${this.baseUrl}/$/datasets/${this.dataset}`, {
        timeout: 5000,
        headers: {
          'Accept': 'application/json'
        }
      });
      return response.data;
    } catch (error) {
      console.error('Erreur lors de la récupération des infos dataset:', error.message);
      throw error;
    }
  },
  
  /**
   * Lister tous les datasets disponibles
   */
  async listDatasets() {
    try {
      const axios = require('axios');
      const response = await axios.get(`${this.baseUrl}/$/datasets`, {
        timeout: 5000,
        headers: {
          'Accept': 'application/json'
        }
      });
      return response.data.datasets || [];
    } catch (error) {
      console.error('Erreur lors de la liste des datasets:', error.message);
      throw error;
    }
  }
};

module.exports = fusekiConfig;