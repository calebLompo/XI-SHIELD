"use strict";

const form = document.querySelector("#analysis-form");
const input = document.querySelector("#message-input");
const charCount = document.querySelector("#char-count");
const results = document.querySelector("#results");
const riskBadge = document.querySelector("#risk-badge");
const scoreValue = document.querySelector("#score-value");
const scoreTrack = document.querySelector("#score-track");
const scoreFill = document.querySelector("#score-fill");
const resultSummary = document.querySelector("#result-summary");
const signalsList = document.querySelector("#signals-list");
const adviceList = document.querySelector("#advice-list");
const offlineStatus = document.querySelector("#offline-status");
const installButton = document.querySelector("#install-button");
let installPrompt = null;

const examples = {
  urgent: "Votre compte sera suspendu aujourd'hui. Cliquez sur http://bit.ly/compte-verif pour le réactiver.",
  money: "C'est urgent, envoie-moi le code que tu viens de recevoir pour débloquer mon compte.",
  prize: "Félicitations, vous avez gagné un téléphone ! Payez les frais de dossier sur https://bit.ly/retrait pour recevoir votre gain.",
  delivery: "Avis de livraison : des frais de dossier restent à payer aujourd'hui. Cliquez ici pour recevoir votre colis.",
  identity: "Envoyez une photo de votre CNIB pour confirmer votre identité.",
  ordinary: "Bonjour, notre rendez-vous est confirmé pour demain à 10 h. À bientôt !"
};

function addListItems(list, items) {
  list.replaceChildren(...items.map((item) => {
    const li = document.createElement("li");
    li.textContent = item;
    return li;
  }));
}

function showAnalysis(text) {
  const { score, level, signals } = XiShieldAnalyzer.analyzeMessage(text);
  const labels = {
    low: "Risque faible",
    medium: "Vigilance",
    high: "Risque élevé"
  };
  const summaries = {
    low: "Peu de signaux suspects ont été repérés par cette vérification automatique. Restez prudent, surtout si l'expéditeur est inconnu.",
    medium: "Certains éléments méritent votre attention. Vérifiez l'expéditeur par un canal officiel avant de répondre ou de cliquer.",
    high: "Plusieurs signaux préoccupants ont été repérés. Ne cliquez pas, ne transmettez aucun code et n'envoyez pas d'argent avant vérification."
  };
  const advice = {
    low: [
      "Vérifiez que vous connaissez l'expéditeur.",
      "Ne communiquez jamais un mot de passe ou un code de validation."
    ],
    medium: [
      "Contactez l'organisme ou la personne via un numéro déjà connu et officiel.",
      "N'ouvrez pas le lien si vous ne pouvez pas confirmer sa destination."
    ],
    high: [
      "Ne répondez pas et n'utilisez pas le lien contenu dans le message.",
      "Ne partagez aucun code ou mot de passe et n'envoyez pas d'argent.",
      "Signalez ou bloquez l'expéditeur depuis votre application de messagerie."
    ]
  };

  riskBadge.textContent = labels[level];
  riskBadge.dataset.level = level;
  scoreValue.textContent = String(score);
  scoreTrack.setAttribute("aria-valuenow", String(score));
  scoreTrack.dataset.level = level;
  scoreFill.style.width = `${score}%`;
  resultSummary.textContent = summaries[level];
  addListItems(signalsList, signals);
  addListItems(adviceList, advice[level]);
  results.hidden = false;
  results.scrollIntoView({ behavior: "smooth", block: "nearest" });
}

input.addEventListener("input", () => {
  charCount.textContent = `${input.value.length} / 5000`;
});

form.addEventListener("submit", (event) => {
  event.preventDefault();
  const text = input.value.trim();
  if (!text) {
    input.focus();
    return;
  }
  showAnalysis(text);
});

document.querySelector("#clear-button").addEventListener("click", () => {
  input.value = "";
  charCount.textContent = "0 / 5000";
  results.hidden = true;
  input.focus();
});

document.querySelectorAll("[data-example]").forEach((button) => {
  button.addEventListener("click", () => {
    input.value = examples[button.dataset.example];
    input.dispatchEvent(new Event("input"));
    showAnalysis(input.value);
  });
});

function updateOfflineStatus() {
  if (!("serviceWorker" in navigator) || !window.isSecureContext) {
    offlineStatus.textContent = "Le mode hors ligne nécessite localhost ou une adresse HTTPS.";
    offlineStatus.dataset.state = "unavailable";
    return;
  }

  if (!navigator.onLine) {
    offlineStatus.textContent = "Hors connexion : l’application reste disponible sur cet appareil.";
    offlineStatus.dataset.state = "offline";
    return;
  }

  if (navigator.serviceWorker.controller) {
    offlineStatus.textContent = "Mode hors ligne prêt sur cet appareil.";
    offlineStatus.dataset.state = "ready";
    return;
  }

  offlineStatus.textContent = "Chargement initial : le mode hors ligne sera prêt après la mise en cache.";
  offlineStatus.dataset.state = "loading";
}

if ("serviceWorker" in navigator && window.isSecureContext) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./service-worker.js")
      .then(() => navigator.serviceWorker.ready)
      .then(() => updateOfflineStatus())
      .catch((error) => {
        console.error("Impossible d’activer le mode hors ligne.", error);
        offlineStatus.textContent = "Le mode hors ligne n’a pas pu être activé. Vérifiez la connexion puis rechargez la page.";
        offlineStatus.dataset.state = "error";
      });
  });
  navigator.serviceWorker.addEventListener("controllerchange", updateOfflineStatus);
} else {
  updateOfflineStatus();
}

window.addEventListener("online", updateOfflineStatus);
window.addEventListener("offline", updateOfflineStatus);

window.addEventListener("beforeinstallprompt", (event) => {
  event.preventDefault();
  installPrompt = event;
  installButton.hidden = false;
});

installButton.addEventListener("click", async () => {
  if (!installPrompt) {
    return;
  }

  installButton.disabled = true;
  try {
    await installPrompt.prompt();
    const choice = await installPrompt.userChoice;
    if (choice.outcome === "accepted") {
      installButton.hidden = true;
    }
    installPrompt = null;
  } catch (error) {
    console.error("La fenêtre d’installation ne peut pas être ouverte.", error);
    offlineStatus.textContent = "L’installation n’a pas pu être lancée. Utilisez les instructions du navigateur.";
    offlineStatus.dataset.state = "error";
  } finally {
    installButton.disabled = false;
  }
});

window.addEventListener("appinstalled", () => {
  installPrompt = null;
  installButton.hidden = true;
  offlineStatus.textContent = "Ξ-SHIELD est installée sur cet appareil.";
  offlineStatus.dataset.state = "ready";
});
