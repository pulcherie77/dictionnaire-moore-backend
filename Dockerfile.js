# Dockerfile pour le Backend Node.js
# Placer ce fichier à la racine du dossier backend/

FROM node:18-alpine

# Définir le répertoire de travail
WORKDIR /app

# Copier package.json et package-lock.json
COPY package*.json ./

# Installer les dépendances
RUN npm ci --only=production

# Copier tout le code source
COPY . .

# Exposer le port (Railway utilise la variable PORT)
EXPOSE ${PORT:-3000}

# Variable d'environnement pour Node.js
ENV NODE_ENV=production

# Commande de démarrage
CMD ["node", "src/server.js"]