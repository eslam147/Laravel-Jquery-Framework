// Helper للحصول على اللغة الافتراضية للموقع
import { getPath } from './pathHelper.js';

let defaultLocale = null;
let appConfig = null;
const langCache = {};

async function loadLangFile(locale, file = 'validation') {
    if (!locale) return {};
    langCache[locale] = langCache[locale] || {};
    if (langCache[locale][file]) {
        return langCache[locale][file];
    }

    try {
        const basePath = (typeof window !== 'undefined' && window.appConfig && window.appConfig.basePath)
            ? window.appConfig.basePath
            : '/';
        const url = `${basePath}Jquery-Framework/lang/${locale}/${file}.js`;
        const res = await fetch(url, { cache: 'no-store' });
        if (!res.ok) return {};

        let code = await res.text();
        if (code.trim().startsWith('export default')) {
            code = code.replace(/^\s*export\s+default\s+/, 'return ');
        }
        const parsed = new Function(code)();
        if (parsed && typeof parsed === 'object') {
            langCache[locale][file] = parsed;
            return parsed;
        }
    } catch (e) {
        console.warn(`Could not load lang file ${locale}/${file}.js:`, e);
    }
    return {};
}

export function __(key, replace = {}) {
    if (!key || typeof key !== 'string') return key;
    const locale = getLocale();
    const parts = key.split('.');
    const file = parts[0];
    const rest = parts.slice(1);

    let value = langCache[locale]?.[file];
    for (const part of rest) {
        if (value && typeof value === 'object' && part in value) {
            value = value[part];
        } else {
            value = undefined;
            break;
        }
    }

    if (typeof value !== 'string') {
        return key;
    }

    if (replace && typeof replace === 'object') {
        for (const [k, v] of Object.entries(replace)) {
            if (v !== undefined && v !== null) {
                value = value
                    .replace(new RegExp(`:${k}\\b`, 'g'), String(v))
                    .replace(new RegExp(`\\b${k}:`, 'g'), String(v));
            }
        }
    }

    return value;
}

export const trans = __;
export const lang = __;

/**
 * تهيئة إعدادات اللغة
 * يتم استدعاؤها تلقائياً عند تحميل الملف
 */
async function initLocale() {
    try {
        // محاولة قراءة ملف الإعدادات
        let configPath;
        if (typeof window !== 'undefined' && window.appConfig && window.appConfig.basePath) {
            configPath = `${window.appConfig.basePath}Jquery-Framework/config/app.js`;
        } else {
            configPath = getPath('base', 'Jquery-Framework/config/app.js');
        }
        const configModule = await import(configPath);
        appConfig = configModule.default;

        const savedLocale = typeof localStorage !== 'undefined' ? localStorage.getItem('jq_locale') : null;
        if (savedLocale) {
            defaultLocale = savedLocale;
        } else if (appConfig && appConfig.locale) {
            defaultLocale = appConfig.locale;
        } else {
            // Fallback: استخدام اللغة من HTML lang attribute
            const htmlLang = document.documentElement.lang || 'en';
            defaultLocale = htmlLang;
        }

        await loadLangFile(defaultLocale, 'validation');
        applyLocaleToPage(defaultLocale);

        // حفظ في window للوصول السريع
        if (typeof window !== 'undefined') {
            window.appLocale = defaultLocale;
            window.getLocale = getLocale;
            window.setLocale = setLocale;
            window.__ = __;
            window.trans = trans;
            window.lang = lang;
        }
    } catch (error) {
        console.warn('Error loading locale config, using fallback:', error);
        // Fallback: استخدام اللغة من HTML lang attribute أو 'en'
        const htmlLang = document.documentElement.lang || 'en';
        defaultLocale = htmlLang;
        
        if (typeof window !== 'undefined') {
            window.appLocale = defaultLocale;
            window.getLocale = getLocale;
            window.setLocale = setLocale;
            window.__ = __;
            window.trans = trans;
            window.lang = lang;
        }
    }
}

const uiTranslations = {
    ar: {
        subtitle: 'نسخة الأمثلة',
        section1: '1. اضغط هنا',
        btnClick: 'اضغط هنا',
        btnAnother: 'زر آخر',
        section2: '2. النماذج',
        labelName: 'الاسم',
        labelEmail: 'البريد الإلكتروني',
        labelAvatar: 'الصورة الشخصية',
        btnSubmit: 'إرسال',
        section3: '3. أمثلة نظام مسارات AJAX',
        ajaxSyntaxTitle: 'مثال صيغة Laravel',
        ajaxHint: 'اضغط على الأزرار لاختبار AJAX',
        btnGet: 'اختبار طلب GET',
        btnPost: 'اختبار طلب POST',
        ajaxPlaceholder: 'ستظهر نتائج AJAX هنا',
        section4: '4. نظام النوافذ المنبثقة (Modal)',
        btnOpenModal: 'فتح نافذة Modal'
    },
    en: {
        subtitle: 'Examples Version',
        section1: '1. Click Here',
        btnClick: 'Click Here',
        btnAnother: 'Another Button',
        section2: '2. Forms',
        labelName: 'Name',
        labelEmail: 'Email',
        labelAvatar: 'Avatar',
        btnSubmit: 'Submit',
        section3: '3. AJAX Examples Route System',
        ajaxSyntaxTitle: 'Example Laravel Syntax',
        ajaxHint: 'Click Buttons to Test AJAX',
        btnGet: 'Test GET Request',
        btnPost: 'Test POST Request',
        ajaxPlaceholder: 'AJAX Results Will Appear',
        section4: '4. Modal System',
        btnOpenModal: 'Open Modal'
    }
};

function applyLocaleToPage(locale) {
    if (typeof document === 'undefined') return;
    const isRtl = locale === 'ar';
    document.documentElement.lang = locale;
    document.documentElement.dir = isRtl ? 'rtl' : 'ltr';

    const bsLink = document.getElementById('bootstrap-css');
    if (bsLink) {
        bsLink.href = isRtl
            ? 'https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/css/bootstrap.rtl.min.css'
            : 'https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/css/bootstrap.min.css';
    }

    const dict = uiTranslations[locale] || uiTranslations.en;
    document.querySelectorAll('[data-i18n]').forEach((el) => {
        const key = el.getAttribute('data-i18n');
        if (dict[key]) {
            el.textContent = dict[key];
        }
    });
    document.querySelectorAll('[data-i18n-placeholder]').forEach((el) => {
        const key = el.getAttribute('data-i18n-placeholder');
        if (dict[key]) {
            el.placeholder = dict[key];
        }
    });
}

export async function setLocale(locale) {
    if (!locale) return;
    defaultLocale = locale;
    if (typeof localStorage !== 'undefined') {
        localStorage.setItem('jq_locale', locale);
    }
    if (typeof window !== 'undefined') {
        window.appLocale = locale;
        if (window.appConfig) {
            window.appConfig.locale = locale;
        }
    }
    await loadLangFile(locale, 'validation');
    applyLocaleToPage(locale);
    return locale;
}

/**
 * الحصول على اللغة الافتراضية للموقع
 * @returns {string} اللغة الافتراضية (مثل 'ar' أو 'en')
 */
export function getLocale() {
    // إذا كانت اللغة محملة بالفعل، أرجعها
    if (defaultLocale) {
        return defaultLocale;
    }
    
    // محاولة الحصول من window
    if (typeof window !== 'undefined' && window.appLocale) {
        return window.appLocale;
    }
    
    // Fallback: استخدام اللغة من HTML lang attribute أو 'en'
    const htmlLang = document.documentElement.lang || 'en';
    return htmlLang;
}

/**
 * الحصول على إعدادات التطبيق
 * @returns {Object|null} إعدادات التطبيق أو null
 */
export function getAppConfig() {
    return appConfig;
}

/**
 * تهيئة اللغة (يتم استدعاؤها تلقائياً)
 */
export async function init() {
    await initLocale();
}

// تهيئة تلقائية عند تحميل الملف
if (typeof window !== 'undefined') {
    // انتظار تحميل DOM أولاً
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
}

// تصدير للاستخدام المباشر
export default {
    getLocale,
    setLocale,
    getAppConfig,
    init
};

