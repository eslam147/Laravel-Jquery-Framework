class Collection {
    static _registry = {};

    constructor(items = [], name = 'Collection', hasQuery = false) {
        this.name = name;
        this._hasQuery = hasQuery;
        if (
            typeof items === 'string' ||
            typeof items === 'number' ||
            typeof items === 'boolean'
        ) {
            this.items = [items];
            this.isAssoc = false;
            return;
        }
        if (Array.isArray(items)) {
            this.items = items;
            this.isAssoc = false;
            return;
        }
        if (items && typeof items === 'object') {
            this.items = items;
            this.isAssoc = true;
            return;
        }
        this.items = [];
        this.isAssoc = false;
    }

    static all(items = [], columns = null) {
        return new Collection(items).all(columns);
    }

    all(columns = null) {
        if (this._hasQuery) {
            throw new Error('all() cannot be called after query conditions (where, orderBy, select). Use get() instead.');
        }
        if (Array.isArray(columns)) {
            return new Collection(this._pickColumns(this.items, columns), this.name, false);
        }
        return new Collection(this.items, this.name, false);
    }

    _pickColumns(items, columns) {
        if (!Array.isArray(items)) return items;
        return items.map(item => {
            const newItem = {};
            columns.forEach(k => {
                if (item && typeof item === 'object' && k in item) {
                    newItem[k] = item[k];
                }
            });
            return newItem;
        });
    }
    first(callback = null, defaultValue = null) {
        if (!callback) return this.items[0] ?? defaultValue;
        return this.items.find(callback) ?? defaultValue;
    }
    last(callback = null, defaultValue = null) {
        if (!callback) return this.items[this.items.length - 1] ?? defaultValue;
        for (let i = this.items.length - 1; i >= 0; i--) {
            if (callback(this.items[i])) return this.items[i];
        }
        return defaultValue;
    }
    get(indexOrColumns = null, defaultValue = null) {
        if (typeof indexOrColumns === 'number' || typeof indexOrColumns === 'string') {
            return this.items[indexOrColumns] ?? defaultValue;
        }
        if (Array.isArray(indexOrColumns)) {
            return new Collection(this._pickColumns(this.items, indexOrColumns), this.name, false);
        }
        return new Collection(this.items, this.name, false);
    }

    paginate(perPage = 15, page = null) {
        const perPageNum = Math.max(1, parseInt(perPage, 10) || 15);
        let currentPage = page;
        if (currentPage === null && typeof window !== 'undefined' && window.location) {
            const params = new URLSearchParams(window.location.search);
            currentPage = parseInt(params.get('page'), 10) || 1;
        }
        currentPage = Math.max(1, parseInt(currentPage, 10) || 1);

        const total = Array.isArray(this.items) ? this.items.length : 0;
        const lastPage = Math.max(1, Math.ceil(total / perPageNum));
        const offset = (currentPage - 1) * perPageNum;
        const pageItems = Array.isArray(this.items) ? this.items.slice(offset, offset + perPageNum) : [];
        const from = pageItems.length > 0 ? offset + 1 : null;
        const to = pageItems.length > 0 ? offset + pageItems.length : null;
        const collectionName = this.name;

        return {
            data: pageItems,
            current_page: currentPage,
            per_page: perPageNum,
            total,
            last_page: lastPage,
            from,
            to,
            has_more_pages: currentPage < lastPage,
            on_first_page: currentPage <= 1,
            next_page: currentPage < lastPage ? currentPage + 1 : null,
            prev_page: currentPage > 1 ? currentPage - 1 : null,
            items() { return pageItems; },
            collection() { return new Collection(pageItems, collectionName, false); },
            totalItems() { return total; },
            perPage() { return perPageNum; },
            currentPage() { return currentPage; },
            lastPage() { return lastPage; },
            hasMorePages() { return currentPage < lastPage; },
            onFirstPage() { return currentPage <= 1; },
        };
    }

    has(index) { return index >= 0 && index < this.items.length; }
    // ================= Transformation =================
    map(callback) { return new Collection(this.items.map(callback)); }
    mapWithKeys(callback) {
        const obj = {};
        this.items.forEach(item => Object.assign(obj, callback(item)));
        return new Collection(obj);
    }
    filter(callback) { return new Collection(this.items.filter(callback)); }
    reject(callback) { return new Collection(this.items.filter(i => !callback(i))); }
    flatten(depth = Infinity) {
        const flat = (arr, d) => arr.reduce((acc, val) => {
            if (Array.isArray(val) && d > 0) return acc.concat(flat(val, d - 1));
            else return acc.concat(val);
        }, []);
        return new Collection(flat(this.items, depth));
    }
    collapse() {
        return new Collection(this.items.reduce((acc, val) => acc.concat(val), []));
    }
    // ==== Filtering ====
    where(key, operatorOrValue, value = undefined) {
        if (value === undefined) {
            return new Collection(this.items.filter(i => i[key] === operatorOrValue), this.name, true);
        }
        const op = operatorOrValue;
        return new Collection(this.items.filter(i => {
            const v = i[key];
            if (op === '=' || op === '==') return v == value;
            if (op === '===') return v === value;
            if (op === '!=' || op === '<>') return v != value;
            if (op === '!==') return v !== value;
            if (op === '>') return v > value;
            if (op === '>=') return v >= value;
            if (op === '<') return v < value;
            if (op === '<=') return v <= value;
            return v === value;
        }), this.name, true);
    }
    whereIn(key, arr) { return new Collection(this.items.filter(i=>arr.includes(i[key])), this.name, true); }
    whereNotIn(key, arr) { return new Collection(this.items.filter(i=>!arr.includes(i[key])), this.name, true); }
    whereNull(key) { return new Collection(this.items.filter(i=>i[key]==null), this.name, true); }
    orderBy(key, direction = 'asc') {
        const dir = String(direction).toLowerCase() === 'desc' ? -1 : 1;
        const sorted = [...this.items].sort((a, b) => {
            if (a[key] > b[key]) return 1 * dir;
            if (a[key] < b[key]) return -1 * dir;
            return 0;
        });
        return new Collection(sorted, this.name, true);
    }
    whereNotNull(key) { return new Collection(this.items.filter(i=>i[key]!=null)); }

    whereId(value) { return this.where('id', value); } // <-- هنا

    whereHas(relation, fn){
        return new Collection(this.items.filter(i=>{
            if(!i[relation] || !Array.isArray(i[relation])) return false;
            return fn(new Collection(i[relation]));
        }));
    }

    whereDoesntHave(relation, fn){
        return new Collection(this.items.filter(i=>{
            if(!i[relation] || !Array.isArray(i[relation])) return true;
            return !fn(new Collection(i[relation]));
        }));
    }

    having(fn) { return new Collection(this.items.filter(fn)); }

    // ==== Relationships ====
    with(relation, relatedOrFn = null, foreignKey = null, localKey = 'id', fn = null) {
        // دعم تمرير مصفوفة علاقات مثل: with(['posts', 'comments'])
        if (Array.isArray(relation)) {
            let current = this;
            relation.forEach(rel => {
                current = current.with(rel);
            });
            return current;
        }

        // دعم تمرير كائن مثل: with({ posts: (q) => q.where('id', 1) })
        if (relation && typeof relation === 'object') {
            let current = this;
            Object.entries(relation).forEach(([relName, relCallback]) => {
                current = current.with(relName, relCallback);
            });
            return current;
        }

        // الحالة 1: with('posts') أو with('posts', fn)
        if (typeof relatedOrFn === 'function' || relatedOrFn === null) {
            const callback = relatedOrFn;
            const registered = Collection._registry[relation]
                || (typeof window !== 'undefined' ? window[relation] : null);

            if (registered) {
                const relatedItems = registered instanceof Collection
                    ? registered.items
                    : (Array.isArray(registered) ? registered : []);
                return this._attachRelated(relation, relatedItems, foreignKey, localKey, callback);
            }

            const items = this.items.map(i => {
                if (i[relation] && callback) {
                    const res = callback(new Collection(i[relation]));
                    i[relation] = res instanceof Collection ? res.items : res;
                }
                return i;
            });
            return new Collection(items, this.name, false);
        }

        // الحالة 2: تمرير Collection أو Array منفصلة للعلاقة (مثل with('posts', posts))
        const relatedItems = relatedOrFn instanceof Collection
            ? relatedOrFn.items
            : (Array.isArray(relatedOrFn) ? relatedOrFn : []);

        if (typeof foreignKey === 'function') {
            fn = foreignKey;
            foreignKey = null;
        }

        return this._attachRelated(relation, relatedItems, foreignKey, localKey, fn);
    }

    _attachRelated(relation, relatedItems, foreignKey = null, localKey = 'id', fn = null) {
        let fk = foreignKey;
        if (!fk && relatedItems.length > 0 && relatedItems[0] && typeof relatedItems[0] === 'object') {
            const sample = relatedItems[0];
            if ('user_id' in sample) {
                fk = 'user_id';
            } else {
                const idKeys = Object.keys(sample).filter(k => k.endsWith('_id'));
                fk = idKeys[0] || 'user_id';
            }
        }
        fk = fk || 'user_id';

        const items = this.items.map(i => {
            const matched = relatedItems.filter(r => r && r[fk] === i[localKey]);
            let relResult = matched;
            if (typeof fn === 'function') {
                const res = fn(new Collection(matched));
                relResult = res instanceof Collection ? res.items : res;
            }
            return { ...i, [relation]: relResult };
        });

        return new Collection(items, this.name, false);
    }

    // ==== Joins ====
    join(otherCollection, localKey, foreignKey, alias=null){
        const joined = [];
        this.items.forEach(item=>{
            otherCollection.items.forEach(other=>{
                if(item[localKey]===other[foreignKey]){
                    joined.push({...item, ...(alias?{[alias]:other}:other)});
                }
            });
        });
        return new Collection(joined);
    }

    leftJoin(otherCollection, localKey, foreignKey, alias=null){
        const joined=[];
        this.items.forEach(item=>{
            let matched=false;
            otherCollection.items.forEach(other=>{
                if(item[localKey]===other[foreignKey]){
                    joined.push({...item, ...(alias?{[alias]:other}:other)});
                    matched=true;
                }
            });
            if(!matched) joined.push({...item});
        });
        return new Collection(joined);
    }

    rightJoin(otherCollection, localKey, foreignKey, alias=null){
        const joined=[];
        otherCollection.items.forEach(other=>{
            let matched=false;
            this.items.forEach(item=>{
                if(item[localKey]===other[foreignKey]){
                    joined.push({...item, ...(alias?{[alias]:other}:other)});
                    matched=true;
                }
            });
            if(!matched) joined.push({...other});
        });
        return new Collection(joined);
    }

    fullJoin(otherCollection, localKey, foreignKey, alias=null){
        const joined=[];
        const usedOther=new Set();

        this.items.forEach(item=>{
            let matched=false;
            otherCollection.items.forEach((other,i)=>{
                if(item[localKey]===other[foreignKey]){
                    joined.push({...item, ...(alias?{[alias]:other}:other)});
                    matched=true;
                    usedOther.add(i);
                }
            });
            if(!matched) joined.push({...item});
        });

        otherCollection.items.forEach((other,i)=>{
            if(!usedOther.has(i)) joined.push({...other});
        });

        return new Collection(joined);
    }

    // ==== Aggregates ====
    sum(key) { return this.items.reduce((a,b)=>a+(b[key]||0),0); }
    avg(key) { return this.items.length ? this.sum(key)/this.items.length : 0; }
    max(key) { return Math.max(...this.items.map(i=>i[key]||-Infinity)); }
    min(key) { return Math.min(...this.items.map(i=>i[key]||Infinity)); }

    reduce(fn, init) { return this.items.reduce(fn, init); }
    tap(fn) { fn(this); return this; }
    each(fn) { this.items.forEach(fn); return this; }

    // ==== Selection ====
    pluck(key) { return new Collection(this.items.map(i=>i[key])); }

    select(...keys) {
        const cols = Array.isArray(keys[0]) ? keys[0] : keys;
        return new Collection(this._pickColumns(this.items, cols), this.name, true);
    }

    unique(key) {
        const seen = new Set();
        return new Collection(this.items.filter(i=>{
            const val = i[key];
            if(seen.has(val)) return false;
            seen.add(val);
            return true;
        }));
    }

    sort(callback) { return new Collection([...this.items].sort(callback)); }
    sortBy(key) { return this.sort((a,b)=> (a[key] > b[key]?1:(a[key]<b[key]?-1:0))); }
    sortByDesc(key) { return this.sort((a,b)=> (a[key] < b[key]?1:(a[key]>b[key]?-1:0))); }
    reverse() { return new Collection([...this.items].reverse()); }
    shuffle() { return new Collection([...this.items].sort(()=>Math.random()-0.5)); }

    // ================= Adding & Removing =================
    push(item) { this.items.push(item); return this; }
    prepend(item) { this.items.unshift(item); return this; }
    pop() { return this.items.pop(); }
    shift() { return this.items.shift(); }
    merge(items) { return new Collection([...this.items, ...items]); }
    concat(items) { return this.merge(items); }
    union(items) {
        const set = new Set([...this.items, ...items]);
        return new Collection(Array.from(set));
    }
    contains(value) { return this.items.includes(value); }
    search(value) { return this.items.indexOf(value); }
    firstWhere(key, val) { return this.items.find(i=>i[key]===val); }
    lastWhere(key, val) { return [...this.items].reverse().find(i=>i[key]===val); }
    groupBy(key) {
        const grouped = {};
        this.items.forEach(i=>{
            const k=i[key];
            if(!grouped[k]) grouped[k]=[];
            grouped[k].push(i);
        });
        return new Collection(grouped);
    }
    keyBy(key) {
        const keyed = {};
        this.items.forEach(item => {
            const k = typeof key === 'function' ? key(item) : item[key];
            keyed[k] = item;
        });
        return new Collection(keyed);
    }
    chunk(size) {
        const chunks = [];
        for (let i = 0; i < this.items.length; i += size) {
            chunks.push(new Collection(this.items.slice(i, i + size)));
        }
        return new Collection(chunks);
    }
    // ================= Checking =================
    isEmpty() { return this.items.length === 0; }
    isNotEmpty() { return !this.isEmpty(); }
    every(callback) { return this.items.every(callback); }
    some(callback) { return this.items.some(callback); }
    // ================= Conversion =================
    toArray() { return this.items; }
    toJSON() { return JSON.stringify(this.items, null, 2); }
    jsonSerialize() { return this.toJSON(); }
    // ==== dd ====
    dump() {
        const popup = window.open("", "_blank", "width=600,height=600,scrollbars=yes,resizable=yes");
        const doc = popup.document;
        doc.body.style.fontFamily = "Menlo, Monaco, Consolas, monospace";
        doc.body.style.background = "#18171B";
        doc.body.style.color = "#FFA500";
        doc.body.style.padding = "10px";
        doc.body.style.whiteSpace = "pre";
        doc.body.style.lineHeight = "1.2em";

        const createRow = (key, value, depth = 0, firstOpen=false) => {
            const row = doc.createElement('div');
            row.style.marginLeft = depth * 45 + "px";

            const keySpan = doc.createElement('span');
            keySpan.style.color = "#00FF00";
            keySpan.textContent = key + " => ";
            row.appendChild(keySpan);

            if(typeof value === 'object' && value !== null) {
                const isArray = Array.isArray(value);
                const typeSpan = doc.createElement('span');
                typeSpan.style.color = "#00FFFF";
                typeSpan.textContent = isArray ? `Array[${value.length}]` : "Object";
                row.appendChild(typeSpan);

                const toggle = doc.createElement('span');
                toggle.textContent = firstOpen ? "▼" : "▶";
                toggle.style.cursor = "pointer";
                toggle.style.color = "#FFA500";
                row.appendChild(toggle);

                const inner = doc.createElement('div');
                inner.style.display = firstOpen ? "block" : "none";

                const openBracket = doc.createElement('div');
                openBracket.style.marginLeft = depth * 45 + "px";
                openBracket.style.color = "#AAAAAA";
                openBracket.textContent = isArray ? "[" : "{";
                inner.appendChild(openBracket);

                Object.entries(value).forEach(([k,v])=>{
                    inner.appendChild(createRow(k,v,depth+1,false));
                });

                const closeBracket = doc.createElement('div');
                closeBracket.style.marginLeft = depth * 45 + "px";
                closeBracket.style.color = "#AAAAAA";
                closeBracket.textContent = isArray ? "]" : "}";
                inner.appendChild(closeBracket);

                toggle.onclick = () => {
                    if(inner.style.display==='none'){
                        inner.style.display='block';
                        toggle.textContent = "▼";
                    } else {
                        inner.style.display='none';
                        toggle.textContent = "▶";
                    }
                };

                row.appendChild(inner);

            } else {
                const valueSpan = doc.createElement('span');
                valueSpan.style.color = "#FFA500";
                valueSpan.textContent = value;
                row.appendChild(valueSpan);
            }

            return row;
        };

        const title = doc.createElement('div');
        title.textContent = `Collection: ${this.name} (${this.items.length})`;
        title.style.fontWeight = "bold";
        title.style.color = "#00FFFF";
        title.style.marginBottom = "10px";
        doc.body.appendChild(title);
        this.items.forEach((item,index)=>{
            const header = doc.createElement('div');
            const toggle = doc.createElement('span');
            toggle.textContent = "▼";
            toggle.style.cursor = "pointer";
            toggle.style.marginRight = "5px";
            toggle.style.color = "#FFA500";

            const indexSpan = doc.createElement('span');
            indexSpan.style.color="#00FFFF";
            indexSpan.textContent = `[${index}] ${Array.isArray(item)?'Array':'Object'}`;
            header.appendChild(toggle);
            header.appendChild(indexSpan);
            doc.body.appendChild(header);

            const inner = doc.createElement('div');
            inner.style.display = "block";

            const openBracket = doc.createElement('div');
            openBracket.style.marginLeft = "20px";
            openBracket.style.color = "#AAAAAA";
            openBracket.textContent = Array.isArray(item) ? "[" : "{";
            inner.appendChild(openBracket);

            Object.entries(item).forEach(([k,v])=>{
                inner.appendChild(createRow(k,v,1,false));
            });

            const closeBracket = doc.createElement('div');
            closeBracket.style.marginLeft = "20px";
            closeBracket.style.color = "#AAAAAA";
            closeBracket.textContent = Array.isArray(item) ? "]" : "}";
            inner.appendChild(closeBracket);

            toggle.onclick = () => {
                if(inner.style.display==='none'){
                    inner.style.display='block';
                    toggle.textContent = "▼";
                } else {
                    inner.style.display='none';
                    toggle.textContent = "▶";
                }
            };

            doc.body.appendChild(inner);
        });
    }
}

// ==== Helpers ====
window.collect = (items, name = 'Collection') => {
    const resolvedName = (name === 'Collection' && typeof window !== 'undefined' && window.__lastCollectName)
        ? window.__lastCollectName
        : name;
    if (typeof window !== 'undefined') {
        window.__lastCollectName = null;
    }
    const instance = new Collection(items, resolvedName);
    if (resolvedName && resolvedName !== 'Collection') {
        Collection._registry[resolvedName] = instance;
    }
    return instance;
};
if (!window.dd) {
window.dd = (...args) => {
    args.forEach(a => {
        // لو Collection بالفعل
        if (a instanceof Collection) {
            a.dump();
            return;
        }
        // لو Array أو Object
        if (typeof a === 'object' && a !== null) {
            collect(a, 'Auto Collection').dump();
            return;
        }
        // لو قيمة بسيطة
        const popup = window.open("", "_blank", "width=600,height=400");
        popup.document.body.style.fontFamily = "Menlo, Monaco, Consolas, monospace";
        popup.document.body.style.background = "#18171B";
        popup.document.body.style.color = "#FFA500";
        popup.document.body.style.padding = "10px";
        popup.document.body.textContent = a;
    });
    throw new Error("dd stop");
};
}
