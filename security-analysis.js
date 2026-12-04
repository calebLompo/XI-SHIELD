"use strict";

(function exposeAnalyzer(globalScope) {
  const patterns = {
    urgency: /\b(urgent(?:e(?:ment)?)?|immediatement|sans delai|dernier delai|aujourd'hui|dans les \d+ (?:minutes?|heures?|jours?)|sera(?:it)? (?:bloque|suspendu|desactive)|expire bientot|sous \d+ heures?)\b/i,
    payment: /\b(envoie(?:z)?|transfere(?:z)?|transfert|verse(?:z)?|payer|paiement|frais|mobile money|orange money|moov money|code de retrait|recharge|depot|argent|transaction|numero marchand|virement)\b/i,
    secret: /\b(code (?:de verification|otp|secret|pin|recu|de validation)|mot de passe|identifiants?|(?:envoie|envoye|partage|donne|communique|transmets)[- ](?:moi )?(?:le )?code|confirme(?:z)? (?:votre )?code)\b/i,
    impersonation: /\b(banque|service client|assistance|operateur|police|impots|livraison|compte officiel|votre compte|votre colis|orange money|moov money)\b/i,
    callToAction: /\b(cliquez? ici|clique sur|ouvrez? (?:ce )?lien|confirmez? (?:votre )?(?:compte|identite|information)|reactivez? (?:votre )?compte)\b/i,
    prize: /\b(felicitations|vous avez gagne|gagnant|gain|lot|recompense|prix a reclamer|selectionne pour)\b/i,
    identityDocument: /\b(cnib|carte nationale d'identite|carte d'identite|piece d'identite|passeport|coordonnees bancaires)\b/i,
    dataRequest: /\b(envoy(?:er|ez|e)|transmet(?:s|tez|tre)|partag(?:e|ez|er)|communiqu(?:e|ez|er)|fourniss(?:ez|ent|ant)|telecharg(?:e|ez|er))\b/i
  };

  const shortenerHosts = new Set([
    "bit.ly",
    "tinyurl.com",
    "t.co",
    "goo.gl",
    "ow.ly",
    "is.gd",
    "cutt.ly",
    "rb.gy"
  ]);

  const urlPattern = /(?:https?:\/\/[^\s<>"']+|www\.[^\s<>"']+|(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+(?:com|net|org|bf|info|biz|co|io|app|site|xyz)(?:\/[^\s<>"']*)?)/gi;

  function normalizeText(text) {
    return text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  }

  function findUrls(text) {
    return [...new Set(text.match(urlPattern) || [])].map((candidate) =>
      candidate.replace(/[.,!?;:)\]}]+$/g, "")
    );
  }

  function getHost(candidate) {
    try {
      const withProtocol = /^https?:\/\//i.test(candidate) ? candidate : `https://${candidate}`;
      return new URL(withProtocol).hostname.toLowerCase();
    } catch {
      return "";
    }
  }

  function analyzeMessage(text) {
    const normalized = normalizeText(text);
    const urls = findUrls(text);
    const signals = [];
    let score = 0;
    const urgency = patterns.urgency.test(normalized);
    const payment = patterns.payment.test(normalized);
    const secret = patterns.secret.test(normalized);
    const impersonation = patterns.impersonation.test(normalized);
    const callToAction = patterns.callToAction.test(normalized);
    const prize = patterns.prize.test(normalized);
    const requestsIdentityDocument = patterns.identityDocument.test(normalized) && patterns.dataRequest.test(normalized);

    if (urgency) {
      score += 18;
      signals.push("Le texte met la pression ou impose un délai inhabituel.");
    }

    if (payment) {
      score += 18;
      signals.push("Le message évoque un paiement, un transfert ou une demande d'argent.");
    }

    if (secret) {
      score += 28;
      signals.push("Il demande ou évoque un code, un mot de passe ou des identifiants.");
    }

    if (impersonation && (payment || secret || urgency)) {
      score += 16;
      signals.push("Une organisation ou un compte semble être invoqué pour obtenir une action sensible.");
    }

    if (callToAction && (urgency || impersonation)) {
      score += 18;
      signals.push("Le message pousse à cliquer ou à modifier un compte sans laisser le temps de vérifier.");
    }

    if (prize && (payment || urls.length > 0 || urgency)) {
      score += 20;
      signals.push("Une promesse de gain ou de récompense est associée à une demande ou à un lien.");
    }

    if (requestsIdentityDocument) {
      score += 50;
      signals.push("Le message demande l'envoi d'un document d'identité ou de données financières sensibles.");
    }

    if (urls.length > 0) {
      score += 8;
      signals.push(`Le message contient ${urls.length === 1 ? "un lien" : `${urls.length} liens`} : vérifiez soigneusement son adresse avant toute action.`);
    }

    const hosts = urls.map(getHost).filter(Boolean);
    if (hosts.some((host) => shortenerHosts.has(host))) {
      score += 18;
      signals.push("Un raccourcisseur de lien masque l'adresse de destination.");
    }

    if (hosts.some((host) => host.startsWith("xn--") || host.includes(".xn--"))) {
      score += 20;
      signals.push("L'adresse contient un nom de domaine internationalisé qui peut imiter un autre domaine.");
    }

    if (hosts.some((host) => /^\d{1,3}(?:\.\d{1,3}){3}$/.test(host))) {
      score += 20;
      signals.push("Le lien utilise une adresse IP plutôt qu'un nom de domaine habituel.");
    }

    if (signals.length === 0) {
      signals.push("Aucun des signaux simples recherchés n'a été repéré dans ce texte.");
    }

    score = Math.min(score, 100);
    const level = score >= 50 ? "high" : score >= 25 ? "medium" : "low";

    return { score, level, signals };
  }

  const analyzer = { analyzeMessage };
  globalScope.XiShieldAnalyzer = analyzer;
  if (typeof module !== "undefined" && module.exports) {
    module.exports = analyzer;
  }
})(globalThis);
