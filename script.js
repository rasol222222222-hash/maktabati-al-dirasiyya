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
  ministerial: "الأسئلة الوزارية"
};

function renderTab() {
  if (!activeSubject) return;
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