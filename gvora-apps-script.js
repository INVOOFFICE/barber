// ============================================================
//  GVORA — Google Apps Script (côté serveur Google)
//  À coller dans : script.google.com → Nouveau projet
//  Gère : Google Sheets + Google Calendar + Email client
// ============================================================

// ─── CONFIGURATION ───────────────────────────────────────────
const CONFIG = {
  SHEET_NAME:      "Reservations",
  CALENDAR_ID:     "primary",
  SALON_NOM:       "Gvora Barbershop",
  // Email lu dynamiquement depuis le compte Google propriétaire du script (ysonouari@gmail.com)
  // GmailApp envoie toujours depuis CE compte — pas besoin de le hardcoder
  get SALON_EMAIL() { return Session.getActiveUser().getEmail(); },
  SALON_TEL:       "+212 630230803",
  SALON_ADRESSE:   "Votre adresse complète, Ville",
  DUREE_RDV_MIN:   60,
};

// ─── SERVICES & DURÉES ───────────────────────────────────────
const SERVICES_INFO = {
  "Coupe Homme":          { duree: 30, prix: "80 dh"  },
  "Taille Barbe":         { duree: 20, prix: "50 dh"  },
  "Coupe + Barbe":        { duree: 45, prix: "120 dh" },
  "Rasage Traditionnel":  { duree: 30, prix: "70 dh"  },
  "Soin Visage":          { duree: 40, prix: "100 dh" },
  "Forfait VIP":          { duree: 90, prix: "250 dh" },
};

// ─── SETUP SHEET (à lancer UNE seule fois manuellement) ──────
// Dans l'éditeur Apps Script : sélectionne "setupSheet" dans le menu
// déroulant des fonctions puis clique ▶ Exécuter
function setupSheet() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();

  // ── Supprimer l'ancienne feuille si elle existe déjà ──
  const existante = ss.getSheetByName(CONFIG.SHEET_NAME);
  if (existante) ss.deleteSheet(existante);

  // ── Créer la feuille Reservations ──
  const sheet = ss.insertSheet(CONFIG.SHEET_NAME);

  // ── Colonnes & largeurs ──
  const COLONNES = [
    { titre: "#",               largeur: 45  },
    { titre: "Date soumission", largeur: 140 },
    { titre: "Nom client",      largeur: 160 },
    { titre: "Email",           largeur: 200 },
    { titre: "Téléphone",       largeur: 130 },
    { titre: "Service",         largeur: 160 },
    { titre: "Date RDV",        largeur: 110 },
    { titre: "Heure RDV",       largeur: 90  },
    { titre: "Message",         largeur: 220 },
    { titre: "Statut",          largeur: 120 },
  ];

  // Appliquer largeurs
  COLONNES.forEach((col, i) => {
    sheet.setColumnWidth(i + 1, col.largeur);
  });

  // ── Ligne d'en-tête principale (ligne 1) ──
  const headerRange = sheet.getRange(1, 1, 1, COLONNES.length);
  headerRange.setValues([COLONNES.map(c => c.titre)]);
  headerRange
    .setBackground("#111111")
    .setFontColor("#c8a951")
    .setFontWeight("bold")
    .setFontSize(11)
    .setHorizontalAlignment("center")
    .setVerticalAlignment("middle");

  sheet.setRowHeight(1, 38);
  sheet.setFrozenRows(1);

  // ── Ligne de sous-titre / description (ligne 2) ──
  sheet.insertRowAfter(1);
  const subRange = sheet.getRange(2, 1, 1, COLONNES.length);
  subRange.merge();
  subRange
    .setValue("✂️  GVORA Barbershop — Tableau de bord des réservations")
    .setBackground("#c8a951")
    .setFontColor("#111111")
    .setFontWeight("bold")
    .setFontSize(12)
    .setHorizontalAlignment("center")
    .setVerticalAlignment("middle");
  sheet.setRowHeight(2, 30);
  sheet.setFrozenRows(2);

  // ── Données d'exemple (ligne 3) ──
  const exempleRange = sheet.getRange(3, 1, 1, COLONNES.length);
  exempleRange.setValues([[
    1,
    Utilities.formatDate(new Date(), Session.getScriptTimeZone(), "dd/MM/yyyy HH:mm"),
    "Mohammed Alami",
    "m.alami@example.com",
    "+212 612 345 678",
    "Coupe + Barbe",
    "15/06/2025",
    "10:00",
    "Exemple de message client",
    "🟡 En attente",
  ]]);
  exempleRange.setBackground("#fdf8ee").setFontSize(10);

  // ── Règles de mise en forme conditionnelle (colonne Statut = col 10) ──
  const statutCol   = sheet.getRange("J3:J1000");
  const regles      = [];
  const statutsConfig = [
    { texte: "🟡 En attente",  bg: "#fff9db", fg: "#856404" },
    { texte: "✅ Confirmé",    bg: "#d1f5d3", fg: "#155724" },
    { texte: "❌ Annulé",      bg: "#fde8e8", fg: "#721c24" },
    { texte: "✔️ Terminé",     bg: "#e8e8e8", fg: "#444444" },
  ];

  statutsConfig.forEach(s => {
    const regle = SpreadsheetApp.newConditionalFormatRule()
      .whenTextEqualTo(s.texte)
      .setBackground(s.bg)
      .setFontColor(s.fg)
      .setBold(true)
      .setRanges([statutCol])
      .build();
    regles.push(regle);
  });
  sheet.setConditionalFormatRules(regles);

  // ── Validation des données pour la colonne Statut ──
  const validationStatut = SpreadsheetApp.newDataValidation()
    .requireValueInList(["🟡 En attente", "✅ Confirmé", "❌ Annulé", "✔️ Terminé"])
    .setAllowInvalid(false)
    .build();
  sheet.getRange("J3:J1000").setDataValidation(validationStatut);

  // ── Alternance couleur lignes (arrière-plan de base) ──
  sheet.getRange("A3:J1000").setBackground("#ffffff");

  // ── Bordures ──
  sheet.getRange(1, 1, 1, COLONNES.length)
    .setBorder(true, true, true, true, true, true, "#c8a951", SpreadsheetApp.BorderStyle.SOLID_MEDIUM);

  // ── Nommer la feuille dans le classeur ──
  ss.setActiveSheet(sheet);

  // ── Log de confirmation ──
  Logger.log("✅ Setup terminé : feuille \"" + CONFIG.SHEET_NAME + "\" créée avec succès.");
  SpreadsheetApp.getUi().alert(
    "✅ Setup Gvora terminé !\n\n" +
    "La feuille \"" + CONFIG.SHEET_NAME + "\" est prête.\n" +
    "Tu peux maintenant déployer le script comme Web App."
  );
}

// ─── POINT D'ENTRÉE HTTP ─────────────────────────────────────
function doPost(e) {
  try {
    const data = JSON.parse(e.postData.contents);
    const timestamp = new Date();

    // 1. Sauvegarder dans Google Sheets
    sauvegarderReservation(data, timestamp);

    // 2. Créer l'événement dans Google Calendar
    const eventUrl = creerEvenementCalendar(data);

    // 3. Envoyer l'email de confirmation au client
    envoyerEmailConfirmation(data, eventUrl);

    return ContentService
      .createTextOutput(JSON.stringify({ status: "success" }))
      .setMimeType(ContentService.MimeType.JSON);

  } catch (err) {
    Logger.log("ERREUR : " + err.toString());
    return ContentService
      .createTextOutput(JSON.stringify({ status: "error", message: err.toString() }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

// ─── 1. GOOGLE SHEETS ────────────────────────────────────────
function sauvegarderReservation(data, timestamp) {
  const ss    = SpreadsheetApp.getActiveSpreadsheet();
  let sheet   = ss.getSheetByName(CONFIG.SHEET_NAME);

  // Créer la feuille si elle n'existe pas encore
  if (!sheet) {
    sheet = ss.insertSheet(CONFIG.SHEET_NAME);
    const entetes = ["#", "Date Soumission", "Nom Client", "Email", "Téléphone",
                     "Service", "Date RDV", "Heure RDV", "Message", "Statut"];
    sheet.appendRow(entetes);
    sheet.getRange(1, 1, 1, entetes.length)
         .setFontWeight("bold")
         .setBackground("#c8a951")
         .setFontColor("#ffffff");
    sheet.setFrozenRows(1);
  }

  const numLigne = sheet.getLastRow(); // Numéro auto-incrémenté
  const statutCell = "🟡 En attente";

  sheet.appendRow([
    numLigne,
    Utilities.formatDate(timestamp, Session.getScriptTimeZone(), "dd/MM/yyyy HH:mm"),
    data.nom,
    data.email,
    data.tel || "—",
    data.service,
    data.date,
    data.heure,
    data.message || "—",
    statutCell,
  ]);

  // Mise en forme alternée
  const lastRow = sheet.getLastRow();
  if (lastRow % 2 === 0) {
    sheet.getRange(lastRow, 1, 1, 10).setBackground("#f9f5e8");
  }
}

// ─── 2. GOOGLE CALENDAR ──────────────────────────────────────
function creerEvenementCalendar(data) {
  const calendar = CalendarApp.getCalendarById(CONFIG.CALENDAR_ID)
                || CalendarApp.getDefaultCalendar();

  // Construire la date/heure de début
  const [annee, mois, jour] = data.date.split("-").map(Number);
  const [hh, mm]            = data.heure.split(":").map(Number);
  const debut = new Date(annee, mois - 1, jour, hh, mm, 0);

  // Durée selon le service
  const info  = SERVICES_INFO[data.service] || {};
  const duree = info.duree || CONFIG.DUREE_RDV_MIN;
  const fin   = new Date(debut.getTime() + duree * 60 * 1000);

  const titre       = `✂️ ${data.service} — ${data.nom}`;
  const description = [
    `👤 Client   : ${data.nom}`,
    `📧 Email    : ${data.email}`,
    `📞 Tél      : ${data.tel || "non renseigné"}`,
    `💈 Service  : ${data.service}`,
    `💰 Tarif    : ${info.prix || "à définir"}`,
    `⏱️ Durée    : ${duree} min`,
    data.message ? `\n💬 Message  : ${data.message}` : "",
  ].filter(Boolean).join("\n");

  const event = calendar.createEvent(titre, debut, fin, {
    description: description,
    location:    CONFIG.SALON_ADRESSE,
    guests:      data.email,         // Invite automatiquement le client
    sendInvites: false,              // Mettre true pour envoyer l'invite Google Calendar au client
  });

  event.setColor(CalendarApp.EventColor.YELLOW); // Couleur dorée Gvora

  return event.getEventSeriesId();
}

// ─── 3. EMAIL DE CONFIRMATION ────────────────────────────────
function envoyerEmailConfirmation(data, eventRef) {
  const info     = SERVICES_INFO[data.service] || {};
  const prix     = info.prix  || "Sur place";
  const duree    = info.duree || CONFIG.DUREE_RDV_MIN;
  const prenom   = data.nom.split(" ")[0];

  // Formatage date lisible : "2025-06-15" → "15 juin 2025"
  const dateObj  = new Date(data.date + "T" + data.heure);
  const dateStr  = dateObj.toLocaleDateString("fr-FR", {
    weekday: "long", day: "numeric", month: "long", year: "numeric"
  });
  const heureStr = data.heure;

  const sujet = `✅ Confirmation de réservation — ${CONFIG.SALON_NOM}`;

  const htmlBody = `
<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<style>
  @import url('https://fonts.googleapis.com/css2?family=Oswald:wght@400;600;700&family=Open+Sans:wght@400;600&display=swap');
  * { margin: 0; padding: 0; box-sizing: border-box; }
  body { background: #f4f1ea; font-family: 'Open Sans', Arial, sans-serif; }
  .wrapper { max-width: 600px; margin: 0 auto; background: #ffffff; }
  .header {
    background: #111111;
    padding: 36px 40px 28px;
    text-align: center;
  }
  .logo-text {
    font-family: 'Oswald', Impact, sans-serif;
    font-size: 32px;
    font-weight: 700;
    color: #c8a951;
    letter-spacing: 4px;
    text-transform: uppercase;
  }
  .logo-sub {
    font-size: 11px;
    color: #888;
    letter-spacing: 3px;
    text-transform: uppercase;
    margin-top: 4px;
  }
  .badge-confirm {
    display: inline-block;
    margin-top: 20px;
    background: #c8a951;
    color: #111;
    font-family: 'Oswald', sans-serif;
    font-size: 12px;
    font-weight: 600;
    letter-spacing: 2px;
    text-transform: uppercase;
    padding: 6px 18px;
    border-radius: 20px;
  }
  .hero {
    background: #111111;
    padding: 0 40px 36px;
    text-align: center;
  }
  .hero h1 {
    font-family: 'Oswald', Impact, sans-serif;
    font-size: 26px;
    font-weight: 700;
    color: #ffffff;
    line-height: 1.3;
  }
  .hero h1 span { color: #c8a951; }
  .hero p {
    color: #aaa;
    font-size: 14px;
    margin-top: 10px;
    line-height: 1.6;
  }
  .divider-gold {
    height: 3px;
    background: linear-gradient(90deg, transparent, #c8a951, transparent);
  }
  .body { padding: 36px 40px; }
  .greeting {
    font-size: 16px;
    color: #222;
    margin-bottom: 8px;
  }
  .greeting strong { color: #c8a951; }
  .intro-text {
    font-size: 14px;
    color: #555;
    line-height: 1.7;
    margin-bottom: 28px;
  }
  .rdv-card {
    background: #111111;
    border-radius: 12px;
    padding: 24px 28px;
    margin-bottom: 28px;
  }
  .rdv-card-title {
    font-family: 'Oswald', sans-serif;
    font-size: 12px;
    letter-spacing: 3px;
    text-transform: uppercase;
    color: #c8a951;
    margin-bottom: 20px;
  }
  .rdv-row {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 10px 0;
    border-bottom: 1px solid #2a2a2a;
  }
  .rdv-row:last-child { border-bottom: none; }
  .rdv-label {
    font-size: 12px;
    color: #888;
    text-transform: uppercase;
    letter-spacing: 1px;
  }
  .rdv-value {
    font-size: 14px;
    font-weight: 600;
    color: #ffffff;
    text-align: right;
  }
  .rdv-value.gold { color: #c8a951; }
  .info-box {
    background: #fdf8ee;
    border-left: 4px solid #c8a951;
    border-radius: 0 8px 8px 0;
    padding: 16px 20px;
    margin-bottom: 28px;
  }
  .info-box p {
    font-size: 13px;
    color: #555;
    line-height: 1.7;
  }
  .info-box strong { color: #333; }
  .cta-section { text-align: center; margin-bottom: 32px; }
  .cta-section p {
    font-size: 13px;
    color: #888;
    margin-bottom: 16px;
  }
  .salon-card {
    background: #f9f6f0;
    border-radius: 10px;
    padding: 20px 24px;
    margin-bottom: 28px;
  }
  .salon-card-title {
    font-family: 'Oswald', sans-serif;
    font-size: 11px;
    letter-spacing: 3px;
    text-transform: uppercase;
    color: #c8a951;
    margin-bottom: 14px;
  }
  .salon-info { font-size: 13px; color: #555; line-height: 2; }
  .salon-info strong { color: #222; }
  .footer {
    background: #111111;
    padding: 28px 40px;
    text-align: center;
  }
  .footer p { font-size: 12px; color: #666; line-height: 1.8; }
  .footer .brand { color: #c8a951; font-weight: 600; }
  .footer a { color: #c8a951; text-decoration: none; }
</style>
</head>
<body>
<div class="wrapper">

  <!-- EN-TÊTE -->
  <div class="header">
    <div class="logo-text">GVORA</div>
    <div class="logo-sub">Salon Barbier</div>
    <div class="badge-confirm">✓ Réservation Confirmée</div>
  </div>

  <!-- HERO -->
  <div class="hero">
    <h1>Votre prochain style<br><span>commence ici.</span></h1>
    <p>Nous avons bien reçu votre demande de rendez-vous.<br>
    Voici le récapitulatif de votre réservation.</p>
  </div>

  <div class="divider-gold"></div>

  <!-- CORPS -->
  <div class="body">

    <p class="greeting">Bonjour <strong>${prenom}</strong>,</p>
    <p class="intro-text">
      Merci pour votre confiance. Votre rendez-vous chez <strong>Gvora Barbershop</strong> est bien enregistré.
      Retrouvez ci-dessous le détail de votre réservation.
    </p>

    <!-- CARTE RDV -->
    <div class="rdv-card">
      <div class="rdv-card-title">▸ Détails de votre rendez-vous</div>

      <div class="rdv-row">
        <span class="rdv-label">Service</span>
        <span class="rdv-value gold">${data.service}</span>
      </div>
      <div class="rdv-row">
        <span class="rdv-label">Date</span>
        <span class="rdv-value">${dateStr}</span>
      </div>
      <div class="rdv-row">
        <span class="rdv-label">Heure</span>
        <span class="rdv-value">${heureStr}</span>
      </div>
      <div class="rdv-row">
        <span class="rdv-label">Durée estimée</span>
        <span class="rdv-value">${duree} min</span>
      </div>
      <div class="rdv-row">
        <span class="rdv-label">Tarif</span>
        <span class="rdv-value gold">${prix}</span>
      </div>
    </div>

    <!-- NOTE IMPORTANTE -->
    <div class="info-box">
      <p>
        <strong>📌 Important :</strong> Merci d'arriver <strong>5 minutes avant</strong> votre rendez-vous.
        En cas d'empêchement, veuillez nous prévenir au moins <strong>2h à l'avance</strong> afin que nous puissions
        libérer le créneau pour un autre client.
      </p>
    </div>

    <!-- ANNULATION -->
    <div class="cta-section">
      <p>Besoin de modifier ou annuler votre rendez-vous ?<br>
      Contactez-nous directement par téléphone ou email.</p>
    </div>

    <!-- INFOS SALON -->
    <div class="salon-card">
      <div class="salon-card-title">▸ Nous retrouver</div>
      <div class="salon-info">
        <strong>📍 Adresse :</strong> ${CONFIG.SALON_ADRESSE}<br>
        <strong>📞 Téléphone :</strong> ${CONFIG.SALON_TEL}<br>
        <strong>📧 Email :</strong> ${CONFIG.SALON_EMAIL}<br>
      </div>
    </div>

  </div><!-- /body -->

  <!-- PIED DE PAGE -->
  <div class="footer">
    <p>
      À très bientôt,<br>
      <span class="brand">L'équipe ${CONFIG.SALON_NOM}</span>
    </p>
    <p style="margin-top:12px;">
      Cet email est une confirmation automatique, merci de ne pas y répondre directement.<br>
      Pour toute question : <a href="mailto:${CONFIG.SALON_EMAIL}">${CONFIG.SALON_EMAIL}</a>
    </p>
    <p style="margin-top:16px; font-size:11px; color:#444;">
      © ${new Date().getFullYear()} ${CONFIG.SALON_NOM} — Tous droits réservés
    </p>
  </div>

</div>
</body>
</html>
  `;

  // Envoyer l'email
  GmailApp.sendEmail(
    data.email,
    sujet,
    // Version texte brut (fallback)
    `Bonjour ${prenom},\n\nVotre RDV est confirmé !\nService : ${data.service}\nDate : ${dateStr} à ${heureStr}\nTarif : ${prix}\n\nÀ bientôt,\n${CONFIG.SALON_NOM}`,
    {
      name:     CONFIG.SALON_NOM,
      htmlBody: htmlBody,
      // replyTo: automatiquement = compte Google propriétaire du script
    }
  );
}

// ─── DÉPLOIEMENT (à lancer une fois) ─────────────────────────
// 1. Va sur https://script.google.com
// 2. Crée un nouveau projet, colle ce code
// 3. Déployer > Nouveau déploiement > Type = "Application Web"
//    - Exécuter en tant que : Moi
//    - Accès : Tout le monde
// 4. Copie l'URL générée → colle dans APPS_SCRIPT_URL du fichier JS client

// ─── MENU PERSONNALISÉ DANS LE SHEET ────────────────────────
// S'affiche automatiquement quand le classeur est ouvert
function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu("✂️ Gvora")
    .addItem("📧 Envoyer email de test", "testerEmailDepuisSheet")
    .addSeparator()
    .addItem("🔧 Recréer la feuille (setup)", "setupSheet")
    .addToUi();
}

// ─── TEST EMAIL DEPUIS LE SHEET ──────────────────────────────
// Appelé via le menu ✂️ Gvora → "Envoyer email de test"
// Lit l'email destinataire depuis une cellule du sheet (B5 par défaut)
// ou utilise l'email du compte Google si la cellule est vide
function testerEmailDepuisSheet() {
  const ui    = SpreadsheetApp.getUi();
  const ss    = SpreadsheetApp.getActiveSpreadsheet();

  // Demander l'email destinataire via une popup
  const reponse = ui.prompt(
    "📧 Test email de confirmation",
    "Entrez l'adresse email qui va recevoir le test\n(laisser vide = " + Session.getActiveUser().getEmail() + ")",
    ui.ButtonSet.OK_CANCEL
  );

  if (reponse.getSelectedButton() !== ui.Button.OK) return;

  const emailSaisi = reponse.getResponseText().trim();
  const emailDest  = emailSaisi || Session.getActiveUser().getEmail();

  // Données fictives de test
  const fakeData = {
    nom:     "Mohammed Test",
    email:   emailDest,
    tel:     "+212 630230803",
    service: "Coupe precision",
    date:    Utilities.formatDate(new Date(), Session.getScriptTimeZone(), "yyyy-MM-dd"),
    heure:   "10:00",
    message: "Ceci est un email de test — le système fonctionne correctement.",
  };

  try {
    envoyerEmailConfirmation(fakeData, null);
    ui.alert(
      "✅ Email envoyé !",
      "L'email de confirmation a été envoyé à :\n" + emailDest + "\n\nVérifie ta boîte de réception (et les spams).",
      ui.ButtonSet.OK
    );
  } catch (err) {
    ui.alert(
      "❌ Erreur",
      "L'envoi a échoué :\n" + err.toString(),
      ui.ButtonSet.OK
    );
  }
}
