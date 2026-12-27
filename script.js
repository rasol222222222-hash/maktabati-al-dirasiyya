const resources = [
  { title: "الرياضيات التطبيقية", author: "د. أحمد محمود", category: "رياضيات", pages: 286, color: "blue" },
  { title: "مبادئ علم الأحياء", author: "د. سارة العتيبي", category: "علوم", pages: 340, color: "green" },
  { title: "تاريخ الحضارات", author: "د. خالد المنصور", category: "تاريخ", pages: 412, color: "gold" },
  { title: "الفيزياء الأساسية", author: "د. نادر حسن", category: "علوم", pages: 320, color: "purple" },
  { title: "اللغة العربية وآدابها", author: "د. ليلى ناصر", category: "لغة", pages: 260, color: "red" },
  { title: "مقدمة في البرمجة", author: "م. عمر الفهد", category: "تقنية", pages: 295, color: "blue" }
];

const cards = document.querySelector("#cards");
const filters = document.querySelector("#filters");
const searchInput = document.querySelector("#searchInput");
const resultCount = document.querySelector("#resultCount");
const emptyState = document.querySelector("#emptyState");
const themeButton = document.querySelector("#themeButton");

let activeCategory = "الكل";

function renderFilters() {
  const categories = ["الكل", ...new Set(resources.map((item) => item.category))];
  filters.innerHTML = categories.map((category) =>
    `<button class="filter ${category === activeCategory ? "active" : ""}" type="button" data-category="${category}">${category}</button>`
  ).join("");
}

function renderResources() {
  const query = searchInput.value.trim().toLowerCase();
  const filtered = resources.filter((item) => {
    const matchesCategory = activeCategory === "الكل" || item.category === activeCategory;
    const matchesSearch = `${item.title} ${item.author} ${item.category}`.toLowerCase().includes(query);
    return matchesCategory && matchesSearch;
  });

  cards.innerHTML = filtered.map((item) => `
    <article class="card">
      <div class="cover ${item.color}" role="img" aria-label="${item.title}">${item.title}</div>
      <div class="card-content">
        <span class="card-category">${item.category}</span>
        <h3>${item.title}</h3>
        <p class="card-author">${item.author}</p>
        <div class="card-meta">
          <span>ترقيم: ${item.pages}</span>
          <span>${item.pages} صفحة</span>
        </div>
      </div>
    </article>
  `).join("");

  resultCount.textContent = `${filtered.length} ${filtered.length === 1 ? "مرجع" : "مراجع"}`;
  emptyState.hidden = filtered.length !== 0;
}

filters.addEventListener("click", (event) => {
  const button = event.target.closest("[data-category]");
  if (!button) return;
  activeCategory = button.dataset.category;
  renderFilters();
  renderResources();
});

searchInput.addEventListener("input", renderResources);

themeButton.addEventListener("click", () => {
  document.body.classList.toggle("dark");
  const isDark = document.body.classList.contains("dark");
  localStorage.setItem("library-theme", isDark ? "dark" : "light");
});

if (localStorage.getItem("library-theme") === "dark") {
  document.body.classList.add("dark");
}

renderFilters();
renderResources();
