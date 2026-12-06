"use strict";

(function exposeAnalyzer(globalScope) {
  const patterns = {
    urgency: /\b(urgent(?:e(?:ment)?)?|immediatement|sans delai|dernier delai|aujourd'hui|dans les \d+ (?:minutes?|heures?|jours?)|(?:sera|serait|va etre) (?:bloque|suspendu|desactive|ferme)|expire bientot|sous \d+ heures?|agissez? maintenant|derniere chance|last chance|act now|within \d+ hours?|final notice|account (?:will be )?(?:blocked|suspended|closed))\b/i,
    payment: /\b(?:envoie(?:z)?|transfere(?:z)?|verse(?:z)?|pay(?:e|ez|er)?|regle(?:z|r)?|depose(?:z)?|send|transfer|pay|deposit|settle)\b.{0,55}\b(?:argent|fonds?|frais|paiement|somme|depot|recharge|mobile money|orange money|moov money|gift cards?|cartes? cadeaux?|money|funds?|fee|payment|deposit|gift card)\b|\b(?:argent|fonds?|frais|paiement|somme|depot|recharge|mobile money|orange money|moov money|gift cards?|cartes? cadeaux?|money|funds?|fee|payment|deposit|gift card)\b.{0,55}\b(?:envoie(?:z)?|transfere(?:z)?|verse(?:z)?|pay(?:e|ez|er)?|regle(?:z|r)?|depose(?:z)?|send|transfer|pay|deposit|settle)\b/i,
    secret: /\b(?:code(?: de verification| otp| secret| pin| recu| de validation)?|otp|pin|mot de passe|password|identifiants?|login|security code|verification code)\b.{0,55}\b(?:envoy(?:er|ez|e|es)?(?:[- ]moi)?|envoie(?:z)?(?:[- ]moi)?|transmet(?:s|tez|tre)|partag(?:e|ez|er)|communiqu(?:e|ez|er)|r[eé]pond(?:re|s|ez)|send|share|text|provide|enter|type|dial|sais(?:ir|is|issez)|tape(?:r|z)?|compose(?:z)?|confirme(?:z)?|valide(?:z)?)\b|\b(?:envoy(?:er|ez|e|es)?(?:[- ]moi)?|envoie(?:z)?(?:[- ]moi)?|transmet(?:s|tez|tre)|partag(?:e|ez|er)|communiqu(?:e|ez|er)|r[eé]pond(?:re|s|ez)|send|share|text|reply|provide|enter|type|dial|sais(?:ir|is|issez)|tape(?:r|z)?|compose(?:z)?|confirme(?:z)?|valide(?:z)?)\b.{0,55}\b(?:code(?: de verification| otp| secret| pin| recu| de validation)?|otp|pin|mot de passe|password|identifiants?|login|security code|verification code)\b/i,
    impersonation: /\b(banque|service client|assistance|operateur|police|impots|livraison|compte officiel|votre compte|ton compte|votre colis|orange money|moov money|bank|customer support|tax office|delivery service|official account)\b/i,
    callToAction: /\b(cliquez? ici|clique sur|ouvrez? (?:ce )?lien|confirmez? (?:votre )?(?:compte|identite|information)|reactivez? (?:votre )?compte|verify your account|confirm your identity|open this link|click here|update your account|follow this link)\b/i,
    prize: /\b(felicitations|vous avez gagne|gagnant|gain|lot|recompense|prix a reclamer|selectionne pour|you have won|winner|claim your prize|reward)\b/i,
    identityDocument: /\b(cnib|carte nationale d'identite|carte d'identite|piece d'identite|passeport|coordonnees bancaires|identity card|passport|bank details|social security number)\b/i,
    dataRequest: /\b(envoy(?:er|ez|e)|transmet(?:s|tez|tre)|partag(?:e|ez|er)|communiqu(?:e|ez|er)|fourniss(?:ez|ent|ant)|telecharg(?:e|z|er)|send|share|provide|upload|submit)\b/i,
    secrecy: /\b(?:ne le dis a personne|n'en parle a personne|garde(?:z)? (?:cela|ca|le) secret|reste confidentiel|n'appelle(?:z)? personne|ignore(?:z)? (?:ton|votre) conseiller|do not tell anyone|don't tell anyone|keep this secret|keep this confidential|do not contact your bank)\b/i,
    remoteAccess: /\b(?:installe(?:z)?|telecharge(?:z)?|download|install)\b.{0,45}\b(?:anydesk|teamviewer|remote access|acces a distance|application de controle|screen sharing|partage d'ecran)\b|\b(?:anydesk|teamviewer|remote access|acces a distance|screen sharing|partage d'ecran)\b.{0,45}\b(?:installe(?:z)?|telecharge(?:z)?|download|install|connect|give access|donne(?:z)? acces)\b/i,
    advanceFee: /\b(?:frais|taxe|douan\w*|deblocage|dossier|livraison|delivery fee|customs fee|release fee|processing fee|advance fee)\b.{0,55}\b(?:avant|pour (?:recevoir|debloquer|liberer|expedier)|avant de|before|to (?:receive|release|unlock|deliver))\b|\b(?:avant|before)\b.{0,35}\b(?:recevoir|debloquer|liberer|expedier|receive|release|unlock|deliver)\b.{0,45}\b(?:frais|taxe|douan\w*|fee|payment|pay)\b/i,
    investmentPromise: /\b(?:garanti|sans risque|sans aucun risque|rendement|profit|benefice|double(?:r)? (?:ton|votre|your) argent|x\d+|guaranteed returns?|risk[- ]free|double your money|high returns?)\b/i,
    jobFee: /\b(?:emploi|travail|job|recrutement|recruitment|embauche|hiring)\b.{0,65}\b(?:frais|payer|paiement|formation payante|registration fee|processing fee|pay first|pay to apply)\b|\b(?:frais|registration fee|processing fee)\b.{0,45}\b(?:emploi|travail|job|recrutement|recruitment|embauche|hiring)\b/i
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

  const urlPattern = /(?:https?:\/\/|hxxps?:\/\/|www\.)[^\s<>"']+|(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,}(?:\/[^\s<>"']*)?/gi;
  const protectiveInstructionPattern = /\b(?:ne\s+|n[' ])(?:cliquez?|communiquez?|partagez?|envoyez?|transferez?|payez?|installez?|appelez?)\s+(?:pas|jamais)\b[^.!?;\n]*/gi;

  function normalizeText(text) {
    return text.normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[\u200B-\u200F\uFEFF]/g, "")
      .replace(/[’‘]/g, "'")
      .toLowerCase();
  }

  function findUrls(text) {
    const matches = text.matchAll(urlPattern);
    const urls = [];
    for (const match of matches) {
      const candidate = match[0].replace(/[.,!?;:)\]}]+$/g, "");
      const position = match.index || 0;
      if (!/^(?:https?:\/\/|hxxps?:\/\/|www\.)/i.test(candidate) && text[position - 1] === "@") {
        continue;
      }
      urls.push(candidate);
    }
    return [...new Set(urls)];
  }

  function getHost(candidate) {
    try {
      const withProtocol = /^(?:https?:\/\/|hxxps?:\/\/)/i.test(candidate)
        ? candidate.replace(/^hxxps?:\/\//i, "https://")
        : `https://${candidate}`;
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
    const activeText = normalized.replace(protectiveInstructionPattern, " ");
    const urgency = patterns.urgency.test(activeText);
    const payment = patterns.payment.test(activeText);
    const secret = patterns.secret.test(activeText);
    const impersonation = patterns.impersonation.test(activeText);
    const callToAction = patterns.callToAction.test(activeText);
    const prize = patterns.prize.test(activeText);
    const requestsIdentityDocument = patterns.identityDocument.test(activeText) && patterns.dataRequest.test(activeText);
    const advanceFee = patterns.advanceFee.test(activeText);
    const jobFee = patterns.jobFee.test(activeText);

    if (urgency) {
      score += 15;
      signals.push("Le texte met la pression ou impose un délai inhabituel.");
    }

    if (payment) {
      score += 15;
      signals.push("Le message demande d'envoyer ou de transférer de l'argent ou de confirmer un paiement.");
    }

    if (secret) {
      score += 50;
      signals.push("Il demande ou évoque un code, un mot de passe ou des identifiants.");
    }

    if (impersonation && (secret || urgency) && !/livraison|delivery/i.test(activeText)) {
      score += 15;
      signals.push("Une organisation ou un compte semble être invoqué pour obtenir une action sensible.");
    }

    if (callToAction && (urgency || impersonation)) {
      score += 15;
      signals.push("Le message pousse à cliquer ou à modifier un compte sans laisser le temps de vérifier.");
    }

    if ((urgency && payment) || (urgency && callToAction)) {
      score += 10;
    }

    if (prize && (payment || urls.length > 0 || urgency)) {
      score += 20;
      signals.push("Une promesse de gain ou de récompense est associée à une demande ou à un lien.");
    }

    if (requestsIdentityDocument) {
      score += 50;
      signals.push("Le message demande l'envoi d'un document d'identité ou de données financières sensibles.");
    }

    if (patterns.secrecy.test(activeText)) {
      score += 20;
      signals.push("Le message cherche à vous isoler ou à vous empêcher de vérifier la demande.");
    }

    if (patterns.remoteAccess.test(activeText)) {
      score += 30;
      signals.push("Il demande d'installer un outil ou de partager l'écran, ce qui peut donner le contrôle de l'appareil.");
    }

    if (patterns.investmentPromise.test(activeText) && /\b(?:invest|placement|crypto|cryptomonnaie|trading|investment|profit|rendement)\b/i.test(activeText)) {
      score += 25;
      signals.push("Une promesse de rendement ou de gain financier est présentée comme garantie ou sans risque.");
    }

    if (advanceFee && !prize) {
      score += 20;
      signals.push("Des frais sont exigés avant de recevoir un gain, un colis ou un déblocage.");
    }

    if (jobFee) {
      score += 25;
      signals.push("Des frais sont associés à une offre d'emploi ou de recrutement.");
    }

    if (urls.length > 0) {
      score += 5;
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

    if (urls.some((url) => {
      try {
        return Boolean(new URL(/^https?:\/\//i.test(url) ? url : url.replace(/^hxxps?:\/\//i, "https://")).username);
      } catch {
        return false;
      }
    })) {
      score += 25;
      signals.push("Le lien contient des identifiants avant le nom d'hôte, une technique qui peut masquer sa vraie destination.");
    }

    if (hosts.some((host) => host.split(".").length >= 5) && (callToAction || secret || impersonation)) {
      score += 10;
      signals.push("Le lien utilise plusieurs sous-domaines et mérite une vérification attentive.");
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
