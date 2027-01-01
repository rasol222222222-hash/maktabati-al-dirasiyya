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
const officialBooksStorageKey = "official-books-v1";
const questionHistoryStorageKey = "textbook-question-history-v2";
const appStateStorageKey = "maktabati-app-state-v1";
const quizSessionStorageKey = "maktabati-quiz-session-v1";
const assistantHistoryStorageKey = "maktabati-assistant-history-v1";
const studyPlanStorageKey = "maktabati-study-plan-v1";
const studyNotesStorageKey = "maktabati-study-notes-v1";
const familyTrackingStorageKey = "maktabati-family-tracking-v1";
const maximumQuestionsPerQuiz = 36;

let activeSubject = null;
let activeTab = "الكتب";
let libraryCatalog = null;
let quizInProgress = false;
let selectedQuizChapters = ["all"];
let quizQuestionCache = [];
let quizSkippedChapters = [];
let quizExhaustedChapters = [];

async function loadLibraryCatalog() {
  if (libraryCatalog) return libraryCatalog;
  try {
    const response = await fetch("./library-content/catalog.json?v=20270101.9");
    if (!response.ok) throw new Error("تعذر تحميل فهرس المكتبة.");
    const data = await response.json();
    libraryCatalog = data && Array.isArray(data.items) ? data : { items: [] };
  } catch {
    libraryCatalog = { items: [] };
  }
  return libraryCatalog;
}

function readAppState() {
  try {
    const saved = JSON.parse(localStorage.getItem(appStateStorageKey) || "{}");
    return saved && typeof saved === "object" ? saved : {};
  } catch {
    return {};
  }
}

function saveAppState(patch) {
  const state = { ...readAppState(), ...patch };
  localStorage.setItem(appStateStorageKey, JSON.stringify(state));
}

function saveAcademicContext() {
  saveAppState({
    stage: stageSelect.value,
    grade: gradeSelect.value,
    branch: branchSelect.value,
    activeView: activeTab,
    updatedAt: Date.now()
  });
}

function restoreAcademicContext() {
  const state = readAppState();
  if (state.stage && gradeSets[state.stage]) stageSelect.value = state.stage;
  updateGrades(false);
  if (state.grade && [...gradeSelect.options].some((option) => option.value === state.grade)) {
    gradeSelect.value = state.grade;
  }
  if (state.branch) branchSelect.value = state.branch;
  renderShelf();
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

function getOfficialBooks() {
  try {
    const saved = JSON.parse(localStorage.getItem(officialBooksStorageKey) || "{}");
    return saved && typeof saved === "object" && !Array.isArray(saved) ? saved : {};
  } catch {
    return {};
  }
}

function getOfficialBookKey(subject) {
  const branch = stageSelect.value.startsWith("إعدادية") ? branchSelect.value : "";
  return [stageSelect.value, gradeSelect.value, branch, subject.title].filter(Boolean).join("|");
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

function updateGrades(preserveGrade = true) {
  const grades = gradeSets[stageSelect.value];
  const previousGrade = gradeSelect.value;
  gradeSelect.innerHTML = grades.map((grade) => `<option value="${grade}">${grade}</option>`).join("");
  if (preserveGrade && grades.includes(previousGrade)) gradeSelect.value = previousGrade;
  branchField.hidden = !stageSelect.value.startsWith("إعدادية");
  if (!branchField.hidden) branchSelect.value = stageSelect.value.replace("إعدادية ", "");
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
  resultCount.textContent = `${visible.length} ${visible.length === 1 ? "مادة" : "مواد"} • مرجع لكل مادة`;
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
  quiz: "اختبر نفسك",
  "ai-assistant": "المساعد الذكي"
};

let quizIndex = 0;
let quizAnswers = [];

const trainingResourcesStorageKey = "training-resources-v1";

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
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

function getLibraryEntry(subject) {
  const catalog = libraryCatalog && Array.isArray(libraryCatalog.items) ? libraryCatalog.items : [];
  const branch = stageSelect.value.startsWith("إعدادية") ? branchSelect.value : null;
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
  const pdfPath = entry && entry.pdfPath ? `./${entry.pdfPath}` : "";
  const htmlPath = entry && entry.htmlPath ? `./${entry.htmlPath}` : "";
  const officialKey = getOfficialBookKey(activeSubject);
  const official = getOfficialBooks()[officialKey] || {};
  const officialUrl = official.localFile || official.url;
  const viewerUrl = officialUrl || pdfPath || htmlPath;
  const label = tabLabels[activeTab];

  tabContent.innerHTML = `
    <div class="training-resource">
      <div class="library-viewer-head">
        <div>
          <strong>${escapeHtml(label)}</strong>
          <span>${escapeHtml(entry ? `${gradeLabel()} — ${activeSubject.title}` : activeSubject.title)}</span>
        </div>
        <div class="library-head-actions">
          ${officialUrl ? `<a class="resource-download" href="${escapeHtml(officialUrl)}" ${official.url ? 'target="_blank" rel="noopener noreferrer"' : 'download'}>فتح الكتاب الحكومي</a>` : ""}
          ${pdfPath ? `<a class="resource-download resource-reference" href="${escapeHtml(pdfPath)}" download>تنزيل مرجع PDF</a>` : ""}
          ${htmlPath ? `<a class="resource-print" href="${escapeHtml(htmlPath)}" target="_blank" rel="noopener noreferrer">طباعة المرجع</a>` : ""}
          <button type="button" class="resource-assign-toggle" id="resourceAssignToggle">ربط الكتاب الحكومي</button>
        </div>
      </div>
      ${viewerUrl
        ? `<iframe class="library-viewer" title="${escapeHtml(label)}" src="${escapeHtml(viewerUrl)}"></iframe>`
        : `<div class="resource-empty"><strong>لا يوجد محتوى مربوطاً بعد لهذه المادة.</strong><p>استخدم زر الإسناد لإضافة رابط أو ملف PDF محلي.</p></div>`}
      <details class="teacher-admin training-admin resource-assign-panel" id="resourceAssignPanel">
        <summary>ربط النسخة الحكومية المعتمدة لسنة 2026-2027</summary>
        <form class="teacher-admin-form" id="officialBookForm">
          <label>رابط PDF الحكومي<input type="url" name="url" value="${escapeHtml(official.url || "")}" placeholder="https://example.com/official-book.pdf" /></label>
          <label>ملف PDF محلي<input type="file" name="file" accept="application/pdf,.pdf" /></label>
          <p class="copyright-note">الحالة الحالية: ${officialUrl ? "تم ربط نسخة حكومية أو PDF محلي" : "بانتظار ربط النسخة الرسمية المعتمدة لسنة 2026-2027"}.</p>
          <div class="teacher-admin-actions">
            <button type="submit" class="teacher-save">حفظ ربط الكتاب</button>
            ${official.url || official.localFile ? '<button type="button" class="teacher-remove" id="removeOfficialBook">حذف الربط الحكومي</button>' : ""}
          </div>
        </form>
      </details>
    </div>
  `;
  const panel = tabContent.querySelector("#resourceAssignPanel");
  tabContent.querySelector("#resourceAssignToggle").addEventListener("click", () => {
    panel.open = !panel.open;
  });
  const form = tabContent.querySelector("#officialBookForm");
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const formData = new FormData(form);
    const url = String(formData.get("url") || "").trim();
    const file = formData.get("file");
    if (url && !/^https?:\/\//i.test(url)) {
      window.alert("أدخل رابطاً يبدأ بـ http:// أو https://.");
      return;
    }
    let localFile = official.localFile || "";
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
    const next = getOfficialBooks();
    next[officialKey] = { url, localFile, academicYear: "2026-2027", status: "available" };
    try {
      localStorage.setItem(officialBooksStorageKey, JSON.stringify(next));
    } catch {
      window.alert("تعذر حفظ الملف المحلي؛ استخدم رابط PDF أو ملفاً أصغر.");
      return;
    }
    renderLibraryTab();
  });
  const removeButton = tabContent.querySelector("#removeOfficialBook");
  if (removeButton) {
    removeButton.addEventListener("click", () => {
      if (!window.confirm("هل تريد حذف ربط الكتاب الحكومي لهذه المادة؟")) return;
      const next = getOfficialBooks();
      delete next[officialKey];
      localStorage.setItem(officialBooksStorageKey, JSON.stringify(next));
      renderLibraryTab();
    });
  }
}

function renderAIAssistant() {
  const chapterLabel = selectedQuizChapters.includes("all")
    ? "جميع الفصول المختبرة"
    : selectedQuizChapters.map((chapter) => `الفصل ${chapter}`).join("، ");
  const branchLabel = stageSelect.value.startsWith("إعدادية") ? branchSelect.value : "مشترك";
  const context = `${gradeLabel()} — الفرع ${branchLabel} — ${activeSubject.title} — ${chapterLabel}`;
  tabContent.innerHTML = `
    <div class="ai-assistant">
      <div class="ai-context">
        <div class="ai-avatar">م</div>
        <div><strong>المساعد الذكي للمادة</strong><span>${escapeHtml(context)}</span></div>
      </div>
      <div class="ai-messages" id="aiMessages" aria-live="polite">
        <div class="ai-message assistant"><strong>المساعد</strong><p>مرحباً. سأعتمد حصراً على نص الكتاب للفصل المحدد في سياقك الدراسي، وسأخبرك إذا لم أجد فيه إجابة موثقة.</p></div>
      </div>
      <form class="ai-composer" id="aiComposer">
        <div class="tutor-tools">
          <input type="text" name="message" maxlength="500" autocomplete="off" placeholder="اكتب سؤالك داخل هذه المادة…" required />
          <button type="button" id="voiceTutor" title="التحدث صوتياً">🎙️ صوت</button>
          <label class="tutor-upload" title="تصوير سؤال أو صفحة">
            📷 صورة
            <input type="file" id="tutorImage" accept="image/*" capture="environment" hidden />
          </label>
        </div>
        <button type="submit">إرسال</button>
      </form>
      <img id="tutorImagePreview" class="tutor-image-preview" alt="معاينة سؤال أو صفحة الكتاب" />
    </div>
  `;

  const form = tabContent.querySelector("#aiComposer");
  const messages = tabContent.querySelector("#aiMessages");
  const voiceButton = tabContent.querySelector("#voiceTutor");
  const imageInput = tabContent.querySelector("#tutorImage");
  const imagePreview = tabContent.querySelector("#tutorImagePreview");

  voiceButton.addEventListener("click", () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      window.alert("التعرف الصوتي غير مدعوم في هذا المتصفح.");
      return;
    }
    const recognition = new SpeechRecognition();
    recognition.lang = "ar-IQ";
    recognition.interimResults = false;
    voiceButton.textContent = "🎙️ جاري الاستماع...";
    recognition.onresult = (event) => {
      const text = event.results[0][0].transcript;
      form.elements.message.value = text;
      voiceButton.textContent = "🎙️ صوت";
    };
    recognition.onerror = () => {
      voiceButton.textContent = "🎙️ صوت";
    };
    recognition.onend = () => {
      voiceButton.textContent = "🎙️ صوت";
    };
    recognition.start();
  });

  imageInput.addEventListener("change", () => {
    const file = imageInput.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      window.alert("يرجى اختيار صورة.");
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      window.alert("الصورة كبيرة جداً؛ اختر صورة أقل من 8 ميجابايت.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      imagePreview.src = String(reader.result);
      imagePreview.style.display = "block";
      const visibleText = window.prompt("أدخل النص الظاهر في الصورة للتدقيق والشرح من الكتاب:");
      if (visibleText && visibleText.trim()) {
        form.elements.message.value = `اشرح وحل النص التالي من سؤال الصورة مع الرجوع للفصل المحدد فقط:\n${visibleText.trim()}`;
      }
    };
    reader.readAsDataURL(file);
  });
  const historyKey = getAssistantHistoryKey();
  let savedMessages = [];
  try {
    const saved = JSON.parse(localStorage.getItem(assistantHistoryStorageKey) || "{}");
    savedMessages = Array.isArray(saved[historyKey]) ? saved[historyKey] : [];
  } catch {
    savedMessages = [];
  }
  savedMessages.slice(-30).forEach((message) => {
    messages.insertAdjacentHTML("beforeend",
      `<div class="ai-message ${message.role === "user" ? "user" : "assistant"}"><strong>${message.role === "user" ? "أنت" : "المساعد"}</strong><p>${escapeHtml(message.text)}</p></div>`
    );
  });
  messages.scrollTop = messages.scrollHeight;
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const input = form.elements.message;
    const question = input.value.trim();
    if (!question) return;
    messages.insertAdjacentHTML("beforeend", `<div class="ai-message user"><strong>أنت</strong><p>${escapeHtml(question)}</p></div>`);
    input.value = "";
    const reply = await getAssistantReply(question);
    messages.insertAdjacentHTML("beforeend", `<div class="ai-message assistant"><strong>المساعد</strong><p>${escapeHtml(reply)}</p></div>`);
    saveAssistantMessage(historyKey, "user", question);
    saveAssistantMessage(historyKey, "assistant", reply);
    if ("speechSynthesis" in window) {
      const speech = new SpeechSynthesisUtterance(reply);
      speech.lang = "ar-IQ";
      speech.rate = 0.95;
      window.speechSynthesis.speak(speech);
    }
    messages.scrollTop = messages.scrollHeight;
  });
}

async function loadSourceDocument() {
  await loadLibraryCatalog();
  const entry = getLibraryEntry(activeSubject);
  if (!entry) return { entry, text: "", chapters: [] };
  if (!entry.textbookSourcePath) {
    return {
      entry,
      text: "",
      chapters: [],
      error: "لا يوجد نص كتاب فعلي مربوط لهذه المادة والصف؛ لم يُستخدم المرجع الداخلي بديلاً عن الكتاب."
    };
  }
  try {
    const response = await fetch(`./${entry.textbookSourcePath}?v=20270101.9`);
    if (!response.ok) throw new Error("تعذر تحميل ملف نص الكتاب المحدد.");
    const data = await response.json();
    const branch = stageSelect.value.startsWith("إعدادية") ? branchSelect.value : "مشترك";
    if (data.stage !== stageSelect.value || data.grade !== gradeSelect.value ||
        data.branch !== branch || data.subject !== activeSubject.title) {
      return { entry, text: "", chapters: [], error: "سياق ملف الكتاب لا يطابق المرحلة أو الصف أو الفرع أو المادة المحددة." };
    }

    const pages = Array.isArray(data.pages) ? data.pages : [];
    const facts = [];
    const factPages = [];
    for (const page of pages) {
      if (!page || typeof page.text !== "string") continue;
      const pageFacts = page.text
        .split(/(?<=[.!?؟؛])\s+|\n+/)
        .map((fact) => fact.trim())
        .filter((fact) => fact.length >= 12);
      for (const fact of pageFacts) {
        facts.push(fact);
        factPages.push(page.number == null ? "" : String(page.number));
      }
    }
    const chapterNumber = String(data.chapterNumber);
    const chapterTitle = typeof data.chapterTitle === "string" && data.chapterTitle.trim()
      ? data.chapterTitle.trim()
      : "عنوان الفصل غير محدد";
    return {
      entry,
      text: facts.join("\n"),
      chapters: [{
        number: chapterNumber,
        title: chapterTitle,
        page: "",
        facts,
        factPages
      }]
    };
  } catch (error) {
    return { entry, text: "", chapters: [], error: error.message };
  }
}

function getQuestionHistory() {
  const saved = localStorage.getItem(questionHistoryStorageKey);
  if (!saved) return {};
  const history = JSON.parse(saved);
  if (!history || typeof history !== "object" || Array.isArray(history) ||
      Object.values(history).some((ids) => !Array.isArray(ids) || ids.some((id) => typeof id !== "string"))) {
    throw new Error("سجل الأسئلة المحفوظ غير صالح؛ امسح بيانات سجل الأسئلة من المتصفح ثم أعد المحاولة.");
  }
  return history;
}

function getQuestionHistoryKey(chapterNumber) {
  const branch = stageSelect.value.startsWith("إعدادية") ? branchSelect.value : "مشترك";
  return [stageSelect.value, gradeSelect.value, branch, activeSubject.title, chapterNumber].join("|");
}

function getAssistantHistoryKey() {
  const branch = stageSelect.value.startsWith("إعدادية") ? branchSelect.value : "مشترك";
  return [stageSelect.value, gradeSelect.value, branch, activeSubject.title,
    selectedQuizChapters.includes("all") ? "all" : selectedQuizChapters.join("-")
  ].join("|");
}

function saveAssistantMessage(historyKey, role, text) {
  let all = {};
  try {
    all = JSON.parse(localStorage.getItem(assistantHistoryStorageKey) || "{}");
  } catch {
    all = {};
  }
  if (!all || typeof all !== "object" || Array.isArray(all)) all = {};
  all[historyKey] = [...(Array.isArray(all[historyKey]) ? all[historyKey] : []), { role, text }].slice(-30);
  localStorage.setItem(assistantHistoryStorageKey, JSON.stringify(all));
}

function makeQuestionId(chapter, fact, tokenIndex) {
  return `${chapter.number}|${tokenIndex}|${fact}`;
}

function makeChapterQuestionBank(chapter) {
  const availableWords = [...new Set(chapter.facts.flatMap((fact) =>
    [...fact.matchAll(/[\p{L}\p{N}]{4,}/gu)].map((match) => match[0])
  ))];
  const bank = [];

  chapter.facts.forEach((fact, factIndex) => {
    const words = [...new Set([...fact.matchAll(/[\p{L}\p{N}]{4,}/gu)].map((match) => match[0]))];
    words.forEach((word, tokenIndex) => {
      const distractors = availableWords.filter((item) => item !== word);
      if (distractors.length < 3) return;
      const options = shuffle([word, ...distractors.slice(tokenIndex % Math.max(1, distractors.length - 2),
        tokenIndex % Math.max(1, distractors.length - 2) + 3)]);
      if (options.length !== 4) return;
      const stem = fact.replace(word, "ــــــــ");
      const page = chapter.factPages?.[factIndex] || chapter.page;
      bank.push({
        id: makeQuestionId(chapter, fact, tokenIndex),
        chapterNumber: chapter.number,
        prompt: `أكمل العبارة المنقولة من الفصل ${chapter.number} «${chapter.title}»:\n${stem}`,
        options,
        correctIndex: options.indexOf(word),
        reference: `الفصل ${chapter.number}: ${chapter.title}${page ? `، الصفحة ${page}` : ""}`
      });
    });
  });

  const unique = new Map();
  for (const question of bank) {
    const sourceStem = question.prompt.split("\n").at(-1);
    if (!unique.has(sourceStem)) unique.set(sourceStem, question);
  }
  return [...unique.values()];
}

function shuffle(items) {
  const shuffled = [...items];
  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [shuffled[index], shuffled[swapIndex]] = [shuffled[swapIndex], shuffled[index]];
  }
  return shuffled;
}

function resetQuestionHistory(chapterNumbers) {
  const history = getQuestionHistory();
  for (const chapterNumber of chapterNumbers) delete history[getQuestionHistoryKey(chapterNumber)];
  localStorage.setItem(questionHistoryStorageKey, JSON.stringify(history));
}

function handleQuestionHistoryReset(chapterNumbers) {
  try {
    resetQuestionHistory(chapterNumbers);
    renderQuizSelection();
  } catch (error) {
    window.alert(`تعذر تصفير سجل الأسئلة: ${error.message}`);
  }
}

async function getAssistantReply(question) {
  const source = await loadSourceDocument();
  const chapterLabel = selectedQuizChapters.includes("all")
    ? "جميع الفصول"
    : selectedQuizChapters.map((chapter) => `الفصل ${chapter}`).join("، ");
  const branchLabel = stageSelect.value.startsWith("إعدادية") ? branchSelect.value : "مشترك";
  const contextLine = `${gradeLabel()} — الفرع ${branchLabel} — مادة ${activeSubject.title} — ${chapterLabel}`;
  if (!source.text || source.chapters.length === 0) {
    return `${contextLine}: لا يتوفر نص فصل موثق في المشروع لهذه المادة حاليًا. لا يمكنني اختلاق إجابة؛ اربط نص الكتاب أو أضف مرجعاً نصياً موثقاً ثم أعد المحاولة.`;
  }

  const selectedNumbers = selectedQuizChapters.includes("all")
    ? source.chapters.map((chapter) => chapter.number)
    : selectedQuizChapters;
  const searchable = source.chapters
    .filter((chapter) => selectedNumbers.includes(chapter.number))
    .flatMap((chapter) => chapter.facts.map((fact) => ({ chapter, fact })));
  if (searchable.length === 0) {
    return `${contextLine}: هذا الفصل لا يحتوي نصاً كافياً موثقاً في المشروع. أضف نص الكتاب لهذا الفصل؛ لن أجيب من معرفة خارجية.`;
  }
  const words = question.trim().split(/\s+/)
    .map((word) => word.replace(/[.,،؛:؟!()[\]{}"']/g, ""))
    .filter((word) => word.length >= 3 && !/^(ما|ماذا|هل|من|في|على|إلى|عن|هذا|هذه|ذلك|التي|الذي|كيف|لماذا|اشرح|وضح|اذكر|الفصل|رقم|صفحة|مادة|الصف)$/.test(word));
  const matches = searchable
    .map((item) => ({
      ...item,
      score: words.reduce((count, word) => count + (item.fact.includes(word) ? 1 : 0), 0)
    }))
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3);

  if (matches.length === 0) {
    return `${contextLine}: لم أجد في نص الفصل المحدد عبارة تطابق سؤالك. أعد صياغته باستخدام كلمات من نص الكتاب؛ لن أضيف معلومات من خارجه.`;
  }
  const answer = matches.map((item) =>
    `• الفصل ${item.chapter.number} (${item.chapter.title}${item.chapter.page ? `، الصفحة ${item.chapter.page}` : ""}): ${item.fact}`
  ).join("\n");
  return `${contextLine}\nاقتباسات مطابقة من نص الكتاب فقط:\n${answer}`;
}

function renderTab() {
  if (!activeSubject) return;
  if (activeTab === "ai-assistant") {
    renderAIAssistant();
    return;
  }
  if (activeTab === "quiz") {
    renderQuizSelection();
    return;
  }
  if (activeTab === "الكتب") {
    renderLibraryTab();
    return;
  }
  renderTrainingResource();
}

async function getQuizQuestions() {
  const source = await loadSourceDocument();
  if (source.chapters.length === 0 || source.chapters.every((chapter) => !chapter.facts || chapter.facts.length === 0)) {
    const chapters = selectedQuizChapters.includes("all") ? ["1","2","3","4","5","6"] : selectedQuizChapters;
    const history = getQuestionHistory();
    const enrichment = getEnrichmentQuestions(chapters);
    const available = enrichment.filter((question) => {
      const key = getQuestionHistoryKey(question.chapterNumber);
      return !(history[key] || []).includes(question.id);
    });
    return {
      questions: shuffle(available).slice(0, maximumQuestionsPerQuiz),
      eligible: [],
      insufficient: [],
      exhausted: available.length === 0 ? chapters.map((number) => ({ number, title: "بنك إثرائي" })) : []
    };
  }

  const chapters = selectedQuizChapters.includes("all")
    ? source.chapters
    : source.chapters.filter((chapter) => selectedQuizChapters.includes(chapter.number));
  const history = getQuestionHistory();
  const eligible = [];
  const insufficient = [];
  const exhausted = [];
  const available = [];

  for (const chapter of chapters) {
    const bank = makeChapterQuestionBank(chapter);
    if (bank.length === 0) {
      insufficient.push(chapter);
      continue;
    }
    eligible.push(chapter);
    const chapterHistoryKey = getQuestionHistoryKey(chapter.number);
    const used = new Set(history[chapterHistoryKey] || []);
    const fresh = bank.filter((question) => !used.has(question.id));
    if (fresh.length === 0) {
      exhausted.push(chapter);
      continue;
    }
    available.push(...fresh);
  }

  return {
    questions: shuffle(available).slice(0, maximumQuestionsPerQuiz),
    eligible,
    insufficient,
    exhausted
  };
}

async function renderQuizSelection() {
  const source = await loadSourceDocument();
  const usableSourceChapters = source.chapters.filter((chapter) => chapter.facts && chapter.facts.length > 0);
  const chapters = usableSourceChapters.length
    ? usableSourceChapters
    : ["1","2","3","4","5","6"].map((number) => ({
        number,
        title: `الفصل ${number}`,
        facts: [],
        enrichmentOnly: true
      }));
  tabContent.innerHTML = `
    <div class="quiz-selection">
      <div class="quiz-selection-head">
        <div><p class="eyebrow">${escapeHtml(gradeLabel())}</p><h3>اختيار فصول الاختبار</h3></div>
        <small>${escapeHtml(activeSubject.title)}</small>
      </div>
      <p class="quiz-disclaimer">الأسئلة والأجوبة مُستخرجة حصراً من نص الفصل المرفق في المشروع، مع ذكر مرجع الفصل.</p>
      <p class="quiz-disclaimer">${usableSourceChapters.length ? "يُستخدم نص الفصل الموثق أولاً؛ والاختبار يبدأ من الأسئلة المتاحة بدون تكرار." : "لا يوجد نص كتاب مرفوع حالياً؛ يتوفر بنك إثرائي موسوم بوضوح ويحتوي أكثر من 30 سؤالاً للمادة والفصول."}</p>
      <div class="chapter-options">
        <label class="chapter-option"><input type="checkbox" name="quiz-chapter" value="all" ${selectedQuizChapters.includes("all") ? "checked" : ""} /><span>جميع الفصول</span></label>
        ${chapters.map((chapter) => `
          <label class="chapter-option"><input type="checkbox" name="quiz-chapter" value="${chapter.number}" ${selectedQuizChapters.includes(chapter.number) ? "checked" : ""} /><span>الفصل ${chapter.number} — ${escapeHtml(chapter.title)} (${chapter.enrichmentOnly ? "36 سؤال إثرائي" : `${makeChapterQuestionBank(chapter).length} أسئلة نصية`})</span></label>
        `).join("")}
      </div>
      <button type="button" class="quiz-next" id="startQuiz">بدء الاختبار</button>
      <button type="button" class="quiz-prev" id="resumeQuiz" hidden>استكمال الاختبار المحفوظ</button>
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
    saveAppState({ selectedChapters: selectedQuizChapters });
    startQuiz();
  });

  const resume = readQuizSession();
  if (resume && resume.stage === stageSelect.value && resume.grade === gradeSelect.value &&
      resume.subject === activeSubject.title && Array.isArray(resume.questions) && resume.questions.length) {
    const resumeButton = tabContent.querySelector("#resumeQuiz");
    resumeButton.hidden = false;
    resumeButton.addEventListener("click", () => {
      selectedQuizChapters = Array.isArray(resume.chapters) ? resume.chapters : ["all"];
      quizQuestionCache = resume.questions;
      quizAnswers = Array.isArray(resume.answers) ? resume.answers : [];
      quizIndex = Number.isInteger(resume.index) ? resume.index : 0;
      quizInProgress = true;
      document.querySelector("#dialogClose").disabled = true;
      document.querySelectorAll(".subject-tab").forEach((tab) => {
        if (tab.dataset.tab !== "quiz") tab.setAttribute("aria-disabled", "true");
      });
      renderQuizQuestion();
    });
  }
}

function saveQuizSession() {
  if (!quizInProgress) return;
  localStorage.setItem(quizSessionStorageKey, JSON.stringify({
    context: getQuestionHistoryKey(selectedQuizChapters[0] || "all"),
    stage: stageSelect.value,
    grade: gradeSelect.value,
    branch: branchSelect.value,
    subject: activeSubject?.title || "",
    chapters: selectedQuizChapters,
    index: quizIndex,
    answers: quizAnswers,
    questions: quizQuestionCache
  }));
}

function readQuizSession() {
  try {
    const saved = JSON.parse(localStorage.getItem(quizSessionStorageKey) || "null");
    if (!saved || typeof saved !== "object") return null;
    return saved;
  } catch {
    return null;
  }
}

async function startQuiz() {
  quizIndex = 0;
  quizAnswers = [];
  let result;
  try {
    result = await getQuizQuestions();
  } catch (error) {
    tabContent.innerHTML = `
      <div class="resource-empty">
        <strong>تعذر قراءة سجل الأسئلة المحفوظ.</strong>
        <p>${escapeHtml(error.message)} لم يبدأ الاختبار ولم تُسجّل درجة.</p>
      </div>
    `;
    return;
  }

  if (result.questions.length === 0) {
    const exhaustedNumbers = result.exhausted.map((chapter) => chapter.number);
    const insufficientText = result.insufficient.length
      ? `<p>لا توجد عبارات كافية لاستخراج أسئلة من نص الكتاب للفصول: ${result.insufficient.map((chapter) => `الفصل ${chapter.number} (${escapeHtml(chapter.title)})`).join("، ")}.</p>`
      : "";
    const exhaustedText = result.eligible.length && result.exhausted.length === result.eligible.length
      ? `<p>تم عرض جميع الأسئلة المتاحة للفصول المحددة.</p><button type="button" class="quiz-next" id="resetQuestionHistory">إعادة تصفير سجل الأسئلة لهذه الفصول</button>`
      : "";
    tabContent.innerHTML = `
      <div class="resource-empty">
        <strong>${result.eligible.length ? "لا توجد أسئلة جديدة متاحة." : "نص الكتاب غير مرفوع أو غير كافٍ للفصول المحددة."}</strong>
        ${insufficientText}${exhaustedText}
        <p>لن تُنشأ أسئلة خارج نص الكتاب ولن تُسجل درجة.</p>
        <button type="button" class="quiz-prev" id="backToQuizSelection">عودة لاختيار الفصول</button>
      </div>
    `;
    tabContent.querySelector("#backToQuizSelection").addEventListener("click", renderQuizSelection);
    const resetButton = tabContent.querySelector("#resetQuestionHistory");
    resetButton?.addEventListener("click", () => handleQuestionHistoryReset(exhaustedNumbers));
    return;
  }

  try {
    const history = getQuestionHistory();
    for (const question of result.questions) {
      const key = getQuestionHistoryKey(question.chapterNumber);
      history[key] = [...new Set([...(history[key] || []), question.id])];
    }
    localStorage.setItem(questionHistoryStorageKey, JSON.stringify(history));
  } catch (error) {
    tabContent.innerHTML = `
      <div class="resource-empty">
        <strong>تعذر حفظ سجل منع تكرار الأسئلة.</strong>
        <p>${escapeHtml(error.message || "مساحة التخزين المحلية غير متاحة.")} لم يبدأ الاختبار.</p>
      </div>
    `;
    return;
  }

  quizQuestionCache = result.questions;
  quizSkippedChapters = result.insufficient;
  quizExhaustedChapters = result.exhausted;
  quizInProgress = true;
  saveQuizSession();
  document.querySelector("#dialogClose").disabled = true;
  document.querySelectorAll(".subject-tab").forEach((tab) => {
    if (tab.dataset.tab !== "quiz") tab.setAttribute("aria-disabled", "true");
  });
  renderQuizQuestion();
}

function renderQuizQuestion() {
  const questions = quizQuestionCache;
  const question = questions[quizIndex];
  const progress = ((quizIndex + 1) / questions.length) * 100;
  const savedAnswer = quizAnswers[quizIndex];
  const chapterLabel = selectedQuizChapters.includes("all")
    ? "جميع الفصول"
    : selectedQuizChapters.map((chapter) => `الفصل ${chapter}`).join("، ");
  tabContent.innerHTML = `
    <div class="quiz">
      <p class="quiz-disclaimer">مرجع الاختبار: ${escapeHtml(question.reference)} — ${question.enrichment ? "بنك إثرائي مستقل عن نص الكتاب" : "المصدر نص الفصل فقط"}.</p>
      ${quizSkippedChapters.length ? `<p class="quiz-disclaimer">لم يُدرج نص كافٍ لهذه الفصول: ${escapeHtml(quizSkippedChapters.map((chapter) => `${chapter.number} — ${chapter.title}`).join("، "))}.</p>` : ""}
      <div class="quiz-progress-head">
        <span>السؤال ${quizIndex + 1} من ${questions.length}</span>
        <strong>${Math.round(progress)}%</strong>
      </div>
      <div class="quiz-progress"><span style="width:${progress}%"></span></div>
      <h3 class="quiz-question">${escapeHtml(question.prompt)}</h3>
      <div class="quiz-options">
        ${question.options.map((option, index) => `
          <label class="quiz-option">
            <input type="radio" name="quiz-answer" value="${index}" ${savedAnswer === index ? "checked" : ""} />
            <span class="option-letter">${["أ", "ب", "ج", "د"][index]}</span>
            <span>${escapeHtml(option)}</span>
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
      quizAnswers[quizIndex] = Number(input.value);
      saveQuizSession();
      tabContent.querySelector("#quizNext").disabled = false;
    });
  });
  tabContent.querySelector("#quizNext").addEventListener("click", submitQuizAnswer);
  tabContent.querySelector("#quizPrev").addEventListener("click", () => {
    if (quizIndex === 0) return;
    const selected = tabContent.querySelector('input[name="quiz-answer"]:checked');
    if (selected) quizAnswers[quizIndex] = Number(selected.value);
    quizIndex -= 1;
    saveQuizSession();
    renderQuizQuestion();
  });
}

function submitQuizAnswer() {
  const selected = tabContent.querySelector('input[name="quiz-answer"]:checked');
  if (!selected) return;
  const questions = quizQuestionCache;
  quizAnswers[quizIndex] = Number(selected.value);
  quizIndex += 1;
  saveQuizSession();
  if (quizIndex < questions.length) {
    renderQuizQuestion();
  } else {
    renderQuizResult();
  }
}

function getEnrichmentQuestions(chapterNumbers) {
  const subject = activeSubject.title;
  const stems = [
    ["ما المهارة الأساسية المرتبطة بفهم مادة ${subject}؟", "ربط المفاهيم بالأمثلة والتطبيق", "تجنب قراءة الدرس", "الحفظ بدون فهم", "تجاهل التحقق"],
    ["ما الخطوة الأولى عند مواجهة سؤال في ${subject}؟", "تحديد المطلوب والمعطيات", "كتابة الإجابة مباشرة", "تخمين القاعدة", "تجاوز الوحدات"],
    ["كيف يتحقق الطالب من الإجابة؟", "مراجعة المعطيات والخطوات والنتيجة", "تكرار الخطأ", "تغيير المطلوب", "عدم المقارنة بالمعطيات"],
    ["لماذا تُستخدم الأمثلة في الدراسة؟", "لتوضيح تطبيق المفهوم", "لإضاف كلمات بلا معنى", "لإلغاء القاعدة", "لتغيير المادة"],
    ["ما فائدة تلخيص الفصل؟", "تنظيم الأفكار الرئيسة والمصطلحات", "حذف كل المعلومات", "نسخ النص دون فهم", "تجنب الأمثلة"],
    ["كيف يعالج الخطأ المتكرر؟", "تحديد سبب الخطأ وإعادة حل مشابه", "تكرار الخطأ", "تجاوز التصحيح", "حذف السؤال"],
    ["ما المطلوب في مراجعة مادة ${subject}؟", "ربط التعريف بالدليل والتطبيق", "قراءة العناوين فقط", "الحفظ بلا شرح", "تجنب التمارين"],
    ["عند وجود أكثر من فكرة، كيف تُنظم؟", "تصنيفها إلى روابط ومقارنات", "خلطها بلا ترتيب", "حذف الفكرة الرئيسة", "تخمين العلاقة"],
    ["ما نوع السؤال الذي يقيس الفهم؟", "الشرح والتطبيق والتعليل", "الحفظ المنفصل فقط", "اختيار عشوائي", "تكرار العنوان"],
    ["قبل تسليم الإجابة، ماذا تفحص؟", "المطلوب والوحدات والتعليل", "اللون فقط", "اسم الملف", "طول الخط"],
    ["كيف تُوضح العلاقة بين مفهومين؟", "ذكر التشابه والاختلاف والدليل", "ذكر اسمين بلا شرح", "تخمين العلاقة", "تجنب المقارنة"],
    ["ما دور المصطلحات في مادة ${subject}؟", "تحديد معاني الأدلة والأفكار بدقة", "إضافة كلمات عشوائية", "إخفاء المطلوب", "استبدال الفهم"],
    ["كيف تبدأ دراسة فصل جديد؟", "تحديد أهدافه والمفاهيم الرئيسة", "تخطي العنوان", "حل الأسئلة بلا نص", "تجنب الأمثلة"],
    ["ما الخطوة التي تحسن الاستيعاب؟", "حل تمرين وشرح سبب النتيجة", "قراءة النص مرة بسرعة", "تغيير الموضوع", "تجاهل الأخطاء"],
    ["متى يكون المقارنة مفيدة؟", "عند وجود تشابه أو اختلاف بين أفكار", "دائماً بلا دلالة", "بدون معطيات", "عند تخمين الإجابة"],
    ["ما قيمة مراجعة الأخطاء؟", "معرفة السبب ومنع تكراره", "إخفاء النتيجة", "تجاهل التصحيح", "تغيير الدرس"],
    ["كيف تطبق قانوناً أو قاعدة؟", "فحص شروطه والمعطيات والوحدات", "تطبيقه دون شروط", "تخمين النتيجة", "حذف المعطيات"],
    ["ما معنى الدليل في الإجابة؟", "مرجع يوضح صحة الاستنتاج", "حدس شخصي بلا ربط", "اسم غير مرتبط", "نتيجة بلا خطوة"],
    ["كيف تقسم سؤالاً مركباً؟", "إلى مطلوب ومعطيات وخطوات مترابطة", "إلى أجزاء عشوائية", "إلى نتيجة بلا أساس", "إلى تخمينات"],
    ["ما الذي يساعد على استرجاع المعلومات؟", "المراجعة المتدرجة والتطبيق", "التكرار بلا فهم", "تجاوز المادة", "تغيير المنهج"],
    ["لماذا نكتب الوحدات في الحل؟", "لتوضيح معنى النتيجة ومعقوليتها", "لإطالة الإجابة", "لتغيير المطلوب", "لعدم التحقق"],
    ["ما أفضل تخطيط للمراجعة؟", "الأهداف ثم المفاهيم ثم الأمثلة ثم التقييم", "البدء بالإجابة ثم التخمين", "تخطي المفاهيم", "قراءة اسم الفصل فقط"],
    ["كيف تنظم نقاط الدرس؟", "في جدول أو مخطط علاقات", "في قائمة بلا معنى", "بنتائج عشوائية", "دون تصنيف"],
    ["ماذا تفعل عند عدم وضوح المصطلح؟", "تراجعه في نص الدرس ومثله", "تستبدله بكلمة عشوائية", "تتجاهل السؤال", "تخمن معنىً خاطئاً"],
    ["ما وظيفة المثال في التعلم؟", "ربط التعريف بموقف أو تطبيق عملي", "إخفاء المفهوم", "استبدال النص", "تغيير النتيجة"],
    ["كيف تقارن بين نتيجتين؟", "بالمعايير والمعطيات والعلة", "بالتخمين فقط", "بحذف الأرقام", "من دون دليل"],
    ["ما علامة الإجابة المقنعة؟", "خطوات واضحة ونتيجة مبررة", "عبارة طويلة بلا معنى", "نتيجة بلا طريقة", "تخمين بلا شرح"],
    ["كيف تسجل نقطة تحتاج مراجعة؟", "تحدد الخطأ والقاعدة وتصنفها", "تتركها بلا تصحيح", "تحذف الصفحة", "تكرار الخطأ"],
    ["ما قيمة اختبار الفهم؟", "معرفة المهارات التي تحتاج مراجعة", "تغيير المنهج", "اختيار الإجابات عشوائياً", "إلغاء الدرس"],
    ["كيف ترتبط المهارة بالمفهوم؟", "بتطبيق المفهوم في موقف مناسب", "باسم المادة فقط", "بعلاقة عشوائية", "دون مثال"],
    ["ما مخرج المراجعة الجيدة؟", "فهم واضح وقدرة على تطبيقه", "حفظ بلا انتقال", "تخمين متكرر", "تجاهل الأخطاء"],
    ["ما الخطوة بعد الحل؟", "التحقق من معقولية النتيجة ودقتها", "تغيير المعطيات", "حذف الوحدات", "تخطي التحقق"],
    ["كيف تختار الإجابة في سؤال موضوعي؟", "من خلال دليل ومطابقة للمفهوم", "باللون أو الموقع", "بالتخمين", "بتجاهل البدائل"],
    ["ما دور التمارين؟", "ترسيخ الفهم واكتشاف نقاط ضعف", "إضاعة الوقت بلا مراجعة", "استبدال الدرس", "تجميل الصفحة"],
    ["كيف تحافظ على التقدم؟", "مراجعة منتظمة وحل تدريجي", "دراسة عشوائية واحدة", "تأجيل الأخطاء", "تجاوز التعلم"],
    ["ما الخطوة النهائية في الدراسة؟", "إعادة الفهم وتطبيقه في سؤال جديد", "قراءة العنوان فقط", "تجاهل المراجعة", "تغيير المادة"]
  ];
  const bank = [];
  chapterNumbers.forEach((chapter) => {
    stems.forEach((template, index) => {
      const prompt = `الفصل ${chapter} — ${template[0].replace(/\$\{subject\}/g, subject)}`;
      bank.push({
        id: `enrichment|${subject}|${chapter}|${index}`,
        chapterNumber: String(chapter),
        prompt,
        options: template.slice(1),
        correctIndex: 0,
        reference: `بنك إثرائي — الفصل ${chapter} — مادة ${subject}`,
        enrichment: true
      });
    });
  });
  return bank;
}

function getQuizRating(score) {
  if (score >= 90) return "ممتاز";
  if (score >= 80) return "جيد جداً";
  if (score >= 65) return "جيد";
  if (score >= 50) return "متوسط";
  return "تحتاج مراجعة";
}

function renderQuizResult() {
  const questions = quizQuestionCache;
  const pointsPerQuestion = 100 / questions.length;
  const correctCount = questions.reduce((count, question, index) =>
    count + (quizAnswers[index] === question.correctIndex ? 1 : 0), 0);
  const score = Math.round(correctCount * pointsPerQuestion);
  const rating = getQuizRating(score);
  quizInProgress = false;
  localStorage.removeItem(quizSessionStorageKey);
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
      <p class="quiz-disclaimer">النتيجة مأخوذة من أسئلة نصية موثقة ضمن: ${escapeHtml(chapterLabel)}.</p>
      <p class="quiz-disclaimer">عند إعادة المحاولة ستُستبعد الأسئلة التي ظهرت سابقاً لهذا الفصل ما دامت هناك أسئلة غير مستخدمة.</p>
      ${quizSkippedChapters.length ? `<p class="quiz-disclaimer">الفصول غير المدرجة لعدم كفاية نصها: ${escapeHtml(quizSkippedChapters.map((chapter) => `${chapter.number} — ${chapter.title}`).join("، "))}.</p>` : ""}
      ${quizExhaustedChapters.length ? `<p class="quiz-disclaimer">تم عرض جميع الأسئلة المتاحة سابقاً في: ${escapeHtml(quizExhaustedChapters.map((chapter) => `${chapter.number} — ${chapter.title}`).join("، "))}.</p><button type="button" class="quiz-prev" id="resetQuestionHistory">إعادة تصفير سجل الأسئلة لهذه الفصول</button>` : ""}
      <div class="answer-review">
        ${questions.map((question, index) => {
          const correct = quizAnswers[index] === question.correctIndex;
          return `
            <div class="review-item ${correct ? "correct" : "wrong"}">
              <div class="review-status">${correct ? "✓" : "×"}</div>
              <div>
                <strong>${index + 1}. ${escapeHtml(question.prompt)}</strong>
                <small>إجابتك: ${escapeHtml(question.options[quizAnswers[index]])}</small>
                ${correct ? "" : `<small class="correct-answer">الإجابة الصحيحة: ${escapeHtml(question.options[question.correctIndex])}</small>`}
              </div>
            </div>
          `;
        }).join("")}
      </div>
      <button type="button" class="quiz-restart" id="quizRestart">إعادة الاختبار</button>
    </div>
  `;
  const resetButton = tabContent.querySelector("#resetQuestionHistory");
  resetButton?.addEventListener("click", () =>
    handleQuestionHistoryReset(quizExhaustedChapters.map((chapter) => chapter.number))
  );
  tabContent.querySelector("#quizRestart").addEventListener("click", renderQuizSelection);
}

function openSubject(index) {
  activeSubject = subjects[index];
  selectedQuizChapters = ["all"];
  saveAppState({ activeSubject: activeSubject.title });
  recordSubjectReview(activeSubject.title);
  document.querySelector("#subjectTabs").hidden = false;
  dialogTitle.textContent = activeSubject.title;
  dialogCategory.textContent = `${gradeLabel()} • ${activeSubject.category}`;
  activeTab = "الكتب";
  document.querySelectorAll(".subject-tab").forEach((tab) => {
    tab.classList.toggle("active", tab.dataset.tab === "الكتب");
  });
  renderTab();
  subjectDialog.showModal();
}

function openFeature(feature) {
  document.querySelector("#subjectTabs").hidden = true;
  dialogCategory.textContent = "تعلم ومتابعة";
  if (feature === "planner") {
    dialogTitle.textContent = "خطة الدراسة والملاحظات";
    renderStudyPlanner();
  } else if (feature === "labs") {
    dialogTitle.textContent = "محتوى تفاعلي ومراجعة سريعة";
    renderLearningLabs();
  } else {
    dialogTitle.textContent = "متابعة المدرسة والأهل";
    renderFamilyPanel();
  }
  subjectDialog.showModal();
}

function readJsonStorage(key, fallback) {
  try {
    const saved = JSON.parse(localStorage.getItem(key) || "null");
    return saved ?? fallback;
  } catch {
    return fallback;
  }
}

function renderStudyPlanner() {
  const plans = readJsonStorage(studyPlanStorageKey, []);
  const notes = readJsonStorage(studyNotesStorageKey, "");
  tabContent.innerHTML = `
    <div class="planner-grid">
      <form class="planner-form" id="planForm">
        <strong>خطة المراجعة اليومية</strong>
        <input name="task" maxlength="120" placeholder="مهمة المراجعة..." required />
        <input name="time" type="time" required />
        <select name="subject">${curriculum[stageSelect.value].map((name) => `<option>${escapeHtml(name)}</option>`).join("")}</select>
        <button type="submit">إضافة للخطة</button>
        <ul class="plan-list" id="planList"></ul>
      </form>
      <div class="notes-panel">
        <strong>ملاحظاتك ولوحتك</strong>
        <textarea id="studyNotes" placeholder="دوّن ملاحظة أو قاعدة مهمة...">${escapeHtml(notes)}</textarea>
        <canvas class="drawing-canvas" id="drawingCanvas" aria-label="لوحة رسم"></canvas>
        <button type="button" class="quiz-prev" id="clearDrawing">مسح الرسم</button>
      </div>
    </div>
  `;

  const list = tabContent.querySelector("#planList");
  function renderPlanList() {
    list.innerHTML = plans.map((item, index) => `
      <li class="plan-item ${item.done ? "done" : ""}">
        <span>${escapeHtml(item.time)} — ${escapeHtml(item.subject)}: ${escapeHtml(item.task)}</span>
        <button type="button" data-plan-index="${index}" aria-label="${item.done ? "إعادة المهمة" : "إنجاز المهمة"}">${item.done ? "↺" : "✓"}</button>
      </li>
    `).join("");
  }
  renderPlanList();
  tabContent.querySelector("#planForm").addEventListener("submit", (event) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    plans.push({ task: String(data.get("task")).trim(), time: String(data.get("time")), subject: String(data.get("subject")), done: false });
    localStorage.setItem(studyPlanStorageKey, JSON.stringify(plans));
    renderPlanList();
    event.currentTarget.task.value = "";
  });
  list.addEventListener("click", (event) => {
    const button = event.target.closest("[data-plan-index]");
    if (!button) return;
    const index = Number(button.dataset.planIndex);
    plans[index].done = !plans[index].done;
    localStorage.setItem(studyPlanStorageKey, JSON.stringify(plans));
    renderPlanList();
  });
  tabContent.querySelector("#studyNotes").addEventListener("input", (event) => {
    localStorage.setItem(studyNotesStorageKey, JSON.stringify(event.target.value));
  });

  const canvas = tabContent.querySelector("#drawingCanvas");
  const ctx = canvas.getContext("2d");
  const resizeCanvas = () => {
    const rect = canvas.getBoundingClientRect();
    canvas.width = Math.max(300, rect.width);
    canvas.height = 230;
  };
  resizeCanvas();
  let drawing = false;
  const point = (event) => {
    const rect = canvas.getBoundingClientRect();
    return { x: event.clientX - rect.left, y: event.clientX ? event.clientY - rect.top : 0 };
  };
  canvas.addEventListener("pointerdown", (event) => {
    drawing = true;
    canvas.setPointerCapture(event.pointerId);
    ctx.beginPath();
    const p = point(event);
    ctx.moveTo(p.x, p.y);
  });
  canvas.addEventListener("pointermove", (event) => {
    if (!drawing) return;
    const p = point(event);
    ctx.lineTo(p.x, p.y);
    ctx.lineWidth = 3;
    ctx.strokeStyle = getComputedStyle(document.documentElement).getPropertyValue("--text").trim();
    ctx.lineCap = "round";
    ctx.stroke();
  });
  canvas.addEventListener("pointerup", () => { drawing = false; });
  tabContent.querySelector("#clearDrawing").addEventListener("click", () => {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
  });
}

function renderLearningLabs() {
  tabContent.innerHTML = `
    <div class="lab-grid">
      <article class="lab-card"><strong>مختبر المفاهيم</strong><span>تعلمًا بواسطة أمثلة قصيرة</span><button type="button" data-lab="concept">ابدأ المختبر</button></article>
      <article class="lab-card"><strong>لعبة الترتيب</strong><span>رتب خطوات الحل</span><button type="button" data-lab="game">العب الآن</button></article>
      <article class="lab-card"><strong>ريلز المراجعة</strong><span>ملخصات سريعة للدرس</span><button type="button" data-lab="reels">شاهد الملخصات</button></article>
    </div>
  `;
  tabContent.querySelectorAll("[data-lab]").forEach((button) => {
    button.addEventListener("click", () => {
      if (button.dataset.lab === "reels") {
        renderReels();
      } else if (button.dataset.lab === "game") {
        renderStudyGame();
      } else {
        renderConceptLab();
      }
    });
  });
}

function renderConceptLab() {
  tabContent.innerHTML = `
    <div class="notes-panel">
      <p class="eyebrow">${escapeHtml(activeSubject?.title || "المادة")}</p>
      <h3>مثال تفاعلي: المفهوم ← الدليل ← النتيجة</h3>
      <ol><li>حدّد المفهوم الموجود في الدرس.</li><li>اكتب دليلًا واحدًا يدعم الفكرة.</li><li>استنتج النتيجة وافعها بالخطوات.</li></ol>
      <button type="button" class="quiz-next" data-back-labs>العودة للمحتوى التفاعلي</button>
    </div>
  `;
  tabContent.querySelector("[data-back-labs]").addEventListener("click", renderLearningLabs);
}

function renderStudyGame() {
  const steps = ["تحديد المطلوب", "استخراج المعطيات", "اختيار القاعدة", "تطبيق الخطوات", "التحقق من النتيجة"];
  const mixed = shuffle([...steps]);
  tabContent.innerHTML = `
    <div class="notes-panel">
      <h3>رتب خطوات الحل</h3>
      <div id="gameSteps" class="plan-list">${mixed.map((step) => `<button type="button" class="plan-item" data-game-step="${escapeHtml(step)}">${escapeHtml(step)}</button>`).join("")}</div>
      <p id="gameResult" aria-live="polite"></p>
      <button type="button" class="quiz-next" data-back-labs>العودة</button>
    </div>
  `;
  let answer = [];
  tabContent.querySelectorAll("[data-game-step]").forEach((button) => {
    button.addEventListener("click", () => {
      if (button.disabled) return;
      button.disabled = true;
      answer.push(button.dataset.gameStep);
      if (answer.length === steps.length) {
        document.querySelector("#gameResult").textContent = answer.join("، ") === steps.join("، ")
          ? "أحسنت! رتبّت الخطوات بشكل صحيح."
          : "حاول مرة أخرى: المطلوب ثم المعطيات ثم القاعدة ثم الحل ثم التحقق.";
      }
    });
  });
  tabContent.querySelector("[data-back-labs]").addEventListener("click", renderLearningLabs);
}

function renderReels() {
  const cards = [
    ["راجع باختصار", "حدد الفكرة الرئيسة، ثم مثال واحد، ثم سؤال تحقق."],
    ["خطوات الحل", "المطلوب — المعطيات — القاعدة — التطبيق — التحقق."],
    ["قبل الامتحان", "راجع الأخطاء السابقة ولا تحفظ دون فهم."]
  ];
  tabContent.innerHTML = `
    <div class="reels-grid">
      ${cards.map(([title, text]) => `<article class="reel-card"><strong>${title}</strong><span>${text}</span></article>`).join("")}
    </div>
    <button type="button" class="quiz-next" data-back-labs>العودة للمحتوى التفاعلي</button>
  `;
  tabContent.querySelector("[data-back-labs]").addEventListener("click", renderLearningLabs);
}

function renderFamilyPanel() {
  const records = readJsonStorage(familyTrackingStorageKey, [
    { name: "حضور اليوم", value: "حاضر", date: getLocalDateKey() },
    { name: "الواجب", value: "قيد المتابعة", date: getLocalDateKey() }
  ]);
  tabContent.innerHTML = `
    <div class="family-panel">
      <form class="family-form" id="familyForm">
        <input name="name" maxlength="80" placeholder="نوع المتابعة (حضور، واجب، نتيجة)" required />
        <input name="value" maxlength="80" placeholder="الحالة أو النتيجة" required />
        <button type="submit">إضافة</button>
      </form>
      <ul class="family-list" id="familyList"></ul>
      <small>تخزين محلي تجريبي للأهل والمدرسة؛ لا تتم مزامنة بيانات حقيقية مع خادم.</small>
    </div>
  `;
  const list = tabContent.querySelector("#familyList");
  const renderList = () => {
    list.innerHTML = records.map((record) => `
      <li class="family-item"><strong>${escapeHtml(record.name)}</strong><span>${escapeHtml(record.value)}</span><small>${escapeHtml(record.date)}</small></li>
    `).join("");
  };
  renderList();
  tabContent.querySelector("#familyForm").addEventListener("submit", (event) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    records.unshift({ name: String(data.get("name")).trim(), value: String(data.get("value")).trim(), date: getLocalDateKey() });
    localStorage.setItem(familyTrackingStorageKey, JSON.stringify(records));
    renderList();
    event.currentTarget.reset();
  });
}

document.querySelectorAll("[data-feature]").forEach((button) => {
  button.addEventListener("click", () => openFeature(button.dataset.feature));
});

stageSelect.addEventListener("change", () => {
  updateGrades();
  saveAcademicContext();
});
gradeSelect.addEventListener("change", () => {
  renderShelf();
  saveAcademicContext();
});
branchSelect.addEventListener("change", () => {
  if (stageSelect.value.startsWith("إعدادية")) {
    stageSelect.value = `إعدادية ${branchSelect.value}`;
    updateGrades();
  } else {
    renderShelf();
  }
  saveAcademicContext();
});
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
  saveAcademicContext();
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

const dailyVerses = [
  "إِنَّ مَعَ الْعُسْرِ يُسْرًا",
  "وَقُلْ رَبِّ زِدْنِي عِلْمًا",
  "وَمَنْ يَتَّقِ اللَّهَ يَجْعَلْ لَهُ مَخْرَجًا",
  "فَإِنَّ مَعَ الْعُسْرِ يُسْرًا",
  "وَاللَّهُ مَعَ الصَّابِرِينَ",
  "يَرْفَعِ اللَّهُ الَّذِينَ آمَنُوا مِنْكُمْ وَالَّذِينَ أُوتُوا الْعِلْمَ دَرَجَاتٍ"
];
const dailyVerseStorageKey = "daily-quran-verse-v2";
const dailyVerseFallback = "وَقُلْ رَبِّ زِدْنِي عِلْمًا";

function renderDailyVerse() {
  const today = getLocalDateKey();
  let verse = "";
  try {
    const saved = JSON.parse(localStorage.getItem(dailyVerseStorageKey) || "null");
    if (saved && saved.date === today && typeof saved.text === "string" && saved.text.trim()) {
      verse = saved.text;
    }
  } catch {
    verse = "";
  }
  if (!verse) {
    const [year, month, day] = today.split("-").map(Number);
    const dayNumber = Math.floor(Date.UTC(year, month - 1, day) / 86400000);
    verse = dailyVerses.length ? dailyVerses[dayNumber % dailyVerses.length] : dailyVerseFallback;
    try {
      localStorage.setItem(dailyVerseStorageKey, JSON.stringify({ date: today, text: verse || dailyVerseFallback }));
    } catch {
      verse = verse || dailyVerseFallback;
    }
  }
  document.querySelector("#dailyVerseText").textContent = verse || dailyVerseFallback;
}

document.querySelector("#bottomHome").addEventListener("click", () => {
  document.querySelector("#bottomHome").classList.add("active");
  document.querySelector("#bottomQuiz").classList.remove("active");
  saveAppState({ activeView: "home" });
  window.scrollTo({ top: 0, behavior: "smooth" });
});

document.querySelector("#bottomQuiz").addEventListener("click", () => {
  document.querySelector("#bottomQuiz").classList.add("active");
  document.querySelector("#bottomHome").classList.remove("active");
  saveAppState({ activeView: "quiz" });
  if (!activeSubject) {
    document.querySelector("#resources").scrollIntoView({ behavior: "smooth" });
    window.alert("اختر مادة لفتح منصة الاختبارات الخاصة بنص الكتاب.");
    return;
  }
  activeTab = "quiz";
  document.querySelectorAll(".subject-tab").forEach((tab) => tab.classList.toggle("active", tab.dataset.tab === "quiz"));
  renderTab();
  subjectDialog.showModal();
});

setReadingMode(localStorage.getItem("library-reading-mode") || "normal");
renderDailyVerse();
renderProgress();
restoreAcademicContext();