let writingChart = null;

document.addEventListener("DOMContentLoaded", async () => {
    try {
        await initializeDatabase();
        await populateStoryYearFilter();
        await loadDashboard();
        setupDashboardButtons();
        setupPageNavigation();
        setupStoriesFilters();
    } catch (error) {
        console.error("خطأ أثناء تشغيل التطبيق:", error);
    }
});

async function populateStoryYearFilter() {
    const yearFilter = document.getElementById("story-year-filter");
    if (!yearFilter) return;

    const years = await getAll("years");
    const currentValue = yearFilter.value;

    yearFilter.innerHTML = '<option value="all">جميع السنوات</option>';

    years.sort((a, b) => a.year - b.year).forEach(year => {
        const option = document.createElement("option");
        option.value = String(year.year);
        option.textContent = year.year;
        yearFilter.appendChild(option);
    });

    yearFilter.value = currentValue || "all";
}
// =====================================
// تحميل لوحة التحكم
// =====================================

async function loadDashboard() {
    const years = await getAll("years");
    const stories = await getAll("stories");
    const projects = await getAll("projects");

  const selectedYear = getActiveYear(years);

    if (selectedYear) {
        displayYear(selectedYear, stories);
    }
displayYears(years, stories);
displayStories(stories);
    const nightProject = projects.find(
        project => project.id === "alf-layla"
    );

    const talesProject = projects.find(
        project => project.id === "fantasy-tales"
    );

    if (nightProject) displayNightProject(nightProject);
    if (talesProject) displayTalesProject(talesProject);

    displaySummary(stories, projects);
    displayStatistics(stories, projects);
}
// =====================================
// عرض جدول السنوات
// =====================================

function displayYears(years, stories) {
    const tableBody = document.getElementById("years-table-body");

    if (!tableBody) return;

    const activeYear = getActiveYear(years);

    tableBody.innerHTML = "";

    const sortedYears = [...years].sort(
        (a, b) => a.year - b.year
    );

    sortedYears.forEach(year => {
        const completed = stories.filter(
            story =>
                story.year === year.year &&
                story.status === "completed"
        ).length;

        let statusText = "";
        let statusClass = "";

        if (year.year === activeYear.year) {
            statusText = "";
            statusClass = "active";
        } else if (year.year < activeYear.year) {
            if (completed >= year.target) {
                statusText = "حقق الهدف";
                statusClass = "success";
            } else {
                statusText = "لم يحقق الهدف";
                statusClass = "failed";
            }
        } else {
            statusText = "لم تبدأ";
            statusClass = "upcoming";
        }

        const row = document.createElement("tr");

        if (year.year === activeYear.year) {
            row.classList.add("current-year-row");
        }

        row.innerHTML = `
            <td>${year.year}</td>
            <td>${year.type}</td>
            <td>${formatNumber(year.target)}</td>
            <td>${formatNumber(completed)}</td>
            <td>
                <span class="year-status ${statusClass}">
                    ${statusText}
                </span>
            </td>
        `;

        tableBody.appendChild(row);
    });
}
function displayStories(stories) {
    const tableBody = document.getElementById("stories-table-body");
    const countElement = document.getElementById("stories-count");
    const emptyMessage = document.getElementById("stories-empty-message");

    if (!tableBody) return;

    const search = document.getElementById("story-search");
    const yearFilter = document.getElementById("story-year-filter");
    const statusFilter = document.getElementById("story-status-filter");

    const searchValue = search.value.trim().toLowerCase();
    const selectedYear = yearFilter.value;
    const selectedStatus = statusFilter.value;

    const filteredStories = stories.filter(story => {
        const matchesSearch =
            story.title.toLowerCase().includes(searchValue) ||
            (story.alternateTitles || []).some(title =>
                title.toLowerCase().includes(searchValue)
            );

        const matchesYear =
            selectedYear === "all" ||
            String(story.year) === selectedYear;

        const matchesStatus =
            selectedStatus === "all" ||
            story.status === selectedStatus;

        return matchesSearch && matchesYear && matchesStatus;
    });

    tableBody.innerHTML = "";

    countElement.textContent = `${filteredStories.length} من ${stories.length} قصة`;
    emptyMessage.hidden = filteredStories.length > 0;

if (filteredStories.length === 0) {
    emptyMessage.textContent = stories.length === 0
        ? "لا توجد قصص مسجلة حتى الآن."
        : "لا توجد قصص تطابق عوامل البحث والتصفية.";
}

    const statusLabels = {
        writing: "قيد الكتابة",
        completed: "مكتملة",
        postponed: "مؤجلة"
    };

    filteredStories.forEach(story => {
        const row = document.createElement("tr");

       const values = [
    story.title,
    story.year,
    story.type,
    formatNumber(story.words),
    statusLabels[story.status] || story.status
];

values.forEach(value => {
    const cell = document.createElement("td");
    cell.textContent = value ?? "";
    row.appendChild(cell);
});

// زر التعديل
const actionsCell = document.createElement("td");

const editButton = document.createElement("button");
editButton.textContent = "تعديل";
editButton.className = "edit-story-button";
editButton.dataset.id = story.id;

actionsCell.appendChild(editButton);
row.appendChild(actionsCell);

        tableBody.appendChild(row);
    });
}

function setupStoriesFilters() {
    const search = document.getElementById("story-search");
    const yearFilter = document.getElementById("story-year-filter");
    const statusFilter = document.getElementById("story-status-filter");

    search.addEventListener("input", loadStoriesPage);
    yearFilter.addEventListener("change", loadStoriesPage);
    statusFilter.addEventListener("change", loadStoriesPage);
}

async function loadStoriesPage() {
    const stories = await getAll("stories");
    displayStories(stories);
}
// =====================================
// التنقل بين الصفحات
// =====================================

function setupPageNavigation() {
    const links = document.querySelectorAll(".nav-link[data-page]");
    const pages = document.querySelectorAll(".page-view");

    links.forEach(link => {
        link.addEventListener("click", async event => {
            event.preventDefault();

            const pageName = link.dataset.page;

            pages.forEach(page => {
                page.hidden = page.id !== `page-${pageName}`;
            });

            links.forEach(item => {
                item.classList.toggle("active", item === link);
            });

            // تحديث رسم الإحصائيات عند فتح الصفحة
            if (pageName === "statistics") {
                const yearFilter = document.getElementById("stats-year-filter");

                // تعبئة قائمة السنوات عند أول زيارة
                if (yearFilter.options.length === 1) {
                    const years = await getAll("years");

                    years.sort((a, b) => a.year - b.year).forEach(year => {
                        const option = document.createElement("option");
                        option.value = String(year.year);
                        option.textContent = year.year;
                        yearFilter.appendChild(option);
                    });
                }

                const stories = await getAll("stories");

                displayWritingChart(stories, yearFilter.value);
            }
        });
    });

    // تحديث الرسم عند تغيير السنة
    document.getElementById("stats-year-filter")
        .addEventListener("change", async event => {
            const stories = await getAll("stories");
            displayWritingChart(stories, event.target.value);
        });
}
// تحديد السنة النشطة في المشروع
function getActiveYear(years) {
    const sortedYears = [...years].sort((a, b) => a.year - b.year);
    const currentYear = new Date().getFullYear();

    return (
        sortedYears.find(item => item.year === currentYear) ||
        sortedYears.filter(item => item.year < currentYear).at(-1) ||
        sortedYears[0]
    );
}

// =====================================
// عرض بيانات السنة
// =====================================

function displayYear(year, stories) {
    const yearStories = stories.filter(
        story => story.year === year.year
    );

    const completedStories = yearStories.filter(
        story => story.status === "completed"
    );

    const totalWords = yearStories.reduce(
        (sum, story) => sum + (Number(story.words) || 0),
        0
    );

    const completed = completedStories.length;
    const remaining = Math.max(0, year.target - completed);

    const percentage = year.target > 0
        ? Math.min(100, completed / year.target * 100)
        : 0;

    setText("current-year", year.year);
    setText("year-type", year.type);
    setText("year-completed", completed);
    setText("year-target", `/ ${formatNumber(year.target)}`);
    setText("year-words", formatNumber(totalWords));
    setText("year-percentage", `${percentage.toFixed(1)}%`);
    setText("year-remaining", `${formatNumber(remaining)} ${year.type}`);

    setProgress("year-progress", percentage);
}


// =====================================
// عرض ألف ليلة وعشر
// =====================================

function displayNightProject(project) {
    const completed = Number(project.completed) || 0;
    const target = Number(project.target) || 1110;
    const words = Number(project.totalWords) || 0;

    const percentage = Math.min(100, completed / target * 100);

    setText("nights-completed", formatNumber(completed));
    setText("nights-target", `/ ${formatNumber(target)}`);
    setText("nights-words", formatNumber(words));

    setProgress("nights-progress", percentage);

    const startElement = document.getElementById("nights-start");
    const endElement = document.getElementById("nights-end");

    if (project.startDate) {
        const startDate = new Date(`${project.startDate}T00:00:00`);

        startElement.textContent = formatDate(startDate);

        const remaining = Math.max(0, target - completed);
        const expectedEnd = new Date();

        expectedEnd.setDate(expectedEnd.getDate() + remaining);

        endElement.textContent = formatDate(expectedEnd);
    } else {
        startElement.textContent = "لم يحدد بعد";
        endElement.textContent = "بانتظار البداية";
    }

    const completeButton = document.getElementById("complete-night-button");
    const undoButton = document.getElementById("undo-night-button");

    completeButton.disabled = completed >= target;

    if (undoButton) {
        undoButton.disabled = completed === 0;
    }
}


// =====================================
// عرض الحكايات الخيالية
// =====================================

function displayTalesProject(project) {
    const completed = Number(project.completed) || 0;
    const target = project.target === null
        ? null
        : Number(project.target);

    const percentage = target > 0
        ? Math.min(100, completed / target * 100)
        : 0;

    setText("tales-completed", formatNumber(completed));

    if (target === null) {
        setText("tales-target", "");
        setText("tales-goal-description", "لم يتم تحديد هدف بعد");
    } else {
        setText("tales-target", `/ ${formatNumber(target)}`);

        setText(
            "tales-goal-description",
            `المتبقي ${formatNumber(Math.max(0, target - completed))} حكاية`
        );
    }

    setProgress("tales-progress", percentage);
}


// =====================================
// الملخص العام
// =====================================

function displaySummary(stories, projects) {
    const completedStories = stories.filter(
        story => story.status === "completed"
    );

    const storyWords = stories.reduce(
        (sum, story) => sum + (Number(story.words) || 0),
        0
    );

    const projectWords = projects.reduce(
        (sum, project) => sum + (Number(project.totalWords) || 0),
        0
    );

    setText("summary-stories", completedStories.length);
    setText("summary-words", formatNumber(storyWords + projectWords));
}


// =====================================
// ربط الأزرار والنوافذ
// =====================================

function setupDashboardButtons() {
    const storyDialog = document.getElementById("story-dialog");
    const nightDialog = document.getElementById("night-dialog");
    const taleDialog = document.getElementById("tale-dialog");

// استيراد النسخة الاحتياطية
const importButton = document.getElementById("import-backup-button");
const importFile = document.getElementById("import-backup-file");

importButton.addEventListener("click", () => {
    importFile.click();
});

importFile.addEventListener("change", async () => {
    const file = importFile.files[0];

    if (!file) return;

    await importBackup(file);

    importFile.value = "";
});

    // أزرار إعدادات المشاريع
document.getElementById("night-settings-button").addEventListener("click", openNightSettings);

document.getElementById("tales-settings-button").addEventListener("click", openTalesSettings);

// نماذج إعدادات المشاريع
document.getElementById("night-settings-form").addEventListener("submit", saveNightSettings);

document.getElementById("tales-settings-form").addEventListener("submit", saveTalesSettings);

document.querySelector('[name="noTarget"]').addEventListener("change", (event) => {
    document.querySelector('#tales-settings-form [name="target"]').disabled = event.target.checked;
});

   document.getElementById("add-story-button").addEventListener("click", () => {
    const form = document.getElementById("story-form");

    form.reset();
    form.elements.storyId.value = "";

    document.getElementById("story-dialog-title").textContent = "إضافة قصة";

    storyDialog.showModal();
});

    // أزرار تعديل القصص
document.getElementById("stories-table-body").addEventListener("click", async (event) => {
    const editButton = event.target.closest(".edit-story-button");

    if (!editButton) return;

    const storyId = Number(editButton.dataset.id);
    const stories = await getAll("stories");
    const story = stories.find(item => item.id === storyId);

    if (!story) return;

    const form = document.getElementById("story-form");

    form.elements.storyId.value = story.id;
    form.elements.title.value = story.title;
    form.elements.alternateTitles.value = (story.alternateTitles || []).join("، ");
    form.elements.words.value = story.words;
    form.elements.date.value = story.date || "";
    form.elements.status.value = story.status;

    document.getElementById("story-dialog-title").textContent = "تعديل قصة";

    storyDialog.showModal();
});
    document.getElementById("complete-night-button").addEventListener("click", () => {
        nightDialog.showModal();
    });

    document.getElementById("add-tale-button").addEventListener("click", () => {
        taleDialog.showModal();
    });

    document.getElementById("undo-night-button").addEventListener("click", undoLastNight);

    // أزرار الإلغاء
    document.querySelectorAll("[data-close]").forEach(button => {
        button.addEventListener("click", () => {
            document.getElementById(button.dataset.close).close();
        });
    });

    // نماذج الإدخال
    document.getElementById("story-form").addEventListener("submit", saveStory);
    document.getElementById("night-form").addEventListener("submit", saveNight);
    document.getElementById("tale-form").addEventListener("submit", saveTale);

    // التصدير
    document.getElementById("export-backup-button")
    .addEventListener("click", exportBackup);
}


// =====================================
// حفظ قصة سنوية
// =====================================

async function saveStory(event) {
    event.preventDefault();

    const form = event.currentTarget;
    const data = new FormData(form);

    const storyId = Number(data.get("storyId"));
    const isEditing = Boolean(storyId);

    let existingStory = null;

    if (isEditing) {
        const stories = await getAll("stories");
        existingStory = stories.find(story => story.id === storyId);

        if (!existingStory) return;
    }

    const years = await getAll("years");
    const activeYear = getActiveYear(years);

    if (!isEditing && !activeYear) return;

    const status = data.get("status");

    const alternateTitles = String(data.get("alternateTitles") || "")
        .split(/[,،]/)
        .map(title => title.trim())
        .filter(Boolean);

    const story = {
        ...(existingStory || {}),
        ...(isEditing
            ? {
                id: existingStory.id,
                year: existingStory.year,
                type: existingStory.type
            }
            : {
                year: activeYear.year,
                type: activeYear.type
            }),
        title: String(data.get("title")).trim(),
        alternateTitles,
        words: Number(data.get("words")) || 0,
        date: data.get("date") || null,
        status
    };

    if (status === "completed" && !story.date) {
        story.date = getToday();
    }

    if (isEditing) {
        await updateRecord("stories", story);
    } else {
        await addRecord("stories", story);
    }

    form.reset();
    document.getElementById("story-dialog-title").textContent = "إضافة قصة";
    document.getElementById("story-dialog").close();

    await loadDashboard();
}


// =====================================
// تسجيل ليلة مكتملة
// =====================================

async function saveNight(event) {
    event.preventDefault();

    const form = event.currentTarget;
    const data = new FormData(form);

    const project = await getById("projects", "alf-layla");

    if (!project || project.completed >= project.target) return;

    const today = getToday();
    const words = Number(data.get("words")) || 0;

    await addRecord("nights", {
        projectId: "alf-layla",
        date: today,
        words
    });

    project.completed = (Number(project.completed) || 0) + 1;
    project.totalWords = (Number(project.totalWords) || 0) + words;

    if (!project.startDate) {
        project.startDate = today;
    }

    await updateRecord("projects", project);

    form.reset();
    document.getElementById("night-dialog").close();

    await loadDashboard();
}


// =====================================
// التراجع عن آخر ليلة
// =====================================

async function undoLastNight() {
    const confirmed = confirm("هل تريدين التراجع عن آخر ليلة مسجلة؟");

    if (!confirmed) return;

    const nights = await getAll("nights");

    const projectNights = nights
        .filter(night => night.projectId === "alf-layla")
        .sort((a, b) => b.id - a.id);

    if (projectNights.length === 0) return;

    const lastNight = projectNights[0];

    const project = await getById("projects", "alf-layla");

    if (!project) return;

    await deleteRecord("nights", lastNight.id);

    project.completed = Math.max(0, project.completed - 1);

    project.totalWords = Math.max(
        0,
        project.totalWords - (Number(lastNight.words) || 0)
    );

    await updateRecord("projects", project);

    await loadDashboard();
}


// =====================================
// حفظ حكاية خيالية
// =====================================

async function saveTale(event) {
    event.preventDefault();

    const form = event.currentTarget;
    const data = new FormData(form);

    const project = await getById("projects", "fantasy-tales");

    if (!project) return;

    if (!Array.isArray(project.tales)) {
        project.tales = [];
    }

    const tale = {
        id: crypto.randomUUID(),
        title: String(data.get("title")).trim(),
        words: Number(data.get("words")) || 0,
        date: data.get("date") || getToday()
    };

    project.tales.push(tale);
    project.completed = project.tales.length;
    project.totalWords = (Number(project.totalWords) || 0) + tale.words;

    await updateRecord("projects", project);

    form.reset();
    document.getElementById("tale-dialog").close();

    await loadDashboard();
}


// =====================================
// أدوات مساعدة
// =====================================

function setText(id, value) {
    const element = document.getElementById(id);

    if (element) {
        element.textContent = value;
    }
}

function setProgress(id, percentage) {
    const element = document.getElementById(id);

    if (element) {
        element.style.width =
            `${Math.min(100, Math.max(0, percentage))}%`;
    }
}

function formatNumber(number) {
    return Number(number).toLocaleString("en-US");
}

function formatDate(date) {
    return date.toLocaleDateString("ar-SA", {
        year: "numeric",
        month: "long",
        day: "numeric"
    });
}

function getToday() {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, "0");
    const day = String(now.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
}

async function openNightSettings() {
    const project = await getById("projects", "alf-layla");

    if (!project) return;

    const form = document.getElementById("night-settings-form");

    form.elements.startDate.value = project.startDate || "";

    document.getElementById("night-settings-dialog").showModal();
}


async function saveNightSettings(event) {
    event.preventDefault();

    const form = event.currentTarget;
    const project = await getById("projects", "alf-layla");

    if (!project) return;

    project.startDate = form.elements.startDate.value || null;

    await updateRecord("projects", project);

    document.getElementById("night-settings-dialog").close();

    await loadDashboard();
}

async function openTalesSettings() {
    const project = await getById("projects", "fantasy-tales");

    if (!project) return;

    const form = document.getElementById("tales-settings-form");

    form.elements.target.value =
        project.target === null ? "" : project.target;

    form.elements.noTarget.checked = project.target === null;

    form.elements.target.disabled = project.target === null;

    document.getElementById("tales-settings-dialog").showModal();
}


async function saveTalesSettings(event) {
    event.preventDefault();

    const form = event.currentTarget;
    const project = await getById("projects", "fantasy-tales");

    if (!project) return;

    const noTarget = form.elements.noTarget.checked;
    const targetValue = form.elements.target.value;

    if (!noTarget && (!targetValue || Number(targetValue) < 1)) {
        alert("أدخلي هدفًا صحيحًا، أو اختاري عدم تحديد هدف.");
        return;
    }

    project.target = noTarget ? null : Number(targetValue);

    await updateRecord("projects", project);

    document.getElementById("tales-settings-dialog").close();

    await loadDashboard();
}

// ================
// الاحصائيات
// ===============
function displayStatistics(stories, projects) {
    // إجمالي كلمات القصص السنوية
    const storiesWords = stories.reduce(
        (total, story) => total + (Number(story.words) || 0),
        0
    );

    // إجمالي كلمات المشاريع الجانبية
    const projectsWords = projects.reduce(
        (total, project) => total + (Number(project.totalWords) || 0),
        0
    );

    const totalWords = storiesWords + projectsWords;
    const totalStories = stories.length;

    const averageWords = totalStories > 0
        ? Math.round(storiesWords / totalStories)
        : 0;

    document.getElementById("stats-total-words").textContent =
        formatNumber(totalWords);

    document.getElementById("stats-total-stories").textContent =
        formatNumber(totalStories);

    document.getElementById("stats-average-words").textContent =
        formatNumber(averageWords);
}

function displayWritingChart(stories, selectedYear = "all") {
    const canvas = document.getElementById("writing-chart");
    if (!canvas) return;

    let filteredStories = stories;

    if (selectedYear !== "all") {
        filteredStories = stories.filter(
            story => String(story.year) === selectedYear
        );
    }

    const groupedStories = {};

    filteredStories.forEach(story => {
        const label = selectedYear === "all"
            ? String(story.year)
            : story.title;

        groupedStories[label] =
            (groupedStories[label] || 0) + (Number(story.words) || 0);
    });

    const labels = Object.keys(groupedStories);
    const values = Object.values(groupedStories);

    if (writingChart) {
        writingChart.destroy();
    }

    writingChart = new Chart(canvas, {
        type: "line",
        data: {
            labels,
            datasets: [{
                label: "عدد الكلمات",
                data: values,
                borderColor: "#69d6d6",
                backgroundColor: "rgba(105, 214, 214, 0.12)",
                borderWidth: 2,
                tension: 0.3,
                fill: true,
                pointRadius: 4,
                pointBackgroundColor: "#69d6d6"
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    display: false
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: {
                        precision: 0
                    }
                }
            }
        }
    });
}

async function exportBackup() {
    const db = await openDB();

    const storeNames = [
        "years",
        "stories",
        "projects",
        "nights",
        "settings"
    ];

    const transaction = db.transaction(storeNames, "readonly");

    const backup = {
        app: "WritingDashboard",
        version: 1,
        exportedAt: new Date().toISOString(),
        data: {}
    };

    const requests = storeNames.map(storeName => {
        return new Promise((resolve, reject) => {
            const request = transaction
                .objectStore(storeName)
                .getAll();

            request.onsuccess = () => {
                backup.data[storeName] = request.result;
                resolve();
            };

            request.onerror = () => reject(request.error);
        });
    });

    await Promise.all(requests);

    const json = JSON.stringify(backup, null, 2);
    const blob = new Blob([json], {
        type: "application/json"
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = `writing-dashboard-backup-${getToday()}.json`;

    link.click();

    URL.revokeObjectURL(url);
}

// الاستيراد
async function importBackup(file) {
    try {
        const text = await file.text();
        const backup = JSON.parse(text);

        const storeNames = [
            "years",
            "stories",
            "projects",
            "nights",
            "settings"
        ];

        // التحقق من النسخة الاحتياطية
        if (
            backup.app !== "WritingDashboard" ||
            backup.version !== 1 ||
            !backup.data
        ) {
            alert("ملف النسخة الاحتياطية غير صالح.");
            return;
        }

        const isValid = storeNames.every(storeName =>
            Array.isArray(backup.data[storeName])
        );

        if (!isValid) {
            alert("النسخة الاحتياطية غير مكتملة.");
            return;
        }

        const confirmed = confirm(
            "سيتم استبدال جميع البيانات الحالية ببيانات النسخة الاحتياطية. هل تريدين المتابعة؟"
        );

        if (!confirmed) return;

        const db = await openDB();
        const transaction = db.transaction(storeNames, "readwrite");

        storeNames.forEach(storeName => {
            const store = transaction.objectStore(storeName);

            store.clear();

            backup.data[storeName].forEach(record => {
                store.put(record);
            });
        });

        await new Promise((resolve, reject) => {
            transaction.oncomplete = resolve;
            transaction.onerror = () => reject(transaction.error);
            transaction.onabort = () => reject(transaction.error);
        });

        await loadDashboard();

        alert("تمت استعادة النسخة الاحتياطية بنجاح.");

    } catch (error) {
        console.error("خطأ أثناء استعادة النسخة الاحتياطية:", error);
        alert("تعذرت استعادة النسخة الاحتياطية.");
    }
}