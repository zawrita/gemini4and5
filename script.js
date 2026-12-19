
/* =====================================
   GK ACADEMY - MAIN SCRIPT
   SUPABASE ACCESS CONTROL
   ADMIN MODE + STUDENT MODE
===================================== */

const QUESTIONS_PER_CHAPTER = 20;
const TOTAL_CHAPTERS = 40;

// =====================================
// SUPABASE SETTINGS
// =====================================

const SUPABASE_URL =
    "https://rzkrgljyeeevsbnzazkf.supabase.co";

// ထိုနေရာတွင် မိမိ၏ Publishable Key ထည့်ပါ။
const SUPABASE_KEY = "YOUR_SUPABASE_PUBLISHABLE_KEY";

const supabaseClient = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_KEY
);

// =====================================
// ADMIN SETTINGS
// =====================================

// Convenience password only.
// Production တွင် Supabase Admin authentication သုံးရန်လိုသည်။
const ADMIN_PASSWORD = "GKADMIN2026";

let isAdmin = false;
let userStatus = "guest";
let currentUser = null;

// =====================================
// HTML ELEMENTS
// =====================================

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

// =====================================
// QUIZ VARIABLES
// =====================================

let currentChapter = 1;
let currentQuestionIndex = 0;
let score = 0;
let answered = false;
let incorrectAnswers = [];
let xpEarnedThisAttempt = 0;

// =====================================
// STUDENT PROGRESS
// =====================================

let completedChapters = [];
let totalXP = 0;

// =====================================
// ACCOUNT ACCESS
// =====================================

function getChapterAccessLimit() {

    if (isAdmin) return TOTAL_CHAPTERS;

    if (userStatus === "approved") {
        return TOTAL_CHAPTERS;
    }

    // Guest and Pending
    return 3;
}

function isUnlocked(chapterNumber) {

    if (
        !Number.isInteger(Number(chapterNumber)) ||
        chapterNumber < 1 ||
        chapterNumber > TOTAL_CHAPTERS
    ) {
        return false;
    }

    return Number(chapterNumber) <= getChapterAccessLimit();
}

// =====================================
// LOAD CURRENT USER
// =====================================

async function loadCurrentUser() {

    try {

        const {
            data: { user },
            error
        } = await supabaseClient.auth.getUser();

        if (error) throw error;

        currentUser = user;

        if (!user) {

            userStatus = "guest";

            showChapterScreen();

            return;
        }

        const { data: profile, error: profileError } =
            await supabaseClient
                .from("profiles")
                .select("status")
                .eq("id", user.id)
                .single();

        if (profileError) throw profileError;

        userStatus = profile?.status || "pending";

        showChapterScreen();

    } catch (error) {

        console.error("Account access error:", error);

        userStatus = "guest";

        showChapterScreen();

    }
}

// =====================================
// ADMIN CONTROLS
// =====================================

function createAdminControls() {

    const navbar = document.querySelector(".navbar");

    if (!navbar || document.getElementById("admin-controls")) {
        return;
    }

    const adminArea = document.createElement("div");

    adminArea.id = "admin-controls";

    adminArea.style.cssText = `
        display:flex;
        gap:8px;
        align-items:center;
        flex-wrap:wrap;
        justify-content:center;
        margin:10px;
    `;

    const adminButton = document.createElement("button");

    adminButton.id = "admin-login-btn";
    adminButton.textContent = "🔐 Admin Login";

    adminButton.style.cssText = `
        padding:9px 15px;
        border:none;
        border-radius:8px;
        background:#2563eb;
        color:white;
        cursor:pointer;
        font-weight:bold;
    `;

    adminButton.onclick = adminLogin;

    const status = document.createElement("span");

    status.id = "admin-status";
    status.style.fontWeight = "bold";

    adminArea.append(adminButton, status);

    navbar.appendChild(adminArea);
}

function adminLogin() {

    if (isAdmin) {
        alert("You are already in Admin Mode.");
        return;
    }

    const password = prompt("Enter Admin Password:");

    if (password === null) return;

    if (password === ADMIN_PASSWORD) {

        isAdmin = true;

        updateAdminControls();
        showChapterScreen();

        alert("Admin Mode Activated! All 40 chapters are unlocked.");

    } else {

        alert("Incorrect Admin Password.");

    }
}

function adminLogout() {

    isAdmin = false;

    updateAdminControls();
    showChapterScreen();

    alert("You have returned to Student Mode.");
}

function updateAdminControls() {

    const button = document.getElementById("admin-login-btn");
    const status = document.getElementById("admin-status");

    if (!button || !status) return;

    if (isAdmin) {

        button.textContent = "🚪 Exit Admin Mode";
        button.style.background = "#dc2626";
        button.onclick = adminLogout;

        status.textContent = "ADMIN MODE: ALL 40 UNLOCKED";
        status.style.color = "#16a34a";

    } else {

        button.textContent = "🔐 Admin Login";
        button.style.background = "#2563eb";
        button.onclick = adminLogin;

        status.textContent = "";

    }
}

// =====================================
// LOAD AND SAVE PROGRESS
// =====================================

function loadProgress() {

    try {

        completedChapters =
            JSON.parse(localStorage.getItem("gk_completed_chapters")) || [];

        totalXP =
            Number(localStorage.getItem("gk_total_xp")) || 0;

        if (!Array.isArray(completedChapters)) {
            completedChapters = [];
        }

    } catch (error) {

        completedChapters = [];
        totalXP = 0;

    }
}

function saveProgress() {

    localStorage.setItem(
        "gk_completed_chapters",
        JSON.stringify(completedChapters)
    );

    localStorage.setItem("gk_total_xp", totalXP);
}

// =====================================
// GET CHAPTERS AND QUESTIONS
// =====================================

function getChapters() {
    return window.GK_CHAPTERS || [];
}

function getQuestions(chapterNumber) {

    const bank = window.QUESTION_BANK || {};

    return bank[chapterNumber] || [];
}

// =====================================
// DASHBOARD
// =====================================

function showChapterScreen() {

    chapterScreen.classList.remove("hidden");
    quizScreen.classList.add("hidden");
    resultScreen.classList.add("hidden");

    renderChapters();
    updateProgress();
    updateXP();
}

function renderChapters() {

    const chapters = getChapters();

    chapterList.innerHTML = "";

    chapters.forEach(chapter => {

        const unlocked = isUnlocked(chapter.id);
        const completed = completedChapters.includes(chapter.id);

        const button = document.createElement("button");

        button.className = "chapter-card";

        if (!unlocked) button.classList.add("locked");
        if (completed) button.classList.add("completed");

        let status = "Start Chapter";

        if (completed) status = "Completed";
        else if (!unlocked) status = "🔒 Locked";

        if (isAdmin) {
            status = completed
                ? "✓ Completed | Admin Access"
                : "🔓 Admin Unlocked";
        }

        button.innerHTML = `
            <div class="chapter-number">
                ${completed ? "✓" : chapter.id}
            </div>

            <div class="chapter-info">
                <h3>${escapeHTML(chapter.title)}</h3>
                <p>${status}</p>
            </div>
        `;

        if (unlocked) {

            button.addEventListener("click", () => {
                startChapter(chapter.id);
            });

        }

        chapterList.appendChild(button);

    });
}

function updateProgress() {

    const total = getChapters().length;
    const completed = completedChapters.length;

    const percentage = total
        ? (completed / total) * 100
        : 0;

    overallCount.textContent =
        `${completed} / ${total} Chapters`;

    overallBar.style.width = `${percentage}%`;
}

function updateXP() {
    totalXPElement.textContent = totalXP;
}

// =====================================
// START CHAPTER
// =====================================

function startChapter(chapterNumber) {

    if (!isUnlocked(chapterNumber)) {

        alert("This chapter is locked. Please upgrade your account.");

        return;
    }

    const questions = getQuestions(chapterNumber);

    if (questions.length !== QUESTIONS_PER_CHAPTER) {

        alert(
            `Chapter ${chapterNumber} currently has ${questions.length} questions. ` +
            `Exactly 20 questions are required.`
        );

        return;
    }

    currentChapter = chapterNumber;
    currentQuestionIndex = 0;
    score = 0;
    answered = false;
    incorrectAnswers = [];
    xpEarnedThisAttempt = 0;

    chapterScreen.classList.add("hidden");
    resultScreen.classList.add("hidden");
    quizScreen.classList.remove("hidden");

    const chapter = getChapters().find(
        item => item.id === chapterNumber
    );

    quizChapterName.textContent =
        chapter ? chapter.title : `Chapter ${chapterNumber}`;

    showQuestion();
}

// =====================================
// DISPLAY QUESTION
// =====================================

function showQuestion() {

    const questions = getQuestions(currentChapter);
    const question = questions[currentQuestionIndex];

    answered = false;

    questionNumber.textContent =
        `Question ${currentQuestionIndex + 1} of ${questions.length}`;

    questionXP.textContent = `💎 ${score} XP`;

    questionBar.style.width =
        `${((currentQuestionIndex + 1) / questions.length) * 100}%`;

    questionText.textContent = question.question;

    optionsContainer.innerHTML = "";

    feedbackBox.classList.add("hidden");

    nextButton.disabled = true;
    nextButton.textContent = "Check Answer";

    question.options.forEach((option, index) => {

        const button = document.createElement("button");

        button.className = "option-button";

        button.textContent =
            `${String.fromCharCode(65 + index)}. ${option}`;

        button.addEventListener("click", () => {
            checkAnswer(index);
        });

        optionsContainer.appendChild(button);

    });
}

// =====================================
// CHECK ANSWER
// =====================================

function checkAnswer(answerIndex) {

    if (answered) return;

    const questions = getQuestions(currentChapter);
    const question = questions[currentQuestionIndex];

    const correctAnswer = Number(question.answer);

    answered = true;

    const buttons =
        optionsContainer.querySelectorAll(".option-button");

    buttons.forEach((button, index) => {

        button.disabled = true;

        if (index === correctAnswer) {
            button.classList.add("correct");
        }

        if (
            index === answerIndex &&
            answerIndex !== correctAnswer
        ) {
            button.classList.add("wrong");
        }

    });

    if (answerIndex === correctAnswer) {

        score++;

        feedbackBox.className =
            "feedback-box correct-feedback";

        feedbackTitle.textContent = "Correct!";

        feedbackText.textContent =
            question.explanation || "Well done!";

    } else {

        incorrectAnswers.push({

            question: question.question,
            selected: question.options[answerIndex],
            correct: question.options[correctAnswer],
            explanation: question.explanation || ""

        });

        feedbackBox.className =
            "feedback-box wrong-feedback";

        feedbackTitle.textContent = "Incorrect!";

        feedbackText.textContent =
            `Correct answer: ${question.options[correctAnswer]}. ` +
            (question.explanation || "");

    }

    feedbackBox.classList.remove("hidden");

    nextButton.disabled = false;

    nextButton.textContent =
        currentQuestionIndex === questions.length - 1
            ? "See Results"
            : "Continue";

    questionXP.textContent = `💎 ${score} XP`;
}

// =====================================
// NEXT QUESTION
// =====================================

function nextQuestion() {

    if (!answered) return;

    currentQuestionIndex++;

    if (
        currentQuestionIndex >=
        getQuestions(currentChapter).length
    ) {

        finishChapter();

        return;
    }

    showQuestion();
}

// =====================================
// FINISH CHAPTER
// =====================================

function finishChapter() {

    const firstCompletion =
        !completedChapters.includes(currentChapter);

    // ADMIN TESTING DOES NOT CHANGE STUDENT PROGRESS

    if (isAdmin) {

        xpEarnedThisAttempt = 0;

    } else if (firstCompletion) {

        xpEarnedThisAttempt = score;

        completedChapters.push(currentChapter);

        totalXP += xpEarnedThisAttempt;

        saveProgress();

    } else {

        xpEarnedThisAttempt = 0;

    }

    showResults();
}

// =====================================
// SHOW RESULTS
// =====================================

function showResults() {

    quizScreen.classList.add("hidden");
    chapterScreen.classList.add("hidden");
    resultScreen.classList.remove("hidden");

    resultChapter.textContent =
        `Chapter ${currentChapter}`;

    finalScore.textContent =
        `${score} / ${QUESTIONS_PER_CHAPTER}`;

    correctCount.textContent = score;

    wrongCount.textContent =
        QUESTIONS_PER_CHAPTER - score;

    earnedXP.textContent = xpEarnedThisAttempt;

    showReview();

    updateXP();
}

// =====================================
// REVIEW INCORRECT ANSWERS
// =====================================

function showReview() {

    reviewArea.innerHTML = "";

    const heading = document.createElement("h3");

    heading.textContent = "Review Your Answers";

    reviewArea.appendChild(heading);

    if (incorrectAnswers.length === 0) {

        const message = document.createElement("p");

        message.textContent =
            "Excellent! You answered all questions correctly.";

        reviewArea.appendChild(message);

        return;
    }

    incorrectAnswers.forEach((item, index) => {

        const card = document.createElement("div");

        card.className = "review-card";

        const question = document.createElement("p");

        question.textContent =
            `${index + 1}. ${item.question}`;

        const selected = document.createElement("p");

        selected.textContent =
            `Your answer: ${item.selected}`;

        const correct = document.createElement("p");

        correct.textContent =
            `Correct answer: ${item.correct}`;

        correct.className = "review-correct";

        card.append(question, selected, correct);

        if (item.explanation) {

            const explanation = document.createElement("p");

            explanation.textContent =
                `Explanation: ${item.explanation}`;

            card.appendChild(explanation);

        }

        reviewArea.appendChild(card);

    });
}

// =====================================
// BACK TO CHAPTERS
// =====================================

function backToChapters() {
    showChapterScreen();
}

// =====================================
// RESET PROGRESS
// =====================================

function resetProgress() {

    if (isAdmin) {

        alert("Progress reset is disabled in Admin Mode.");

        return;
    }

    const confirmed = confirm(
        "Are you sure you want to reset all progress and XP?"
    );

    if (!confirmed) return;

    completedChapters = [];
    totalXP = 0;

    localStorage.removeItem("gk_completed_chapters");
    localStorage.removeItem("gk_total_xp");

    showChapterScreen();

    alert("Your progress has been reset.");
}

// =====================================
// HELPER
// =====================================

function escapeHTML(value) {

    return String(value).replace(/[&<>"']/g, character => ({

        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"

    })[character]);

}

// =====================================
// INITIALIZE
// =====================================

loadProgress();

createAdminControls();

loadCurrentUser();

