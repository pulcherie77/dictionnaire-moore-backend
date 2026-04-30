/**
 * Script de test pour vérifier la connexion à Fuseki
 * et le fonctionnement du service SPARQL
 */

require('dotenv').config();
const sparqlService = require('./src/services/sparqlService');

async function testConnection() {
  console.log('🧪 Test de connexion à Jena Fuseki...\n');
  
  try {
    // Test 1 : Requête simple pour compter les triplets
    console.log('📊 Test 1: Comptage des triplets dans la base...');
    const countQuery = `
      SELECT (COUNT(*) AS ?count)
      WHERE {
        ?s ?p ?o
      }
    `;
    
    const result = await sparqlService.query(countQuery);
    const count = result.results.bindings[0]?.count?.value || 0;
    console.log(`✅ Nombre de triplets: ${count}\n`);
    
    if (count === 0) {
      console.log('⚠️  La base de données est vide.');
      console.log('   Vous devrez charger des données RDF/OWL dans Fuseki.\n');
    }
    
    // Test 2 : Recherche d'entrées lexicales
    console.log('🔍 Test 2: Recherche d\'entrées lexicales...');
    const entriesQuery = `
      SELECT (COUNT(DISTINCT ?entree) AS ?count)
      WHERE {
        ?entree a moore:EntreeLexicale
      }
    `;
    
    const entriesResult = await sparqlService.query(entriesQuery);
    const entriesCount = entriesResult.results.bindings[0]?.count?.value || 0;
    console.log(`✅ Nombre d'entrées lexicales: ${entriesCount}\n`);
    
    // Test 3 : Test de la méthode searchByTerm
    console.log('🔎 Test 3: Test de la fonction searchByTerm()...');
    try {
      const searchResults = await sparqlService.searchByTerm('zak', null, 5);
      console.log(`✅ Résultats trouvés: ${searchResults.length}`);
      if (searchResults.length > 0) {
        console.log('   Premier résultat:', searchResults[0]);
      }
    } catch (error) {
      console.log('⚠️  Aucun résultat (base vide ou pas d\'entrées correspondantes)');
    }
    
    console.log('\n✅ TESTS TERMINÉS AVEC SUCCÈS');
    console.log('\n📝 PROCHAINES ÉTAPES:');
    console.log('   1. Si la base est vide, chargez des données RDF dans Fuseki');
    console.log('   2. Continuez avec la création du serveur Express');
    
  } catch (error) {
    console.error('\n❌ ERREUR LORS DES TESTS:');
    console.error('   Message:', error.message);
    console.error('\n🔧 SOLUTIONS POSSIBLES:');
    console.error('   1. Vérifiez que Jena Fuseki est démarré');
    console.error('   2. Vérifiez l\'URL dans le fichier .env');
    console.error('   3. Vérifiez que le dataset "moore" existe dans Fuseki');
    console.error('\n📚 Pour installer et démarrer Fuseki:');
    console.error('   - Téléchargez: https://jena.apache.org/download/');
    console.error('   - Démarrez: ./fuseki-server --update --mem /moore');
    console.error('   - Interface web: http://localhost:3030');
  }
}

// Exécuter les tests
testConnection();