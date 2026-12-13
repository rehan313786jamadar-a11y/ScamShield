// =====================================
// SCAMSHIELD V2.1
// Cyber Fraud Awareness System
// =====================================

const STORAGE_KEY = "scamshield_history_v2";

// ---------- STORAGE ----------

function getHistory() {
  try {
    const data = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}

function saveScan(type, text, score, level, warnings) {
  const history = getHistory();

  history.unshift({
    id: Date.now() + Math.random(),
    type,
    text: text.slice(0, 180),
    score,
    level,
    warnings,
    date: new Date().toLocaleString()
  });

  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(history.slice(0, 50))
    );
  } catch {
    alert("Browser storage is full. Some history could not be saved.");
  }

  updateDashboard();
  showHistory();
}

function updateDashboard() {
  const history = getHistory();

  document.getElementById("totalScans").textContent = history.length;

  document.getElementById("highScans").textContent =
    history.filter(x => x.level === "HIGH RISK").length;

  document.getElementById("mediumScans").textContent =
    history.filter(x => x.level === "MEDIUM RISK").length;

  document.getElementById("lowScans").textContent =
    history.filter(x => x.level === "LOW DETECTED RISK").length;
}


// ---------- SCAN HISTORY ----------

function showHistory() {
  const history = getHistory();
  const container = document.getElementById("historyList");

  container.innerHTML = "";

  if (history.length === 0) {
    const empty = document.createElement("p");
    empty.className = "empty-history";
    empty.textContent = "No scans yet. Analyze a message or URL first.";
    container.appendChild(empty);
    return;
  }

  history.forEach(item => {
    const card = document.createElement("div");
    card.className = "history-item";

    const title = document.createElement("h4");
    title.textContent = item.type + " - " + item.level;

    const content = document.createElement("p");
    content.textContent = item.text;

    const score = document.createElement("p");
    score.textContent = "Risk indicator: " + item.score + "/100";

    const date = document.createElement("p");
    date.textContent = "Date: " + item.date;

    const warnings = document.createElement("p");
    warnings.textContent =
      "Findings: " + (item.warnings || []).join(", ");

    card.append(title, content, score, warnings, date);
    container.appendChild(card);
  });
}

document.getElementById("clearHistoryBtn").addEventListener("click", function () {
  if (confirm("Are you sure you want to clear all scan history?")) {
    localStorage.removeItem(STORAGE_KEY);
    updateDashboard();
    showHistory();
  }
});


// ---------- RISK SYSTEM ----------

function getRisk(score) {
  if (score >= 60) {
    return {
      level: "HIGH RISK",
      label: "HIGH RISK ⚠️",
      color: "#ff5b68",
      advice: "Do not click links, share personal information or make payments. Verify independently."
    };
  }

  if (score >= 25) {
    return {
      level: "MEDIUM RISK",
      label: "MEDIUM RISK ⚡",
      color: "#ffbd59",
      advice: "Be cautious. Verify the sender and request through an official channel."
    };
  }

  return {
    level: "LOW DETECTED RISK",
    label: "LOW DETECTED RISK ✅",
    color: "#53d6c4",
    advice: "Few warning signs were found. This does not prove that the message or link is genuine."
  };
}

function displayResult(config) {
  config.title.textContent = config.risk.label;
  config.title.style.color = config.risk.color;

  if (config.bar) {
    config.bar.style.width = config.score + "%";
    config.bar.style.background = config.risk.color;
  }

  config.scoreText.textContent =
    "Risk indicator: " + config.score + "/100";

  config.list.innerHTML = "";

  config.warnings.forEach(warning => {
    const li = document.createElement("li");
    li.textContent = warning;
    config.list.appendChild(li);
  });

  config.advice.textContent = config.risk.advice;
  config.result.classList.remove("hidden");
}


// =====================================
// FEATURE 1: MESSAGE SCAM CHECKER
// =====================================

const messageInput = document.getElementById("message");
const analyzeBtn = document.getElementById("analyzeBtn");
const clearBtn = document.getElementById("clearBtn");

const result = document.getElementById("result");
const riskTitle = document.getElementById("riskTitle");
const scoreBar = document.getElementById("scoreBar");
const scoreText = document.getElementById("scoreText");
const warningList = document.getElementById("warningList");
const advice = document.getElementById("advice");

// Each category contributes points only once.

const messageChecks = [
  {
    pattern: /\botp\b|one[- ]time password|upi pin|atm pin|\bcvv\b|share your password/i,
    points: 40,
    warning: "Requests sensitive information such as OTP, PIN or CVV."
  },
  {
    pattern: /urgent|immediately|act now|within \d+ (minutes?|hours?)|expire today|last chance|today only/i,
    points: 15,
    warning: "Uses urgency or pressure."
  },
  {
    pattern: /won.{0,40}(prize|cashback|reward|lottery)|lottery winner|claim your reward|free gift|cashback|special reward|you have won/i,
    points: 25,
    warning: "Promises an unexpected prize, cashback or reward."
  },
  {
    pattern: /update kyc|kyc.{0,30}(expired|pending|update|blocked)|account.{0,30}(blocked|suspended|locked)|blocked.{0,20}account/i,
    points: 20,
    warning: "Uses account warnings or KYC verification requests."
  },
  {
    pattern: /send money|pay now|processing fee|registration fee|transfer money|advance payment/i,
    points: 20,
    warning: "Requests money or advance payment."
  },
  {
    pattern: /bit\.ly|tinyurl|shorturl|https?:\/\/\S+/i,
    points: 15,
    warning: "Contains a link that should be checked carefully."
  },
  {
    pattern: /remote access|screen sharing|install this app|download apk/i,
    points: 25,
    warning: "Mentions app installation or remote access."
  },
  {
    pattern: /keep.{0,20}secret|do not tell anyone|don't tell anyone/i,
    points: 15,
    warning: "Pressures you to keep the request secret."
  },
  {
    pattern: /guaranteed job|earn \d+ per day|easy money|work from home.{0,30}(income|money)/i,
    points: 15,
    warning: "Makes unusually attractive job or money promises."
  }
];

function analyzeMessage() {
  const original = messageInput.value.trim();
  const message = original.toLowerCase();

  if (message.length < 5) {
    alert("Please enter a message of at least 5 characters.");
    return;
  }

  let score = 0;
  let warnings = [];

  messageChecks.forEach(check => {
    if (check.pattern.test(message)) {
      score += check.points;
      warnings.push(check.warning);
    }
  });

  score = Math.min(score, 100);

  if (warnings.length === 0) {
    warnings.push("No predefined warning patterns were detected.");
  }

  const risk = getRisk(score);

  displayResult({
    title: riskTitle,
    bar: scoreBar,
    scoreText,
    list: warningList,
    advice,
    result,
    score,
    risk,
    warnings
  });

  saveScan("MESSAGE", original, score, risk.level, warnings);
}

analyzeBtn.addEventListener("click", analyzeMessage);

clearBtn.addEventListener("click", function () {
  messageInput.value = "";
  result.classList.add("hidden");
});


// =====================================
// FEATURE 2: URL SAFETY CHECKER
// =====================================

const urlInput = document.getElementById("urlInput");
const urlResult = document.getElementById("urlResult");

document.getElementById("urlAnalyzeBtn").addEventListener("click", analyzeURL);

document.getElementById("urlClearBtn").addEventListener("click", function () {
  urlInput.value = "";
  urlResult.classList.add("hidden");
});

function analyzeURL() {
  const original = urlInput.value.trim();

  if (!original) {
    alert("Please enter a website URL.");
    return;
  }

  let url;
  let warnings = [];
  let score = 0;

  try {
    const prepared = /^https?:\/\//i.test(original)
      ? original
      : "https://" + original;

    url = new URL(prepared);

    if (!["http:", "https:"].includes(url.protocol)) {
      throw new Error("Unsupported protocol");
    }

  } catch {
    alert("Invalid URL. Please enter a valid website address.");
    return;
  }

  const hostname = url.hostname.toLowerCase();

  if (url.username || url.password) {
    warnings.push("URL contains embedded login information.");
    score += 35;
  }

  if (url.protocol !== "https:") {
    warnings.push("Website does not use HTTPS encryption.");
    score += 20;
  }

  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(hostname)) {
    warnings.push("Website uses a raw IP address instead of a normal domain.");
    score += 30;
  }

  if (hostname.split(".").some(x => x.startsWith("xn--"))) {
    warnings.push("Domain contains internationalized characters (punycode).");
    score += 25;
  }

  if (hostname.split(".").length > 4) {
    warnings.push("URL has an unusually deep subdomain structure.");
    score += 15;
  }

  if (original.includes("@")) {
    warnings.push("URL contains an @ symbol. Check the destination carefully.");
    score += 15;
  }

  if (hostname.includes("-")) {
    warnings.push("Domain contains hyphens. Verify the website identity.");
    score += 10;
  }

  const suspiciousWords =
    /login|verify|secure|account|update|bank|free|gift|prize|wallet|kyc/i;

  if (suspiciousWords.test(url.pathname + url.search)) {
    warnings.push("URL contains words commonly used in deceptive links.");
    score += 15;
  }

  if (warnings.length === 0) {
    warnings.push("No basic suspicious URL patterns were detected.");
  }

  score = Math.min(score, 100);

  const risk = getRisk(score);

  displayResult({
    title: document.getElementById("urlRiskTitle"),
    scoreText: document.getElementById("urlScoreText"),
    list: document.getElementById("urlWarnings"),
    advice: document.getElementById("urlAdvice"),
    result: urlResult,
    score,
    risk,
    warnings
  });

  saveScan("URL", original, score, risk.level, warnings);
}


// =====================================
// FEATURE 3: CYBER SAFETY ASSISTANT
// =====================================

const chatInput = document.getElementById("chatInput");
const chatMessages = document.getElementById("chatMessages");
const chatSendBtn = document.getElementById("chatSendBtn");

function addChatMessage(text, className) {
  const message = document.createElement("div");
  message.className = className;
  message.textContent = text;
  chatMessages.appendChild(message);
  chatMessages.scrollTop = chatMessages.scrollHeight;
}

function getAssistantReply(question) {
  const q = question.toLowerCase();

  if (/otp|one time password|password|pin|cvv/.test(q)) {
    return "Never share your OTP, UPI PIN, ATM PIN or CVV with anyone. Genuine support staff should not ask you to disclose these secrets.";
  }

  if (/upi|payment|qr code|qr/.test(q)) {
    return "Be careful with UPI requests. Scanning a QR code or entering your UPI PIN to receive money is not necessary. Check payment details before approving.";
  }

  if (/phishing|fake link|suspicious link|url|website/.test(q)) {
    return "Phishing uses deceptive links or websites to steal information. Check the domain carefully, avoid unexpected links and visit official websites directly.";
  }

  if (/job|employment|recruitment/.test(q)) {
    return "Verify job offers using the company's official website. Be suspicious of recruiters asking for registration fees or advance payments.";
  }

  if (/1930|report|complaint|cybercrime|cyber crime/.test(q)) {
    return "In India, call 1930 promptly to report cyber financial fraud. You can also report through https://cybercrime.gov.in/.";
  }

  if (/lottery|prize|reward|gift|cashback/.test(q)) {
    return "Unexpected prize messages can be fraudulent. Do not pay fees or share personal information to claim an unverified prize.";
  }

  if (/hack|hacked|account stolen/.test(q)) {
    return "If your account may be compromised, use the official service to secure it, change your password, enable two-factor authentication and contact the provider.";
  }

  if (/hello|hi|hey/.test(q)) {
    return "Hello! Welcome to ScamShield. Ask me about OTP safety, UPI scams, phishing, fake jobs or cybercrime reporting.";
  }

  return "I can help with OTP safety, UPI fraud, phishing, fake job offers, lottery scams and cybercrime reporting.";
}

function sendChat() {
  const question = chatInput.value.trim();

  if (!question) {
    alert("Please enter your question.");
    return;
  }

  addChatMessage(question, "user-message");
  addChatMessage(getAssistantReply(question), "bot-message");

  chatInput.value = "";
}

chatSendBtn.addEventListener("click", sendChat);

chatInput.addEventListener("keydown", function (event) {
  if (event.key === "Enter") {
    sendChat();
  }
});


// =====================================
// FEATURE 4: CYBER SAFETY QUIZ
// =====================================

const questions = [
  {
    question: "1. Should you share your OTP with anyone?",
    options: ["Yes", "No", "Only with strangers"],
    answer: 1,
    explanation: "Never share your OTP with anyone."
  },
  {
    question: "2. What should you do with a suspicious link?",
    options: ["Click immediately", "Forward it", "Verify it before opening"],
    answer: 2,
    explanation: "Always verify suspicious links independently."
  },
  {
    question: "3. What is phishing?",
    options: ["A type of online fraud", "A banking service", "A computer game"],
    answer: 0,
    explanation: "Phishing tries to steal sensitive information."
  },
  {
    question: "4. What is India's cyber financial fraud helpline?",
    options: ["100", "1930", "101"],
    answer: 1,
    explanation: "1930 is India's national cyber financial fraud helpline."
  },
  {
    question: "5. Should you pay money to get a guaranteed job?",
    options: ["Always", "Never without verification", "Immediately"],
    answer: 1,
    explanation: "Verify job offers and never trust guaranteed-job claims blindly."
  }
];

let currentQuestion = 0;
let quizScore = 0;
let answered = false;
let quizFinished = false;

const questionElement = document.getElementById("question");
const optionsElement = document.getElementById("options");
const feedbackElement = document.getElementById("quizFeedback");
const nextBtn = document.getElementById("nextBtn");
const progressElement = document.getElementById("quizProgress");

function showQuestion() {
  answered = false;
  quizFinished = false;

  const q = questions[currentQuestion];

  questionElement.textContent = q.question;
  optionsElement.innerHTML = "";
  feedbackElement.textContent = "";
  nextBtn.disabled = true;

  nextBtn.textContent =
    currentQuestion === questions.length - 1
      ? "See My Result"
      : "Next Question →";

  progressElement.textContent =
    "Question " + (currentQuestion + 1) + " of " + questions.length;

  q.options.forEach(function (option, index) {
    const button = document.createElement("button");
    button.textContent = option;

    button.addEventListener("click", function () {
      selectAnswer(index);
    });

    optionsElement.appendChild(button);
  });
}

function selectAnswer(selected) {
  if (answered) return;

  answered = true;

  const q = questions[currentQuestion];
  const buttons = optionsElement.querySelectorAll("button");

  buttons.forEach(function (button, index) {
    button.disabled = true;

    if (index === q.answer) {
      button.classList.add("correct");
    } else if (index === selected) {
      button.classList.add("wrong");
    }
  });

  if (selected === q.answer) {
    quizScore++;
    feedbackElement.textContent = "Correct! " + q.explanation;
    feedbackElement.style.color = "#53d6c4";
  } else {
    feedbackElement.textContent = "Incorrect. " + q.explanation;
    feedbackElement.style.color = "#ffbd59";
  }

  nextBtn.disabled = false;
}

nextBtn.addEventListener("click", function () {
  if (quizFinished) {
    currentQuestion = 0;
    quizScore = 0;
    showQuestion();
    return;
  }

  if (!answered) return;

  currentQuestion++;

  if (currentQuestion < questions.length) {
    showQuestion();
  } else {
    quizFinished = true;

    questionElement.textContent = "Quiz Completed! 🎉";
    optionsElement.innerHTML = "";

    feedbackElement.textContent =
      "Your score: " + quizScore + "/" + questions.length;

    progressElement.textContent =
      quizScore === questions.length
        ? "Excellent! You know your cyber safety."
        : "Keep learning and improve your cyber safety knowledge.";

    nextBtn.textContent = "Restart Quiz";
    nextBtn.disabled = false;
  }
});


// =====================================
// INITIALIZE APPLICATION
// =====================================

updateDashboard();
showHistory();
showQuestion();

console.log("ScamShield V2.1 loaded successfully!");