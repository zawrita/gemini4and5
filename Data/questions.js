
/* =====================================
   GK ACADEMY - CHAPTER DATABASE
===================================== */

// Automatically create 40 chapters
window.GK_CHAPTERS = Array.from(
    { length: 40 },
    (_, index) => ({
        id: index + 1,
        title: `Chapter ${index + 1}`
    })
);

// Initialize question bank
window.QUESTION_BANK = {};

for (let chapter = 1; chapter <= 40; chapter++) {
    window.QUESTION_BANK[chapter] = [];
}

console.log("GK Academy: 40 chapters initialized.");
