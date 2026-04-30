/**
 * Script de test pour vérifier la configuration du backend
 */
require('dotenv').config();
const fusekiConfig = require('./src/config/fuseki');
const sparqlService = require('./src/services/sparqlService');

const colors = {
  reset: '\x1b[0m',
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m'
};

function log(message, color = 'reset') {
  console.log(`${colors[color]}${message}${colors.reset}`);
}

async function runTests() {
  console.log('');
  log('='.repeat(60), 'blue');
  log('  Tests de configuration - Backend Dictionnaire Mooré', 'blue');
  log('='.repeat(60), 'blue');
  console.log('');

  let allTestsPassed = true;

  // Test 1: Variables d'environnement
  log('📋 Test 1: Vérification des variables d\'environnement', 'yellow');
  const requiredEnvVars = ['PORT', 'FUSEKI_URL', 'FUSEKI_DATASET', 'JWT_SECRET'];
  let envVarsOk = true;

  requiredEnvVars.forEach(varName => {
    if (process.env[varName]) {
      log(`  ✓ ${varName}: ${varName === 'JWT_SECRET' ? '***' : process.env[varName]}`, 'green');
    } else {
      log(`  ✗ ${varName}: NON DÉFINI`, 'red');
      envVarsOk = false;
    }
  });

  if (envVarsOk) {
    log('✓ Variables d\'environnement OK\n', 'green');
  } else {
    log('✗ Certaines variables d\'environnement sont manquantes\n', 'red');
    allTestsPassed = false;
  }

  // Test 2: Configuration Fuseki
  log('⚙️  Test 2: Configuration Fuseki', 'yellow');
  log(`  Base URL: ${fusekiConfig.baseUrl}`, 'blue');
  log(`  Dataset: ${fusekiConfig.dataset}`, 'blue');
  log(`  Query Endpoint: ${fusekiConfig.queryEndpoint}`, 'blue');
  log(`  Update Endpoint: ${fusekiConfig.updateEndpoint}`, 'blue');
  log('✓ Configuration chargée\n', 'green');

  // Test 3: Connexion à Fuseki
  log('🔌 Test 3: Connexion à Fuseki', 'yellow');
  try {
    const isConnected = await fusekiConfig.checkConnection();
    if (isConnected) {
      log('  ✓ Connexion réussie à Fuseki', 'green');
      
      // Obtenir les infos du serveur
      try {
        const serverInfo = await fusekiConfig.getServerInfo();
        log(`  ℹ️  Version: ${serverInfo.version || 'N/A'}`, 'blue');
        log(`  ℹ️  Built: ${serverInfo.built || 'N/A'}`, 'blue');
      } catch (error) {
        log('  ⚠️  Impossible de récupérer les infos du serveur', 'yellow');
      }
    } else {
      log('  ✗ Impossible de se connecter à Fuseki', 'red');
      log(`  ℹ️  Vérifiez que Fuseki est démarré sur ${fusekiConfig.baseUrl}`, 'yellow');
      allTestsPassed = false;
    }
  } catch (error) {
    log(`  ✗ Erreur de connexion: ${error.message}`, 'red');
    allTestsPassed = false;
  }
  console.log('');

  // Test 4: Liste des datasets
  log('📊 Test 4: Datasets disponibles', 'yellow');
  try {
    const datasets = await fusekiConfig.listDatasets();
    if (datasets.length > 0) {
      log(`  ℹ️  Nombre de datasets: ${datasets.length}`, 'blue');
      datasets.forEach(ds => {
        const dsName = ds['ds.name'] || ds.name || 'Unknown';
        const isCurrentDataset = dsName === `/${fusekiConfig.dataset}`;
        if (isCurrentDataset) {
          log(`  ✓ ${dsName} (UTILISÉ)`, 'green');
        } else {
          log(`  - ${dsName}`, 'blue');
        }
      });
      
      const hasDataset = datasets.some(ds => 
        (ds['ds.name'] || ds.name) === `/${fusekiConfig.dataset}`
      );
      
      if (hasDataset) {
        log(`✓ Dataset '${fusekiConfig.dataset}' trouvé\n`, 'green');
      } else {
        log(`⚠️  Dataset '${fusekiConfig.dataset}' NON trouvé\n`, 'yellow');
        log(`  Créez le dataset avec: fuseki-server --update --mem /${fusekiConfig.dataset}\n`, 'yellow');
        allTestsPassed = false;
      }
    } else {
      log('  ⚠️  Aucun dataset trouvé', 'yellow');
      allTestsPassed = false;
    }
  } catch (error) {
    log(`  ✗ Erreur: ${error.message}`, 'red');
    allTestsPassed = false;
  }

  // Test 5: Test de requête SPARQL
  log('🔍 Test 5: Requête SPARQL de test', 'yellow');
  try {
    const testConnected = await sparqlService.testConnection();
    if (testConnected) {
      log('  ✓ Requête SPARQL exécutée avec succès', 'green');
      
      // Compter les triples
      try {
        const tripleCount = await sparqlService.countTriples();
        log(`  ℹ️  Nombre de triples dans le dataset: ${tripleCount}`, 'blue');
        
        if (tripleCount === 0) {
          log('  ⚠️  Le dataset est vide. Pensez à importer des données.', 'yellow');
        }
      } catch (error) {
        log(`  ⚠️  Impossible de compter les triples: ${error.message}`, 'yellow');
      }
    } else {
      log('  ✗ Échec de la requête SPARQL', 'red');
      allTestsPassed = false;
    }
  } catch (error) {
    log(`  ✗ Erreur: ${error.message}`, 'red');
    allTestsPassed = false;
  }
  console.log('');

  // Test 6: Statistiques du dataset
  log('📈 Test 6: Statistiques du dataset', 'yellow');
  try {
    const stats = await sparqlService.getDatasetStats();
    log(`  ℹ️  Total triples: ${stats.totalTriples}`, 'blue');
    log(`  ℹ️  Total sujets: ${stats.totalSubjects}`, 'blue');
    log(`  ℹ️  Total prédicats: ${stats.totalPredicates}`, 'blue');
    log(`  ℹ️  Total classes: ${stats.totalClasses}`, 'blue');
    log('✓ Statistiques récupérées\n', 'green');
  } catch (error) {
    log(`  ⚠️  Impossible de récupérer les statistiques: ${error.message}`, 'yellow');
  }

  // Résumé final
  console.log('');
  log('='.repeat(60), 'blue');
  if (allTestsPassed) {
    log('  ✓ TOUS LES TESTS SONT PASSÉS', 'green');
    log('  Le backend est prêt à être démarré!', 'green');
    log('  Exécutez: npm run dev', 'blue');
  } else {
    log('  ✗ CERTAINS TESTS ONT ÉCHOUÉ', 'red');
    log('  Corrigez les erreurs ci-dessus avant de démarrer le serveur.', 'yellow');
  }
  log('='.repeat(60), 'blue');
  console.log('');

  process.exit(allTestsPassed ? 0 : 1);
}

// Exécuter les tests
runTests().catch(error => {
  log(`\n❌ Erreur fatale: ${error.message}`, 'red');
  console.error(error);
  process.exit(1);
});