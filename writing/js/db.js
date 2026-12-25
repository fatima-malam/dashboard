console.log("db.js loaded");
const DB_NAME = "WritingDashboard";
const DB_VERSION = 1;

let dbInstance = null;

// ================================
// فتح قاعدة البيانات
// ================================

function openDB() {
    if (dbInstance) {
        return Promise.resolve(dbInstance);
    }

    return new Promise((resolve, reject) => {
        const request = indexedDB.open(DB_NAME, DB_VERSION);

        request.onupgradeneeded = (event) => {
            const db = event.target.result;

            // السنوات
            if (!db.objectStoreNames.contains("years")) {
                db.createObjectStore("years", {
                    keyPath: "year"
                });
            }

            // القصص
            if (!db.objectStoreNames.contains("stories")) {
                const store = db.createObjectStore("stories", {
                    keyPath: "id",
                    autoIncrement: true
                });

                store.createIndex("year", "year", {
                    unique: false
                });

                store.createIndex("status", "status", {
                    unique: false
                });
            }

            // المشاريع الجانبية
            if (!db.objectStoreNames.contains("projects")) {
                db.createObjectStore("projects", {
                    keyPath: "id"
                });
            }

            // سجل الليالي
            if (!db.objectStoreNames.contains("nights")) {
                const store = db.createObjectStore("nights", {
                    keyPath: "id",
                    autoIncrement: true
                });

                store.createIndex("projectId", "projectId", {
                    unique: false
                });

                store.createIndex("date", "date", {
                    unique: false
                });
            }

            // الإعدادات
            if (!db.objectStoreNames.contains("settings")) {
                db.createObjectStore("settings", {
                    keyPath: "key"
                });
            }
        };

        request.onsuccess = () => {
            dbInstance = request.result;

            dbInstance.onversionchange = () => {
                dbInstance.close();
                dbInstance = null;
            };

            resolve(dbInstance);
        };

        request.onerror = () => {
            reject(request.error);
        };
    });
}


// ================================
// دوال التعامل مع البيانات
// ================================

async function getAll(storeName) {
    const db = await openDB();

    return new Promise((resolve, reject) => {
        const transaction = db.transaction(storeName, "readonly");
        const request = transaction.objectStore(storeName).getAll();

        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
    });
}


async function getById(storeName, id) {
    const db = await openDB();

    return new Promise((resolve, reject) => {
        const transaction = db.transaction(storeName, "readonly");
        const request = transaction.objectStore(storeName).get(id);

        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
    });
}


async function addRecord(storeName, data) {
    const db = await openDB();

    return new Promise((resolve, reject) => {
        const transaction = db.transaction(storeName, "readwrite");
        const request = transaction.objectStore(storeName).add(data);

        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
    });
}


async function updateRecord(storeName, data) {
    const db = await openDB();

    return new Promise((resolve, reject) => {
        const transaction = db.transaction(storeName, "readwrite");
        const request = transaction.objectStore(storeName).put(data);

        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
    });
}


async function deleteRecord(storeName, id) {
    const db = await openDB();

    return new Promise((resolve, reject) => {
        const transaction = db.transaction(storeName, "readwrite");
        const request = transaction.objectStore(storeName).delete(id);

        request.onsuccess = () => resolve(true);
        request.onerror = () => reject(request.error);
    });
}


// ================================
// البيانات الافتراضية
// ================================

async function initializeDatabase() {
    const db = await openDB();

    const years = [
        {
            year: 2027,
            type: "أقصوصة",
            target: 365,
            age: 34
        },
        {
            year: 2028,
            type: "قصة قصيرة",
            target: 120,
            age: 35
        },
        {
            year: 2029,
            type: "قصة مطولة",
            target: 70,
            age: 36
        },
        {
            year: 2030,
            type: "رواية متوسطة",
            target: 52,
            age: 37
        },
        {
            year: 2031,
            type: "رواية",
            target: 12,
            age: 38
        },
        {
            year: 2032,
            type: "ملحمة",
            target: 2,
            age: 39
        }
    ];

    const projects = [
        {
            id: "alf-layla",
            title: "ألف ليلة وعشر",
            type: "daily",
            target: 1110,
            completed: 0,
            totalWords: 0,
            startDate: null
        },
        {
            id: "fantasy-tales",
            title: "الحكايات الخيالية",
            type: "flexible",
            target: 20,
            completed: 0,
            totalWords: 0
        }
    ];

    return new Promise((resolve, reject) => {
        const transaction = db.transaction(
            ["years", "projects"],
            "readwrite"
        );

        const yearStore = transaction.objectStore("years");
        const projectStore = transaction.objectStore("projects");

        years.forEach((year) => {
            const request = yearStore.get(year.year);

            request.onsuccess = () => {
                if (!request.result) {
                    yearStore.add(year);
                }
            };
        });

        projects.forEach((project) => {
            const request = projectStore.get(project.id);

            request.onsuccess = () => {
                if (!request.result) {
                    projectStore.add(project);
                }
            };
        });

        transaction.oncomplete = () => resolve(true);
        transaction.onerror = () => reject(transaction.error);
        transaction.onabort = () => reject(transaction.error);
    });
}


// ================================
// الإعدادات
// ================================

async function getSetting(key) {
    const setting = await getById("settings", key);
    return setting ? setting.value : null;
}


async function setSetting(key, value) {
    return updateRecord("settings", {
        key,
        value
    });
}
