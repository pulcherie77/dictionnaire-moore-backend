/**
 * Script pour ajouter des données de test dans le dictionnaire
 */
const axios = require('axios');

const API_URL = 'http://localhost:3000/api';

// Données de test
const testEntries = [
  {
    mooreTerm: "n kɩɩsã",
    frenchTranslation: "bonjour",
    englishTranslation: "hello",
    definition: "Salutation du matin",
    example: "N kɩɩsã! Fo yĩŋa?",
    exampleTranslation: "Bonjour! Comment vas-tu?",
    category: "salutations",
    partOfSpeech: "expression",
    pronunciation: "n kiisa"
  },
  {
    mooreTerm: "barka",
    frenchTranslation: "merci",
    englishTranslation: "thank you",
    definition: "Expression de gratitude",
    example: "Barka zãmse!",
    exampleTranslation: "Merci beaucoup!",
    category: "salutations",
    partOfSpeech: "expression"
  },
  {
    mooreTerm: "n zoẽ",
    frenchTranslation: "bonsoir",
    englishTranslation: "good evening",
    definition: "Salutation du soir",
    example: "N zoẽ! La yãmb tõe?",
    exampleTranslation: "Bonsoir! La journée s'est bien passée?",
    category: "salutations",
    partOfSpeech: "expression"
  },
  {
    mooreTerm: "n da",
    frenchTranslation: "au revoir",
    englishTranslation: "goodbye",
    definition: "Formule de séparation",
    category: "salutations",
    partOfSpeech: "expression"
  },
  {
    mooreTerm: "tõogo",
    frenchTranslation: "pain",
    englishTranslation: "bread",
    definition: "Aliment de base fait de farine",
    category: "alimentation",
    partOfSpeech: "nom"
  },
  {
    mooreTerm: "kõom",
    frenchTranslation: "eau",
    englishTranslation: "water",
    definition: "Liquide transparent et incolore",
    category: "alimentation",
    partOfSpeech: "nom"
  },
  {
    mooreTerm: "di",
    frenchTranslation: "manger",
    englishTranslation: "to eat",
    definition: "Consommer de la nourriture",
    example: "M bõe di tõogo",
    exampleTranslation: "Je veux manger du pain",
    category: "alimentation",
    partOfSpeech: "verbe"
  },
  {
    mooreTerm: "nyu",
    frenchTranslation: "boire",
    englishTranslation: "to drink",
    definition: "Avaler un liquide",
    example: "M bõe nyu kõom",
    exampleTranslation: "Je veux boire de l'eau",
    category: "alimentation",
    partOfSpeech: "verbe"
  },
  {
    mooreTerm: "ba",
    frenchTranslation: "père",
    englishTranslation: "father",
    definition: "Parent de sexe masculin",
    category: "famille",
    partOfSpeech: "nom"
  },
  {
    mooreTerm: "ma",
    frenchTranslation: "mère",
    englishTranslation: "mother",
    definition: "Parent de sexe féminin",
    category: "famille",
    partOfSpeech: "nom"
  },
  {
    mooreTerm: "biig",
    frenchTranslation: "enfant",
    englishTranslation: "child",
    definition: "Jeune personne",
    category: "famille",
    partOfSpeech: "nom"
  },
  {
    mooreTerm: "yã",
    frenchTranslation: "maison",
    englishTranslation: "house",
    definition: "Bâtiment d'habitation",
    category: "habitat",
    partOfSpeech: "nom"
  },
  {
    mooreTerm: "tenga",
    frenchTranslation: "terre/sol",
    englishTranslation: "earth/ground",
    definition: "Surface du sol",
    category: "nature",
    partOfSpeech: "nom"
  },
  {
    mooreTerm: "wẽnd",
    frenchTranslation: "ciel/Dieu",
    englishTranslation: "sky/God",
    definition: "Voûte céleste ou être suprême",
    category: "nature",
    partOfSpeech: "nom"
  },
  {
    mooreTerm: "koglweogo",
    frenchTranslation: "gardien de la brousse",
    englishTranslation: "bush guardian",
    definition: "Membre d'un groupe d'autodéfense traditionnel",
    category: "société",
    partOfSpeech: "nom"
  }
];

async function addTestData() {
  console.log('🌱 Ajout de données de test...\n');

  try {
    // Vérifier que le serveur est accessible
    const healthCheck = await axios.get('http://localhost:3000/health');
    console.log('✅ Serveur accessible\n');

    // Ajouter les entrées une par une
    let successCount = 0;
    let errorCount = 0;

    for (const entry of testEntries) {
      try {
        const response = await axios.post(`${API_URL}/admin/entries`, entry);
        console.log(`✅ Ajouté: ${entry.mooreTerm} (${entry.frenchTranslation})`);
        successCount++;
      } catch (error) {
        console.error(`❌ Erreur pour ${entry.mooreTerm}:`, error.response?.data?.message || error.message);
        errorCount++;
      }
    }

    console.log('\n📊 Résumé:');
    console.log(`   Succès: ${successCount}`);
    console.log(`   Erreurs: ${errorCount}`);
    console.log(`   Total: ${testEntries.length}`);

    // Créer quelques relations sémantiques
    console.log('\n🔗 Création de relations sémantiques...');
    
    // Note: Pour créer des relations, il faudrait d'abord récupérer les IDs des entrées créées
    // Pour l'instant, on passe cette étape
    
    console.log('\n✅ Données de test ajoutées avec succès!');
    console.log('\n📝 Prochaines étapes:');
    console.log('   1. Testez la recherche: http://localhost:3000/api/search?term=bonjour&lang=fr');
    console.log('   2. Voir les stats: http://localhost:3000/api/visualization/stats');
    console.log('   3. Démarrez votre frontend et testez l\'intégration!\n');

  } catch (error) {
    console.error('❌ Erreur:', error.message);
    console.log('\n💡 Assurez-vous que:');
    console.log('   1. Le backend est démarré (npm run dev)');
    console.log('   2. Fuseki est en cours d\'exécution');
    console.log('   3. Le port 3000 est disponible\n');
  }
}

// Exécuter le script
addTestData();