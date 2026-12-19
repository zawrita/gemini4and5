/* =====================================
   GEMINI ACADEMY - MAIN SCRIPT
   PUBLIC GUEST + SUPABASE ACCESS
   Guest/Pending: Chapters 1-3
   Approved/Admin: Chapters 1-40
===================================== */

const SUPABASE_URL = "https://rzkrgljyeeevsbnzazkf.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_pk4fS3JWVA7Wuzldc564_Q_SKZeM_dT";
const QUESTIONS_PER_CHAPTER = 20;
const TOTAL_CHAPTERS = 40;

const supabaseClient = window.supabase.createClient(
  SUPABASE_URL,
  SUPABASE_PUBLISHABLE_KEY
);

let currentUser = null;
let userStatus = "guest";
let isAdmin = false;
let allowedChapterLimit = 3;

const chapterScreen = document.getElementById("chapter-screen");
const quizScreen = document.getElementById("quiz-screen");
const resultScreen = document.getElementById("result-screen");
const chapterList = document.getElementById("chapter-list");
const totalXPElement = document.getElementById("total-xp");
const overallCount = document.getElementById("overall-count");
const overallBar = document.getElementById("overall-bar");
const quizChapterName = document.getElementById("quiz-chapter-name");
const questionNumber = document.getElementById("question-number");
const questionXP = document.getElementById("question-xp");
const questionBar = document.getElementById("question-bar");
const questionText = document.getElementById("question-text");
const optionsContainer = document.getElementById("options-container");
const feedbackBox = document.getElementById("feedback-box");
const feedbackTitle = document.getElementById("feedback-title");
const feedbackText = document.getElementById("feedback-text");
const nextButton = document.getElementById("next-btn");
const resultChapter = document.getElementById("result-chapter");
const finalScore = document.getElementById("final-score");
const correctCount = document.getElementById("correct-count");
const wrongCount = document.getElementById("wrong-count");
const earnedXP = document.getElementById("earned-xp");
const reviewArea = document.getElementById("review-area");
const accessNotice = document.getElementById("access-notice");
const authButtons = document.getElementById("auth-buttons");

let currentChapter = 1;
let currentQuestionIndex = 0;
let score = 0;
let answered = false;
let incorrectAnswers = [];
let xpEarnedThisAttempt = 0;
let completedChapters = [];
let totalXP = 0;

function loadProgress() {
  try {
    completedChapters = JSON.parse(localStorage.getItem("gk_completed_chapters")) || [];
    totalXP = Number(localStorage.getItem("gk_total_xp")) || 0;
    if (!Array.isArray(completedChapters)) completedChapters = [];
  } catch {
    completedChapters = [];
    totalXP = 0;
  }
}
function saveProgress() {
  localStorage.setItem("gk_completed_chapters", JSON.stringify(completedChapters));
  localStorage.setItem("gk_total_xp", String(totalXP));
}
function getChapters() {
  return window.GK_CHAPTERS || [];
}
function getQuestions(number) {
  return (window.QUESTION_BANK || {})[number] || [];
}
function isUnlocked(number) {
  return Number.isInteger(Number(number)) &&
    Number(number) >= 1 &&
    Number(number) <= allowedChapterLimit;
}
function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, ch => ({
    "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#039;"
  })[ch]);
}

function setAccountUI() {
  if (!authButtons) return;
  if (!currentUser) {
    authButtons.innerHTML = `
      <a href="login.html" class="login-btn">🔐 Student Login</a>
      <a href="register.html" class="register-btn">📝 Register</a>`;
  } else {
    const adminLink = isAdmin ? `<a href="admin.html" class="admin-btn">👨‍💼 Admin Dashboard</a>` : "";
    authButtons.innerHTML = `
      <span style="font-weight:bold"> ${isAdmin ? "Admin" : userStatus === "approved" ? "Approved Student" : "Pending Student"} </span>
      ${adminLink}
      <button type="button" id="logout-btn" class="login-btn">Logout</button>`;
    document.getElementById("logout-btn").addEventListener("click", async () => {
      const { error } = await supabaseClient.auth.signOut();
      if (error) {
        alert("Logout failed: " + error.message);
        return;
      }
      window.location.reload();
    });
  }
}

async function determineAccess() {
  const { data, error } = await supabaseClient.auth.getUser();
  if (error) console.warn("Unable to read current session:", error.message);
  currentUser = data?.user || null;

  if (!currentUser) {
    userStatus = "guest";
    isAdmin = false;
    allowedChapterLimit = 3;
    return;
  }

  const { data: profile, error: profileError } = await supabaseClient
    .from("profiles")
    .select("status,is_admin")
    .eq("id", currentUser.id)
    .single();

  if (profileError || !profile) {
    console.error("Profile lookup failed:", profileError);
    await supabaseClient.auth.signOut();
    currentUser = null;
    userStatus = "guest";
    isAdmin = false;
    allowedChapterLimit = 3;
    return;
  }

  userStatus = profile.status || "pending";
  isAdmin = profile.is_admin === true && userStatus === "approved";
  allowedChapterLimit = (userStatus === "approved" || isAdmin) ? 40 : 3;

  if (userStatus === "rejected") {
    await supabaseClient.auth.signOut();
    currentUser = null;
    userStatus = "guest";
    isAdmin = false;
    allowedChapterLimit = 3;
    alert("Your account has been rejected. Please contact the administrator.");
  }
}

function loadScript(src) {
  return new Promise(resolve => {
    const script = document.createElement("script");
    script.src = src;
    script.onload = () => resolve(true);
    script.onerror = () => {
      console.error("Could not load:", src);
      resolve(false);
    };
    document.body.appendChild(script);
  });
}

async function loadQuestionFiles() {
  await loadScript("Data/questions.js");
  const jobs = [];
  for (let i = 1; i <= allowedChapterLimit; i++) {
    jobs.push(loadScript(`Data/chapter${i}.js`));
  }
  await Promise.all(jobs);
}

function renderChapters() {
  const chapters = getChapters();
  chapterList.innerHTML = "";

  for (let number = 1; number <= TOTAL_CHAPTERS; number++) {
    const chapter = chapters.find(item => Number(item.id) === number) ||
      { id: number, title: `Chapter ${number}` };
    const unlocked = isUnlocked(number);
    const completed = completedChapters.includes(number);

    const button = document.createElement("button");
    button.className = "chapter-card";
    if (!unlocked) button.classList.add("locked");
    if (completed) button.classList.add("completed");

    let status = completed ? "Completed" : unlocked ? "Start Chapter" : "🔒 Locked";
    if (isAdmin && unlocked) status = completed ? "✓ Completed | Admin" : "🔓 Admin Access";

    button.innerHTML = `
      <div class="chapter-number">${completed ? "✓" : number}</div>
      <div class="chapter-info">
        <h3>${escapeHTML(chapter.title)}</h3>
        <p>${status}</p>
      </div>`;

    if (unlocked) {
      button.addEventListener("click", () => startChapter(number));
    } else {
      button.disabled = true;
      button.setAttribute("aria-label", `Chapter ${number} locked. Approval required.`);
    }
    chapterList.appendChild(button);
  }

  if (userStatus === "guest") {
    accessNotice.textContent = "Guest Access: Chapter 1–3 are available. Login and get administrator approval to unlock all 40 chapters.";
  } else if (userStatus === "pending") {
    accessNotice.textContent = "Your account is pending approval. You can study Chapters 1–3 while waiting.";
  } else if (isAdmin) {
    accessNotice.textContent = "Admin account: All 40 chapters are available.";
  } else {
    accessNotice.textContent = "Approved account: All 40 chapters are available.";
  }
}

function updateProgress() {
  const total = TOTAL_CHAPTERS;
  const completed = completedChapters.length;
  overallCount.textContent = `${completed} / ${total} Chapters`;
  overallBar.style.width = `${Math.min(100, completed / total * 100)}%`;
}
function updateXP() {
  totalXPElement.textContent = totalXP;
}
function showChapterScreen() {
  chapterScreen.classList.remove("hidden");
  quizScreen.classList.add("hidden");
  resultScreen.classList.add("hidden");
  renderChapters();
  updateProgress();
  updateXP();
}

function startChapter(number) {
  if (!isUnlocked(number)) {
    alert("This chapter is locked. Administrator approval is required.");
    return;
  }
  const questions = getQuestions(number);
  if (questions.length !== QUESTIONS_PER_CHAPTER) {
    alert(`Chapter ${number} has ${questions.length} questions loaded. Exactly 20 are required. Please check Data/chapter${number}.js.`);
    return;
  }

  currentChapter = number;
  currentQuestionIndex = 0;
  score = 0;
  answered = false;
  incorrectAnswers = [];
  xpEarnedThisAttempt = 0;

  chapterScreen.classList.add("hidden");
  resultScreen.classList.add("hidden");
  quizScreen.classList.remove("hidden");

  const chapter = getChapters().find(item => Number(item.id) === number);
  quizChapterName.textContent = chapter ? chapter.title : `Chapter ${number}`;
  showQuestion();
}

function showQuestion() {
  const questions = getQuestions(currentChapter);
  const question = questions[currentQuestionIndex];
  if (!question) {
    alert("Question data is missing. Please check the chapter file.");
    backToChapters();
    return;
  }
  answered = false;
  questionNumber.textContent = `Question ${currentQuestionIndex + 1} of ${questions.length}`;
  questionXP.textContent = `💎 ${score} XP`;
  questionBar.style.width = `${((currentQuestionIndex + 1) / questions.length) * 100}%`;
  questionText.textContent = question.question;
  optionsContainer.innerHTML = "";
  feedbackBox.classList.add("hidden");
  nextButton.disabled = true;
  nextButton.textContent = "Check Answer";

  question.options.forEach((option, index) => {
    const button = document.createElement("button");
    button.className = "option-button";
    button.textContent = `${String.fromCharCode(65 + index)}. ${option}`;
    button.addEventListener("click", () => checkAnswer(index));
    optionsContainer.appendChild(button);
  });
}

function checkAnswer(answerIndex) {
  if (answered) return;
  const question = getQuestions(currentChapter)[currentQuestionIndex];
  const correctAnswer = Number(question.answer);
  answered = true;
  optionsContainer.querySelectorAll(".option-button").forEach((button, index) => {
    button.disabled = true;
    if (index === correctAnswer) button.classList.add("correct");
    if (index === answerIndex && answerIndex !== correctAnswer) button.classList.add("wrong");
  });

  if (answerIndex === correctAnswer) {
    score++;
    feedbackBox.className = "feedback-box correct-feedback";
    feedbackTitle.textContent = "Correct!";
    feedbackText.textContent = question.explanation || "Well done!";
  } else {
    incorrectAnswers.push({
      question: question.question,
      selected: question.options[answerIndex],
      correct: question.options[correctAnswer],
      explanation: question.explanation || ""
    });
    feedbackBox.className = "feedback-box wrong-feedback";
    feedbackTitle.textContent = "Incorrect!";
    feedbackText.textContent = `Correct answer: ${question.options[correctAnswer]}. ${question.explanation || ""}`;
  }
  feedbackBox.classList.remove("hidden");
  nextButton.disabled = false;
  nextButton.textContent = currentQuestionIndex === QUESTIONS_PER_CHAPTER - 1 ? "See Results" : "Continue";
  questionXP.textContent = `💎 ${score} XP`;
}

function nextQuestion() {
  if (!answered) return;
  currentQuestionIndex++;
  if (currentQuestionIndex >= getQuestions(currentChapter).length) {
    finishChapter();
    return;
  }
  showQuestion();
}

function finishChapter() {
  const firstCompletion = !completedChapters.includes(currentChapter);
  if (isAdmin) {
    xpEarnedThisAttempt = 0;
  } else if (firstCompletion) {
    xpEarnedThisAttempt = score;
    completedChapters.push(currentChapter);
    totalXP += score;
    saveProgress();
  } else {
    xpEarnedThisAttempt = 0;
  }
  showResults();
}

function showResults() {
  quizScreen.classList.add("hidden");
  chapterScreen.classList.add("hidden");
  resultScreen.classList.remove("hidden");
  resultChapter.textContent = `Chapter ${currentChapter}`;
  finalScore.textContent = `${score} / ${QUESTIONS_PER_CHAPTER}`;
  correctCount.textContent = score;
  wrongCount.textContent = QUESTIONS_PER_CHAPTER - score;
  earnedXP.textContent = xpEarnedThisAttempt;
  showReview();
  updateXP();
}

function showReview() {
  reviewArea.innerHTML = "";
  const heading = document.createElement("h3");
  heading.textContent = "Review Your Answers";
  reviewArea.appendChild(heading);

  if (!incorrectAnswers.length) {
    const message = document.createElement("p");
    message.textContent = "Excellent! You answered all questions correctly.";
    reviewArea.appendChild(message);
    return;
  }

  incorrectAnswers.forEach((item, index) => {
    const card = document.createElement("div");
    card.className = "review-card";
    const q = document.createElement("p");
    q.textContent = `${index + 1}. ${item.question}`;
    const selected = document.createElement("p");
    selected.textContent = `Your answer: ${item.selected}`;
    const correct = document.createElement("p");
    correct.textContent = `Correct answer: ${item.correct}`;
    correct.className = "review-correct";
    card.append(q, selected, correct);
    if (item.explanation) {
      const explanation = document.createElement("p");
      explanation.textContent = `Explanation: ${item.explanation}`;
      card.appendChild(explanation);
    }
    reviewArea.appendChild(card);
  });
}

function backToChapters() {
  showChapterScreen();
}

function resetProgress() {
  if (isAdmin) {
    alert("Progress reset is disabled in Admin Mode.");
    return;
  }
  if (!confirm("Are you sure you want to reset all progress and XP?")) return;
  completedChapters = [];
  totalXP = 0;
  localStorage.removeItem("gk_completed_chapters");
  localStorage.removeItem("gk_total_xp");
  showChapterScreen();
  alert("Your progress has been reset.");
}

async function initialize() {
  loadProgress();
  await determineAccess();
  setAccountUI();
  await loadQuestionFiles();
  showChapterScreen();
}
initialize();
