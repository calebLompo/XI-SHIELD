"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { analyzeMessage } = require("../security-analysis.js");

test("un message ordinaire ne déclenche pas d'alerte", () => {
  const result = analyzeMessage("Bonjour, notre rendez-vous est confirmé pour demain à 10 h. À bientôt !");
  assert.equal(result.level, "low");
  assert.equal(result.score, 0);
});

test("repère une demande de code urgente", () => {
  const result = analyzeMessage("C'est urgent, envoie-moi le code que tu viens de recevoir.");
  assert.equal(result.level, "high");
  assert.ok(result.signals.some((signal) => signal.includes("code")));
});

test("repère l'urgence et une demande de transfert en français accentué", () => {
  const result = analyzeMessage("Votre compte sera bloqué immédiatement. Transférez le dépôt avant le dernier délai.");
  assert.equal(result.level, "high");
  assert.ok(result.signals.some((signal) => signal.includes("pression")));
  assert.ok(result.signals.some((signal) => signal.includes("paiement")));
});

test("repère les services mobile money locaux associés à une demande de code", () => {
  const result = analyzeMessage("Orange Money : communiquez votre code PIN pour recevoir le transfert.");
  assert.equal(result.level, "high");
  assert.ok(result.signals.some((signal) => signal.includes("organisation")));
});

test("identifie un lien raccourci sans ouvrir le lien", () => {
  const result = analyzeMessage("Confirmez votre compte sur https://bit.ly/compte.");
  assert.ok(result.signals.some((signal) => signal.includes("raccourcisseur")));
  assert.equal(result.level, "medium");
});

test("repère les liens en .bf", () => {
  const result = analyzeMessage("Consultez www.exemple.bf pour les horaires.");
  assert.ok(result.signals.some((signal) => signal.includes("contient un lien")));
});

test("repère les domaines punycode", () => {
  const result = analyzeMessage("Vérifiez https://xn--exmple-cua.com/");
  assert.ok(result.signals.some((signal) => signal.includes("internationalisé")));
});

test("repère une adresse IP utilisée comme destination", () => {
  const result = analyzeMessage("Ouvrez http://192.0.2.1/login");
  assert.ok(result.signals.some((signal) => signal.includes("adresse IP")));
});

test("repère une fausse récompense associée à des frais", () => {
  const result = analyzeMessage("Félicitations, vous avez gagné un téléphone. Payez les frais de dossier pour recevoir votre gain.");
  assert.equal(result.level, "medium");
  assert.ok(result.signals.some((signal) => signal.includes("récompense")));
});

test("repère un faux avis de blocage qui pousse à cliquer", () => {
  const result = analyzeMessage("Votre compte bancaire sera bloqué, cliquez ici pour le réactiver.");
  assert.equal(result.level, "high");
  assert.ok(result.signals.some((signal) => signal.includes("cliquer")));
});

test("repère une demande de document d'identité", () => {
  const result = analyzeMessage("Envoyez une photo de votre CNIB pour confirmer votre identité.");
  assert.equal(result.level, "high");
  assert.ok(result.signals.some((signal) => signal.includes("document d'identité")));
});

test("ne signale pas une simple confirmation de livraison sans demande de paiement", () => {
  const result = analyzeMessage("Bonjour, votre colis est arrivé. Vous pouvez le récupérer demain au bureau.");
  assert.equal(result.level, "low");
});

test("ne traite pas une simple mention de virement de salaire comme une demande frauduleuse", () => {
  const result = analyzeMessage("Le virement de salaire a été effectué hier. Bonne journée !");
  assert.equal(result.level, "low");
});

test("repère une demande indirecte de code de validation", () => {
  const result = analyzeMessage("Pour annuler l'opération, répondez avec le code de validation reçu par SMS.");
  assert.equal(result.level, "high");
  assert.ok(result.signals.some((signal) => signal.includes("code")));
});

test("ne signale pas une mise en garde qui interdit de partager un code", () => {
  const result = analyzeMessage("Ne partagez jamais votre code avec qui que ce soit. La banque ne vous le demandera pas.");
  assert.equal(result.level, "low");
  assert.equal(result.score, 0);
});

test("repère une demande de discrétion pour empêcher une vérification", () => {
  const result = analyzeMessage("N'en parle à personne et ignore ton conseiller, le transfert doit rester confidentiel.");
  assert.ok(result.signals.some((signal) => signal.includes("isoler")));
});

test("repère une demande d'installation d'un outil de contrôle à distance", () => {
  const result = analyzeMessage("Pour recevoir l'aide de votre banque, installez AnyDesk et partagez votre écran.");
  assert.ok(result.score >= 25);
  assert.ok(result.signals.some((signal) => signal.includes("contrôle de l'appareil")));
});

test("repère une promesse de rendement garanti liée à un placement", () => {
  const result = analyzeMessage("Investissez dans cette crypto : rendement garanti et sans risque.");
  assert.equal(result.level, "medium");
  assert.ok(result.signals.some((signal) => signal.includes("rendement")));
});

test("repère des frais exigés avant de recevoir un colis", () => {
  const result = analyzeMessage("Payez les frais de livraison avant de recevoir votre colis.");
  assert.equal(result.level, "medium");
  assert.ok(result.signals.some((signal) => signal.includes("frais sont exigés")));
});

test("repère les frais demandés pour obtenir un emploi", () => {
  const result = analyzeMessage("Votre recrutement est confirmé. Payez les frais de dossier pour commencer.");
  assert.equal(result.level, "medium");
  assert.ok(result.signals.some((signal) => signal.includes("offre d'emploi")));
});

test("repère un lien avec identifiants intégrés à l'adresse", () => {
  const result = analyzeMessage("Vérifiez votre compte : https://orange.bf@exemple.xyz/login");
  assert.ok(result.signals.some((signal) => signal.includes("vraie destination")));
  assert.equal(result.level, "medium");
});

test("repère les URL avec TLD moins courant et les variantes hxxps", () => {
  const result = analyzeMessage("Ouvrez hxxps://exemple.museum/connexion");
  assert.ok(result.signals.some((signal) => signal.includes("contient un lien")));
});

test("normalise les caractères invisibles dans une demande de code", () => {
  const result = analyzeMessage("Envoyez\u200B le code de validation pour débloquer le compte.");
  assert.equal(result.level, "high");
});

test("ne traite pas une adresse e-mail comme un lien de site", () => {
  const result = analyzeMessage("Écrivez à aide@exemple.com pour obtenir les horaires.");
  assert.equal(result.score, 0);
});

test("repère les demandes de code avec une ponctuation ou un texte intercalé", () => {
  const result = analyzeMessage("Répondez avec votre code de validation reçu par SMS pour annuler.");
  assert.equal(result.level, "high");
  assert.ok(result.signals.some((signal) => signal.includes("code")));
});

test("ne signale pas une simple liste de professions dans un texte ordinaire", () => {
  const result = analyzeMessage("La livraison est prévue demain. Nous avons confirmé votre rendez-vous.");
  assert.equal(result.level, "low");
});
