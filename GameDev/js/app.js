
const engineDialog = document.getElementById("engine-dialog");
const engineForm = document.getElementById("engine-form");
const libraryContainer = document.getElementById("library-engines-container");

let selectedImage = null;
let currentImage = null;
let activeYearData = null;

const yearEngineDialog = document.getElementById("year-engine-dialog");
const yearEngineForm = document.getElementById("year-engine-form");
const yearEngineSelect = document.getElementById("year-engine-select");

// فتح نافذة اختيار محرك للسنة
async function openYearEngineDialog() {
    const engines = await getAllEngines();

    yearEngineSelect.innerHTML = `
        <option value="">اختاري محركًا</option>
    `;

    engines.forEach(engine => {
        const option = document.createElement("option");
        option.value = engine.id;
        option.textContent = engine.name;

        yearEngineSelect.appendChild(option);
    });

    if (engines.length === 0) {
        alert("أضيفي محركًا واحدًا على الأقل إلى المكتبة من الإعدادات أولًا.");
        return;
    }

    yearEngineForm.reset();
    document.getElementById("year-engine-preview").innerHTML = "";

    yearEngineDialog.showModal();
}


// إضافة المحرك المختار إلى السنة النشطة
yearEngineForm.addEventListener("submit", async event => {
    event.preventDefault();

    if (!activeYearData || activeYearData.status !== "active") {
        alert("لا توجد سنة نشطة لإضافة المحرك إليها.");
        return;
    }

    const engineId = Number(yearEngineSelect.value);
    const target = Number(
        document.getElementById("year-engine-target").value
    );

    if (!engineId || !Number.isInteger(target) || target < 1) {
        alert("اختاري محركًا وحددي هدفًا صحيحًا.");
        return;
    }

    // منع تكرار المحرك
    const alreadyAdded = activeYearData.engines.some(
        engine => engine.id === engineId
    );

    if (alreadyAdded) {
        alert("هذا المحرك مضاف بالفعل إلى السنة.");
        return;
    }

    // الحد الأقصى ثلاثة محركات
    if (activeYearData.engines.length >= 3) {
        alert("لا يمكن إضافة أكثر من ثلاثة محركات للسنة الواحدة.");
        return;
    }

    const libraryEngines = await getAllEngines();

    const selectedEngine = libraryEngines.find(
        engine => engine.id === engineId
    );

    if (!selectedEngine) {
        alert("لم يتم العثور على المحرك في المكتبة.");
        return;
    }

    activeYearData.engines.push({
        id: selectedEngine.id,
        name: selectedEngine.name,
        image: selectedEngine.image || null,
        target: target,
        completed: 0
    });

    await saveYear(activeYearData);

    yearEngineDialog.close();

    alert("تمت إضافة المحرك إلى السنة بنجاح.");
});

function renderYearEngines() {
    const container = document.getElementById("engines-container");

    if (!activeYearData) {
    container.innerHTML = `
        <p class="empty-message">
            لا توجد سنة نشطة حاليًا.
        </p>
    `;
    return;
}

if (activeYearData.engines.length === 0) {
    container.innerHTML = `
        <p class="empty-message">
            لم تتم إضافة أي محركات لهذه السنة بعد.
        </p>
    `;
    return;
}

    container.innerHTML = activeYearData.engines.map(engine => {
        const completed = engine.completed || 0;
        const remaining = Math.max(engine.target - completed, 0);
        const percentage = Math.min(
            (completed / engine.target) * 100,
            100
        );

        const isComplete = completed >= engine.target;
        const imageURL = getImageURL(engine.image);

        return `
            <article class="year-engine-card ${isComplete ? "complete" : ""}">

                
<div class="year-engine-header">
    ${
        imageURL
            ? `<img src="${imageURL}" class="year-engine-image" alt="">`
            : `<div class="year-engine-image"></div>`
    }

    <h3>${escapeHTML(engine.name)}</h3>

    <div class="year-engine-management">
        <button data-action="edit" data-id="${engine.id}" title="تعديل الهدف">✎</button>
        <button data-action="delete" data-id="${engine.id}" title="حذف المحرك">🗑</button>
    </div>
</div>


                <p class="year-engine-count">
                    متبقي <strong>${remaining}</strong> من ${engine.target} ألعاب
                </p>

                <div class="year-engine-progress">
                    <div style="width: ${percentage}%"></div>
                </div>

                
<div class="year-engine-actions">
    <button data-action="increase" data-id="${engine.id}" title="زيادة لعبة">
        +1
    </button>

    <button data-action="decrease" data-id="${engine.id}" title="إنقاص لعبة">
        −1
    </button>

   
</div>


            </article>
        `;
    }).join("");
}

// عرض جدول السنوات
async function renderYearsTable() {
    const tbody = document.getElementById("years-table-body");
    const allYears = await getAllYears();

    const activeYear = allYears.find(
        item => item.status === "active"
    ) || activeYearData;

    if (!activeYear) return;

    const activeYearNumber = activeYear.year;

    const savedYears = allYears.map(item => item.year);

    const firstYear = savedYears.length
        ? Math.min(...savedYears, activeYearNumber)
        : activeYearNumber;

    const lastYear = Math.max(
        activeYearNumber + 5,
        ...savedYears
    );

    const years = [];

    for (let year = firstYear; year <= lastYear; year++) {
        const yearData = allYears.find(item => item.year === year);

        const status = yearData?.status ||
            (year < activeYearNumber ? "archived" : "planned");

        const engines = yearData?.engines || [];

        years.push(`
            <tr class="year-${status}">
                <td>${year}</td>
                <td>${yearData?.age ?? "—"}</td>

                ${[0, 1, 2].map(index => {
                    const engine = engines[index];

                    return `
                        <td>
                            ${engine
                                ? `${escapeHTML(engine.name)} — ${engine.target}`
                                : "—"
                            }
                        </td>
                    `;
                }).join("")}

                <td>
                    <button
                        class="years-actions-btn"
                        data-year="${year}"
                        title="الإجراءات"
                        type="button"
                    >⋯</button>
                </td>
            </tr>
        `);
    }

    tbody.innerHTML = years.join("");
}

// قائمة إجراءات السنوات
const yearActionsMenu = document.getElementById("year-actions-menu");
let selectedYear = null;

document.getElementById("years-table-body").addEventListener("click", event => {
    const button = event.target.closest(".years-actions-btn");

    if (!button) {
        yearActionsMenu.hidden = true;
        return;
    }

    selectedYear = Number(button.dataset.year);

    const row = button.closest("tr");

    let actions = "";

    if (row.classList.contains("year-planned")) {
        actions = `
            <button data-action="edit-year">تعديل الخطة</button>
            <button data-action="activate-year">اعتماد السنة</button>
        `;
    } else if (row.classList.contains("year-active")) {
        actions = `
            <button data-action="archive-year">إنهاء السنة وأرشفتها</button>
        `;
    }

    if (!actions) {
        yearActionsMenu.hidden = true;
        return;
    }

    yearActionsMenu.innerHTML = actions;

    const rect = button.getBoundingClientRect();

    yearActionsMenu.style.top =
        `${rect.bottom + window.scrollY + 5}px`;

    yearActionsMenu.style.left =
        `${rect.left + window.scrollX}px`;

    yearActionsMenu.hidden = false;
});

// إغلاق القائمة عند الضغط خارجها
document.addEventListener("click", event => {
    if (
        !event.target.closest("#year-actions-menu") &&
        !event.target.closest(".years-actions-btn")
    ) {
        yearActionsMenu.hidden = true;
    }
});

// نافذة تعديل خطة السنة
const editYearDialog = document.getElementById("edit-year-dialog");
const editYearForm = document.getElementById("edit-year-form");

let editingYear = null;

// فتح نافذة تعديل الخطة
async function openEditYearDialog(year) {
    editingYear = await getYear(year) || createYearData(year, "planned");

    const libraryEngines = await getAllEngines();

    document.getElementById("edit-year-age").value =
        editingYear.age ?? "";

    for (let i = 1; i <= 3; i++) {
        const select = document.getElementById(`edit-year-engine-${i}`);
        const targetInput = document.getElementById(`edit-year-target-${i}`);

        select.innerHTML = `
            <option value="">بدون محرك</option>
            ${libraryEngines.map(engine => `
                <option value="${engine.id}">
                    ${escapeHTML(engine.name)}
                </option>
            `).join("")}
        `;

        const savedEngine = editingYear.engines[i - 1];

        select.value = savedEngine?.id ?? "";
        targetInput.value = savedEngine?.target ?? "";
    }

    editYearDialog.showModal();
}

// فتح النافذة من قائمة الإجراءات
yearActionsMenu.addEventListener("click", event => {
    const button = event.target.closest('[data-action="edit-year"]');

    if (!button || selectedYear === null) return;

    const year = selectedYear;

    yearActionsMenu.hidden = true;
    openEditYearDialog(year);
});

// اعتماد سنة مخطط لها
yearActionsMenu.addEventListener("click", async event => {
    const button = event.target.closest(
        '[data-action="activate-year"]'
    );

    if (!button || selectedYear === null) return;

    const yearNumber = selectedYear;
    yearActionsMenu.hidden = true;

    const years = await getAllYears();

    const targetYear = years.find(
        item => item.year === yearNumber
    );

    if (!targetYear || targetYear.status !== "planned") {
        alert("تعذر العثور على السنة المخطط لها.");
        return;
    }

    // التحقق من عدم وجود سنة نشطة أخرى
    const currentActiveYear = years.find(
        item => item.status === "active"
    );

    if (currentActiveYear) {
        alert(
            `لا يمكن اعتماد سنة ${yearNumber} لأن سنة ${currentActiveYear.year} ما زالت نشطة.\n\nأنهي السنة النشطة وأرشفيها أولًا.`
        );
        return;
    }

    // اعتماد السنة
    targetYear.status = "active";

    await saveYear(targetYear);

    YEAR = yearNumber;
    activeYearData = targetYear;
console.log("السنة النشطة بعد الاعتماد:", activeYearData);
    // تحديث الرئيسية وجدول السنوات
    updateYearProgress();
    renderYearEngines();
    await renderYearsTable();

    alert(`تم اعتماد سنة ${yearNumber} بنجاح.`);
});
// إنهاء السنة النشطة وأرشفتها
yearActionsMenu.addEventListener("click", async event => {
    const button = event.target.closest(
        '[data-action="archive-year"]'
    );

    if (!button || selectedYear === null) return;

    const yearNumber = selectedYear;
    yearActionsMenu.hidden = true;

    const yearData = await getYear(yearNumber);

    if (!yearData || yearData.status !== "active") {
        alert("تعذر العثور على السنة النشطة.");
        return;
    }

    const confirmed = confirm(
        `هل تريدين إنهاء سنة ${yearNumber} وأرشفتها؟\n\nستبقى جميع بيانات السنة محفوظة، ولن يتم اعتماد سنة جديدة تلقائيًا.`
    );

    if (!confirmed) return;

    yearData.status = "archived";

    await saveYear(yearData);

    activeYearData = null;

    await renderYearsTable();

    alert(`تمت أرشفة سنة ${yearNumber} بنجاح.`);
});
// حفظ الخطة
editYearForm.addEventListener("submit", async event => {
    event.preventDefault();

    if (!editingYear) return;

    const ageValue = document.getElementById("edit-year-age").value;

    const age = ageValue === "" ? null : Number(ageValue);

    if (age !== null && (!Number.isInteger(age) || age < 1)) {
        alert("أدخلي عمرًا صحيحًا.");
        return;
    }

    const engines = [];
    const selectedIds = [];

    for (let i = 1; i <= 3; i++) {
        const engineId = Number(
            document.getElementById(`edit-year-engine-${i}`).value
        );

        const target = Number(
            document.getElementById(`edit-year-target-${i}`).value
        );

        if (!engineId) continue;

        if (!Number.isInteger(target) || target < 1) {
            alert("حددي هدفًا صحيحًا لكل محرك مختار.");
            return;
        }

        if (selectedIds.includes(engineId)) {
            alert("لا يمكن اختيار المحرك نفسه أكثر من مرة.");
            return;
        }

        selectedIds.push(engineId);

        const libraryEngine = (await getAllEngines()).find(
            engine => engine.id === engineId
        );

        if (!libraryEngine) {
            alert("تعذر العثور على أحد المحركات في المكتبة.");
            return;
        }

        const previousEngine = editingYear.engines.find(
            engine => engine.id === engineId
        );

        engines.push({
            id: libraryEngine.id,
            name: libraryEngine.name,
            image: libraryEngine.image || null,
            target,
            completed: previousEngine?.completed || 0
        });
    }

    editingYear.age = age;
    editingYear.engines = engines;

    await saveYear(editingYear);

    editYearDialog.close();
    await renderYearsTable();
});

// إلغاء تعديل الخطة
document.getElementById("cancel-edit-year").addEventListener("click", () => {
    editYearDialog.close();
});

// تحديث عدد الألعاب المنجزة
document.getElementById("engines-container").addEventListener("click", async event => {
    const button = event.target.closest("button[data-action]");

    if (!button) return;

    const engineId = Number(button.dataset.id);
    const action = button.dataset.action;

    const engine = activeYearData.engines.find(
        item => item.id === engineId
    );

    if (!engine) return;
if (action === "delete") {
    const confirmed = confirm(
        `هل تريدين حذف محرك ${engine.name} من هذه السنة؟`
    );

    if (!confirmed) return;

    activeYearData.engines = activeYearData.engines.filter(
        item => item.id !== engineId
    );

    await saveYear(activeYearData);
    renderYearEngines();
    return;
}
    if (action === "increase") {
        engine.completed = (engine.completed || 0) + 1;
    }

    if (action === "decrease") {
        engine.completed = Math.max(
            (engine.completed || 0) - 1,
            0
        );
    }

    await saveYear(activeYearData);

    renderYearEngines();
});


const editTargetDialog = document.getElementById("edit-target-dialog");
const editTargetForm = document.getElementById("edit-target-form");

let editingEngineId = null;

// فتح نافذة تعديل الهدف
document.getElementById("engines-container").addEventListener("click", event => {
    const button = event.target.closest('button[data-action="edit"]');

    if (!button) return;

    editingEngineId = Number(button.dataset.id);

    const engine = activeYearData.engines.find(
        item => item.id === editingEngineId
    );

    if (!engine) return;

    document.getElementById("edit-target-value").value = engine.target;

    editTargetDialog.showModal();
});

// حفظ الهدف الجديد
editTargetForm.addEventListener("submit", async event => {
    event.preventDefault();

    const newTarget = Number(
        document.getElementById("edit-target-value").value
    );

    if (!Number.isInteger(newTarget) || newTarget < 1) {
        alert("أدخلي هدفًا صحيحًا.");
        return;
    }

    const engine = activeYearData.engines.find(
        item => item.id === editingEngineId
    );

    if (!engine) return;

    engine.target = newTarget;

    await saveYear(activeYearData);

    editTargetDialog.close();
    renderYearEngines();
});

// إلغاء التعديل
document.getElementById("cancel-edit-target").addEventListener("click", () => {
    editTargetDialog.close();
});

// زر إدارة المحركات في الرئيسية
document.getElementById("manage-engines-btn").addEventListener("click", () => {
    openYearEngineDialog();
});

// معاينة صورة المحرك المختار
yearEngineSelect.addEventListener("change", async () => {
    const engineId = Number(yearEngineSelect.value);
    const preview = document.getElementById("year-engine-preview");

    if (!engineId) {
        preview.innerHTML = "";
        return;
    }

    const engines = await getAllEngines();
    const engine = engines.find(item => item.id === engineId);

    if (!engine) {
        preview.innerHTML = "";
        return;
    }

    preview.innerHTML = `
    <div class="year-engine-preview-item">
        ${
            engine.image
                ? `<img src="${getImageURL(engine.image)}" alt="">`
                : `<div class="year-engine-preview-image"></div>`
        }
        <strong>${escapeHTML(engine.name)}</strong>
    </div>
`;
});

// إلغاء إضافة المحرك للسنة
document.getElementById("cancel-year-engine-btn").addEventListener("click", () => {
    yearEngineDialog.close();
});


// حماية النصوص
function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[char]);
}

// تحويل الصورة إلى رابط للعرض
function getImageURL(image) {
    if (!image) return "";
    return URL.createObjectURL(image);
}

// عرض مكتبة المحركات
async function loadLibraryEngines() {
    const engines = await getAllEngines();

    if (engines.length === 0) {
        libraryContainer.innerHTML = `
            <p class="empty-message">
                لم تتم إضافة أي محركات إلى المكتبة بعد.
            </p>
        `;
        return;
    }

    libraryContainer.innerHTML = engines.map(engine => {
        const imageURL = getImageURL(engine.image);

        return `
            <article class="library-engine-card">
                ${
                    imageURL
                        ? `<img src="${imageURL}" class="library-engine-image" alt="">`
                        : `<div class="library-engine-image"></div>`
                }

                <div class="library-engine-info">
                    <h3>${escapeHTML(engine.name)}</h3>

                    <div class="library-engine-actions">
                        <button
                            class="edit-btn"
                            data-action="edit-library"
                            data-id="${engine.id}"
                        >تعديل</button>

                        <button
                            class="delete-btn"
                            data-action="delete-library"
                            data-id="${engine.id}"
                        >حذف</button>
                    </div>
                </div>
            </article>
        `;
    }).join("");
}

// فتح نافذة إضافة محرك
function openAddEngineDialog() {
    engineForm.reset();

    document.getElementById("engine-id").value = "";
    document.getElementById("dialog-title").textContent = "إضافة محرك";

    selectedImage = null;
    currentImage = null;

    document.getElementById("engine-image-preview").innerHTML = "";

    engineDialog.showModal();
}

// زر إضافة محرك
document.getElementById("add-engine-btn").addEventListener("click", () => {
    openAddEngineDialog();
});

// معاينة الصورة المختارة
document.getElementById("engine-image").addEventListener("change", event => {
    const file = event.target.files[0];

    if (!file) return;

    if (!file.type.startsWith("image/")) {
        alert("الرجاء اختيار ملف صورة صالح.");
        event.target.value = "";
        return;
    }

    selectedImage = file;

    const imageURL = getImageURL(file);

    document.getElementById("engine-image-preview").innerHTML = `
        <img src="${imageURL}" alt="معاينة الصورة">
    `;
});

// إغلاق النافذة
document.getElementById("cancel-dialog-btn").addEventListener("click", () => {
    engineDialog.close();
});

// حفظ محرك جديد أو تعديل محرك موجود
engineForm.addEventListener("submit", async event => {
    event.preventDefault();

    const id = document.getElementById("engine-id").value;
    const name = document.getElementById("engine-name").value.trim();

    if (!name) {
        alert("الرجاء إدخال اسم المحرك.");
        return;
    }

    const engines = await getAllEngines();

    if (id) {
        const existingEngine = engines.find(
            engine => engine.id === Number(id)
        );

        if (!existingEngine) return;

        await updateEngine({
            ...existingEngine,
            name,
            image: selectedImage || currentImage
        });

    } else {
        await addEngine({
            name,
            image: selectedImage
        });
    }

    engineDialog.close();
    await loadLibraryEngines();
});

// أزرار تعديل وحذف المحركات
libraryContainer.addEventListener("click", async event => {
    const button = event.target.closest("button[data-action]");

    if (!button) return;

    const id = Number(button.dataset.id);
    const action = button.dataset.action;

    const engines = await getAllEngines();

    const engine = engines.find(item => item.id === id);

    if (!engine) return;

    if (action === "edit-library") {
        document.getElementById("engine-id").value = engine.id;
        document.getElementById("engine-name").value = engine.name;

        document.getElementById("dialog-title").textContent = "تعديل المحرك";

        selectedImage = null;
        currentImage = engine.image;

        document.getElementById("engine-image-preview").innerHTML =
            engine.image
                ? `<img src="${getImageURL(engine.image)}" alt="صورة المحرك">`
                : "";

        engineDialog.showModal();
    }

    if (action === "delete-library") {
        const confirmed = confirm(
            `هل تريدين حذف ${engine.name} من مكتبة المحركات؟`
        );

        if (confirmed) {
            await deleteEngine(id);
            await loadLibraryEngines();
        }
    }
});

// عداد السنة
let YEAR = 2027;
const TOTAL_DAYS = 365;

function updateYearProgress() {
    if (!activeYearData) {
        document.getElementById("remaining-days").textContent = "—";
        document.getElementById("year-percentage").textContent = "—";
        document.getElementById("year-progress").style.width = "0%";
        return;
    }

    const startDate = new Date(YEAR, 0, 1);
    const endDate = new Date(YEAR + 1, 0, 1);
    const today = new Date();

    today.setHours(0, 0, 0, 0);

    let elapsedDays = 0;

    if (today >= endDate) {
        elapsedDays = TOTAL_DAYS;
    } else if (today >= startDate) {
        elapsedDays = Math.floor(
            (today - startDate) / (1000 * 60 * 60 * 24)
        ) + 1;
    }

    const remainingDays = TOTAL_DAYS - elapsedDays;
    const percentage = (elapsedDays / TOTAL_DAYS) * 100;

    document.getElementById("remaining-days").textContent = remainingDays;

    document.getElementById("year-percentage").textContent =
        `${percentage.toFixed(1)}%`;

    document.getElementById("year-progress").style.width =
        `${percentage}%`;
}

// التنقل بين الصفحات
const navButtons = document.querySelectorAll(".nav-btn");

const pages = {
    home: document.getElementById("home-page"),
    years: document.getElementById("years-page"),
    settings: document.getElementById("settings-page")
};

navButtons.forEach(button => {
    button.addEventListener("click", () => {
        const targetPage = button.dataset.page;

        Object.values(pages).forEach(page => {
            page.hidden = true;
        });

        pages[targetPage].hidden = false;

        navButtons.forEach(navButton => {
            navButton.classList.remove("active");
        });

        button.classList.add("active");

        if (targetPage === "settings") {
            loadLibraryEngines();
        }
        if (targetPage === "years") {
    renderYearsTable();
}
    });
});

// تشغيل التطبيق
async function initializeApp() {
    try {
        await openDB();

        const allYears = await getAllYears();

        // البحث عن السنة النشطة
        activeYearData = allYears.find(
            item => item.status === "active"
        ) || null;

        if (activeYearData) {
            YEAR = activeYearData.year;
        } else if (allYears.length === 0) {
            // إنشاء السنة الافتراضية عند أول تشغيل فقط
            activeYearData = createYearData(YEAR, "active");
            await saveYear(activeYearData);
        }

        updateYearProgress();

        await loadLibraryEngines();

        renderYearEngines();

        await renderYearsTable();

    } catch (error) {
        console.error("Database error:", error);
        alert("حدث خطأ أثناء تشغيل التطبيق.");
    }
}

initializeApp();
// تحويل Blob إلى Base64
async function blobToBase64(image) {
    if (!image) return null;

    if (image instanceof Blob) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();

            reader.onload = () => resolve(reader.result);
            reader.onerror = () => reject(reader.error);

            reader.readAsDataURL(image);
        });
    }

    throw new Error("Unsupported image format");
}

// تصدير جميع بيانات التطبيق
async function exportData() {
    try {
        const engines = await getAllEngines();
        const years = await getAllYears();

        const backup = {
            app: "GameDev365",
            version: 1,
            exportedAt: new Date().toISOString(),
            engines: await Promise.all(
                engines.map(async engine => ({
                    ...engine,
                    image: engine.image
                        ? await blobToBase64(engine.image)
                        : null
                }))
            ),
           years: await Promise.all(
    years.map(async year => ({
        ...year,
        engines: await Promise.all(
            year.engines.map(async engine => ({
                ...engine,
                image: engine.image
                    ? await blobToBase64(engine.image)
                    : null
            }))
        )
    }))
)
        };

        const blob = new Blob(
            [JSON.stringify(backup, null, 2)],
            { type: "application/json" }
        );

        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");

        link.href = url;
        link.download = `GameDev365-backup-${new Date().toISOString().slice(0, 10)}.json`;
        link.click();

        URL.revokeObjectURL(url);

    } catch (error) {
        console.error("Export error:", error);
        alert("حدث خطأ أثناء تصدير البيانات.");
    }
}
// تحويل Base64 إلى Blob
function base64ToBlob(dataURL) {
    const [metadata, base64] = dataURL.split(",");
    const mimeType = metadata.match(/:(.*?);/)[1];

    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);

    for (let i = 0; i < binary.length; i++) {
        bytes[i] = binary.charCodeAt(i);
    }

    return new Blob([bytes], { type: mimeType });
}
// استيراد نسخة احتياطية
async function importData(file) {
    try {
        const text = await file.text();
        const backup = JSON.parse(text);

        // التحقق من بنية النسخة الاحتياطية
        if (
            backup.app !== "GameDev365" ||
            backup.version !== 1 ||
            !Array.isArray(backup.engines) ||
            !Array.isArray(backup.years)
        ) {
            throw new Error("Invalid backup file");
        }

        // التحقق من سلامة البيانات قبل الاستبدال
        const engines = backup.engines.map(engine => {
            if (
                !engine ||
                !Number.isInteger(engine.id) ||
                typeof engine.name !== "string"
            ) {
                throw new Error("Invalid engine data");
            }

            return {
                ...engine,
                image: engine.image
                    ? base64ToBlob(engine.image)
                    : null
            };
        });

       const years = backup.years.map(year => {
    if (
        !year ||
        !Number.isInteger(year.year) ||
        !["planned", "active", "archived"].includes(year.status) ||
        !Array.isArray(year.engines)
    ) {
        throw new Error("Invalid year data");
    }

    return {
        ...year,
        engines: year.engines.map(engine => ({
            ...engine,
            image: engine.image
                ? base64ToBlob(engine.image)
                : null
        }))
    };
});

        if (years.filter(year => year.status === "active").length > 1) {
            throw new Error("Multiple active years");
        }

        const confirmed = confirm(
            "سيتم استبدال جميع البيانات الحالية بالنسخة الاحتياطية.\n\nهل تريدين المتابعة؟"
        );

        if (!confirmed) return;

      // استبدال البيانات داخل معاملة واحدة
await replaceAllData(engines, years);

        // إعادة تحميل بيانات التطبيق
        const allYears = await getAllYears();

        activeYearData = allYears.find(
            year => year.status === "active"
        ) || null;

        if (activeYearData) {
            YEAR = activeYearData.year;
        }

        await loadLibraryEngines();
        updateYearProgress();
        renderYearEngines();
        await renderYearsTable();

        alert("تم استيراد البيانات بنجاح.");

    } catch (error) {
        console.error("Import error:", error);
        alert("تعذر استيراد الملف. تأكدي من أنه نسخة احتياطية صالحة من GameDev365.");
    }
}
// أزرار النسخ الاحتياطي
document.getElementById("export-data-btn").addEventListener("click", () => {
    exportData();
});

const importDataBtn = document.getElementById("import-data-btn");
const importDataFile = document.getElementById("import-data-file");

importDataBtn.addEventListener("click", () => {
    importDataFile.click();
});

importDataFile.addEventListener("change", async () => {
    const file = importDataFile.files[0];

    if (!file) return;

    await importData(file);

    importDataFile.value = "";
});