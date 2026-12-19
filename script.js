
/* =========================================
   GEMINI ACADEMY - MAIN SCRIPT
   GUEST + STUDENT + ADMIN ACCESS

   Guest/Pending: Chapters 1-3
   Approved/Admin: Chapters 1-40

   Correct Answer: GREEN
   Wrong Answer: RED
========================================= */

const SUPABASE_URL =
    "https://rzkrgljyeeevsbnzazkf.supabase.co";

const SUPABASE_PUBLISHABLE_KEY =
    "sb_publishable_pk4fS3JWVA7Wuzldc564_Q_SKZeM_dT";

const TOTAL_CHAPTERS = 40;
const QUESTIONS_PER_CHAPTER = 20;

// =========================================
// SUPABASE INITIALIZATION
// =========================================

const supabaseClient = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_PUBLISHABLE_KEY
);

// =========================================
// ACCOUNT VARIABLES
// =========================================

let currentUser = null;

let userStatus = "guest";

let isAdmin = false;

let allowedChapterLimit = 3;

// =========================================
// HTML ELEMENTS
// =========================================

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

// =========================================
// QUIZ VARIABLES
// =========================================

let currentChapter = 1;

let currentQuestionIndex = 0;

let score = 0;

let answered = false;

let incorrectAnswers = [];

let xpEarnedThisAttempt = 0;

let completedChapters = [];

let totalXP = 0;

// =========================================
// PROGRESS SYSTEM
// =========================================

function loadProgress() {

    try {

        const savedChapters = JSON.parse(
            localStorage.getItem("gk_completed_chapters")
        );

        completedChapters = Array.isArray(savedChapters)
            ? savedChapters
                .map(Number)
                .filter(number =>
                    Number.isInteger(number) &&
                    number >= 1 &&
                    number <= TOTAL_CHAPTERS
                )
            : [];

        completedChapters = [
            ...new Set(completedChapters)
        ];

        totalXP = Math.max(
            0,
            Number(localStorage.getItem("gk_total_xp")) || 0
        );

    } catch (error) {

        console.error(
            "Progress loading error:",
            error
        );

        completedChapters = [];

        totalXP = 0;

    }

}

function saveProgress() {

    localStorage.setItem(
        "gk_completed_chapters",
        JSON.stringify(completedChapters)
    );

    localStorage.setItem(
        "gk_total_xp",
        String(totalXP)
    );

}

// =========================================
// CHAPTER DATABASE
// =========================================

function getChapters() {

    if (Array.isArray(window.GK_CHAPTERS)) {

        return window.GK_CHAPTERS;

    }

    return Array.from(
        { length: TOTAL_CHAPTERS },
        (_, index) => ({
            id: index + 1,
            title: `Chapter ${index + 1}`
        })
    );

}

function getQuestions(number) {

    return (
        window.QUESTION_BANK &&
        Array.isArray(window.QUESTION_BANK[number])
    )
        ? window.QUESTION_BANK[number]
        : [];

}

// =========================================
// ACCESS CONTROL
// =========================================

function isUnlocked(number) {

    const chapter = Number(number);

    return (
        Number.isInteger(chapter) &&
        chapter >= 1 &&
        chapter <= allowedChapterLimit
    );

}

async function determineAccess() {

    const { data, error } =
        await supabaseClient.auth.getUser();

    if (error) {

        console.warn(
            "Session error:",
            error.message
        );

    }

    currentUser = data?.user || null;

    if (!currentUser) {

        userStatus = "guest";

        isAdmin = false;

        allowedChapterLimit = 3;

        return;

    }

    const { data: profile, error: profileError } =
        await supabaseClient
            .from("profiles")
            .select("status,is_admin")
            .eq("id", currentUser.id)
            .single();

    if (profileError || !profile) {

        console.error(
            "Profile lookup failed:",
            profileError
        );

        await supabaseClient.auth.signOut();

        currentUser = null;

        userStatus = "guest";

        isAdmin = false;

        allowedChapterLimit = 3;

        return;

    }

    userStatus = profile.status || "pending";

    isAdmin =
        profile.is_admin === true &&
        userStatus === "approved";

    if (userStatus === "approved") {

        allowedChapterLimit = 40;

    } else {

        allowedChapterLimit = 3;

    }

    if (userStatus === "rejected") {

        await supabaseClient.auth.signOut();

        currentUser = null;

        userStatus = "guest";

        isAdmin = false;

        allowedChapterLimit = 3;

        alert(
            "Your account has been rejected. Please contact the administrator."
        );

    }

}

// =========================================
// ACCOUNT UI
// =========================================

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

    const accountLabel = isAdmin
        ? "Admin"
        : userStatus === "approved"
            ? "Approved Student"
            : "Pending Student";

    authButtons.innerHTML = `
        <span class="account-label">
            ${accountLabel}
        </span>

        ${
            isAdmin
                ? '<a href="admin.html" class="admin-btn">Admin Dashboard</a>'
                : ""
        }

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

        logoutButton.addEventListener(
            "click",
            async () => {

                const { error } =
                    await supabaseClient.auth.signOut();

                if (error) {

                    alert(
                        "Logout failed: " + error.message
                    );

                    return;

                }

                window.location.reload();

            }
        );

    }

}

// =========================================
// SCRIPT LOADER
// =========================================

function loadScript(src) {

    return new Promise(resolve => {

        const script =
            document.createElement("script");

        script.src = src;

        script.onload = () => resolve(true);

        script.onerror = () => {

            console.error(
                "Failed to load:",
                src
            );

            resolve(false);

        };

        document.body.appendChild(script);

    });

}

// =========================================
// LOAD QUESTION FILES
// =========================================

async function loadQuestionFiles() {

    const databaseLoaded =
        await loadScript("Data/questions.js");

    if (!databaseLoaded) {

        console.error(
            "Data/questions.js failed to load."
        );

        return false;

    }

    if (!window.QUESTION_BANK) {

        window.QUESTION_BANK = {};

    }

    const jobs = [];

    for (
        let i = 1;
        i <= allowedChapterLimit;
        i++
    ) {

        jobs.push(
            loadScript(`Data/chapter${i}.js`)
        );

    }

    const results = await Promise.all(jobs);

    results.forEach((success, index) => {

        if (!success) {

            console.error(
                `Chapter ${index + 1} file could not load.`
            );

        }

    });

    return true;

}

// =========================================
// RENDER CHAPTERS
// =========================================

function renderChapters() {

    if (!chapterList) return;

    const chapters = getChapters();

    chapterList.innerHTML = "";

    for (
        let number = 1;
        number <= TOTAL_CHAPTERS;
        number++
    ) {

        const chapter =
            chapters.find(item =>
                Number(item.id) === number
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
            ? completed
                ? "✓ Completed"
                : "Start Chapter"
            : "🔒 Locked";

        if (isAdmin && unlocked) {

            status = completed
                ? "✓ Completed | Admin"
                : "🔓 Admin Access";

        }

        button.innerHTML = `
            <div class="chapter-number">
                ${completed ? "✓" : number}
            </div>

            <div class="chapter-info">

                <h3>${escapeHTML(chapter.title)}</h3>

                <p>${status}</p>

            </div>
        `;

        if (unlocked) {

            button.addEventListener(
                "click",
                () => startChapter(number)
            );

        } else {

            button.disabled = true;

            button.setAttribute(
                "aria-label",
                `Chapter ${number} locked. Approval required.`
            );

        }

        chapterList.appendChild(button);

    }

    if (accessNotice) {

        if (userStatus === "guest") {

            accessNotice.textContent =
                "Guest Access: Chapters 1–3 are available. Login and get administrator approval to unlock all 40 chapters.";

        } else if (userStatus === "pending") {

            accessNotice.textContent =
                "Your account is pending approval. You can study Chapters 1–3 while waiting.";

        } else if (isAdmin) {

            accessNotice.textContent =
                "Admin account: All 40 chapters are available.";

        } else {

            accessNotice.textContent =
                "Approved account: All 40 chapters are available.";

        }

    }

}

// =========================================
// HTML ESCAPE
// =========================================

function escapeHTML(value) {

    return String(value).replace(
        /[&<>"']/g,
        ch => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        })[ch]
    );

}

// =========================================
// UPDATE PROGRESS
// =========================================

function updateProgress() {

    const completed = completedChapters.length;

    if (overallCount) {

        overallCount.textContent =
            `${completed} / ${TOTAL_CHAPTERS} Chapters`;

    }

    if (overallBar) {

        overallBar.style.width =
            `${Math.min(
                100,
                completed / TOTAL_CHAPTERS * 100
            )}%`;

    }

}

function updateXP() {

    if (totalXPElement) {

        totalXPElement.textContent = totalXP;

    }

}

// =========================================
// SCREEN MANAGEMENT
// =========================================

function showChapterScreen() {

    chapterScreen.classList.remove("hidden");

    quizScreen.classList.add("hidden");

    resultScreen.classList.add("hidden");

    renderChapters();

    updateProgress();

    updateXP();

}

// =========================================
// START CHAPTER
// =========================================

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
            `Chapter ${number} has ${questions.length} questions loaded. Exactly 20 are required. Please check Data/chapter${number}.js.`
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
        getChapters().find(item =>
            Number(item.id) === number
        );

    if (quizChapterName) {

        quizChapterName.textContent =
            chapter
                ? chapter.title
                : `Chapter ${number}`;

    }

    showQuestion();

}

// =========================================
// SHOW QUESTION
// =========================================

function showQuestion() {

    const questions = getQuestions(currentChapter);

    const question = questions[currentQuestionIndex];

    if (!question) {

        alert(
            "Question data is missing. Please check the chapter file."
        );

        backToChapters();

        return;

    }

    answered = false;

    if (questionNumber) {

        questionNumber.textContent =
            `Question ${currentQuestionIndex + 1} of ${questions.length}`;

    }

    if (questionXP) {

        questionXP.textContent =
            `💎 ${score} XP`;

    }

    if (questionBar) {

        questionBar.style.width =
            `${(
                (currentQuestionIndex + 1) /
                questions.length
            ) * 100}%`;

    }

    questionText.textContent = question.question;

    optionsContainer.innerHTML = "";

    feedbackBox.className =
        "feedback-box hidden";

    feedbackTitle.textContent = "";

    feedbackText.textContent = "";

    nextButton.disabled = true;

    nextButton.textContent = "Check Answer";

    question.options.forEach((option, index) => {

        const button =
            document.createElement("button");

        button.type = "button";

        button.className = "option-button";

        button.textContent =
            `${String.fromCharCode(65 + index)}. ${option}`;

        button.addEventListener(
            "click",
            () => checkAnswer(index)
        );

        optionsContainer.appendChild(button);

    });

}

// =========================================
// CHECK ANSWER
// CORRECT = GREEN
// WRONG = RED
// =========================================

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

        alert(
            "Invalid answer data. Check the answer index in your chapter file."
        );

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
        optionsContainer.querySelectorAll(
            ".option-button"
        );

    // Mark all options
    optionButtons.forEach((button, index) => {

        button.disabled = true;

        button.classList.remove(
            "correct",
            "wrong"
        );

        // Correct option always GREEN
        if (index === correctAnswer) {

            button.classList.add("correct");

        }

        // Selected wrong option RED
        if (
            index === answerIndex &&
            answerIndex !== correctAnswer
        ) {

            button.classList.add("wrong");

        }

    });

    // =====================================
    // CORRECT ANSWER
    // =====================================

    if (answerIndex === correctAnswer) {

        score++;

        feedbackBox.className =
            "feedback-box correct-feedback";

        feedbackTitle.textContent =
            "✓ Correct Answer!";

        feedbackText.textContent =
            question.explanation ||
            "Excellent! Well done.";

    }

    // =====================================
    // WRONG ANSWER
    // =====================================

    else {

        incorrectAnswers.push({

            question: question.question,

            selected: question.options[answerIndex],

            correct: question.options[correctAnswer],

            explanation: question.explanation || ""

        });

        feedbackBox.className =
            "feedback-box wrong-feedback";

        feedbackTitle.textContent =
            "✗ Wrong Answer!";

        feedbackText.textContent =
            `Correct answer: ${question.options[correctAnswer]}. ${
                question.explanation || ""
            }`;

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

// =========================================
// NEXT QUESTION
// =========================================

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

// =========================================
// FINISH CHAPTER
// =========================================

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

// =========================================
// RESULTS
// =========================================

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

    updateProgress();

}

// =========================================
// REVIEW ANSWERS
// =========================================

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

        const question =
            document.createElement("p");

        question.textContent =
            `${index + 1}. ${item.question}`;

        const selected =
            document.createElement("p");

        selected.textContent =
            `Your answer: ${item.selected}`;

        selected.className = "review-wrong";

        const correct =
            document.createElement("p");

        correct.textContent =
            `Correct answer: ${item.correct}`;

        correct.className = "review-correct";

        card.append(
            question,
            selected,
            correct
        );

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

// =========================================
// BACK TO CHAPTERS
// =========================================

function backToChapters() {

    showChapterScreen();

}

// =========================================
// RESET PROGRESS
// =========================================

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
    ) {

        return;

    }

    completedChapters = [];

    totalXP = 0;

    localStorage.removeItem(
        "gk_completed_chapters"
    );

    localStorage.removeItem(
        "gk_total_xp"
    );

    showChapterScreen();

    alert(
        "Your progress has been reset."
    );

}

// =========================================
// BUTTON EVENT LISTENERS
// =========================================

if (nextButton) {

    nextButton.addEventListener(
        "click",
        nextQuestion
    );

}

// =========================================
// INITIALIZE WEBSITE
// =========================================

async function initialize() {

    try {

        loadProgress();

        await determineAccess();

        setAccountUI();

        const loaded =
            await loadQuestionFiles();

        if (!loaded) {

            alert(
                "Question database could not be loaded. Please check your Data folder."
            );

            return;

        }

        showChapterScreen();

        console.log(
            "Gemini Academy initialized."
        );

        console.log(
            "Account:",
            userStatus
        );

        console.log(
            "Admin:",
            isAdmin
        );

        console.log(
            "Allowed chapters:",
            allowedChapterLimit
        );

        console.log(
            "Total chapters:",
            getChapters().length
        );

        console.log(
            "Question bank:",
            window.QUESTION_BANK
        );

    } catch (error) {

        console.error(
            "Website initialization failed:",
            error
        );

        alert(
            "Website loading error. Please refresh the page."
        );

    }

}

initialize();
