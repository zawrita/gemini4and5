
/* =========================================
   GEMINI ACADEMY - COMPLETE MAIN SCRIPT
   GUEST + STUDENT + ADMIN ACCESS
   Guest/Pending: Chapters 1-3
   Approved/Admin: Chapters 1-40
========================================= */

"use strict";

/* =========================================
   1. CONFIGURATION
========================================= */

const SUPABASE_URL =
    "https://rzkrgljyeeevsbnzazkf.supabase.co";

const SUPABASE_PUBLISHABLE_KEY =
    "sb_publishable_pk4fS3JWVA7Wuzldc564_Q_SKZeM_dT";

const TOTAL_CHAPTERS = 40;
const QUESTIONS_PER_CHAPTER = 20;

const DATA_PATH = "Data/";

const supabaseClient = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_PUBLISHABLE_KEY
);

/* =========================================
   2. USER ACCESS
========================================= */

let currentUser = null;
let userStatus = "guest";
let isAdmin = false;
let allowedChapterLimit = 3;

/* =========================================
   3. GAME VARIABLES
========================================= */

let currentChapter = 1;
let currentQuestionIndex = 0;

let score = 0;
let answered = false;

let incorrectAnswers = [];

let xpEarnedThisAttempt = 0;

let completedChapters = [];
let totalXP = 0;

/* =========================================
   4. HTML ELEMENTS
========================================= */

const chapterScreen =
    document.getElementById("chapter-screen");

const quizScreen =
    document.getElementById("quiz-screen");

const resultScreen =
    document.getElementById("result-screen");

const chapterList =
    document.getElementById("chapter-list");

const totalXPElement =
    document.getElementById("total-xp");

const overallCount =
    document.getElementById("overall-count");

const overallBar =
    document.getElementById("overall-bar");

const quizChapterName =
    document.getElementById("quiz-chapter-name");

const questionNumber =
    document.getElementById("question-number");

const questionXP =
    document.getElementById("question-xp");

const questionBar =
    document.getElementById("question-bar");

const questionText =
    document.getElementById("question-text");

const optionsContainer =
    document.getElementById("options-container");

const feedbackBox =
    document.getElementById("feedback-box");

const feedbackTitle =
    document.getElementById("feedback-title");

const feedbackText =
    document.getElementById("feedback-text");

const nextButton =
    document.getElementById("next-btn");

const resultChapter =
    document.getElementById("result-chapter");

const finalScore =
    document.getElementById("final-score");

const correctCount =
    document.getElementById("correct-count");

const wrongCount =
    document.getElementById("wrong-count");

const earnedXP =
    document.getElementById("earned-xp");

const reviewArea =
    document.getElementById("review-area");

const accessNotice =
    document.getElementById("access-notice");

const authButtons =
    document.getElementById("auth-buttons");

/* =========================================
   5. BASIC UTILITIES
========================================= */

function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[char]);
}

function getChapters() {
    return Array.isArray(window.GK_CHAPTERS)
        ? window.GK_CHAPTERS
        : [];
}

function getQuestions(number) {
    const bank = window.QUESTION_BANK || {};

    return Array.isArray(bank[number])
        ? bank[number]
        : [];
}

function isUnlocked(number) {
    return (
        Number.isInteger(Number(number)) &&
        Number(number) >= 1 &&
        Number(number) <= allowedChapterLimit
    );
}

/* =========================================
   6. LOCAL PROGRESS
========================================= */

function loadProgress() {
    try {
        const savedChapters = JSON.parse(
            localStorage.getItem("gk_completed_chapters")
        );

        completedChapters = Array.isArray(savedChapters)
            ? savedChapters
            : [];

        totalXP = Number(
            localStorage.getItem("gk_total_xp")
        ) || 0;

    } catch (error) {
        console.error("Progress loading error:", error);

        completedChapters = [];
        totalXP = 0;
    }
}

function saveProgress() {
    try {
        localStorage.setItem(
            "gk_completed_chapters",
            JSON.stringify(completedChapters)
        );

        localStorage.setItem(
            "gk_total_xp",
            String(totalXP)
        );
    } catch (error) {
        console.error("Progress saving error:", error);
    }
}

/* =========================================
   7. SUPABASE ACCESS CHECK
========================================= */

async function determineAccess() {

    currentUser = null;
    userStatus = "guest";
    isAdmin = false;
    allowedChapterLimit = 3;

    try {

        const { data, error } =
            await supabaseClient.auth.getUser();

        if (error) {
            console.warn("Authentication check:", error.message);
            return;
        }

        currentUser = data?.user || null;

        if (!currentUser) return;

        const { data: profile, error: profileError } =
            await supabaseClient
                .from("profiles")
                .select("status,is_admin")
                .eq("id", currentUser.id)
                .single();

        if (profileError || !profile) {
            console.error("Profile lookup failed:", profileError);

            await supabaseClient.auth.signOut();

            currentUser = null;
            return;
        }

        userStatus = profile.status || "pending";

        if (userStatus === "rejected") {

            await supabaseClient.auth.signOut();

            currentUser = null;
            userStatus = "guest";

            alert(
                "Your account has been rejected. Please contact the administrator."
            );

            return;
        }

        isAdmin =
            profile.is_admin === true &&
            userStatus === "approved";

        allowedChapterLimit =
            userStatus === "approved" ? TOTAL_CHAPTERS : 3;

    } catch (error) {

        console.error("Access error:", error);

        currentUser = null;
        userStatus = "guest";
        isAdmin = false;
        allowedChapterLimit = 3;
    }
}

/* =========================================
   8. ACCOUNT BUTTONS
========================================= */

function setAccountUI() {

    if (!authButtons) return;

    if (!currentUser) {

        authButtons.innerHTML = `
            <a href="login.html" class="login-btn">
                🔐 Student Login
            </a>

            <a href="register.html" class="register-btn">
                📝 Register
            </a>
        `;

        return;
    }

    authButtons.innerHTML = `
        <span style="font-weight:bold">
            ${isAdmin ? "Admin" :
                userStatus === "approved"
                    ? "Approved Student"
                    : "Pending Student"}
        </span>

        ${isAdmin ? `
            <a href="admin.html" class="admin-btn">
                👨‍💼 Admin Dashboard
            </a>
        ` : ""}

        <button
            type="button"
            id="logout-btn"
            class="login-btn">
            Logout
        </button>
    `;

    const logoutButton =
        document.getElementById("logout-btn");

    if (logoutButton) {

        logoutButton.addEventListener("click", async () => {

            logoutButton.disabled = true;

            const { error } =
                await supabaseClient.auth.signOut();

            if (error) {
                alert("Logout failed: " + error.message);
                logoutButton.disabled = false;
                return;
            }

            window.location.reload();
        });
    }
}

/* =========================================
   9. LOAD JAVASCRIPT FILES
========================================= */

function loadScript(src) {

    return new Promise(resolve => {

        const script = document.createElement("script");

        script.src = src;

        script.onload = () => resolve(true);

        script.onerror = () => {
            console.error("File not found:", src);
            resolve(false);
        };

        document.body.appendChild(script);
    });
}

async function loadQuestionFiles() {

    const baseLoaded = await loadScript(
        DATA_PATH + "questions.js"
    );

    if (!baseLoaded) {
        throw new Error(
            "Data/questions.js could not be loaded."
        );
    }

    const jobs = [];

    for (let i = 1; i <= allowedChapterLimit; i++) {

        jobs.push(
            loadScript(
                DATA_PATH + `chapter${i}.js`
            )
        );
    }

    const results = await Promise.all(jobs);

    results.forEach((loaded, index) => {

        if (!loaded) {
            console.error(
                `Chapter ${index + 1} file failed to load.`
            );
        }
    });
}

/* =========================================
   10. CHAPTER LIST
========================================= */

function renderChapters() {

    if (!chapterList) {
        console.error("chapter-list element not found.");
        return;
    }

    chapterList.innerHTML = "";

    const chapters = getChapters();

    for (
        let number = 1;
        number <= TOTAL_CHAPTERS;
        number++
    ) {

        const chapter =
            chapters.find(
                item => Number(item.id) === number
            ) || {
                id: number,
                title: `Chapter ${number}`
            };

        const unlocked = isUnlocked(number);

        const completed =
            completedChapters.includes(number);

        const button =
            document.createElement("button");

        button.type = "button";
        button.className = "chapter-card";

        if (!unlocked) {
            button.classList.add("locked");
        }

        if (completed) {
            button.classList.add("completed");
        }

        let status = unlocked
            ? "Start Chapter"
            : "🔒 Locked";

        if (completed) {
            status = "✓ Completed";
        }

        if (isAdmin && unlocked) {
            status = "🔓 Admin Access";
        }

        button.innerHTML = `
            <div class="chapter-number">
                ${completed ? "✓" : number}
            </div>

            <div class="chapter-info">

                <h3>
                    ${escapeHTML(chapter.title)}
                </h3>

                <p>${status}</p>

            </div>
        `;

        if (unlocked) {

            button.addEventListener("click", () => {
                startChapter(number);
            });

        } else {

            button.disabled = true;

        }

        chapterList.appendChild(button);
    }

    updateAccessNotice();
}

function updateAccessNotice() {

    if (!accessNotice) return;

    if (userStatus === "guest") {

        accessNotice.textContent =
            "Guest Access: Chapters 1–3 are available. Register and get administrator approval to unlock all 40 chapters.";

    } else if (userStatus === "pending") {

        accessNotice.textContent =
            "Your account is pending approval. Chapters 1–3 are available.";

    } else if (isAdmin) {

        accessNotice.textContent =
            "Admin account: All 40 chapters are available.";

    } else {

        accessNotice.textContent =
            "Approved account: All 40 chapters are available.";
    }
}

/* =========================================
   11. PROGRESS AND XP
========================================= */

function updateProgress() {

    if (!overallCount || !overallBar) return;

    const completed = completedChapters.length;

    overallCount.textContent =
        `${completed} / ${TOTAL_CHAPTERS} Chapters`;

    overallBar.style.width =
        `${Math.min(100, completed / TOTAL_CHAPTERS * 100)}%`;
}

function updateXP() {

    if (!totalXPElement) return;

    totalXPElement.textContent = totalXP;
}

/* =========================================
   12. SCREEN CONTROL
========================================= */

function showChapterScreen() {

    chapterScreen.classList.remove("hidden");
    quizScreen.classList.add("hidden");
    resultScreen.classList.add("hidden");

    renderChapters();

    updateProgress();
    updateXP();
}

/* =========================================
   13. START CHAPTER
========================================= */

function startChapter(number) {

    if (!isUnlocked(number)) {

        alert(
            "This chapter is locked. Administrator approval is required."
        );

        return;
    }

    const questions = getQuestions(number);

    if (questions.length !== QUESTIONS_PER_CHAPTER) {

        alert(
            `Chapter ${number} has ${questions.length} questions loaded. Exactly 20 are required.`
        );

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

    const chapter =
        getChapters().find(
            item => Number(item.id) === number
        );

    quizChapterName.textContent =
        chapter ? chapter.title : `Chapter ${number}`;

    showQuestion();
}

/* =========================================
   14. SHOW QUESTION
========================================= */

function showQuestion() {

    const questions = getQuestions(currentChapter);

    const question =
        questions[currentQuestionIndex];

    if (!question) {

        alert("Question data is missing.");

        backToChapters();

        return;
    }

    answered = false;

    questionNumber.textContent =
        `Question ${currentQuestionIndex + 1} of ${questions.length}`;

    questionXP.textContent =
        `💎 ${score} XP`;

    questionBar.style.width =
        `${((currentQuestionIndex + 1) / questions.length) * 100}%`;

    questionText.textContent =
        question.question;

    optionsContainer.innerHTML = "";

    feedbackBox.classList.add("hidden");

    nextButton.disabled = true;
    nextButton.textContent = "Check Answer";

    question.options.forEach((option, index) => {

        const button =
            document.createElement("button");

        button.type = "button";

        button.className = "option-button";

        button.textContent =
            `${String.fromCharCode(65 + index)}. ${option}`;

        button.addEventListener("click", () => {
            checkAnswer(index);
        });

        optionsContainer.appendChild(button);
    });
}

/* =========================================
   15. CHECK ANSWER
========================================= */

function checkAnswer(answerIndex) {

    if (answered) return;

    const question =
        getQuestions(currentChapter)[currentQuestionIndex];

    if (!question) return;

    const correctAnswer = Number(question.answer);

    if (
        !Number.isInteger(correctAnswer) ||
        correctAnswer < 0 ||
        correctAnswer >= question.options.length
    ) {
        alert("Invalid answer data. Please check your chapter file.");
        return;
    }

    if (
        !Number.isInteger(answerIndex) ||
        answerIndex < 0 ||
        answerIndex >= question.options.length
    ) {
        return;
    }

    answered = true;

    const optionButtons =
        optionsContainer.querySelectorAll(".option-button");

    optionButtons.forEach((button, index) => {

        button.disabled = true;

        button.classList.remove("correct", "wrong");

        button.style.setProperty("opacity", "1", "important");

        button.style.setProperty("cursor", "default", "important");

        if (index === correctAnswer) {

            button.classList.add("correct");

            button.style.setProperty(
                "background-color", "#dcfce7", "important"
            );

            button.style.setProperty(
                "color", "#166534", "important"
            );

            button.style.setProperty(
                "border", "2px solid #16a34a", "important"
            );
        }

        if (
            index === answerIndex &&
            answerIndex !== correctAnswer
        ) {

            button.classList.add("wrong");

            button.style.setProperty(
                "background-color", "#fee2e2", "important"
            );

            button.style.setProperty(
                "color", "#991b1b", "important"
            );

            button.style.setProperty(
                "border", "2px solid #dc2626", "important"
            );
        }
    });

    if (answerIndex === correctAnswer) {

        score++;

        feedbackBox.className =
            "feedback-box correct-feedback";

        feedbackBox.style.backgroundColor = "#dcfce7";
        feedbackBox.style.color = "#166534";

        feedbackTitle.textContent =
            "✓ Correct Answer!";

        feedbackText.textContent =
            question.explanation || "Excellent! Well done.";

    } else {

        incorrectAnswers.push({

            question: question.question,

            selected: question.options[answerIndex],

            correct: question.options[correctAnswer],

            explanation: question.explanation || ""

        });

        feedbackBox.className =
            "feedback-box wrong-feedback";

        feedbackBox.style.backgroundColor = "#fee2e2";
        feedbackBox.style.color = "#991b1b";

        feedbackTitle.textContent =
            "✗ Wrong Answer!";

        feedbackText.textContent =
            `Correct answer: ${question.options[correctAnswer]}. ${question.explanation || ""}`;
    }

    feedbackBox.classList.remove("hidden");

    nextButton.disabled = false;

    nextButton.textContent =
        currentQuestionIndex === QUESTIONS_PER_CHAPTER - 1
            ? "See Results"
            : "Continue";

    questionXP.textContent =
        `💎 ${score} XP`;
}

/* =========================================
   16. NEXT QUESTION
========================================= */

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

/* =========================================
   17. FINISH CHAPTER
========================================= */

function finishChapter() {

    const firstCompletion =
        !completedChapters.includes(currentChapter);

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

/* =========================================
   18. SHOW RESULTS
========================================= */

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

    earnedXP.textContent =
        xpEarnedThisAttempt;

    showReview();

    updateXP();
}

/* =========================================
   19. REVIEW ANSWERS
========================================= */

function showReview() {

    reviewArea.innerHTML = "";

    const heading =
        document.createElement("h3");

    heading.textContent =
        "Review Your Answers";

    reviewArea.appendChild(heading);

    if (!incorrectAnswers.length) {

        const message =
            document.createElement("p");

        message.textContent =
            "Excellent! You answered all questions correctly.";

        reviewArea.appendChild(message);

        return;
    }

    incorrectAnswers.forEach((item, index) => {

        const card =
            document.createElement("div");

        card.className = "review-card";

        const q =
            document.createElement("p");

        q.textContent =
            `${index + 1}. ${item.question}`;

        const selected =
            document.createElement("p");

        selected.textContent =
            `Your answer: ${item.selected}`;

        const correct =
            document.createElement("p");

        correct.textContent =
            `Correct answer: ${item.correct}`;

        correct.className =
            "review-correct";

        card.append(q, selected, correct);

        if (item.explanation) {

            const explanation =
                document.createElement("p");

            explanation.textContent =
                `Explanation: ${item.explanation}`;

            card.appendChild(explanation);
        }

        reviewArea.appendChild(card);
    });
}

/* =========================================
   20. RETURN TO CHAPTERS
========================================= */

function backToChapters() {
    showChapterScreen();
}

/* =========================================
   21. RESET PROGRESS
========================================= */

function resetProgress() {

    if (isAdmin) {

        alert(
            "Progress reset is disabled in Admin Mode."
        );

        return;
    }

    if (
        !confirm(
            "Are you sure you want to reset all progress and XP?"
        )
    ) return;

    completedChapters = [];

    totalXP = 0;

    localStorage.removeItem(
        "gk_completed_chapters"
    );

    localStorage.removeItem(
        "gk_total_xp"
    );

    showChapterScreen();

    alert("Your progress has been reset.");
}

/* =========================================
   22. BUTTON EVENTS
========================================= */

if (nextButton) {

    nextButton.addEventListener("click", nextQuestion);
}

/* =========================================
   23. INITIALIZE
========================================= */

async function initialize() {

    try {

        loadProgress();

        await determineAccess();

        setAccountUI();

        await loadQuestionFiles();

        showChapterScreen();

        console.log("Gemini Academy initialized successfully.");

        console.log("Access level:", userStatus);

        console.log("Allowed chapters:", allowedChapterLimit);

    } catch (error) {

        console.error("Initialization failed:", error);

        if (chapterList) {

            chapterList.innerHTML = `
                <p style="color:red;padding:20px">
                    Unable to load chapters.
                    Please check your Data folder and JavaScript files.
                </p>
            `;
        }

        alert(
            "Gemini Academy could not load. Please check the browser console."
        );
    }
}

initialize();
