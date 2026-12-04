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
