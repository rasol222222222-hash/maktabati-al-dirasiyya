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

let activeSubject = null;
let activeTab = "الكتب";
let libraryCatalog = null;
let quizInProgress = false;
let selectedQuizChapters = ["all"];
let quizQuestionCache = [];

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

async function loadSourceDocument() {
  await loadLibraryCatalog();
  const entry = getLibraryEntry(activeSubject);
  if (!entry || !entry.referencePath) return { entry, text: "", chapters: [] };
  try {
    const response = await fetch(`./${entry.referencePath}`);
    if (!response.ok) throw new Error("missing");
    const text = await response.text();
    return { entry, text, chapters: parseSourceChapters(text) };
  } catch {
    return { entry, text: "", chapters: [] };
  }
}

function parseSourceChapters(text) {
  const chapters = [];
  const matches = [...text.matchAll(/^##\s+الفصل\s*(\d+)\s*[:：]?\s*(.+)$/gm)];
  matches.forEach((match, index) => {
    const start = match.index + match[0].length;
    const end = index + 1 < matches.length ? matches[index + 1].index : text.length;
    const body = text.slice(start, end);
    const facts = body
      .split("\n")
      .map((line) => line.replace(/^[>\s]*[-*]\s*/, "").replace(/^\d+\.\s*/, "").trim())
      .filter((line) =>
        line &&
        !/^#{1,6}\s/.test(line) &&
        !/^(المرحلة|الصف|الفرع|أهداف|خطة|شرح مبسط|مثال تدريبي|أسئلة تحقق)/.test(line) &&
        line.length >= 12 &&
        !line.includes("ارجع للكتاب المقرر")
      );
    chapters.push({ number: match[1], title: match[2].trim(), facts });
  });
  return chapters;
}

async function getAssistantReply(question) {
  const source = await loadSourceDocument();
  const chapterLabel = selectedQuizChapters.includes("all")
    ? "جميع الفصول"
    : selectedQuizChapters.map((chapter) => `الفصل ${chapter}`).join("، ");
  const contextLine = `${gradeLabel()} — مادة ${activeSubject.title} — ${chapterLabel}`;
  if (!source.text || source.chapters.length === 0) {
    return `${contextLine}: لا يتوفر نص فصل موثق في المشروع لهذه المادة حاليًا. لا يمكنني اختلاق إجابة؛ اربط نص الكتاب أو أضف مرجعاً نصياً موثقاً ثم أعد المحاولة.`;
  }

  const selectedNumbers = selectedQuizChapters.includes("all")
    ? source.chapters.map((chapter) => chapter.number)
    : selectedQuizChapters;
  const searchable = source.chapters
    .filter((chapter) => selectedNumbers.includes(chapter.number))
    .flatMap((chapter) => chapter.facts.map((fact) => ({ chapter, fact })));
  const words = question.trim().split(/\s+/).filter((word) => word.length >= 2);
  const matches = searchable
    .map((item) => ({
      ...item,
      score: words.reduce((count, word) => count + (item.fact.includes(word) ? 1 : 0), 0)
    }))
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3);

  if (matches.length === 0) {
    return `${contextLine}: لم يجد نص الكتاب الموثق عبارة مطابقة لسؤالك. أعد صياغته باستخدام عنوان الفصل أو مصطلح من النص، أو راجع مرجع الفصل دون الاعتماد على مصدر خارجي.`;
  }
  const answer = matches.map((item) => `• الفصل ${item.chapter.number} (${item.chapter.title}): ${item.fact}`).join("\n");
  return `${contextLine}\nنص المرجع فقط:\n${answer}`;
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
  if (!source.text || source.chapters.length === 0) return [];

  const chapters = selectedQuizChapters.includes("all")
    ? source.chapters
    : source.chapters.filter((chapter) => selectedQuizChapters.includes(chapter.number));
  const allTitles = source.chapters.map((chapter) => chapter.title);
  const allFacts = source.chapters.flatMap((chapter) => chapter.facts);
  const bank = [];

  for (const chapter of chapters) {
    const reference = `مرجع الفصل ${chapter.number}: ${chapter.title}`;
    const wrongTitles = allTitles.filter((title) => title !== chapter.title);
    if (wrongTitles.length >= 3) {
      const options = [chapter.title, wrongTitles[0], wrongTitles[1], wrongTitles[2]];
      bank.push([`أي عنوان ورد في الكتاب للفصل ${chapter.number}؟`, options, 0, reference]);
    }

    chapter.facts.slice(0, 5).forEach((fact, index) => {
      const otherFacts = allFacts.filter((item) => item !== fact);
      if (otherFacts.length < 3) return;
      const distractors = otherFacts.filter((item) => item.length >= 12).slice(index, index + 3);
      if (distractors.length < 3) return;
      const options = [fact, ...distractors].map((item) => item.length > 180 ? `${item.slice(0, 177)}…` : item);
      bank.push([`أي عبارة وردت نصاً في الفصل ${chapter.number} («${chapter.title}»)؟`, options, 0, reference]);
    });
  }

  return bank;
}

async function renderQuizSelection() {
  const source = await loadSourceDocument();
  const chapters = source.chapters;
  if (!source.text || chapters.length === 0) {
    tabContent.innerHTML = `
      <div class="resource-empty">
        <strong>لا يتوفر نص فصل موثق لهذه المادة في المشروع.</strong>
        <p>لن يُنشأ أي اختبار أو يُسجَّل أي نتيجة؛ اربط نصاً أو ملفًا موثقاً للكتاب المطلوب أولاً.</p>
      </div>
    `;
    return;
  }
  tabContent.innerHTML = `
    <div class="quiz-selection">
      <div class="quiz-selection-head">
        <div><p class="eyebrow">${escapeHtml(gradeLabel())}</p><h3>اختيار فصول الاختبار</h3></div>
        <small>${escapeHtml(activeSubject.title)}</small>
      </div>
      <p class="quiz-disclaimer">الأسئلة والأجوبة مُستخرجة حصراً من نص الفصل المرفق في المشروع، مع ذكر مرجع الفصل.</p>
      <div class="chapter-options">
        <label class="chapter-option"><input type="checkbox" name="quiz-chapter" value="all" ${selectedQuizChapters.includes("all") ? "checked" : ""} /><span>جميع الفصول</span></label>
        ${chapters.map((chapter) => `
          <label class="chapter-option"><input type="checkbox" name="quiz-chapter" value="${chapter.number}" ${selectedQuizChapters.includes(chapter.number) ? "checked" : ""} /><span>الفصل ${chapter.number} — ${escapeHtml(chapter.title)}</span></label>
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

async function startQuiz() {
  quizIndex = 0;
  quizAnswers = [];
  quizInProgress = true;
  document.querySelector("#dialogClose").disabled = true;
  document.querySelectorAll(".subject-tab").forEach((tab) => {
    if (tab.dataset.tab !== "quiz") tab.setAttribute("aria-disabled", "true");
  });
  quizQuestionCache = await getQuizQuestions();
  if (quizQuestionCache.length === 0) {
    quizInProgress = false;
    document.querySelector("#dialogClose").disabled = false;
    document.querySelectorAll(".subject-tab").forEach((tab) => tab.removeAttribute("aria-disabled"));
    tabContent.innerHTML = `
      <div class="resource-empty">
        <strong>لا يتوفر نص فصل موثق يتيح إنشاء اختبار لمادة ${escapeHtml(activeSubject.title)}.</strong>
        <p>لن يُسجَّل أي سؤال أو درجة حتى يكون النص الموثق متاحاً داخل المشروع للفصول المختارة.</p>
      </div>
    `;
    return;
  }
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
      <p class="quiz-disclaimer">مرجع الاختبار: ${escapeHtml(question[3] || chapterLabel)} — مصدره نص الكتاب الموثق في المشروع.</p>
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
  const questions = quizQuestionCache;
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
  const questions = quizQuestionCache;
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
      <p class="quiz-disclaimer">النتيجة مأخوذة من أسئلة نصية موثقة ضمن: ${escapeHtml(chapterLabel)}.</p>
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
  activeTab = "الكتب";
  document.querySelectorAll(".subject-tab").forEach((tab) => {
    tab.classList.toggle("active", tab.dataset.tab === "الكتب");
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

const dailyVerses = [
  "إِنَّ مَعَ الْعُسْرِ يُسْرًا",
  "وَقُلْ رَبِّ زِدْنِي عِلْمًا",
  "وَمَنْ يَتَّقِ اللَّهَ يَجْعَلْ لَهُ مَخْرَجًا",
  "فَإِنَّ مَعَ الْعُسْرِ يُسْرًا",
  "وَاللَّهُ مَعَ الصَّابِرِينَ",
  "يَرْفَعِ اللَّهُ الَّذِينَ آمَنُوا مِنْكُمْ وَالَّذِينَ أُوتُوا الْعِلْمَ دَرَجَاتٍ"
];

function renderDailyVerse() {
  const now = new Date();
  const dayNumber = Math.floor(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 86400000);
  document.querySelector("#dailyVerseText").textContent = dailyVerses[dayNumber % dailyVerses.length];
}

document.querySelector("#bottomHome").addEventListener("click", () => {
  document.querySelector("#bottomHome").classList.add("active");
  document.querySelector("#bottomQuiz").classList.remove("active");
  window.scrollTo({ top: 0, behavior: "smooth" });
});

document.querySelector("#bottomQuiz").addEventListener("click", () => {
  document.querySelector("#bottomQuiz").classList.add("active");
  document.querySelector("#bottomHome").classList.remove("active");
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
updateGrades();