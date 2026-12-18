# Jquery-Framework (Laravel-Style Frontend)

A lightweight **frontend framework** built on **jQuery**, inspired by the **Laravel** development experience.
It helps organize JavaScript code in large projects by providing a clear **MVC architecture**, a smart **routing system**, and full **localization (i18n)** support.

---

## 🚀 Key Features

* **MVC Architecture**: Organize code into Controllers and Requests using ES Modules (`import`).
* **Multi-Framework Support (`APP_TYPE`)**: Works seamlessly in **Blade**, **React (JSX / TSX)**, **Vue**, and **Inertia.js** via `MutationObserver` and `APP_TYPE` in `.env`.
* **Focus-Based Hot Reload**: Live reload for Controllers, Requests, and `routes/web.js` when switching back to the browser (`focus`), with zero polling spam.
* **Interactive `dd()` Debugger**: Dedicated dark popup window with syntax highlighting and collapsible tree nodes (`▼` / `▶`).
* **Smart Routing & CSRF**: Laravel-like routing system that automatically binds DOM events on all matching elements (`querySelectorAll`) and sends `X-CSRF-TOKEN`.
* **Localization (i18n)**: Built-in `__()`, `trans()`, `lang()`, and `setLocale()` with automatic `lang/{locale}/validation.js` loading in `FormRequest`.
* **Dynamic Views & Components**: `view()` renders Blade HTML when `APP_TYPE=blade` or mounts React/Vue components via `window.__jqViewRenderer` when `APP_TYPE=jsx|tsx|vue`.
* **Artisan Integration**: CLI commands (`node artisanJs`) for scaffolding and publishing framework files.

---

## 🛠 Installation

### 1. Install the package

```bash
composer require frontend/jquery-framework
```

### 2. Publish framework files

```bash
php artisan jquery:publish
```

This command will ask you for your project type (`blade`, `jsx`, `tsx`, `vue`) or accept `--type=jsx` and automatically:
- Set `APP_TYPE` in `.env`
- Publish `public/Jquery-Framework`, `lang/` PHP files, and `artisanJS`
- Register `JqueryFramework\Providers\JqueryFrameworkServiceProvider::class` in `bootstrap/providers.php`
- Inject `<meta name="csrf-token" content="{{ csrf_token() }}">`, jQuery (if missing), and `<script type="module" src="{{ asset('jquery-framework/scripts/boot.js') }}"></script>` into `resources/views/app.blade.php` or `resources/views/welcome.blade.php`
- For `jsx` / `tsx` / `vue`: publish `vite-plugins/jqueryFrameworkPlugin.js`, configure `vite.config.js`, and import `virtual:jquery-framework-manifest` in `resources/js/app.{jsx,tsx,js}`


---

## 📚 Usage

### Creating Controllers

#### Basic Controller

```bash
node artisanJs make:controller ButtonController
```

Creates a controller with a **class selector** (`.button`).

---

#### Controller with ID Selector

```bash
node artisanJs make:controller ButtonController --id
```

Creates a controller with an **ID selector** (`#button`).

---

#### Controller with Custom Match Character

```bash
node artisanJs make:controller TestReadController --match="_"
```

Creates a controller using an underscore separator:

```css
.test_read
```

```bash
node artisanJs make:controller TestReadController --match="-"
```

Creates a controller using a hyphen separator:

```css
.test-read
```

---

### Controller Options Explained

#### `--id`

Creates a controller that uses an **ID selector** instead of a class selector.

* Without `--id`: `ButtonController` → `.button`
* With `--id`: `ButtonController` → `#button`

---

#### `--match`

Defines the separator used between words in the selector.

* Default: `.` (class selector)
* `--match="_"`: underscore separator
* `--match="-"`: hyphen separator

Examples:

* `TestReadController --match="_"` → `.test_read`
* `TestReadController --match="-"` → `.test-read`

> Note:
> `--match` only controls the separator.
> Selector type (class or ID) is controlled by the `--id` flag.

---

#### Event Flags (`--click`, `--keyup,keydown`, ...)

Generate only the specific event method(s) you need instead of all 46 methods:

```bash
# Single event
node artisanJs make:controller ButtonController --click

# Multiple comma-separated events
node artisanJs make:controller KeyboardController --keyup,keydown

# Or separate flags with --id
node artisanJs make:controller DemoFormController --id --submit --change

# No event flags: generates all supported events
node artisanJs make:controller FullController
```

##### 📋 جدول الأحداث المدعومة (Supported Events)

| الفئة (Category) | الأحداث (Events) |
|------------------|------------------|
| **Form Events** | `submit`, `reset` |
| **Input Events** | `change`, `input`, `blur`, `focus`, `focusin`, `focusout`, `select`, `invalid` |
| **Mouse Events** | `click`, `dblclick`, `contextmenu`, `mouseenter`, `mouseleave`, `mouseover`, `mouseout`, `mousedown`, `mouseup`, `mousemove`, `wheel` |
| **Keyboard Events** | `keyup`, `keydown`, `keypress` |
| **Touch Events** | `touchstart`, `touchend`, `touchmove`, `touchcancel` |
| **Drag & Drop Events** | `drag`, `dragstart`, `dragend`, `dragover`, `dragenter`, `dragleave`, `drop` |
| **Window / Document Events** | `scroll`, `resize`, `load`, `beforeunload`, `error` |
| **Media Events** | `play`, `pause`, `ended`, `volumechange`, `timeupdate` |

---

### Controller Naming Convention

* Controller names must end with `Controller`
* `ButtonController` → `.button`
* Namespaces are supported:

```bash
node artisanJs make:controller Auth/LoginController
```

Creates:

```text
public/Jquery-Framework/app/Http/Controllers/Auth/LoginController.js
```

---

## Creating Requests

```bash
node artisanJs make:request UserRequest
node artisanJs make:request Auth/LoginRequest
```

---

## Deleting Controllers

```bash
node artisanJs delete:controller ButtonController
node artisanJs delete:controller Auth/LoginController
```

---

## Deleting Requests

```bash
node artisanJs delete:request UserRequest
node artisanJs delete:request Auth/LoginRequest
```

---

## 📝 Example Controller

```javascript
import Controller from '../../../../jquery-framework/scripts/Controller.js';

class ButtonController extends Controller {

    selector() {
        return '.button'; // or '#button' if created with --id
    }

    click(request, id, variation_id = null) {
        console.log('ID:', id);
        console.log('Variation ID:', variation_id);

        console.log('All data:', request.all());
        console.log('ID from request:', request.id);

        return view('welcome', '#result', compact('id', 'variation_id'));
    }
}
```

---

## 🛣️ Routing Examples

```javascript
import Route from '../../jquery-framework/scripts/Route.js';
import ButtonController from '../app/Http/Controllers/ButtonController.js';
import PostController from '../app/Http/Controllers/PostController.js';

Route.get('/data', [ButtonController, 'click']);
Route.post('/posts', [PostController, 'submit']);
```

---

## 🛣️ Route Groups

```javascript
import AdminController from '../app/Http/Controllers/AdminController.js';

Route.group({ prefix: 'admin' }, function () {
    Route.post('/', [AdminController, 'submit']);
});
```

---

## 🔄 Modal System

Fully integrated **Bootstrap 5 modal system** with automatic detection and opening.

### Using view() Helper

With parameters:

```javascript
click(id) {
    return view('modal1', '#modal-content', compact('id'));
}
```

Without parameters:

```javascript
click() {
    return view('modal2', '#modal-content');
}
```

### Modal Features

* Automatic opening
* Selector preservation
* Dynamic Bootstrap loading
* `d-none` auto removal
* Fresh instance on every open

---

## modal() Method

```javascript
modal() {
    return '#modal1';
}
```

or

```javascript
modal() {
    return '.modal1';
}
```

---

## 🌍 Language Files

Path:

```text
lang/{locale}/messages.js
```

### English

```javascript
return {
    welcome: 'Welcome',
    description: 'This is a description'
};
```

### Arabic

```javascript
return {
    welcome: 'مرحبا',
    description: 'هذا وصف'
};
```

---

## 📊 Collection - طرق جلب ومعالجة البيانات

### 🎯 مقدمة عن Collection

`Collection` هي فئة قوية لمعالجة البيانات (المصفوفات والكائنات) بطريقة سهلة وفعالة، مشابهة لـ Laravel Collections.

### 📝 نموذج البيانات

```javascript
const usersArray = [
    {
        id: 1,
        name: 'eslam',
        email: 'eslam@gmail.com',
        created_at: '2025-01-01',
        updated_at: '2025-01-01',
        posts: [
            {
                id: 1,
                title: 'post 1',
                content: 'content 1',
                user_id: 1,
                comments: [
                    { id: 1, text: 'تعليق رقم 1', author: 'Ahmed' },
                    { id: 2, text: 'تعليق رقم 2', author: 'Mohamed' }
                ]
            },
            {
                id: 2,
                title: 'post 2',
                content: 'content 2',
                user_id: 1,
                comments: []
            }
        ]
    },
    {
        id: 2,
        name: 'ali',
        email: 'ali@gmail.com',
        created_at: '2025-01-02',
        updated_at: '2025-01-02',
        posts: [
            {
                id: 3,
                title: 'post ali',
                content: 'content ali',
                user_id: 2,
                comments: [
                    { id: 3, text: 'تعليق على منشور علي', author: 'Eslam' }
                ]
            }
        ]
    },
    {
        id: 3,
        name: 'sara',
        email: 'sara@gmail.com',
        created_at: '2025-01-03',
        updated_at: '2025-01-03',
        posts: [
            {
                id: 4,
                title: 'post sara',
                content: 'content sara',
                user_id: 3,
                comments: [
                    { id: 4, text: 'تعليق على منشور سارة', author: 'Eslam' }
                ]
            }
        ]
    }
];
```

---

### 🔍 طرق البحث والتصفية (Filtering Methods)

#### **1. where() - البحث عن قيمة محددة**

```javascript
// البحث عن جميع المستخدمين بـ id = 2
const result = collect(usersArray).where('id', 2).get();
// ↓ النتيجة: [{ id: 2, name: 'ali', ... }]
```

#### **2. whereIn() - البحث عن قيم من ضمن قائمة**

```javascript
// البحث عن المستخدمين بـ id 1 أو 3
const result = collect(usersArray).whereIn('id', [1, 3]).get();
// ↓ النتيجة: [{ id: 1, name: 'eslam', ... }, { id: 3, name: 'sara', ... }]
```

#### **3. whereNotIn() - البحث عن القيم غير الموجودة في قائمة**

```javascript
// البحث عن المستخدمين ما عدا id 1 و 3
const result = collect(usersArray).whereNotIn('id', [1, 3]).get();
// ↓ النتيجة: [{ id: 2, name: 'ali', ... }]
```

#### **4. whereNull() - البحث عن القيم الفارغة**

```javascript
// البحث عن المستخدمين بدون deleted_at
const result = collect(usersArray).whereNull('deleted_at').get();
// ↓ النتيجة: جميع المستخدمين (لأن جميعهم بدون deleted_at)
```

#### **5. whereNotNull() - البحث عن القيم غير الفارغة**

```javascript
// البحث عن المستخدمين الذين لديهم email
const result = collect(usersArray).whereNotNull('email').get();
// ↓ النتيجة: جميع المستخدمين
```

#### **6. whereHas() - البحث حسب العلاقات**

```javascript
// البحث عن المستخدمين الذين لديهم منشورات
const result = collect(usersArray).whereHas('posts', function(query) {
    return query.isNotEmpty();
}).get();
// ↓ النتيجة: جميع المستخدمين (جميعهم لديهم منشورات)
```

#### **7. whereDoesntHave() - البحث عن العناصر بدون علاقات محددة**

```javascript
// البحث عن المستخدمين الذين ليس لديهم منشور بعنوان 'post 1'
const result = collect(usersArray).whereDoesntHave('posts', function(query) {
    return query.where('title', 'post 1');
}).get();

// ↓ النتيجة:
// [
//     { id: 2, name: 'ali', posts: [...] },
//     { id: 3, name: 'sara', posts: [...] }
// ]
```

---

### 🔄 طرق التحويل والمعالجة (Transformation Methods)

#### **1. map() - تحويل كل عنصر**

```javascript
// الحصول على أسماء جميع المستخدمين فقط
const names = collect(usersArray).map(user => user.name).all();
// ↓ النتيجة: ['eslam', 'ali', 'sara']
```

#### **2. pluck() - استخراج خاصية واحدة**

```javascript
// استخراج جميع الـ emails
const emails = collect(usersArray).pluck('email').all();
// ↓ النتيجة: ['eslam@gmail.com', 'ali@gmail.com', 'sara@gmail.com']
```

#### **3. select() - اختيار خصائص محددة**

```javascript
// اختيار فقط id و name من كل مستخدم
const result = collect(usersArray).select(['id', 'name']).get();
// ↓ النتيجة:
// [
//     { id: 1, name: 'eslam' },
//     { id: 2, name: 'ali' },
//     { id: 3, name: 'sara' }
// ]
```

#### **4. flatten() - تسطيح المصفوفة المتداخلة**

```javascript
// تسطيح جميع المستخدمين والمنشورات
const result = collect(usersArray).flatten(2).all();
// ↓ النتيجة: مصفوفة مسطحة من جميع الكائنات
```

#### **5. collapse() - دمج المصفوفات المتداخلة**

```javascript
// الحصول على جميع المنشورات من جميع المستخدمين
const allPosts = collect(usersArray).map(user => user.posts).collapse().all();
// ↓ النتيجة: [{ id: 1, title: 'post 1', ... }, { id: 2, title: 'post 2', ... }, ...]
```

---

### 📊 طرق التجميع والترتيب (Grouping & Sorting)

#### **1. groupBy() - تجميع حسب خاصية**

```javascript
// تجميع المستخدمين حسب الحرف الأول من الاسم
const grouped = collect(usersArray).groupBy(u => u.name.charAt(0)).all();
// ↓ النتيجة:
// {
//     'e': [{ id: 1, name: 'eslam', ... }],
//     'a': [{ id: 2, name: 'ali', ... }],
//     's': [{ id: 3, name: 'sara', ... }]
// }
```

#### **2. sortBy() - ترتيب تصاعدي**

```javascript
// ترتيب المستخدمين حسب الاسم تصاعديًا
const result = collect(usersArray).sortBy('name').all();
// ↓ النتيجة: [ali, eslam, sara]
```

#### **3. sortByDesc() - ترتيب تنازلي**

```javascript
// ترتيب المستخدمين حسب الاسم تنازليًا
const result = collect(usersArray).sortByDesc('name').all();
// ↓ النتيجة: [sara, eslam, ali]
```

#### **4. unique() - إزالة التكرارات**

```javascript
// إزالة المستخدمين المكررين حسب الاسم
const result = collect(usersArray).unique('name').all();
// ↓ النتيجة: جميع المستخدمين (لا توجد تكرارات)
```

#### **5. reverse() - عكس الترتيب**

```javascript
// عكس ترتيب المستخدمين
const result = collect(usersArray).reverse().all();
// ↓ النتيجة: [sara, ali, eslam]
```

---

### 🔗 طرق الربط والدمج (Join Methods)

#### **1. join() - ربط داخلي**

```javascript
const users = collect(usersArray);
const posts = collect([
    { id: 1, title: 'post 1', user_id: 1 },
    { id: 2, title: 'post 2', user_id: 1 }
]);

const joined = users.join(posts, 'id', 'user_id').all();
// ↓ النتيجة: فقط المستخدمون الذين لديهم منشورات
```

#### **2. leftJoin() - ربط يساري**

```javascript
// تضمين جميع المستخدمين حتى بدون منشورات
const result = users.leftJoin(posts, 'id', 'user_id').all();
```

#### **3. with() - تحميل العلاقات**

```javascript
// تحميل المنشورات ومعالجتها
const result = collect(usersArray).with('posts', function(posts) {
    return posts.where('user_id', 1).get();
}).get();
```

---

### 📈 طرق الإحصاء والتجميع (Aggregate Methods)

#### **1. sum() - جمع القيم**

```javascript
const posts = collect([
    { id: 1, likes: 10 },
    { id: 2, likes: 20 },
    { id: 3, likes: 30 }
]);

const total = posts.sum('likes');
// ↓ النتيجة: 60
```

#### **2. avg() - المتوسط**

```javascript
const average = posts.avg('likes');
// ↓ النتيجة: 20
```

#### **3. max() - القيمة الأكبر**

```javascript
const maximum = posts.max('likes');
// ↓ النتيجة: 30
```

#### **4. min() - القيمة الأصغر**

```javascript
const minimum = posts.min('likes');
// ↓ النتيجة: 10
```

#### **5. count() - عد العناصر**

```javascript
// لا توجد method count مباشرة، لكن يمكن:
const count = collect(usersArray).all().items.length;
// ↓ النتيجة: 3
```

---

### ✅ طرق التحقق (Checking Methods)

#### **1. isEmpty() - التحقق من الفراغ**

```javascript
const empty = collect([]).isEmpty();
// ↓ النتيجة: true

const notEmpty = collect(usersArray).isEmpty();
// ↓ النتيجة: false
```

#### **2. isNotEmpty() - التحقق من عدم الفراغ**

```javascript
const hasData = collect(usersArray).isNotEmpty();
// ↓ النتيجة: true
```

#### **3. contains() - البحث عن قيمة**

```javascript
const has = collect([1, 2, 3]).contains(2);
// ↓ النتيجة: true
```

#### **4. every() - التحقق من جميع العناصر**

```javascript
// التحقق من أن جميع المستخدمين لديهم id > 0
const allValid = collect(usersArray).every(u => u.id > 0);
// ↓ النتيجة: true
```

#### **5. some() - التحقق من وجود عنصر واحد**

```javascript
// التحقق من وجود مستخدم باسم 'ali'
const hasAli = collect(usersArray).some(u => u.name === 'ali');
// ↓ النتيجة: true
```

---

### 🎁 طرق أخرى مفيدة (Other Methods)

#### **1. first() - الحصول على العنصر الأول**

```javascript
const first = collect(usersArray).first();
// ↓ النتيجة: { id: 1, name: 'eslam', ... }
```

#### **2. last() - الحصول على العنصر الأخير**

```javascript
const last = collect(usersArray).last();
// ↓ النتيجة: { id: 3, name: 'sara', ... }
```

#### **3. get() - الحصول على عنصر بـ index**

```javascript
const second = collect(usersArray).get(1);
// ↓ النتيجة: { id: 2, name: 'ali', ... }
```

#### **4. chunk() - تقسيم إلى مجموعات**

```javascript
// تقسيم المستخدمين إلى مجموعات من 2
const chunks = collect(usersArray).chunk(2).all();
// ↓ النتيجة:
// [
//     [user1, user2],
//     [user3]
// ]
```

#### **5. merge() - دمج مع مصفوفة أخرى**

```javascript
const merged = collect([1, 2]).merge([3, 4]).all();
// ↓ النتيجة: [1, 2, 3, 4]
```

#### **6. dd() - عرض البيانات في نافذة مستقلة**

تتوفر دالة `dd(...args)` عالمياً (في Controllers وفي Console المتصفح) وتفتح نافذة مستقلة بتصميم داكن مع تلوين القيم ومثلثات الطي والفتح (`▼` / `▶`) وأزرار `Expand All` و `Collapse All`، بالإضافة إلى طباعتها في الـ Console:

```javascript
// عرض أي قيمة أو مصفوفة أو Collection في نافذة dd()
dd(usersArray);
dd(collect(usersArray).whereIn('id', [1, 3]).orderBy('id', 'desc').get());
```

#### **7. paginate() - تقسيم النتائج لصفحات (Pagination)**

```javascript
// تقسيم النتائج (عنصرين في كل صفحة، الصفحة 1)
const page1 = collect(usersArray).paginate(2, 1);

// أو قراءة رقم الصفحة تلقائياً من ?page= في الرابط
const autoPage = collect(usersArray).where('id', '>', 1).orderBy('id', 'desc').paginate(2);
// ↓ النتيجة:
// {
//     data: [...],
//     current_page: 1,
//     per_page: 2,
//     total: 3,
//     last_page: 2,
//     from: 1,
//     to: 2,
//     has_more_pages: true,
//     on_first_page: true,
//     next_page: 2,
//     prev_page: null
// }
```

---

### ⚖️ الفرق بين `all()` و `get()` في Collection

| وجه المقارنة | `all()` | `get()` |
|--------------|---------|---------|
| **أين تُستدعى؟** | مباشرة: `collect(users).all()` أو `Collection.all(users)` | بعد بناء الاستعلام: `collect(users).where(...).orderBy(...).get()` |
| **الشروط والترتيب (`where`, `orderBy`)** | لا تُمرَّر معها (استدعاؤها بعد `where`/`orderBy`/`select` يرمي خطأ) | تُبنى قبلها بحرية كاملة |
| **اختيار أعمدة محددة (`select`)** | تجلب الكل أو تقبل مصفوفة أعمدة: `all(['id', 'name'])` | مثالية مع `select(['id', 'name'])` أو `get(['id', 'name'])` |
| **نوع الناتج** | `Collection` | `Collection` (أو العنصر عند تمرير فهرس `get(0)`) |

---

### 🔥 التحديث التلقائي (Hot Reload) وتتبع الأخطاء

- **Instant Live Reload (Vite WebSocket + Focus)**:
  - أثناء التعديل والحفظ في المحرر (عند تشغيل `npm run dev`)، يراقب Vite مجلدات `public/Jquery-Framework` و `public/css` و `public/jquery-framework` ويرسل إشعار `jq:update` عبر WebSocket فوراً لتحديث الملفات في المتصفح بدون الحاجة للذهاب للمتصفح أو عمل Refresh، كما يعمل الفحص عند `window.focus` كاحتياط.
  - يشمل التحديث التلقائي: **Controllers** و **Requests** و **routes/web.js** وملفات **CSS** (`<link rel="stylesheet">` عبر `?v=<mtime>`).
- **Console Error Logging**: جميع الأخطاء البرمجية داخل دوال الـ Controllers أو الـ Requests تُطبع تلقائياً في الـ Console عبر `console.error`.

---

### ⚙️ دعم البيئات المتعددة (`APP_TYPE` في `.env`)

يمكنك تحديد نوع الواجهة في ملف `.env` (و `config/app.php`):

```env
# القيم المدعومة: blade | jsx | tsx | vue
APP_TYPE=jsx
```

- عند `APP_TYPE=blade`: استدعاء `view('form-result', '#form-result', data)` يعرض ملف Blade (`resources/views/form-result.blade.php`) كـ HTML.
- عند `APP_TYPE=jsx` (أو `tsx` / `vue`): يتحقق الخادم من وجود مكون مطابق في `resources/js/Components/` أو `resources/js/Pages/` (مثل `FormResult.jsx`) ويرجع JSON `{ app_type, component, data }`، فتقوم `view()` بتشغيل `window.__jqViewRenderer` لعرض المكون مباشرة داخل العنصر المستهدف.
- يدعم الـ Framework العناصر المضافة ديناميكياً في **React / Vue / Inertia.js** عبر `MutationObserver` وحدث `inertia:navigate`، ويربط جميع العناصر المطابقة للـ selector مع عزل بيانات `data-*` لكل عنصر مضغوط عليه (مع تحويل `-` إلى `_` تلقائياً).

---

### 🌍 الترجمة الفورية من PHP Backend (`__()` و `LangController`)

- تعتمد الترجمة والاتجاه (`rtl` / `ltr`) بالكامل على ملفات **PHP** في `lang/{locale}/*.php` (مثل `lang/ar/validation.php` و `lang/ar/ui.php`) مع حفظ اللغة في `session` و `cookie` في Laravel لمنع أي وميض عند عمل Refresh.
- عند التبديل بين اللغات عبر `POST /lang/switch`، يرسل Frontend فقط مفاتيح `[data-i18n]` و `[data-i18n-placeholder]` الموجودة في الصفحة الحالية (`keys`) فيُرجع Laravel ترجمتها عبر `__(...)` مع `validation` ويُحدّث الواجهة وأخطاء التحقق الظاهرة فوراً بدون Refresh (مما يدعم آلاف ملفات الترجمة بكفاءة).
- دالة `__(key, replace)` (و `trans()` و `lang()`) تقرأ مباشرة من `window.__phpLang` القادم من PHP وتُستخدم في `FormRequest` وفي أي Controller.

---

### 📦 `request.all()`, `compact()`, ورفع الملفات

- **إرسال `request.data` مع جميع الأحداث**: يتم إرسال `request.data` (بما فيها سمات `data-*` مع تحويل `-` إلى `_`) في جميع الأحداث عبر `Route` وليس `submit` فقط.
- **دعم الملفات (`File` / `FormData`)**:
  - `request.all()` و `request.<field>` تحتوي على كائن `File` الفعلي لحقول `<input type="file">` بدلاً من `C:\fakepath\...`.
  - `Route.post()` يحوّل الطلب تلقائياً إلى `FormData` (`multipart/form-data`) عند وجود ملفات.
  - `view()` تحوّل كائنات `File` تلقائياً إلى `{ name, type, size, isImage, previewUrl }` وتزيل `d-none` عن العنصر المستهدف تلقائياً.
- **`compact()` للمتغيرات المحلية**: `compact('name', 'email', 'file')` تقرأ المتغيرات المحلية مباشرة من نطاق دالة الـ Controller وتضيف `locale` تلقائياً عند التمرير لـ `view()`.

---

### 💡 أمثلة متقدمة (Advanced Examples)

#### **مثال 1: الحصول على جميع التعليقات من جميع المنشورات**

```javascript
const allComments = collect(usersArray)
    .map(user => user.posts)
    .collapse()
    .map(post => post.comments)
    .collapse()
    .all();

// النتيجة: جميع التعليقات من جميع المنشورات
```

#### **مثال 2: البحث عن مستخدم ومنشوراته**

```javascript
const user = collect(usersArray)
    .where('name', 'eslam')
    .map(u => ({
        ...u,
        posts: collect(u.posts)
            .where('user_id', u.id)
            .sortByDesc('id')
            .get()
    }))
    .first();
```

#### **مثال 3: إحصائيات المنشورات**

```javascript
const stats = collect(usersArray)
    .map(user => user.posts)
    .collapse()
    .reduce((acc, post) => {
        acc.totalPosts++;
        acc.totalComments += post.comments.length;
        return acc;
    }, { totalPosts: 0, totalComments: 0 });

// النتيجة: { totalPosts: 5, totalComments: 5 }
```

---

### 🎯 ملخص الطرق الأساسية

| الطريقة | الوصف | النتيجة |
|--------|-------|--------|
| `where()` | البحث عن قيمة محددة | Collection |
| `map()` | تحويل كل عنصر | Collection |
| `pluck()` | استخراج خاصية واحدة | Collection |
| `filter()` | تصفية العناصر | Collection |
| `first()` | الحصول على الأول | العنصر |
| `last()` | الحصول على الأخير | العنصر |
| `count()` | عد العناصر | رقم |
| `sum()` | جمع القيم | رقم |
| `all()` | جلب كل العناصر مباشرة (دون شروط) | Collection |
| `get()` | تنفيذ الاستعلام بعد `where` / `orderBy` / `select` | Collection |
| `orderBy()` | ترتيب العناصر تصاعدياً أو تنازلياً | Collection |
| `paginate()` | تقسيم العناصر إلى صفحات مثل Laravel | Paginator Object |
