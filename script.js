// 1. Password Strength Checker
const passwordInput = document.getElementById("passwordInput");
const strengthBar = document.getElementById("strengthBar");
const strengthText = document.getElementById("strengthText");

passwordInput.addEventListener("input", function () {
    const password = passwordInput.value;
    const length = Array.from(password).length;

    const commonPattern =
        /password|123456|qwerty|letmein|admin/i.test(password);

    const repeatedCharacters = /^(.)\1+$/u.test(password);

    if (length === 0) {
        updateStrength(0, "#334155", "Enter a sample password.");
    }
    else if (commonPattern || repeatedCharacters) {
        updateStrength(25, "#ef4444",
            "Weak! Predictable pattern detected.");
    }
    else if (length < 8) {
        updateStrength(25, "#ef4444",
            "Weak! Password is too short.");
    }
    else if (length < 16) {
        updateStrength(50, "#f59e0b",
            "Below recommended length. Aim for 16+ characters.");
    }
    else {
        updateStrength(100, "#22c55e",
            "Meets length target. Randomness and uniqueness still matter.");
    }
});

function updateStrength(width, color, message) {
    strengthBar.style.width = width + "%";
    strengthBar.style.backgroundColor = color;
    strengthText.style.color = color;
    strengthText.textContent = message;
}


// 2. Show and Hide Password
const togglePassword = document.getElementById("togglePassword");

togglePassword.addEventListener("click", function () {

    if (passwordInput.type === "password") {
        passwordInput.type = "text";
        togglePassword.textContent = "Hide";
    }
    else {
        passwordInput.type = "password";
        togglePassword.textContent = "Show";
    }

});


// 3. Secure Password Generator
const passwordLength = document.getElementById("passwordLength");
const generateButton = document.getElementById("generateButton");
const generatedPassword = document.getElementById("generatedPassword");
const copyButton = document.getElementById("copyButton");

const characters =
    "ABCDEFGHIJKLMNOPQRSTUVWXYZ" +
    "abcdefghijklmnopqrstuvwxyz" +
    "0123456789" +
    "!@#$%^&*()-_=+";

function secureRandomIndex(max) {
    const random = new Uint32Array(1);

    const limit = Math.floor(4294967296 / max) * max;

    do {
        crypto.getRandomValues(random);
    } while (random[0] >= limit);

    return random[0] % max;
}

generateButton.addEventListener("click", function () {
    const length = Number(passwordLength.value);

    if (!Number.isInteger(length) || length < 16 || length > 64) {
        alert("Password length must be between 16 and 64.");
        return;
    }

    let password = "";

    for (let i = 0; i < length; i++) {
        const index = secureRandomIndex(characters.length);
        password += characters[index];
    }

    generatedPassword.value = password;
    copyButton.textContent = "Copy Password";
});


// 4. Copy Password
copyButton.addEventListener("click", async function () {

    if (generatedPassword.value === "") {
        alert("Generate a password first.");
        return;
    }

    try {
        await navigator.clipboard.writeText(generatedPassword.value);

        copyButton.textContent = "Copied!";

        setTimeout(function () {
            copyButton.textContent = "Copy Password";
        }, 2000);

    } catch (error) {
        alert("Unable to copy. Please copy the password manually.");
    }
});



// 5. Interactive Knowledge Quiz
const questions = [
    {
        question: "What is the best password habit?",

        answers: [
            "Reuse the same password",
            "Use long, random, unique passwords",
            "Use your birthday"
        ],

        correct: 1,

        explanation:
            "Use long, random, and unique passwords."
    },

    {
        question:
            "According to current NIST standards, what is the minimum password length required for password-only authentication?",

        answers: [
            "8 characters",
            "12 characters",
            "15 characters",
            "16 characters"
        ],

        correct: 2,

        explanation:
            "NIST requires at least 15 characters for password-only authentication."
    },

    {
        question:
            "Does NIST require uppercase letters, numbers, and special characters in every password?",

        answers: [
            "Yes, all character types are mandatory",
            "No, specific character types are not mandatory",
            "Only special characters are mandatory"
        ],

        correct: 1,

        explanation:
            "NIST prohibits mandatory character composition rules."
    }
];


// Quiz Elements
const quizQuestion = document.getElementById("quizQuestion");
const quizOptions = document.getElementById("quizOptions");
const quizFeedback = document.getElementById("quizFeedback");

const quizProgressText = document.getElementById("quizProgressText");
const quizScore = document.getElementById("quizScore");
const quizSegments = document.querySelectorAll(".quiz-segment");

const quizContent = document.getElementById("quizContent");
const quizResults = document.getElementById("quizResults");

const finalScore = document.getElementById("finalScore");
const finalPercentage = document.getElementById("finalPercentage");
const finalMessage = document.getElementById("finalMessage");

const restartQuiz = document.getElementById("restartQuiz");



// Quiz Navigation Elements
const previousQuestion =
    document.getElementById("previousQuestion");

const nextQuestion =
    document.getElementById("nextQuestion");


// Quiz Variables
let currentQuestion = 0;
let score = 0;
let advanceTimer = null;

let questionStates = questions.map(function () {
    return {
        solved: false,
        wrongAnswers: []
    };
});


// Display Current Question
function displayQuestion() {

    clearTimeout(advanceTimer);

    const question = questions[currentQuestion];
    const state = questionStates[currentQuestion];

    quizQuestion.textContent = question.question;
    quizFeedback.textContent = "";
    quizOptions.innerHTML = "";

    quizProgressText.textContent =
        "Question " + (currentQuestion + 1) +
        " of " + questions.length;

    quizScore.textContent =
        "Score: " + score + "/" + questions.length;

    question.answers.forEach(function (answer, index) {

        const button = document.createElement("button");

        button.type = "button";
        button.className =
            "btn btn-outline-primary quiz-answer";

        button.textContent = answer;

        // Restore previously incorrect answers
        if (state.wrongAnswers.includes(index)) {

            button.classList.add("incorrect-answer");
            button.disabled = true;

        }

        // Restore previously completed questions
        if (state.solved) {

            button.disabled = true;

            if (index === question.correct) {
                button.classList.add("correct-answer");
            }

        }

        button.addEventListener("click", function () {
            checkAnswer(index);
        });

        quizOptions.appendChild(button);

    });

    // Restore feedback when revisiting a question
    if (state.solved) {

        quizFeedback.textContent =
            "Correct! " + question.explanation;

        quizFeedback.style.color = "#22c55e";

    }
    else if (state.wrongAnswers.length > 0) {

        quizFeedback.textContent =
            "Incorrect. Try again!";

        quizFeedback.style.color = "#ef4444";

    }

    updateQuizProgress();
    updateNavigation();

}


// Check Selected Answer
function checkAnswer(index) {

    const question = questions[currentQuestion];
    const state = questionStates[currentQuestion];

    if (state.solved || state.wrongAnswers.includes(index)) {
        return;
    }

    if (index === question.correct) {

        state.solved = true;

        // Award points only for first-attempt answers
        if (state.wrongAnswers.length === 0) {
            score++;
        }

        displayQuestion();

        // Automatically advance after 1.5 seconds
        if (currentQuestion < questions.length - 1) {

            advanceTimer = setTimeout(function () {

                currentQuestion++;
                displayQuestion();
                quizQuestion.focus();

            }, 1500);

        }
        else if (questionStates.every(state => state.solved)) {

            advanceTimer = setTimeout(function () {
                showResults();
            }, 1500);

        }
        else {

            quizFeedback.textContent +=
                " Review unfinished questions or finish the quiz.";

        }

    }
    else {

        state.wrongAnswers.push(index);

        displayQuestion();

    }

}


// Update Progress Bars
function updateQuizProgress() {

    quizSegments.forEach(function (segment, index) {

        segment.classList.remove("active", "completed");

        if (questionStates[index].solved) {
            segment.classList.add("completed");
        }

        if (index === currentQuestion && !quizContent.hidden) {
            segment.classList.add("active");
        }

    });

}


// Update Navigation Buttons
function updateNavigation() {

    previousQuestion.disabled = currentQuestion === 0;

    if (currentQuestion === questions.length - 1) {

        nextQuestion.textContent = "Finish Quiz";

    }
    else if (questionStates[currentQuestion].solved) {

        nextQuestion.textContent = "Next →";

    }
    else {

        nextQuestion.textContent = "Skip / Next →";

    }

}


// Previous Question
previousQuestion.addEventListener("click", function () {

    clearTimeout(advanceTimer);

    if (currentQuestion > 0) {

        currentQuestion--;
        displayQuestion();
        quizQuestion.focus();

    }

});


// Next or Skip Question
nextQuestion.addEventListener("click", function () {

    clearTimeout(advanceTimer);

    if (currentQuestion < questions.length - 1) {

        currentQuestion++;
        displayQuestion();
        quizQuestion.focus();

    }
    else {

        showResults();

    }

});


// Display Final Results
function showResults() {

    clearTimeout(advanceTimer);

    quizContent.hidden = true;
    quizResults.hidden = false;

    quizProgressText.textContent = "Quiz Completed";

    updateQuizProgress();

    const percentage =
        Math.round((score / questions.length) * 100);

    const unfinished = questionStates.filter(function (state) {
        return !state.solved;
    }).length;

    finalScore.textContent =
        score + "/" + questions.length;

    finalPercentage.textContent =
        "Final Score: " + percentage + "%";

    if (score === questions.length) {

        finalMessage.textContent =
            "Excellent! You understand modern password security.";

    }
    else {

        finalMessage.textContent =
            "Review the tutorial and try again to improve your score.";

    }

    if (unfinished > 0) {

        finalMessage.textContent +=
            " Unfinished questions: " + unfinished + ".";

    }

    restartQuiz.focus();

}


// Restart Quiz
restartQuiz.addEventListener("click", function () {

    clearTimeout(advanceTimer);

    currentQuestion = 0;
    score = 0;

    questionStates = questions.map(function () {
        return {
            solved: false,
            wrongAnswers: []
        };
    });

    quizContent.hidden = false;
    quizResults.hidden = true;

    displayQuestion();
    quizQuestion.focus();

});


// Start Quiz
displayQuestion();


// Register PassGuard Service Worker
if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => {
        navigator.serviceWorker
            .register("./sw.js")
            .then(() => {
                console.log("PassGuard service worker registered.");
            })
            .catch(error => {
                console.error(
                    "Service worker registration failed:",
                    error
                );
            });
    });
}