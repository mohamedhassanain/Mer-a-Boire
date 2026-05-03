# Mer à Boire - Restaurant Admin & Réservations

Site vitrine élégant pour le restaurant **Mer à Boire**, incluant une gestion de carte, une galerie d'images et un système de réservations en temps réel.

## 🚀 Connexion Google Sheets (Étape par étape)

Pour recevoir les réservations directement dans un tableur Google Sheets, suivez ces étapes :

### 1. Créer le Tableur
- Créez une nouvelle feuille de calcul sur [Google Sheets](https://sheets.new).
- Nommez la première ligne avec ces colonnes :
  `Nom | Email | Téléphone | Date | Heure | Convives | Message | Date d'envoi`

### 2. Configurer le Script (Apps Script)
- Dans votre Google Sheet, allez dans **Extensions** > **Apps Script**.
- Supprimez tout le code existant et collez celui-ci :

```javascript
function doPost(e) {
  try {
    var data = JSON.parse(e.postData.contents);
    var sheet = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();
    
    // Ajoute une ligne avec les données
    sheet.appendRow([
      data.name,
      data.email,
      data.phone,
      data.date,
      data.time,
      data.guests,
      data.message,
      new Date().toLocaleString()
    ]);
    
    return ContentService.createTextOutput(JSON.stringify({"result":"success"}))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService.createTextOutput(JSON.stringify({"result":"error", "error": err.toString()}))
      .setMimeType(ContentService.MimeType.JSON);
  }
}
```

### 3. Déployer le Script
- Cliquez sur le bouton bleu **Déployer** > **Nouvel déploiement**.
- Type de déploiement : **Application Web**.
- Description : `Booking Webhook`.
- Exécuter en tant que : **Moi** (votre email).
- Qui a accès : **Tout le monde** (Important pour que le site puisse envoyer les données).
- Cliquez sur **Déployer**.
- **Copiez l'URL de l'application web** (elle ressemble à `https://script.google.com/macros/s/.../exec`).

### 4. Configurer le Projet
- Ouvrez votre fichier `.env` à la racine du projet.
- Mettez à jour la variable suivante avec votre URL :
  ```env
  VITE_GOOGLE_SHEETS_URL="VOTRE_URL_GOOGLE_SCRIPT"
  ```

---

## ⚡ Activation du Temps Réel (Admin Toggle)

Pour que le bouton d'activation des réservations fonctionne instantanément sur tous les écrans, vous devez activer la réplication dans Supabase :

1. Allez dans votre **Dashboard Supabase**.
2. Allez dans **Database** > **Replication**.
3. Dans la liste des tables de la publication `supabase_realtime`, assurez-vous que les tables suivantes sont **activées** :
   - `site_settings`
   - `reservations`

Ou exécutez ce SQL dans l'éditeur :
   BD.sql cherche dans le racin de votre projet
---

## 🛠 Technologies
- **Frontend** : React, Vite, Tailwind CSS, Framer Motion.
- **Backend** : Supabase (Database, Auth, Realtime).
- **Intégration** : Google Apps Script.
