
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

        // Clear previous colors
        button.classList.remove("correct", "wrong");

        button.style.setProperty("opacity", "1", "important");
        button.style.setProperty("cursor", "default", "important");

        // CORRECT ANSWER = GREEN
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

            button.style.setProperty(
                "font-weight", "700", "important"
            );
        }

        // SELECTED WRONG ANSWER = RED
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

            button.style.setProperty(
                "font-weight", "700", "important"
            );
        }

    });

    // CORRECT ANSWER
    if (answerIndex === correctAnswer) {

        score++;

        feedbackBox.className =
            "feedback-box correct-feedback";

        feedbackBox.style.setProperty(
            "background-color", "#dcfce7", "important"
        );

        feedbackBox.style.setProperty(
            "color", "#166534", "important"
        );

        feedbackBox.style.setProperty(
            "border-left", "5px solid #16a34a", "important"
        );

        feedbackTitle.textContent = "✓ Correct Answer!";

        feedbackText.textContent =
            question.explanation || "Excellent! Well done.";

    }

    // WRONG ANSWER
    else {

        incorrectAnswers.push({
            question: question.question,
            selected: question.options[answerIndex],
            correct: question.options[correctAnswer],
            explanation: question.explanation || ""
        });

        feedbackBox.className =
            "feedback-box wrong-feedback";

        feedbackBox.style.setProperty(
            "background-color", "#fee2e2", "important"
        );

        feedbackBox.style.setProperty(
            "color", "#991b1b", "important"
        );

        feedbackBox.style.setProperty(
            "border-left", "5px solid #dc2626", "important"
        );

        feedbackTitle.textContent = "✗ Wrong Answer!";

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

    questionXP.textContent = `💎 ${score} XP`;
}
