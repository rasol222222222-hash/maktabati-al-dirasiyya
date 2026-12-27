const gradeSets = {
  ابتدائية: ["الأول", "الثاني", "الثالث", "الرابع", "الخامس", "السادس"],
  متوسطة: ["الأول", "الثاني", "الثالث"],
  "إعدادية علمي": ["الرابع", "الخامس", "السادس"],
  "إعدادية أدبي": ["الرابع", "الخامس", "السادس"]
};

const curriculum = {
  ابتدائية: ["القراءة", "قواعد اللغة العربية", "الرياضيات", "العلوم", "التربية الإسلامية", "الاجتماعيات", "اللغة الإنكليزية"],
  متوسطة: ["التربية الإسلامية", "اللغة العربية", "اللغة الإنكليزية", "الرياضيات", "الاجتماعيات", "الأحياء", "الكيمياء", "الفيزياء", "الحاسوب"],
  "إعدادية علمي": ["التربية الإسلامية", "اللغة العربية", "اللغة الإنكليزية", "الرياضيات", "الفيزياء", "الكيمياء", "الأحياء", "الحاسوب"],
  "إعدادية أدبي": ["التربية الإسلامية", "اللغة العربية", "اللغة الإنكليزية", "الرياضيات", "التاريخ", "الجغرافية", "الاقتصاد", "علم الاجتماع", "الحاسوب"]
};

const subjects = [
  { title: "القراءة", category: "لغة وأدب", color: "red", icon: "قرأ" },
  { title: "قواعد اللغة العربية", category: "لغة وأدب", color: "red", icon: "نحو" },
  { title: "الرياضيات", category: "رياضيات", color: "blue", icon: "∑" },
  { title: "العلوم", category: "علوم", color: "green", icon: "⚗" },
  { title: "التربية الإسلامية", category: "ديني", color: "gold", icon: "قرآن" },
  { title: "الاجتماعيات", category: "إنسانية", color: "gold", icon: "◎" },
  { title: "اللغة الإنكليزية", category: "لغات", color: "purple", icon: "Aa" },
  { title: "اللغة العربية", category: "لغة وأدب", color: "red", icon: "أ" },
  { title: "الأحياء", category: "علوم", color: "green", icon: "خلية" },
  { title: "الكيمياء", category: "علوم", color: "green", icon: "H₂" },
  { title: "الفيزياء", category: "علوم", color: "blue", icon: "⚡" },
  { title: "الحاسوب", category: "تقنية", color: "purple", icon: "PC" },
  { title: "التاريخ", category: "إنسانية", color: "gold", icon: "تاريخ" },
  { title: "الجغرافية", category: "إنسانية", color: "gold", icon: "خريطة" },
  { title: "الاقتصاد", category: "اجتماعية", color: "gold", icon: "IQD" },
  { title: "علم الاجتماع", category: "اجتماعية", color: "gold", icon: "مجتمع" }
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
const progressStorageKey = "study-progress-v1";

let activeSubject = null;
let activeTab = "ملخصات";
let libraryCatalog = null;
let quizInProgress = false;
let selectedQuizChapters = ["all"];

async function loadLibraryCatalog() {
  if (libraryCatalog) return libraryCatalog;
  try {
    const response = await fetch("./library-content/catalog.json");
    if (!response.ok) throw new Error("تعذر تحميل فهرس المكتبة.");
    const data = await response.json();
    libraryCatalog = data && Array.isArray(data.items) ? data : { items: [] };
  } catch {
    libraryCatalog = { items: [] };
  }
  return libraryCatalog;
}

function getLocalDateKey(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function readProgressData() {
  const saved = localStorage.getItem(progressStorageKey);
  if (!saved) return { tests: [], reviews: {} };

  const data = JSON.parse(saved);
  const validData = data && typeof data === "object" && !Array.isArray(data);
  const validTests = validData && Array.isArray(data.tests) && data.tests.every((test) =>
    test && typeof test.date === "string" && typeof test.subject === "string" &&
    Number.isFinite(test.score) && test.score >= 0 && test.score <= 100);
  const validReviews = validData && data.reviews && typeof data.reviews === "object" &&
    !Array.isArray(data.reviews) &&
    Object.values(data.reviews).every((subjectsForDay) =>
      Array.isArray(subjectsForDay) && subjectsForDay.every((subject) => typeof subject === "string"));

  if (!validTests || !validReviews) {
    throw new Error("تعذر قراءة سجل التقدم المحفوظ: تنسيق البيانات غير صالح.");
  }
  return data;
}

function saveProgressData(data) {
  localStorage.setItem(progressStorageKey, JSON.stringify(data));
}

function getRating(score) {
  if (score >= 90) return "ممتاز";
  if (score >= 80) return "جيد جداً";
  if (score >= 65) return "جيد";
  if (score >= 50) return "متوسط";
  return "تحتاج مراجعة";
}

function getDailyAverage(tests) {
  if (tests.length === 0) return null;
  return tests.reduce((total, test) => total + test.score, 0) / tests.length;
}

function getStudyStreak(data, today) {
  const activeDays = new Set([
    ...data.tests.map((test) => test.date),
    ...Object.entries(data.reviews)
      .filter(([, reviewedSubjects]) => reviewedSubjects.length > 0)
      .map(([date]) => date)
  ]);
  if (!activeDays.has(today)) return 0;

  let streak = 0;
  const date = new Date(`${today}T12:00:00`);
  while (activeDays.has(getLocalDateKey(date))) {
    streak += 1;
    date.setDate(date.getDate() - 1);
  }
  return streak;
}

function renderProgress() {
  const data = readProgressData();
  const today = getLocalDateKey();
  const todaysTests = data.tests.filter((test) => test.date === today);
  const todaysReviews = data.reviews[today] || [];
  const average = getDailyAverage(todaysTests);
  const averageLabel = average === null
    ? "—"
    : new Intl.NumberFormat("ar-IQ", { maximumFractionDigits: 1 }).format(Math.round(average * 10) / 10);
  const rating = average === null ? "لا توجد نتائج بعد" : getRating(average);

  document.querySelector("#dailyStats").innerHTML = `
    <div class="daily-stat"><span>معدل درجات اليوم</span><strong>${averageLabel}</strong><small>${rating}</small></div>
    <div class="daily-stat"><span>الاختبارات المنجزة</span><strong>${todaysTests.length}</strong><small>اليوم</small></div>
    <div class="daily-stat"><span>المواد المراجعة</span><strong>${todaysReviews.length}</strong><small>اليوم</small></div>
    <div class="daily-stat"><span>الأيام المتتالية</span><strong>${getStudyStreak(data, today)}</strong><small>يوم نشاط متواصل</small></div>
  `;

  const days = Array.from({ length: 7 }, (_, index) => {
    const date = new Date();
    date.setDate(date.getDate() - (6 - index));
    const key = getLocalDateKey(date);
    const tests = data.tests.filter((test) => test.date === key);
    return {
      date,
      average: getDailyAverage(tests)
    };
  });
  const chartDescription = days.map(({ date, average: dayAverage }) =>
    `${new Intl.DateTimeFormat("ar-IQ", { weekday: "long" }).format(date)}: ${dayAverage === null ? "لا توجد اختبارات" : `${Math.round(dayAverage)} من 100`}`
  ).join("، ");
  const weeklyChart = document.querySelector("#weeklyChart");
  weeklyChart.setAttribute("aria-label", `معدل الدرجات خلال آخر سبعة أيام. ${chartDescription}`);
  weeklyChart.innerHTML = days.map(({ date, average: dayAverage }) => {
    const score = dayAverage === null ? 0 : Math.round(dayAverage);
    const dayLabel = new Intl.DateTimeFormat("ar-IQ", { weekday: "short" }).format(date);
    const fullDate = new Intl.DateTimeFormat("ar-IQ", { day: "numeric", month: "short" }).format(date);
    return `
      <div class="chart-day" aria-hidden="true" title="${fullDate}: ${dayAverage === null ? "لا توجد اختبارات" : `${score} من 100`}">
        <strong>${dayAverage === null ? "—" : score}</strong>
        <div class="chart-bar-track"><span class="chart-bar" style="height:${score}%"></span></div>
        <small>${dayLabel}</small>
      </div>
    `;
  }).join("");
  document.querySelector("#chartCaption").textContent = days.some((day) => day.average !== null)
    ? "المعدل اليومي من 100؛ الأيام التي لم تُجرَ فيها اختبارات تظهر دون درجة."
    : "لا توجد اختبارات مسجلة خلال الأيام السبعة الماضية.";
}

function recordSubjectReview(subject) {
  const data = readProgressData();
  const today = getLocalDateKey();
  const todaysReviews = data.reviews[today] || [];
  if (todaysReviews.includes(subject)) return;
  data.reviews[today] = [...todaysReviews, subject];
  saveProgressData(data);
  renderProgress();
}

function recordCompletedTest(subject, score) {
  const data = readProgressData();
  data.tests.push({ date: getLocalDateKey(), subject, score });
  saveProgressData(data);
  renderProgress();
}

function gradeLabel() {
  if (stageSelect.value.startsWith("إعدادية")) {
    return `الصف ${gradeSelect.value} الإعدادي - الفرع ${stageSelect.value.replace("إعدادية ", "")}`;
  }
  return `الصف ${gradeSelect.value} ${stageSelect.value === "ابتدائية" ? "الابتدائي" : "المتوسط"}`;
}

function updateGrades() {
  const grades = gradeSets[stageSelect.value];
  gradeSelect.innerHTML = grades.map((grade) => `<option value="${grade}">${grade}</option>`).join("");
  branchField.hidden = !stageSelect.value.startsWith("إعدادية");
  renderShelf();
}

function subjectMatches(subject) {
  const query = searchInput.value.trim().toLowerCase();
  if (!query) return true;
  return `${subject.title} ${subject.category}`.toLowerCase().includes(query);
}

function renderShelf() {
  let catalog = curriculum[stageSelect.value];
  const visible = catalog.map((title) => subjects.find((subject) => subject.title === title)).filter(Boolean)
    .filter(subjectMatches);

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
  الكتب: "بطاقات الكتب والفهرس",
  ملخصات: "ملخصات المادة",
  monthly: "الأسئلة الشهرية",
  midyear: "أسئلة نصف السنة",
  ministerial: "الأسئلة الوزارية",
  "teacher-notes": "ملازم المدرسين",
  quiz: "اختبر نفسك",
  "ai-assistant": "المساعد الذكي"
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
  ],
  "القراءة": [
    ["ما الغرض الأساسي من القراءة؟", ["فهم المعنى", "إضاعة الوقت", "الكتابة فقط", "الحفظ بدون فهم"], 0],
    ["عنوان النص يعطينا فكرة عن:", ["موضوعه", "الطباعة", "المؤلف فقط", "عدد الصفحات"], 0],
    ["الكلمة ذات المعنى الأقرب لـ «سعيد»:", ["حزين", "فرح", "غاضب", "خائف"], 1],
    ["الفكرة الرئيسة هي:", ["الفكرة الأساسية للنص", "آخر كلمة", "عنوان الفصل", "الاسم"], 0],
    ["علامة الاستفهام تستخدم للسؤال:", ["صح", "خطأ", "لا علاقة", "أحيانًا فقط"], 0],
    ["من وسائل الفهم:", ["تحديد الكلمات المفتاحية", "تجاهل العنوان", "عدم القراءة", "القفز عشوائيًا"], 0],
    ["جمع كلمة «قصة»:", ["قصص", "قصتي", "قصاصة", "قصويات"], 0],
    ["المعنى المقابل لـ «كبير»:", ["صغير", "طويل", "واسع", "عالي"], 0],
    ["العبارة «نهجًا واضحًا» تعني:", ["طريقة واضحة", "طريقًا مظلمًا", "حكمة قديمة", "قصة خيالية"], 0],
    ["بعد القراءة ننصح بتلخيص:", ["الأفكار الرئيسية", "كل حرف", "الفراغات", "الاسم فقط"], 0]
  ],
  "قواعد اللغة العربية": [
    ["علامة رفع المبتدأ والخبر:", ["الضمة", "الفتحة", "الكسرة", "السكون"], 0],
    ["الفعل الماضي يدل على:", ["حدث انتهى", "حدث سيحدث", "حدث الآن", "اسم"], 0],
    ["نوع «المدرسة»:", ["فعل", "حرف", "اسم", "ظرف"], 2],
    ["جمع مذكر سالم يكون بزيادة:", ["ون أو ين", "ات", "ة", "ان فقط"], 0],
    ["اسم الإشارة للقريب:", ["ذلك", "تلك", "هذا", "أولئك"], 2],
    ["المعرب هو:", ["يتغير آخره", "لا يتغير", "حرف", "جملة"], 0],
    ["نائب الفاعل مرفوع دائمًا:", ["صح", "خطأ", "حسب الاسم", "بعد الجار"], 0],
    ["حرف الجر من:", ["في", "من", "على", "إلى"], 1],
    ["المفعول به منصوب عادةً:", ["صح", "خطأ", "مرفوع", "مجرور"], 0],
    ["الفاعل في «كتب الطالب»:", ["الطالب", "كتب", "ال", "لا يوجد"], 0]
  ],
  "التربية الإسلامية": [
    ["من أركان الإسلام:", ["الصلاة", "النجوم", "السفر", "الشراء"], 0],
    ["القرآن نزل على:", ["النبي محمد ﷺ", "موسى عليه السلام", "عيسى عليه السلام", "إبراهيم عليه السلام"], 0],
    ["الصادق يطلب منه:", ["الصدق", "الكذب", "الغدر", "الغش"], 0],
    ["بر الوالدين من:", ["الواجبات", "المحرمات", "الخيارات السيئة", "الأكاذيب"], 0],
    ["الصيام في شهر:", ["رمضان", "محرم", "رجب", "ذي الحجة"], 0],
    ["اتجاه المسلمين في الصلاة:", ["الكعبة", "الشمال", "الشرق", "الجنوب"], 0],
    ["من الأخلاق الحسنة:", ["الأمانة", "الخيانة", "السب", "الظلم"], 0],
    ["الوضوء يطهّر:", ["الجسد والذمة", "الثياب فقط", "المال", "اللسان فقط"], 0],
    ["أول سورة في القرآن:", ["الفاتحة", "البقرة", "الناس", "الإخلاص"], 0],
    ["الإحسان هو:", ["إتقان الخير", "الأذى", "التكاسل", "الكذب"], 0]
  ],
  "اللغة العربية": [
    ["معنى كلمة «شجاع»؟", ["جبان", "بطل", "كسول", "حزين"], 1],
    ["مضاد كلمة «قريب»؟", ["بعيد", "طويل", "سريع", "قليل"], 0],
    ["جمع كلمة «كتاب»؟", ["كتابات", "كتابي", "كتب", "مكتبة"], 2],
    ["علامة رفع المبتدأ والخبر؟", ["الفتحة", "الكسرة", "الضمة", "السكون"], 2],
    ["نوع الجملة «الشمس مشرقة»؟", ["فعليه", "اسمية", "شرطية", "استفهامية"], 1],
    ["الفعل المضارع يدل غالبًا على:", ["الحاضر أو المستقبل", "الماضي فقط", "مكان", "حرف"], 0],
    ["المضاف إليه مجرور:", ["صح", "خطأ", "مرفوع", "منصوب"], 0],
    ["«العصر» تعبير يدل على:", ["زمن", "مكان", "إنسان", "حيوان"], 0],
    ["أداة الاستفهام:", ["هل", "من", "كيف", "كلها"], 3],
    ["جمع المؤنث السالم ينتهي بـ:", ["ات", "ون", "ين", "ان"], 0]
  ],
  "اللغة الإنكليزية": [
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
  "الأحياء": [
    ["الوحدة الأساسية للكائن الحي:", ["الخلية", "العظام", "الماء", "الأرض"], 0],
    ["عضو التنفس عند الإنسان:", ["الرئتان", "الكبد", "الكلى", "المعدة"], 0],
    ["النبات يحول الطاقة الشمسية بـ:", ["البناء الضوئي", "الهضم", "التنفس", "الإفراز"], 0],
    ["الجهاز الذي يضخ الدم:", ["القلب", "الرئة", "الكبد", "المعدة"], 0],
    ["حيث تحدث عملية التزاوج:", ["جهاز تناسلي", "جهاز هضمي", "جهاز عصبي", "جهاز تنفسي"], 0],
    ["الفيروسات تتكاثر داخل:", ["خلية مضيفة", "الماء فقط", "الهواء فقط", "التراب"], 0],
    ["الجين يحمل:", ["صفات وراثية", "هواء", "كهرباء", "ماء"], 0],
    ["المادة الوراثية:", ["DNA", "ATP فقط", "الملح", "الماء"], 0],
    ["الكائنات المنتجة:", ["النباتات الخضراء", "الحيوانات المفترسة", "الفطريات فقط", "البكتيريا الممرضة"], 0],
    ["تعاقب السلالات يسمى:", ["التطور", "التآكل", "التبخر", "الذوبان"], 0]
  ],
  "الكيمياء": [
    ["رمز الأكسجين:", ["O", "Ox", "H", "C"], 0],
    ["الماء صيغته الكيميائية:", ["H₂O", "CO₂", "NaCl", "O₂"], 0],
    ["الذرة أصغر وحدة:", ["للعنصر", "للماء فقط", "للكتلة فقط", "للضغط"], 0],
    ["الرقم الهيدروجيني يدل على:", ["الحموضة أو القلوية", "الكتلة", "الزمن", "الطول"], 0],
    ["حمض من المعروف:", ["حمض الهيدروكلوريك", "الماء النقي", "الملح", "السكر"], 0],
    ["تفاعل تكوين الملح من:", ["حمض وقاعدة", "ماء وهواء", "حديد ونحاس", "سكر وملح"], 0],
    ["الجدول الدوري يرتب:", ["العناصر", "الكواكب", "الأعداد", "المعادن فقط"], 0],
    ["ملح الطعام صيغته:", ["NaCl", "HCl", "CO₂", "H₂O"], 0],
    ["غاز التنفس:", ["الأكسجين", "ثاني أكسيد الكربون", "الهيليوم", "النيون"], 0],
    ["المادة تتألف من:", ["ذرات", "صخور فقط", "ضوء فقط", "مكان"], 0]
  ],
  "الحاسوب": [
    ["الوحدة الأساسية لمعالجة البيانات:", ["المعالج", "الشاشة", "الطابعة", "المكبر"], 0],
    ["نظام تشغيل شائع:", ["Windows", "Excel فقط", "Word فقط", "Google فقط"], 0],
    ["مفتاح النسخ:", ["Ctrl+C", "Ctrl+P", "Alt+F4", "Ctrl+Z"], 0],
    ["برنامج معالجة نصوص:", ["Word", "Paint", "Calculator", "Explorer"], 0],
    ["شبكة تربط أجهزة العالم:", ["الإنترنت", "المعالج", "الطابعة", "اللوحة"], 0],
    ["عنوان صفحة الويب يبدأ غالبًا بـ:", ["http", "jpg", "pdf", "mp3"], 0],
    ["فيروس الحاسوب برنامج:", ["ضار", "مفيد دائمًا", "نص فقط", "صوت فقط"], 0],
    ["كلمة المرور يجب أن تكون:", ["قوية وسرية", "اسمًا ظاهرًا", "رقمًا واحدًا", "فارغة"], 0],
    ["مفتاح الحفظ:", ["Ctrl+S", "Ctrl+A", "Ctrl+D", "Ctrl+K"], 0],
    ["البرمجية هي:", ["مجموعة تعليمات", "سلك", "صمام", "ورقة فقط"], 0]
  ],
  "التاريخ": [
    ["حضارة بلاد الرافدين قامت في:", ["العراق", "اليابان", "البرازيل", "كندا"], 0],
    ["مؤسس الدولة العباسية:", ["أبو العباس السفاح", "هارون الرشيد", "المعتصم", "المأمون"], 0],
    ["مقصد علم التاريخ:", ["دراسة الماضي", "دراسة النجوم", "دراسة الأرقام", "دراسة الألوان"], 0],
    ["من مصادر التاريخ:", ["المكتشفات الأثرية", "الأمنيات", "الهواء", "الظل"], 0],
    ["الحضارة السومرية عرفت:", ["الكتابة المسمارية", "الطباعة الرقمية", "الراديو", "السيارات"], 0],
    ["القرن الواحد يساوي:", ["100 سنة", "10 سنوات", "1000 سنة", "50 سنة"], 0],
    ["الخريطة القديمة تساعدنا على:", ["معرفة الأماكن الماضية", "تحديد اليوم فقط", "الطقس الحالي", "عدد السكان الآن"], 0],
    ["من دول العالم القديم:", ["مصر الفرعونية", "أستراليا الحديثة", "كندا الحديثة", "البرازيل الحديثة"], 0],
    ["العاصمة العباسية المشهورة:", ["بغداد", "دمشق", "القاهرة", "الأندلس"], 0],
    ["المؤرخ يستخدم:", ["السجلات والآثار", "الخيال فقط", "الحدس فقط", "الصور الرقمية فقط"], 0]
  ],
  "الجغرافية": [
    ["المساحة بين خطوط العرض:", ["العرض الجغرافي", "الارتفاع فقط", "الطول فقط", "الزمن"], 0],
    ["الخريطة مصغرة لـ:", ["السطح الأرضي", "نقطة الشمس", "القمر فقط", "الغلاف فقط"], 0],
    ["دولة العراق في قارة:", ["آسيا", "أفريقيا", "أوروبا", "أمريكا"], 0],
    ["البوصلة تحدد:", ["الاتجاهات", "الكتلة", "الحرارة", "الزمن"], 0],
    ["المحيط الأكبر:", ["الهادئ", "الأطلسي", "الهندي", "المتجمد"], 0],
    ["نهران رئيسيان بالعراق:", ["دجلة والفرات", "النيل والأمازون", "الدانوب والرين", "اليا، وأيس"], 0],
    ["أدنى نسبة ارتفاع تمثل:", ["السهل", "الجبل", "الهضبة", "القمة"], 0],
    ["المناخ هو:", ["حالة الجو طويلة المدى", "حالة لحظية", "زلزال", "موجة"], 0],
    ["المقياس في الخريطة:", ["نسبة التصغير", "درجة الحرارة", "نوع التربة", "اسم الدولة"], 0],
    ["اتجاه الشروق:", ["الشرق", "الغرب", "الشمال", "الجنوب"], 0]
  ],
  "الاقتصاد": [
    ["السلعة هي:", ["شيء للمقايضة أو البيع", "فكرة فقط", "زمن فقط", "هواء فقط"], 0],
    ["الدينار وحدة نقد في:", ["العراق", "اليابان", "فرنسا", "الولايات المتحدة"], 0],
    ["الطلب يعني:", ["الرغبة والقدرة على الشراء", "الإنتاج فقط", "التصدير فقط", "الادخار فقط"], 0],
    ["العرض هو:", ["الكمية المعروضة للبيع", "الكمية المطلوبة دائمًا", "الاحتياج فقط", "الجريمة"], 0],
    ["الميزانية تُظهر:", ["المداخيل والمصروفات", "الطقس", "المسافة", "الألوان"], 0],
    ["الادخار هو:", ["تأجيل جزء من الدخل", "إنفاق كل المال", "الاقتراض دائمًا", "الضرر"], 0],
    ["المصدر الأساسي للدخل للعامل:", ["العمل والأجر", "القرض", "الهدية فقط", "الغابة"], 0],
    ["التجارة هي:", ["بيع وشراء", "زراعة فقط", "طعام فقط", "تعليم فقط"], 0],
    ["المستهلك هو:", ["من يستخدم السلعة", "من يزرع فقط", "من يستورد فقط", "من يصنع فقط"], 0],
    ["السعر هو:", ["قيمة السلعة بالنقد", "اللون", "الوزن فقط", "المكان"], 0]
  ],
  "علم الاجتماع": [
    ["علم الاجتماع يدرس:", ["المجتمع وعلاقاته", "الكواكب فقط", "النبات فقط", "الكيمياء فقط"], 0],
    ["الفرد هو:", ["عضو في المجتمع", "مادة صلبة", "كوكب", "حرف"], 0],
    ["الأسرة وحدة اجتماعية:", ["رئيسية", "صخرية", "كهربائية", "فضائية"], 0],
    ["التعاون يعني:", ["العمل المشترك", "المنافسة السلبية", "العزلة", "التشاجر"], 0],
    ["المؤسسة الاجتماعية:", ["المدرسة", "الصخر", "المطر", "الشمس"], 0],
    ["القانون ينظم:", ["سلوك المجتمع", "لون السماء", "حجم القمر", "عدد النجوم"], 0],
    ["العرف ما اعتاده:", ["المجتمع", "الحاسوب", "الماء", "الزيت"], 0],
    ["العلاقات الاجتماعية تبدأ بالتفاعل:", ["بين الأفراد والجماعات", "بين الصخور فقط", "بالمطر فقط", "بالأرقام فقط"], 0],
    ["الثقافة تشمل:", ["معارف وعادات وقيم", "هيكل عظمى", "كواكب فقط", "ضغط جوي"], 0],
    ["حقوق المواطن المقابل واجبات:", ["واضحة", "غير موجودة", "عارية", "مرفوضة"], 0]
  ]
};

let quizIndex = 0;
let quizAnswers = [];

const teacherNotesStorageKey = "teacher-notes-v1";
const trainingResourcesStorageKey = "training-resources-v1";

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function getTeacherNotesKey(subject) {
  const branch = stageSelect.value.startsWith("إعدادية")
    ? branchSelect.value
    : "";
  return [stageSelect.value, gradeSelect.value, branch, subject.title].filter(Boolean).join("|");
}

function getTeacherNotes() {
  try {
    const saved = JSON.parse(localStorage.getItem(teacherNotesStorageKey) || "{}");
    return saved && typeof saved === "object" && !Array.isArray(saved) ? saved : {};
  } catch {
    return {};
  }
}

function saveTeacherNotes(notes) {
  localStorage.setItem(teacherNotesStorageKey, JSON.stringify(notes));
}

function getTrainingResourceKey(subject, tab) {
  const branch = stageSelect.value.startsWith("إعدادية") ? branchSelect.value : "";
  return [stageSelect.value, gradeSelect.value, branch, subject.title, tab].filter(Boolean).join("|");
}

function getTrainingResources() {
  try {
    const saved = JSON.parse(localStorage.getItem(trainingResourcesStorageKey) || "{}");
    return saved && typeof saved === "object" && !Array.isArray(saved) ? saved : {};
  } catch {
    return {};
  }
}

function getAcademicYear() {
  const now = new Date();
  const startYear = now.getMonth() >= 8 ? now.getFullYear() : now.getFullYear() - 1;
  return `${startYear}-${startYear + 1}`;
}

function renderTeacherNotes() {
  const notes = getTeacherNotes();
  const key = getTeacherNotesKey(activeSubject);
  const entry = notes[key] || {};
  const isAvailable = entry.status === "available" && (entry.url || entry.localFile);
  const fileUrl = entry.localFile || entry.url;

  tabContent.innerHTML = `
    <div class="teacher-notes">
      <div class="teacher-card">
        <div class="teacher-card-head">
          <div>
            <p class="eyebrow">${gradeLabel()}</p>
            <h3>${escapeHtml(activeSubject.title)}</h3>
          </div>
          <span class="availability ${isAvailable ? "available" : "soon"}">${isAvailable ? "متوفر" : "قريباً"}</span>
        </div>
        <div class="teacher-card-details">
          <div>
            <span>المعلّم</span>
            <strong>${escapeHtml(entry.teacher || "مرشح / معتمد لاحقاً")}</strong>
            <small>${entry.teacher ? "مرشح/مقترح" : "بانتظار إسناد ملف PDF"}</small>
          </div>
          <div>
            <span>السنة الدراسية</span>
            <strong>${getAcademicYear()}</strong>
          </div>
        </div>
        ${isAvailable && fileUrl ? `
          <a class="teacher-file-link" href="${escapeHtml(fileUrl)}" ${entry.url ? 'target="_blank" rel="noopener noreferrer"' : 'download'}>فتح ملازم المادة</a>
        ` : ""}
        <details class="teacher-admin">
          <summary>إدارة ملازم هذه المادة</summary>
          <form class="teacher-admin-form" id="teacherNotesForm">
            <label>
              اسم المعلّم
              <input type="text" name="teacher" maxlength="100" value="${escapeHtml(entry.teacher || "")}" placeholder="اسم المدرس المقترح" />
            </label>
            <label>
              رابط PDF الموثوق
              <input type="url" name="url" value="${escapeHtml(entry.url || "")}" placeholder="https://example.com/file.pdf" />
            </label>
            <label>
              ملف PDF محلي
              <input type="file" name="file" accept="application/pdf,.pdf" />
            </label>
            <label class="teacher-status">
              حالة التوفر
              <select name="status">
                <option value="soon" ${entry.status !== "available" ? "selected" : ""}>قريباً</option>
                <option value="available" ${entry.status === "available" ? "selected" : ""}>متوفر</option>
              </select>
            </label>
            <p class="copyright-note">نحترم حقوق النشر: يُضاف المحتوى فقط إذا كان متاحاً للمشاركة أو للمدرس/الجهة المخولة بنشره.</p>
            <div class="teacher-admin-actions">
              <button type="submit" class="teacher-save">حفظ</button>
              ${entry.url || entry.localFile || entry.teacher ? '<button type="button" class="teacher-remove" id="removeTeacherNote">حذف بيانات المادة</button>' : ""}
            </div>
          </form>
        </details>
      </div>
    </div>
  `;

  const form = tabContent.querySelector("#teacherNotesForm");
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const formData = new FormData(form);
    const teacher = String(formData.get("teacher") || "").trim();
    const url = String(formData.get("url") || "").trim();
    const status = String(formData.get("status") || "soon");
    const file = formData.get("file");

    if (url && !/^https?:\/\//i.test(url)) {
      window.alert("أدخل رابطاً يبدأ بـ http:// أو https://.");
      return;
    }

    let localFile = entry.localFile || "";
    if (file && file.size > 0) {
      if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) {
        window.alert("يرجى اختيار ملف PDF فقط.");
        return;
      }
      if (file.size > 2 * 1024 * 1024) {
        window.alert("حجم الملف المحلي أكبر من حد التخزين الآمن 2 ميجابايت.");
        return;
      }
      localFile = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(new Error("تعذر قراءة الملف."));
        reader.readAsDataURL(file);
      }).catch(() => "");
      if (!localFile) {
        window.alert("تعذر حفظ ملف PDF المحلي.");
        return;
      }
    }

    if (status === "available" && !url && !localFile) {
      window.alert("لتحديد حالة «متوفر»، أضف رابط PDF أو ملفاً محلياً.");
      return;
    }

    const next = getTeacherNotes();
    next[key] = { teacher, url, localFile, status };
    try {
      saveTeacherNotes(next);
    } catch {
      window.alert("تعذر حفظ الملف المحلي؛ استخدم رابط PDF أو ملفاً أصغر.");
      return;
    }
    renderTeacherNotes();
  });

  const removeButton = tabContent.querySelector("#removeTeacherNote");
  if (removeButton) {
    removeButton.addEventListener("click", () => {
      if (!window.confirm("هل تريد حذف بيانات وملازم هذه المادة؟")) return;
      const next = getTeacherNotes();
      delete next[key];
      saveTeacherNotes(next);
      renderTeacherNotes();
    });
  }
}

function getTrainingOverview(subject) {
  return [
    `الهدف العام: تعرّف المفاهيم الأساسية في مادة ${subject.title} وربطها بأمثلة من الكتاب المقرر.`,
    `المراجعة الذهنية: راجع المصطلحات والقواعد والقوانين، ثم دوّن تعريفًا مختصرًا لكل عنصر من دون نسخ النص حرفيًا.`,
    `التطبيق: حل مثال واحد أو سؤالًا واحدًا بعد كل محور، وتحقق من الخطوات والإجابة بمصادر الكتاب المعتمد.`,
    `الخلاصة: أعد صياغة الدرس في 3 نقاط، وحدد سؤالًا لم يوضح لك واستفسر عنه قبل الاختبار.`,
  ];
}

function getTrainingQuestions(subject, tab) {
  const prefixes = {
    monthly: ["سؤال شهري 1", "سؤال شهري 2", "سؤال شهري 3", "سؤال شهري 4", "سؤال شهري 5", "سؤال شهري 6"],
    midyear: ["سؤال نصف السنة 1", "سؤال نصف السنة 2", "سؤال نصف السنة 3", "سؤال نصف السنة 4", "سؤال نصف السنة 5", "سؤال نصف السنة 6", "سؤال نصف السنة 7", "سؤال نصف السنة 8"],
    ministerial: ["سؤال وزاري تدريبي 1", "سؤال وزاري تدريبي 2", "سؤال وزاري تدريبي 3", "سؤال وزاري تدريبي 4", "سؤال وزاري تدريبي 5", "سؤال وزاري تدريبي 6", "سؤال وزاري تدريبي 7", "سؤال وزاري تدريبي 8", "سؤال وزاري تدريبي 9", "سؤال وزاري تدريبي 10"]
  };
  const prompts = [
    `اذكر فكرة رئيسية تعلمتها في مادة ${subject.title}.`,
    `وضح مصطلحًا أساسيًا من الوحدات التي تمثلها مادة ${subject.title}.`,
    `قارن بين مفهومين مرتبطين بمادة ${subject.title}.`,
    `استخرج معلومة من مثال مأخوذ من الكتاب المقرر واربطها بالقانون أو التعريف المناسب.`,
    `طبق قاعدة أو مفهومًا من مادة ${subject.title} على موقف بسيط.`,
    `فسر السبب وراء النتيجة التي حصلت عليها عند حل تمرين تدريبي.`,
    `رتب خطوات الحل أو الشرح في مادة ${subject.title}.`,
    `صحح خطأ شائعًا يمكن أن يحدث أثناء مراجعة المادة.`,
    `لخص فقرة قصيرة بمفرداتك مع الحفاظ على المعنى.`,
    `اكتب استنتاجًا نهائيًا يدعم الإجابة بأدلة من الكتاب المقرر.`,
  ];
  return prefixes[tab].map((title, index) => ({
    title,
    question: prompts[index % prompts.length]
  }));
}

function getLibraryEntry(subject) {
  const catalog = libraryCatalog && Array.isArray(libraryCatalog.items) ? libraryCatalog.items : [];
  const branch = stageSelect.value.startsWith("إعدادية") ? (stageSelect.value.includes("علمي") ? "علمي" : "أدبي") : null;
  return catalog.find((item) =>
    item.stage === stageSelect.value &&
    item.grade === gradeSelect.value &&
    item.subject === subject.title &&
    (branch ? item.branch === branch : !item.branch)
  );
}

async function renderLibraryTab() {
  await loadLibraryCatalog();
  const entry = getLibraryEntry(activeSubject);
  const tab = activeTab === "الكتب" ? "books" : activeTab === "ملخصات" ? "ملخصات" : activeTab;
  const markdownPath = entry && entry.tabs ? entry.tabs[tab] : "";
  const assignedKey = getTrainingResourceKey(activeSubject, activeTab);
  const assigned = getTrainingResources()[assignedKey] || {};
  const viewerUrl = assigned.localFile || assigned.url || (markdownPath ? `./${markdownPath}` : "");
  const label = tabLabels[activeTab];

  tabContent.innerHTML = `
    <div class="training-resource">
      <div class="library-viewer-head">
        <div>
          <strong>${escapeHtml(label)}</strong>
          <span>${escapeHtml(entry ? `${gradeLabel()} — ${activeSubject.title}` : activeSubject.title)}</span>
        </div>
        <button type="button" class="resource-assign-toggle" id="resourceAssignToggle">إسناد ملف أو رابط</button>
      </div>
      ${viewerUrl
        ? `<iframe class="library-viewer" title="${escapeHtml(label)}" src="${escapeHtml(viewerUrl)}"></iframe>`
        : `<div class="resource-empty"><strong>لا يوجد محتوى مربوطاً بعد لهذه المادة.</strong><p>استخدم زر الإسناد لإضافة رابط أو ملف PDF محلي.</p></div>`}
      <details class="teacher-admin training-admin resource-assign-panel" id="resourceAssignPanel">
        <summary>إسناد رابط أو ملف PDF</summary>
        <form class="teacher-admin-form" id="trainingResourceForm">
          <label>رابط PDF الموثوق<input type="url" name="url" value="${escapeHtml(assigned.url || "")}" placeholder="https://example.com/file.pdf" /></label>
          <label>ملف PDF محلي<input type="file" name="file" accept="application/pdf,.pdf" /></label>
          <p class="copyright-note">نحترم حقوق النشر: يُسنَد المحتوى فقط إذا كان متاحاً للمشاركة.</p>
          <div class="teacher-admin-actions">
            <button type="submit" class="teacher-save">حفظ الإسناد</button>
            ${assigned.url || assigned.localFile ? '<button type="button" class="teacher-remove" id="removeAssignedResource">حذف الإسناد</button>' : ""}
          </div>
        </form>
      </details>
    </div>
  `;
  const panel = tabContent.querySelector("#resourceAssignPanel");
  tabContent.querySelector("#resourceAssignToggle").addEventListener("click", () => {
    panel.open = !panel.open;
  });
  const key = getTrainingResourceKey(activeSubject, activeTab);
  const form = tabContent.querySelector("#trainingResourceForm");
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const formData = new FormData(form);
    const url = String(formData.get("url") || "").trim();
    const file = formData.get("file");
    if (url && !/^https?:\/\//i.test(url)) {
      window.alert("أدخل رابطاً يبدأ بـ http:// أو https://.");
      return;
    }
    let localFile = assigned.localFile || "";
    if (file && file.size > 0) {
      if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) {
        window.alert("يرجى اختيار ملف PDF فقط.");
        return;
      }
      if (file.size > 2 * 1024 * 1024) {
        window.alert("حجم الملف المحلي أكبر من حد التخزين الآمن 2 ميجابايت.");
        return;
      }
      localFile = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(new Error("تعذر قراءة الملف."));
        reader.readAsDataURL(file);
      }).catch(() => "");
      if (!localFile) {
        window.alert("تعذر حفظ ملف PDF المحلي.");
        return;
      }
    }
    if (!url && !localFile) {
      window.alert("أضف رابطاً أو ملف PDF لإسناد هذا المصدر.");
      return;
    }
    const next = getTrainingResources();
    next[key] = { url, localFile };
    try {
      localStorage.setItem(trainingResourcesStorageKey, JSON.stringify(next));
    } catch {
      window.alert("تعذر حفظ الملف المحلي؛ استخدم رابط PDF أو ملفاً أصغر.");
      return;
    }
    renderLibraryTab();
  });
  const removeButton = tabContent.querySelector("#removeAssignedResource");
  if (removeButton) {
    removeButton.addEventListener("click", () => {
      if (!window.confirm("هل تريد حذف الإسناد لهذا التبويب والمادة؟")) return;
      const next = getTrainingResources();
      delete next[key];
      localStorage.setItem(trainingResourcesStorageKey, JSON.stringify(next));
      renderLibraryTab();
    });
  }
}

function renderAIAssistant() {
  const chapterLabel = selectedQuizChapters.includes("all")
    ? "جميع الفصول المختبرة"
    : selectedQuizChapters.map((chapter) => `الفصل ${chapter}`).join("، ");
  const context = `${gradeLabel()} — ${stageSelect.value.startsWith("إعدادية") ? `الفرع ${stageSelect.value.replace("إعدادية ", "")}` : "المادة المشتركة"} — ${activeSubject.title} — ${chapterLabel}`;
  tabContent.innerHTML = `
    <div class="ai-assistant">
      <div class="ai-context">
        <div class="ai-avatar">م</div>
        <div><strong>المساعد الذكي للمادة</strong><span>${escapeHtml(context)}</span></div>
      </div>
      <div class="ai-messages" id="aiMessages" aria-live="polite">
        <div class="ai-message assistant"><strong>المساعد</strong><p>مرحباً. أنا أراجع معك في مادة ${escapeHtml(activeSubject.title)} وفق الصف والمرحلة والفرع المحددين تلقائياً. اسألني عن تعريف أو قاعدة أو خطوات حل أو شرح مفهوم.</p></div>
      </div>
      <form class="ai-composer" id="aiComposer">
        <input type="text" name="message" maxlength="500" autocomplete="off" placeholder="اكتب سؤالك داخل هذه المادة…" required />
        <button type="submit">إرسال</button>
      </form>
    </div>
  `;

  const form = tabContent.querySelector("#aiComposer");
  const messages = tabContent.querySelector("#aiMessages");
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const input = form.elements.message;
    const question = input.value.trim();
    if (!question) return;
    messages.insertAdjacentHTML("beforeend", `<div class="ai-message user"><strong>أنت</strong><p>${escapeHtml(question)}</p></div>`);
    input.value = "";
    const reply = await getAssistantReply(question);
    messages.insertAdjacentHTML("beforeend", `<div class="ai-message assistant"><strong>المساعد</strong><p>${escapeHtml(reply)}</p></div>`);
    messages.scrollTop = messages.scrollHeight;
  });
}

async function getAssistantReply(question) {
  await loadLibraryCatalog();
  const entry = getLibraryEntry(activeSubject);
  const chapterLabel = selectedQuizChapters.includes("all")
    ? "جميع الفصول"
    : selectedQuizChapters.map((chapter) => `الفصل ${chapter}`).join("، ");
  let linkedContent = "";
  if (entry && entry.reviewPath) {
    try {
      const response = await fetch(`./${entry.reviewPath}`);
      if (response.ok) linkedContent = await response.text();
    } catch {
      linkedContent = "";
    }
  }

  const normalized = question.toLowerCase();
  const subject = activeSubject.title;
  const contextLine = `${gradeLabel()} — مادة ${subject} — ${chapterLabel}`;
  if (/(تعريف|ما معنى|مفهوم)/.test(normalized)) {
    return `${contextLine}: ابدأ بتحديد مصطلح واحد، اكتب التعريف المعتمد من الكتاب المقرر، ثم مثله بمثال بسيط. ${linkedContent ? "تعيد الملزمة المرتبطة تذكيرك بكتابة التعريف ومثال واحد لكل مفهوم أساسي." : "استخدم بطاقة المادة للمفاهيم المطلوبة."}`;
  }
  if (/(حل|خطوات|طريقة|مسألة|تمرين)/.test(normalized)) {
    return `${contextLine}: اتبع خمس خطوات: اقرأ المطلوب، استخرج المعطيات، اختر القاعدة أو القانون مع شروطه، نفذ الخطوات ووحداتها بوضوح، ثم تحقق من معقولية الناتج وصياغته.`;
  }
  if (/(شرح|فسر|لماذا|سبب)/.test(normalized)) {
    return `${contextLine}: الشرح الجيد يربط التعريف بالدليل ثم بمثال أو نتيجة من كتاب المقرر. قسّم سؤالك إلى: ما المفهوم؟ ما السبب؟ ما النتيجة؟ وما الدليل؟`;
  }
  if (/(اختبار|امتحان|مراجعة|اختبر)/.test(normalized)) {
    return `${contextLine}: راجع التعاريف أولاً، ثم القواعد أو القوانين، وحل تمارين متنوعة وأخطاء شائعة. استخدم الاختبار الموجود في تبويب «اختبر نفسك» لترجيح النقاط التي تحتاج مراجعة.`;
  }
  if (/(قاعدة|قانون|تطبيق)/.test(normalized)) {
    return `${contextLine}: اذكر القاعدة، شروط تطبيقها، ووحداتها إن وجدت. بعد ذلك عوض بقيمة أو مثال واحد من المنهج المعتمد وتأكد من الناتج.`;
  }
  if (entry && linkedContent) {
    const usefulLines = linkedContent
      .split("\n")
      .map((line) => line.trim())
      .filter((line) => line && !line.startsWith("#") && line.length > 12)
      .slice(0, 5);
    return `${contextLine}: أحتاج توضيحاً أوضح قليلاً. مرتبطاً بهذه المادة، ركز على: ${usefulLines.join(" ")}`;
  }
  return `${contextLine}: راجع المفهوم المحدد من الكتاب المقرر، اذكر المعطيات، واربط الإجابة بخطوة أو دليل واضح داخل مادة ${subject}. إذا كان سؤالك يحتوي تفاصيل إضافية فسأشرحه بدقة أكبر.`;
}

function renderTrainingResource() {
  const key = getTrainingResourceKey(activeSubject, activeTab);
  const resources = getTrainingResources();
  const entry = resources[key] || {};
  const fileUrl = entry.localFile || entry.url;
  const label = tabLabels[activeTab];
  const questions = activeTab === "ملخصات" ? [] : getTrainingQuestions(activeSubject, activeTab);
  const summary = getTrainingOverview(activeSubject);

  tabContent.innerHTML = `
    <div class="training-resource">
      <div class="training-disclaimer">
        <strong>محتوى تدريبي للمراجعة</strong>
        <span>يرجى مطابقته مع الكتاب المقرر والمنهج المعتمد للصف المحدد.</span>
      </div>
      ${fileUrl ? `<a class="teacher-file-link training-file" href="${escapeHtml(fileUrl)}" ${entry.url ? 'target="_blank" rel="noopener noreferrer"' : 'download'}>فتح ملف ${escapeHtml(label)} المرفق</a>` : ""}
      ${activeTab === "ملخصات" ? `
        <div class="training-summary">
          ${summary.map((item, index) => `
            <article>
              <span>${index + 1}</span>
              <p>${escapeHtml(item)}</p>
            </article>
          `).join("")}
        </div>
      ` : `
        <div class="training-questions">
          ${questions.map((item, index) => `
            <article>
              <div class="training-question-head"><strong>${escapeHtml(item.title)}</strong><span>${index + 1}</span></div>
              <p>${escapeHtml(item.question)}</p>
            </article>
          `).join("")}
        </div>
      `}
      <details class="teacher-admin training-admin">
        <summary>إسناد رابط أو ملف PDF لهذه المادة والتبويب</summary>
        <form class="teacher-admin-form" id="trainingResourceForm">
          <label>
            رابط PDF الموثوق
            <input type="url" name="url" value="${escapeHtml(entry.url || "")}" placeholder="https://example.com/file.pdf" />
          </label>
          <label>
            ملف PDF محلي
            <input type="file" name="file" accept="application/pdf,.pdf" />
          </label>
          <p class="copyright-note">نحترم حقوق النشر: يُسنَد المحتوى فقط إذا كان متاحًا للمشاركة أو للمدرس/الجهة المخولة بنشره.</p>
          <div class="teacher-admin-actions">
            <button type="submit" class="teacher-save">حفظ الإسناد</button>
            ${entry.url || entry.localFile ? '<button type="button" class="teacher-remove" id="removeTrainingResource">حذف الإسناد</button>' : ""}
          </div>
        </form>
      </details>
    </div>
  `;

  const form = tabContent.querySelector("#trainingResourceForm");
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const formData = new FormData(form);
    const url = String(formData.get("url") || "").trim();
    const file = formData.get("file");
    if (url && !/^https?:\/\//i.test(url)) {
      window.alert("أدخل رابطاً يبدأ بـ http:// أو https://.");
      return;
    }

    let localFile = entry.localFile || "";
    if (file && file.size > 0) {
      if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) {
        window.alert("يرجى اختيار ملف PDF فقط.");
        return;
      }
      if (file.size > 2 * 1024 * 1024) {
        window.alert("حجم الملف المحلي أكبر من حد التخزين الآمن 2 ميجابايت.");
        return;
      }
      localFile = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(new Error("تعذر قراءة الملف."));
        reader.readAsDataURL(file);
      }).catch(() => "");
      if (!localFile) {
        window.alert("تعذر حفظ ملف PDF المحلي.");
        return;
      }
    }
    if (!url && !localFile) {
      window.alert("أضف رابطاً أو ملف PDF لإسناد هذا المصدر.");
      return;
    }

    const next = getTrainingResources();
    next[key] = { url, localFile };
    try {
      localStorage.setItem(trainingResourcesStorageKey, JSON.stringify(next));
    } catch {
      window.alert("تعذر حفظ الملف المحلي؛ استخدم رابط PDF أو ملفاً أصغر.");
      return;
    }
    renderTrainingResource();
  });

  const removeButton = tabContent.querySelector("#removeTrainingResource");
  if (removeButton) {
    removeButton.addEventListener("click", () => {
      if (!window.confirm("هل تريد حذف الإسناد لهذا التبويب والمادة؟")) return;
      const next = getTrainingResources();
      delete next[key];
      localStorage.setItem(trainingResourcesStorageKey, JSON.stringify(next));
      renderTrainingResource();
    });
  }
}

function renderTab() {
  if (!activeSubject) return;
  if (activeTab === "ai-assistant") {
    renderAIAssistant();
    return;
  }
  if (activeTab === "teacher-notes") {
    renderTeacherNotes();
    return;
  }
  if (activeTab === "quiz") {
    renderQuizSelection();
    return;
  }
  if (["الكتب", "ملخصات", "monthly", "midyear", "ministerial"].includes(activeTab)) {
    renderLibraryTab();
    return;
  }
  renderTrainingResource();
}

function getQuizQuestions() {
  const subject = activeSubject.title;
  const chapters = selectedQuizChapters.includes("all")
    ? ["1", "2", "3", "4", "5", "6"]
    : selectedQuizChapters;
  const bank = [];
  for (const chapter of chapters) {
    const subjectBank = quizSets[subject] ? quizSets[subject] : [];
    subjectBank.slice(0, 6).forEach((question, index) => {
      bank.push([`الفصل ${chapter} — ${question[0]}`, question[1], question[2]]);
    });
    const templates = [
      ["ما المفهوم الرئيس في هذا الفصل؟", ["الفكرة المعتمدة مع تعريف واضح", "إجابة عشوائية", "معلومة من مادة أخرى", "اسم بلا معنى"], 0],
      ["ما الغرض من دراسة هذا الفصل؟", ["فهم المفاهيم وتطبيقها", "الحفظ بلا فهم", "تجنب السؤال", "تغيير المنهج"], 0],
      ["ما المصدر الصحيح لمطابقة محتوى الفصل؟", ["الكتاب المقرر المعتمد للصف", "مرجع غير موثق", "معلومة عشوائية", "موقع غير مرتبط"], 0],
      ["كيف تثبت صحة إجابتك؟", ["بالدليل والخطوات المعتمدة", "بالحدس فقط", "بتغيير المعطيات", "بدون تحقق"], 0],
      ["أي مهارة تساعد في مراجعة هذا الفصل؟", ["تلخيص المفاهيم وحل تمارين", "قراءة الاسم فقط", "تجاهل الأمثلة", "تجاوز الأخطاء"], 0],
      ["عند حل سؤال تطبيقي، تبدأ بـ:", ["تحديد المطلوب والمعطيات", "كتابة النتيجة مباشرة", "تخمين القانون", "حذف الوحدات"], 0],
      ["كيف ترتبط فكرة الفصل بمفهوم سابق؟", ["بالعلاقة والدليل المشترك", "بعنوان دون معنى", "بعلاقة عشوائية", "بدون تفسير"], 0],
      ["ما الخطوة التي تتحقق من الخطأ؟", ["مراجعة المعطيات والخطوات والوحدات", "تكرار الخطأ", "تجاوز النتيجة", "تغيير السؤال"], 0],
      ["التعريف الدقيق للمفهوم يشمل:", ["معنى واضحاً وشروطه ومثالاً", "اسمًا فقط", "عبارة غامضة", "معلومة لا صلة لها"], 0],
      ["السؤال المقارن في الفصل يحتاج إلى:", ["تشابه واختلاف ودليل", "اسمين بلا شرح", "تخمينًا", "إجابة عشوائية"], 0],
      ["القاعدة المعتمدة تُطبق عندما:", ["تتوفر شروطها ومعطياتها", "تختلف المعطيات", "لا توجد وحدة", "يطلب التخمين"], 0],
      ["ما أفضل طريقة لتلخيص الدرس؟", ["الأفكار الرئيسة والمصطلحات والأمثلة", "نسخ كل نص حرفياً", "حذف النتائج", "كتابة عناوين بلا شرح"], 0],
      ["ما نتيجة التحقق من الإجابة؟", ["معرفة صحتها ومعقوليتها", "تغيير الموضوع", "إضافة خطأ", "حذف الدليل"], 0],
      ["السؤال المركب يُحل بـ:", ["تقسيمه إلى مراحل مترابطة", "تخمين الناتج النهائي", "حذف معلومة", "تطبيق قانون عشوائي"], 0],
      ["كيف تقيس فهمك للفصل؟", ["بحل سؤال جديد والتعليل", "بعدد الصفحات المقروءة", "بالحفظ من دون تطبيق", "بتغيير المنهج"], 0],
      ["إذا كان مصطلح الفصل غير واضح:", ["ارجع لتعريفه في الكتاب المقرر ومثله", "تستبدله بآخر عشوائياً", "تتجاهله", "تكتب اسماً بلا معنى"], 0],
      ["ما أهمية المثال في هذا الفصل؟", ["يوضح تطبيق المفهوم على موقف", "يطيل النص بلا فائدة", "يبدل القاعدة", "يخفي المطلوب"], 0],
      ["قبل تسليم الإجابة، افحص:", ["المطلوب والوحدات والتعليل", "طول الخط فقط", "اسم الناشر", "دقة غريبة بلا صلة"], 0],
      ["الاستنتاج العلمي للقسم يعتمد على:", ["المعطيات والقواعد والنتيجة", "الحدس فقط", "الرأي بلا دليل", "معلومة غير مرتبطة"], 0],
      ["كيف تعالج خطأً متكررًا؟", ["تحدد سبب الخطأ وتعيد حلًا مشابهًا", "تكرر الخطأ", "تحذف السؤال", "تغير المادة"], 0],
      ["ما دور المصطلحات في شرح الفصل؟", ["تحديد معاني دقيقة للأفكار", "إضافة كلمات عشوائية", "استبدال الدليل", "إخفاء المطلوب"], 0],
      ["السؤال الموضوعي الجيد يحتاج:", ["اختيار بدليل مفهوم واضح", "اختيار عشوائي", "تجاهل البدائل", "كتابة إجابة غير مرتبطة"], 0],
      ["المخطط أو الجدول يفيد في الفصل لـ:", ["تنظيم المعلومات وإظهار العلاقات", "تجميل الورقة فقط", "إخفاء المفهوم", "استبدال الفهم"], 0],
      ["ما الخطوة الأولى عند قراءة نص الفصل؟", ["تحديد الموضوع والفكرة الرئيسة", "عد الكلمات فقط", "تجاهل العنوان", "تخمين المعنى"], 0],
      ["ما الخطوة الأخيرة في المراجعة؟", ["حل تمرين وتحقق من الإجابة", "قراءة العنوان مرة", "تجاهل الأخطاء", "تغيير الفصل"], 0],
      ["كيف توضح السبب والنتيجة؟", ["تربط الحدث أو المعلومة بدليل", "تذكر النتيجة فقط", "تخمن العلاقة", "تكتب عنوانًا"], 0],
      ["القانون أو القاعدة تحفظ مع:", ["شروطها والرموز والوحدات", "اسمها فقط", "تعديل عشوائي", "دون تطبيق"], 0],
      ["ما نوع السؤال الذي يعرض فهماً سطحياً؟", ["حفظ الاسم بلا تفسير", "الشرح والتطبيق", "المقارنة بالدليل", "حل المسألة بالخطوات"], 0],
      ["كيف ترتب خطوات الحل؟", ["من المعطيات إلى المطلوب للتحقق", "من النتيجة إلى المعطيات بلا دليل", "بشكل عشوائي", "بترتيب غير مرتبط"], 0],
      ["ما الأفضل عند وجود بندين متعارضين؟", ["الرجوع للمنهج المعتمد ومصدره", "اختيار الأحدث دائماً", "دمجهما بلا تحقق", "تجاهل السؤال"], 0],
    ];
    templates.forEach((question) => bank.push([`الفصل ${chapter} — ${question[0]}`, question[1], question[2]]));
  }
  return bank.slice(0, 36);
}

function renderQuizSelection() {
  tabContent.innerHTML = `
    <div class="quiz-selection">
      <div class="quiz-selection-head">
        <div><p class="eyebrow">${escapeHtml(gradeLabel())}</p><h3>اختيار فصول الاختبار</h3></div>
        <small>${escapeHtml(activeSubject.title)}</small>
      </div>
      <p class="quiz-disclaimer">اختر فصلًا واحدًا أو عدة فصول، أو كل الفصول لتوليد الاختبار من هذه المادة فقط.</p>
      <div class="chapter-options">
        <label class="chapter-option"><input type="checkbox" name="quiz-chapter" value="all" ${selectedQuizChapters.includes("all") ? "checked" : ""} /><span>جميع الفصول</span></label>
        ${["1","2","3","4","5","6"].map((chapter) => `
          <label class="chapter-option"><input type="checkbox" name="quiz-chapter" value="${chapter}" ${selectedQuizChapters.includes(chapter) ? "checked" : ""} /><span>الفصل ${chapter}</span></label>
        `).join("")}
      </div>
      <button type="button" class="quiz-next" id="startQuiz">بدء الاختبار</button>
    </div>
  `;
  const allInput = tabContent.querySelector('input[value="all"]');
  const chapterInputs = Array.from(tabContent.querySelectorAll('input[name="quiz-chapter"]:not([value="all"])'));
  allInput.addEventListener("change", () => {
    if (allInput.checked) chapterInputs.forEach((input) => { input.checked = false; });
  });
  chapterInputs.forEach((input) => {
    input.addEventListener("change", () => {
      if (chapterInputs.some((item) => item.checked)) allInput.checked = false;
    });
  });
  tabContent.querySelector("#startQuiz").addEventListener("click", () => {
    const selected = Array.from(tabContent.querySelectorAll('input[name="quiz-chapter"]:checked')).map((input) => input.value);
    if (selected.length === 0) {
      window.alert("اختر فصلًا واحدًا على الأقل أو «جميع الفصول».");
      return;
    }
    selectedQuizChapters = selected.includes("all") ? ["all"] : selected;
    startQuiz();
  });
}

function startQuiz() {
  quizIndex = 0;
  quizAnswers = [];
  quizInProgress = true;
  document.querySelector("#dialogClose").disabled = true;
  document.querySelectorAll(".subject-tab").forEach((tab) => {
    if (tab.dataset.tab !== "quiz") tab.setAttribute("aria-disabled", "true");
  });
  if (getQuizQuestions().length === 0) {
    quizInProgress = false;
    document.querySelector("#dialogClose").disabled = false;
    tabContent.innerHTML = `
      <div class="resource-empty">
        <strong>لا يتوفر اختبار موثّق لمادة ${activeSubject.title}.</strong>
        <p>لم يبدأ اختبار حتى لا تُسجّل درجة مبنية على أسئلة مادة أخرى.</p>
      </div>
    `;
    return;
  }
  renderQuizQuestion();
}

function renderQuizQuestion() {
  const questions = getQuizQuestions();
  const question = questions[quizIndex];
  const progress = ((quizIndex + 1) / questions.length) * 100;
  const savedAnswer = quizAnswers[quizIndex];
  const chapterLabel = selectedQuizChapters.includes("all")
    ? "جميع الفصول"
    : selectedQuizChapters.map((chapter) => `الفصل ${chapter}`).join("، ");
  tabContent.innerHTML = `
    <div class="quiz">
      <p class="quiz-disclaimer">اختبار تدريبي لمادة ${escapeHtml(activeSubject.title)} — ${escapeHtml(chapterLabel)}، وليس أسئلة رسمية أو خاصة بمنهج صف محدد.</p>
      <div class="quiz-progress-head">
        <span>السؤال ${quizIndex + 1} من ${questions.length}</span>
        <strong>${Math.round(progress)}%</strong>
      </div>
      <div class="quiz-progress"><span style="width:${progress}%"></span></div>
      <h3 class="quiz-question">${question[0]}</h3>
      <div class="quiz-options">
        ${question[1].map((option, index) => `
          <label class="quiz-option">
            <input type="radio" name="quiz-answer" value="${index}" ${savedAnswer === index ? "checked" : ""} />
            <span class="option-letter">${["أ", "ب", "ج", "د"][index]}</span>
            <span>${option}</span>
          </label>
        `).join("")}
      </div>
      <div class="quiz-actions">
        <button type="button" class="quiz-prev" id="quizPrev" ${quizIndex === 0 ? "disabled" : ""}>السابق</button>
        <button type="button" class="quiz-next" id="quizNext" ${savedAnswer === undefined ? "disabled" : ""}>${quizIndex === questions.length - 1 ? "عرض النتيجة" : "التالي"}</button>
      </div>
    </div>
  `;

  tabContent.querySelectorAll('input[name="quiz-answer"]').forEach((input) => {
    input.addEventListener("change", () => {
      tabContent.querySelector("#quizNext").disabled = false;
    });
  });
  tabContent.querySelector("#quizNext").addEventListener("click", submitQuizAnswer);
  tabContent.querySelector("#quizPrev").addEventListener("click", () => {
    if (quizIndex === 0) return;
    const selected = tabContent.querySelector('input[name="quiz-answer"]:checked');
    if (selected) quizAnswers[quizIndex] = Number(selected.value);
    quizIndex -= 1;
    renderQuizQuestion();
  });
}

function submitQuizAnswer() {
  const selected = tabContent.querySelector('input[name="quiz-answer"]:checked');
  if (!selected) return;
  const questions = getQuizQuestions();
  quizAnswers[quizIndex] = Number(selected.value);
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
  if (score >= 50) return "متوسط";
  return "تحتاج مراجعة";
}

function renderQuizResult() {
  const questions = getQuizQuestions();
  const pointsPerQuestion = 100 / questions.length;
  const correctCount = questions.reduce((count, question, index) =>
    count + (quizAnswers[index] === question[2] ? 1 : 0), 0);
  const score = Math.round(correctCount * pointsPerQuestion);
  const rating = getQuizRating(score);
  quizInProgress = false;
  document.querySelector("#dialogClose").disabled = false;
  document.querySelectorAll(".subject-tab").forEach((tab) => tab.removeAttribute("aria-disabled"));
  const chapterLabel = selectedQuizChapters.includes("all")
    ? "جميع الفصول"
    : selectedQuizChapters.map((chapter) => `الفصل ${chapter}`).join("، ");
  recordCompletedTest(`${activeSubject.title} — ${chapterLabel}`, score);

  tabContent.innerHTML = `
    <div class="quiz-result">
      <div class="score-ring" style="--score:${score}">
        <div><strong>${score}</strong><span>من 100</span></div>
      </div>
      <p class="rating">${rating}</p>
      <p class="score-summary">أجبت بشكل صحيح على ${correctCount} من ${questions.length} أسئلة</p>
      <p class="quiz-disclaimer">هذه نتيجة تدريبية عامة، وليست تقييمًا وزاريًا أو خاصًا بصف محدد.</p>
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
  tabContent.querySelector("#quizRestart").addEventListener("click", renderQuizSelection);
}

function openSubject(index) {
  activeSubject = subjects[index];
  selectedQuizChapters = ["all"];
  recordSubjectReview(activeSubject.title);
  dialogTitle.textContent = activeSubject.title;
  dialogCategory.textContent = `${gradeLabel()} • ${activeSubject.category}`;
  activeTab = "ملخصات";
  document.querySelectorAll(".subject-tab").forEach((tab) => {
    tab.classList.toggle("active", tab.dataset.tab === "ملخصات");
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
  if (quizInProgress) {
    window.alert("أجب على جميع أسئلة الاختبار قبل الخروج أو تغيير التبويب.");
    return;
  }
  activeTab = tab.dataset.tab;
  document.querySelectorAll(".subject-tab").forEach((item) => item.classList.toggle("active", item === tab));
  renderTab();
});

document.querySelector("#dialogClose").addEventListener("click", () => {
  if (quizInProgress) {
    window.alert("أجب على جميع الأسئلة أولاً حتى تظهر النتيجة وتُنتهي جلسة الاختبار.");
    return;
  }
  subjectDialog.close();
});
subjectDialog.addEventListener("click", (event) => {
  if (event.target === subjectDialog) {
    if (quizInProgress) window.alert("لا يمكن إغلاق نافذة المادة أثناء الاختبار.");
    else subjectDialog.close();
  }
});
subjectDialog.addEventListener("cancel", (event) => {
  if (quizInProgress) {
    event.preventDefault();
    window.alert("لا يمكن الخروج من الاختبار قبل الإجابة على جميع الأسئلة.");
  }
});
window.addEventListener("beforeunload", (event) => {
  if (!quizInProgress) return;
  event.preventDefault();
  event.returnValue = "";
});

document.querySelector("#clearTodayProgress").addEventListener("click", () => {
  if (!window.confirm("هل تريد تصفير نتائج الاختبارات والمواد المراجعة لهذا اليوم؟")) return;
  const data = readProgressData();
  const today = getLocalDateKey();
  data.tests = data.tests.filter((test) => test.date !== today);
  delete data.reviews[today];
  saveProgressData(data);
  renderProgress();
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
renderProgress();
updateGrades();