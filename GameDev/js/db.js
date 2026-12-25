
const DB_NAME = "GameDev365";
const DB_VERSION = 2;

let db;

// فتح قاعدة البيانات
function openDB() {
    return new Promise((resolve, reject) => {
        const request = indexedDB.open(DB_NAME, DB_VERSION);

        request.onupgradeneeded = (event) => {
            const database = event.target.result;

            // مكتبة المحركات
            if (database.objectStoreNames.contains("engines")) {
                database.deleteObjectStore("engines");
            }

            database.createObjectStore("engines", {
                keyPath: "id",
                autoIncrement: true
            });

            // السنوات
            database.createObjectStore("years", {
                keyPath: "year"
            });
        };

        request.onsuccess = (event) => {
            db = event.target.result;
            resolve(db);
        };

        request.onerror = () => {
            reject(request.error);
        };
    });
}

// جلب جميع المحركات
function getAllEngines() {
    return new Promise((resolve, reject) => {
        const transaction = db.transaction("engines", "readonly");
        const request = transaction.objectStore("engines").getAll();

        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
    });
}

// إضافة محرك إلى المكتبة
function addEngine(engine) {
    return new Promise((resolve, reject) => {
        const transaction = db.transaction("engines", "readwrite");
        const request = transaction.objectStore("engines").add(engine);

        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
    });
}

// تعديل محرك في المكتبة
function updateEngine(engine) {
    return new Promise((resolve, reject) => {
        const transaction = db.transaction("engines", "readwrite");
        const request = transaction.objectStore("engines").put(engine);

        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
    });
}

// حذف محرك من المكتبة
function deleteEngine(id) {
    return new Promise((resolve, reject) => {
        const transaction = db.transaction("engines", "readwrite");
        const request = transaction.objectStore("engines").delete(id);

        request.onsuccess = () => resolve();
        request.onerror = () => reject(request.error);
    });
}

// جلب جميع السنوات
function getAllYears() {
    return new Promise((resolve, reject) => {
        const transaction = db.transaction("years", "readonly");
        const request = transaction.objectStore("years").getAll();

        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
    });
}

// جلب سنة محددة
function getYear(year) {
    return new Promise((resolve, reject) => {
        const transaction = db.transaction("years", "readonly");
        const request = transaction.objectStore("years").get(year);

        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
    });
}

// إضافة أو تعديل سنة
function saveYear(yearData) {
    return new Promise((resolve, reject) => {
        const transaction = db.transaction("years", "readwrite");
        const request = transaction.objectStore("years").put(yearData);

        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
    });
}

// حذف سنة
function deleteYear(year) {
    return new Promise((resolve, reject) => {
        const transaction = db.transaction("years", "readwrite");
        const request = transaction.objectStore("years").delete(year);

        request.onsuccess = () => resolve();
        request.onerror = () => reject(request.error);
    });
}
function clearAllData() {
    return new Promise((resolve, reject) => {
        const transaction = db.transaction(
            ["engines", "years"],
            "readwrite"
        );

        transaction.objectStore("engines").clear();
        transaction.objectStore("years").clear();

        transaction.oncomplete = () => resolve();
        transaction.onerror = () => reject(transaction.error);
        transaction.onabort = () => reject(transaction.error);
    });
}
// استبدال جميع البيانات بمعاملة واحدة
function replaceAllData(engines, years) {
    return new Promise((resolve, reject) => {
        const transaction = db.transaction(
            ["engines", "years"],
            "readwrite"
        );

        const engineStore = transaction.objectStore("engines");
        const yearStore = transaction.objectStore("years");

        engineStore.clear();
        yearStore.clear();

        engines.forEach(engine => {
            engineStore.add(engine);
        });

        years.forEach(year => {
            yearStore.put(year);
        });

        transaction.oncomplete = () => resolve();

        transaction.onerror = () => {
            reject(transaction.error);
        };

        transaction.onabort = () => {
            reject(transaction.error);
        };
    });
}
// إنشاء بيانات سنة جديدة
function createYearData(year, status = "planned") {
    return {
        year,
        status,
        age: null,
        engines: []
    };
}
