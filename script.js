const gradeSets = {
  ابتدائية: ["الأول", "الثاني", "الثالث", "الرابع", "الخامس", "السادس"],
  متوسطة: ["الأول", "الثاني", "الثالث"],
  إعدادية: ["الرابع", "الخامس", "السادس"]
};

const subjects = [
  { title: "الرياضيات", category: "رياضيات", color: "blue", icon: "∑" },
  { title: "اللغة العربية", category: "لغة وأدب", color: "red", icon: "أ" },
  { title: "اللغة الإنجليزية", category: "لغات", color: "purple", icon: "Aa" },
  { title: "العلوم", category: "علوم", color: "green", icon: "⚗" },
  { title: "الاجتماعيات", category: "إنسانية", color: "gold", icon: "◎" },
  { title: "الفيزياء", category: "علوم", color: "blue", icon: "⚡" }
];

const stageSelect = document.querySelector("#stageSelect");
const gradeSelect = document.querySelector("#gradeSelect");
const branchField = document.querySelector("#branchField");
const branchSelect = document.querySelector("#branchSelect");
const searchInput = document.querySelector("#searchInput");
const bookShelf = document.querySelector("#bookShelf");
const emptyState = document.querySelector("#emptyState");
const resultCount = document.querySelector("#resultCount");
const shelfTitle = document.querySelector("#shelfTitle");
const subjectDialog = document.querySelector("#subjectDialog");
const dialogTitle = document.querySelector("#dialogTitle");
const dialogCategory = document.querySelector("#dialogCategory");
const tabContent = document.querySelector("#tabContent");

let activeSubject = null;
let activeTab = "ملخصات";

function gradeLabel() {
  if (stageSelect.value === "إعدادية") {
    return `الصف ${gradeSelect.value} الإعدادي - الفرع ${branchSelect.value}`;
  }
  return `الصف ${gradeSelect.value} ${stageSelect.value === "ابتدائية" ? "الابتدائي" : "المتوسط"}`;
}

function updateGrades() {
  const grades = gradeSets[stageSelect.value];
  gradeSelect.innerHTML = grades.map((grade) => `<option value="${grade}">${grade}</option>`).join("");
  branchField.hidden = stageSelect.value !== "إعدادية";
  renderShelf();
}

function subjectMatches(subject) {
  const query = searchInput.value.trim().toLowerCase();
  if (!query) return true;
  return `${subject.title} ${subject.category}`.toLowerCase().includes(query);
}

function renderShelf() {
  let visible = subjects;
  if (stageSelect.value === "ابتدائية") visible = subjects.filter((item) => item.title !== "الفيزياء");
  if (stageSelect.value === "متوسطة") visible = subjects.filter((item) => item.title !== "الفيزياء" || gradeSelect.value !== "الأول");
  if (stageSelect.value === "إعدادية" && branchSelect.value === "أدبي") {
    visible = subjects.filter((item) => !["الفيزياء", "اللغة الإنجليزية"].includes(item.title));
  }
  visible = visible.filter(subjectMatches);

  shelfTitle.textContent = `مكتبة ${gradeLabel()}`;
  resultCount.textContent = `${visible.length} ${visible.length === 1 ? "مادة" : "مواد"}`;
  emptyState.hidden = visible.length !== 0;

  bookShelf.innerHTML = `<div class="shelf-row">${visible.map((subject, index) => `
    <button type="button" class="shelf-book ${subject.color}" data-index="${subjects.indexOf(subject)}" style="--i:${index}" aria-label="فتح مادة ${subject.title}">
      <span class="book-icon">${subject.icon}</span>
      <strong>${subject.title}</strong>
      <small>${subject.category}</small>
    </button>
  `).join("")}</div><div class="shelf-board"></div>`;
}

const tabLabels = {
  ملخصات: "ملخصات المادة",
  monthly: "الأسئلة الشهرية",
  midyear: "أسئلة نصف السنة",
  ministerial: "الأسئلة الوزارية",
  quiz: "اختبر نفسك"
};

const quizSets = {
  "الرياضيات": [
    ["ما ناتج 7 × 8؟", ["54", "56", "64", "48"], 1],
    ["ما مجموع زوايا المثلث؟", ["180 درجة", "90 درجة", "360 درجة", "270 درجة"], 0],
    ["ما ناتج 144 ÷ 12؟", ["10", "11", "12", "14"], 2],
    ["العدد الأول هو:", ["1", "4", "9", "11"], 3],
    ["نصف العدد 80 يساوي:", ["20", "30", "40", "50"], 2],
    ["ما مساحة المستطيل الذي عرضه 5 وطوله 8؟", ["26", "40", "13", "80"], 1],
    ["كم سنتيمترًا في المتر؟", ["10", "100", "1000", "60"], 1],
    ["ما ناتج 9²؟", ["18", "81", "27", "72"], 1],
    ["المكعب عدد أضلاعه:", ["4", "6", "8", "12"], 2],
    ["ما ناتج 25 + 35؟", ["50", "55", "60", "65"], 2]
  ],
  "اللغة العربية": [
    ["معنى كلمة «شجاع»؟", ["جبان", "بطل", "كسول", "حزين"], 1],
    ["مضاد كلمة «قريب»؟", ["بعيد", "طويل", "سريع", "قليل"], 0],
    ["جمع كلمة «كتاب»؟", ["كتابات", "كتابي", "كتب", "مكتبة"], 2],
    ["الفعل الذي يدل على الماضي:", ["يكتب", "كتب", "يكتبون", "اكتب"], 1],
    ["علامة رفع المبتدأ والخبر؟", ["الفتحة", "الكسرة", "الضمة", "السكون"], 2],
    ["نوع الجملة «الشمس مشرقة»؟", ["فعليه", "اسمية", "شرطية", "استفهامية"], 1],
    ["همزة القطع تكتب في:", ["أكل", "إنسان", "إيمان", "أمثلة كثيرة"], 0],
    ["«العصفور» اسم:", ["فعل", "حرف", "اسم", "ظرف"], 2],
    ["المصدر يدل على:", ["حدث أو عمل", "شخص فقط", "مكان فقط", "حرف فقط"], 0],
    ["علامة تنوين نصب الفتحة هي:", ["ً", "ٌ", "ٍ", "ـ"], 0]
  ],
  "اللغة الإنجليزية": [
    ["What is the opposite of \"hot\"?", ["cold", "warm", "big", "slow"], 0],
    ["Choose the plural of \"book\".", ["bookes", "books", "bookies", "book"], 1],
    ["What color is the sky?", ["green", "blue", "red", "yellow"], 1],
    ["Which word is a verb?", ["run", "happy", "table", "blue"], 0],
    ["How do you say مرحبًا?", ["Goodbye", "Hello", "Sorry", "Please"], 1],
    ["The sun ___ in the east.", ["rises", "rise", "rising", "rose"], 0],
    ["A baby cat is a:", ["puppy", "calf", "kitten", "cub"], 2],
    ["Which is a number?", ["ten", "tree", "apple", "pen"], 0],
    ["Yesterday means:", ["tomorrow", "today", "the previous day", "later"], 2],
    ["She ___ a student.", ["is", "are", "am", "be"], 0]
  ],
  "العلوم": [
    ["الكوكب الذي نعيش عليه هو:", ["المريخ", "الأرض", "المشتري", "زحل"], 1],
    ["الماء يتجمد عند:", ["100°م", "50°م", "0°م", "20°م"], 2],
    ["جزء النبات الذي يمتص الماء:", ["الساق", "الجذور", "الزهرة", "الثمرة"], 1],
    ["مصدر الضوء الطبيعي:", ["المصباح", "الشمس", "الهاتف", "الشمعة"], 1],
    ["الأرض تدور حول:", ["القمر", "الشمس", "المريخ", "نفسها"], 1],
    ["الغاز الذي نتنفسه:", ["ثاني أكسيد الكربون", "الأكسجين", "النيتروجين", "الهيدروجين"], 1],
    ["حالة الماء عند الغليان:", ["صلبة", "سائلة", "غازية", "عديمة"], 2],
    ["القلب عضو:", ["هضمي", "تنفسي", "دوري", "عصبي"], 2],
    ["النبات يصنع غذاءه بـ:", ["التنفس", "البناء الضوئي", "الهضم", "التبخر"], 1],
    ["المادة الصلبة لها:", ["شكل ثابت", "لا شكل", "تمتد دائمًا", "لا كتلة"], 0]
  ],
  "الاجتماعيات": [
    ["الخريطة توضح:", ["الأماكن", "الأرقام فقط", "الألوان فقط", "الأشخاص"], 0],
    ["أكبر قارة في العالم:", ["أوروبا", "آسيا", "أفريقيا", "أستراليا"], 1],
    ["من مصادر التاريخ:", ["الكتب القديمة", "الغيوم", "الأسفلت", "الرمال فقط"], 0],
    ["المحيط الأكبر:", ["الهادئ", "الأطلسي", "الهندي", "المتجمد"], 0],
    ["المواطنة تعني:", ["الانتماء للوطن", "السفر دائمًا", "ترك الحقوق", "رفض القوانين"], 0],
    ["تقاس المسافة بين المدن بـ:", ["السنتمتر", "الكيلو متر", "الغرام", "الليتر"], 1],
    ["من الموارد الطبيعية:", ["الماء", "الملصق", "الراديو", "الزجاج"], 0],
    ["العاصمة هي:", ["أكبر قرية", "مقر الحكم", "سوق", "شاطئ"], 1],
    ["الاتجاهات الأصلية:", ["شمال وشرق وجنوب وغرب", "فوق وتحت", "يمين ويسار فقط", "قريب وبعيد"], 0],
    ["يستخدم البوصلة لتحديد:", ["الوقت", "الاتجاهات", "الحرارة", "الكتلة"], 1]
  ],
  "الفيزياء": [
    ["وحدة قياس القوة:", ["نيوتن", "متر", "لتر", "كغ"], 0],
    ["سرعة الضوء في الفراغ:", ["ثابتة", "صفر", "متغيرة بلا حدود", "بطيئة"], 0],
    ["الطاقة لا تفنى ولا:", ["تتغير", "تستحدث", "تتحول", "توجد"], 1],
    ["الشغل حاصل ضرب:", ["القوة والمسافة", "الكتلة والحجم", "الزمن والسرعة", "الكثافة واللون"], 0],
    ["الرقاص البسيط يستخدم لقياس:", ["الكتلة", "الزمن", "الحجم", "الطول"], 1],
    ["المرآة المستوية تعطي صورة:", ["مقلوبة دائمًا", "حقيقية ومكبرة", "افتراضية معتدلة", "مضيئة فقط"], 2],
    ["الكثافة تساوي:", ["الكتلة ÷ الحجم", "الحجم ÷ الكتلة", "الكتلة × الحجم", "الزمن ÷ الكتلة"], 0],
    ["وحدة قياس الجهد:", ["أمبير", "فولت", "واط", "أوم"], 1],
    ["الموجة الصوتية نوع:", ["ضوئية", "ميكانيكية", "كهرومغناطيسية", "نوية"], 1],
    ["درجة الغليان للماء عند الضغط الجوي:", ["0°م", "50°م", "100°م", "200°م"], 2]
  ]
};

let quizIndex = 0;
let quizAnswers = [];

function renderTab() {
  if (!activeSubject) return;
  if (activeTab === "quiz") {
    startQuiz();
    return;
  }
  const label = tabLabels[activeTab];
  const sampleCount = activeTab === "ملخصات" ? 3 : activeTab === "ministerial" ? 5 : 4;
  tabContent.innerHTML = `
    <div class="resource-list">
      ${Array.from({ length: sampleCount }, (_, index) => `
        <button type="button" class="resource-item">
          <span class="resource-number">${index + 1}</span>
          <span>
            <strong>${label} ${index + 1}</strong>
            <small>${gradeLabel()} • ${activeSubject.title}</small>
          </span>
          <span class="resource-arrow">←</span>
        </button>
      `).join("")}
    </div>
  `;
}

function getQuizQuestions() {
  return quizSets[activeSubject.title] || quizSets["العلوم"];
}

function startQuiz() {
  quizIndex = 0;
  quizAnswers = [];
  renderQuizQuestion();
}

function renderQuizQuestion() {
  const questions = getQuizQuestions();
  const question = questions[quizIndex];
  const progress = ((quizIndex + 1) / questions.length) * 100;
  tabContent.innerHTML = `
    <div class="quiz">
      <div class="quiz-progress-head">
        <span>السؤال ${quizIndex + 1} من ${questions.length}</span>
        <strong>${Math.round(progress)}%</strong>
      </div>
      <div class="quiz-progress"><span style="width:${progress}%"></span></div>
      <h3 class="quiz-question">${question[0]}</h3>
      <div class="quiz-options">
        ${question[1].map((option, index) => `
          <label class="quiz-option">
            <input type="radio" name="quiz-answer" value="${index}" />
            <span class="option-letter">${["أ", "ب", "ج", "د"][index]}</span>
            <span>${option}</span>
          </label>
        `).join("")}
      </div>
      <button type="button" class="quiz-next" id="quizNext" disabled>${quizIndex === questions.length - 1 ? "عرض النتيجة" : "التالي"}</button>
    </div>
  `;

  tabContent.querySelectorAll('input[name="quiz-answer"]').forEach((input) => {
    input.addEventListener("change", () => {
      tabContent.querySelector("#quizNext").disabled = false;
    });
  });
  tabContent.querySelector("#quizNext").addEventListener("click", submitQuizAnswer);
}

function submitQuizAnswer() {
  const selected = tabContent.querySelector('input[name="quiz-answer"]:checked');
  if (!selected) return;
  const questions = getQuizQuestions();
  quizAnswers.push(Number(selected.value));
  quizIndex += 1;
  if (quizIndex < questions.length) {
    renderQuizQuestion();
  } else {
    renderQuizResult();
  }
}

function getQuizRating(score) {
  if (score >= 90) return "ممتاز";
  if (score >= 80) return "جيد جداً";
  if (score >= 65) return "جيد";
  return "تحتاج مراجعة";
}

function renderQuizResult() {
  const questions = getQuizQuestions();
  const pointsPerQuestion = 100 / questions.length;
  const correctCount = questions.reduce((count, question, index) =>
    count + (quizAnswers[index] === question[2] ? 1 : 0), 0);
  const score = Math.round(correctCount * pointsPerQuestion);
  const rating = getQuizRating(score);

  tabContent.innerHTML = `
    <div class="quiz-result">
      <div class="score-ring" style="--score:${score}">
        <div><strong>${score}</strong><span>من 100</span></div>
      </div>
      <p class="rating">${rating}</p>
      <p class="score-summary">أجبت بشكل صحيح على ${correctCount} من ${questions.length} أسئلة</p>
      <div class="answer-review">
        ${questions.map((question, index) => {
          const correct = quizAnswers[index] === question[2];
          return `
            <div class="review-item ${correct ? "correct" : "wrong"}">
              <div class="review-status">${correct ? "✓" : "×"}</div>
              <div>
                <strong>${index + 1}. ${question[0]}</strong>
                <small>إجابتك: ${question[1][quizAnswers[index]]}</small>
                ${correct ? "" : `<small class="correct-answer">الإجابة الصحيحة: ${question[1][question[2]]}</small>`}
              </div>
            </div>
          `;
        }).join("")}
      </div>
      <button type="button" class="quiz-restart" id="quizRestart">إعادة الاختبار</button>
    </div>
  `;
  tabContent.querySelector("#quizRestart").addEventListener("click", startQuiz);
}

function openSubject(index) {
  activeSubject = subjects[index];
  dialogTitle.textContent = activeSubject.title;
  dialogCategory.textContent = `${gradeLabel()} • ${activeSubject.category}`;
  activeTab = "ملخصات";
  document.querySelectorAll(".subject-tab").forEach((tab, tabIndex) => {
    tab.classList.toggle("active", tabIndex === 0);
  });
  renderTab();
  subjectDialog.showModal();
}

stageSelect.addEventListener("change", updateGrades);
gradeSelect.addEventListener("change", renderShelf);
branchSelect.addEventListener("change", renderShelf);
searchInput.addEventListener("input", renderShelf);

bookShelf.addEventListener("click", (event) => {
  const book = event.target.closest("[data-index]");
  if (book) openSubject(Number(book.dataset.index));
});

document.querySelector("#subjectTabs").addEventListener("click", (event) => {
  const tab = event.target.closest("[data-tab]");
  if (!tab) return;
  activeTab = tab.dataset.tab;
  document.querySelectorAll(".subject-tab").forEach((item) => item.classList.toggle("active", item === tab));
  renderTab();
});

document.querySelector("#dialogClose").addEventListener("click", () => subjectDialog.close());
subjectDialog.addEventListener("click", (event) => {
  if (event.target === subjectDialog) subjectDialog.close();
});

const readingModes = {
  normal: { bg: "#f6f7fb", surface: "#ffffff", text: "#202737", muted: "#7a8190", line: "#e7e9ef", hero: "#edf3ff" },
  sepia: { bg: "#f3eddf", surface: "#fbf7ea", text: "#4a4034", muted: "#776d5c", line: "#ddd2ba", hero: "#ede2c9" },
  dark: { bg: "#111827", surface: "#1b2433", text: "#edf2f8", muted: "#abb4c3", line: "#303949", hero: "#18263d" }
};

function setReadingMode(mode) {
  const palette = readingModes[mode];
  const root = document.documentElement;
  Object.entries(palette).forEach(([key, value]) => root.style.setProperty(`--${key}`, value));
  document.querySelectorAll(".mode-button").forEach((button) => button.classList.toggle("active", button.dataset.mode === mode));
  localStorage.setItem("library-reading-mode", mode);
}

document.querySelector(".reading-modes").addEventListener("click", (event) => {
  const button = event.target.closest("[data-mode]");
  if (button) setReadingMode(button.dataset.mode);
});

setReadingMode(localStorage.getItem("library-reading-mode") || "normal");
updateGrades();