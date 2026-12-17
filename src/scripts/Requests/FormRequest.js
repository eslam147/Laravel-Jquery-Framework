import Requests from './Request.js';

export default class FormRequest extends Requests {
    constructor(selector){
        super(selector);
        this.errors = {};

        return new Proxy(this, {
            get(target, prop){
                if(prop in target) {
                    const value = target[prop];
                    if(typeof value === 'function') {
                        return value.bind(target);
                    }
                    return value;
                }

                const proto = Object.getPrototypeOf(target);
                if(proto && prop in proto) {
                    const value = proto[prop];
                    if(typeof value === 'function') {
                        return value.bind(target);
                    }
                    return value;
                }

                if(prop in target.data) return target.data[prop];
                return undefined;
            },
            has(target, prop){
                return prop in target || prop in target.data;
            },
            ownKeys(target){
                return [...Object.keys(target), ...Object.keys(target.data)];
            },
            getOwnPropertyDescriptor(target, prop){
                if(prop in target.data){
                    return {
                        enumerable: true,
                        configurable: true,
                        value: target.data[prop]
                    };
                }
                if(prop in target){
                    return Object.getOwnPropertyDescriptor(target, prop);
                }
            }
        });
    }

    authorize(){ return true; }

    rules(){ return {}; }

    messages(){ return {}; }

    customAttributes(){ return {}; }

    getErrorMessage(field, rule, param = null){
        const customMessages = this.messages();
        const ruleName = rule.split(':')[0].trim();
        const messageKey = `${field}.${ruleName}`;

        if(customMessages && customMessages[messageKey]){
            return customMessages[messageKey];
        }

        const translate = (typeof window !== 'undefined' && typeof window.__ === 'function')
            ? window.__
            : (k) => k;

        const customAttrs = typeof this.customAttributes === 'function' ? this.customAttributes() : {};
        const attrKey = `validation.attributes.${field}`;
        const translatedAttr = translate(attrKey);
        const attr = (customAttrs && customAttrs[field])
            || (translatedAttr !== attrKey ? translatedAttr : field);

        const langKey = `validation.${ruleName}`;
        const translatedMsg = translate(langKey, {
            attribute: attr,
            min: param,
            max: param
        });

        if(translatedMsg && translatedMsg !== langKey){
            return translatedMsg;
        }

        return `${attr} is invalid`;
    }

    validate(){
        if(typeof this.authorize === 'function'){
            const authorized = this.authorize();
            if(authorized === false){
                this.errors = {
                    _authorize: 'You are not authorized to perform this action'
                };
                return false;
            }
        }

        this.errors = {};
        const rules = this.rules();

        if(!this.data || typeof this.data !== 'object'){
            this.data = {};
        }

        if(this.form){
            this.data = this.collect();
        }

        for(const field in rules){
            const ruleValue = rules[field];
            let ruleList = [];
            if(typeof ruleValue === 'string') ruleList = ruleValue.split('|').filter(Boolean);
            else if(Array.isArray(ruleValue)) ruleList = ruleValue.filter(Boolean);

            for(const rawRule of ruleList){
                const rule = rawRule.trim();
                const fieldValue = this.data[field];
                const fieldValueStr = fieldValue !== undefined && fieldValue !== null ? String(fieldValue) : '';

                if(rule === 'required'){
                    if(fieldValue === undefined || fieldValue === null || fieldValueStr.trim() === ''){
                        this.errors[field] = this.getErrorMessage(field, 'required');
                        break;
                    }
                }

                if(rule === 'string' && fieldValue !== undefined && fieldValue !== null){
                    if(typeof fieldValue !== 'string'){
                        this.errors[field] = this.getErrorMessage(field, 'string');
                        break;
                    }
                }

                if(rule === 'email' && fieldValue !== undefined && fieldValue !== null && fieldValueStr.trim() !== ''){
                    if(!/\S+@\S+\.\S+/.test(fieldValueStr)){
                        this.errors[field] = this.getErrorMessage(field, 'email');
                        break;
                    }
                }

                if(rule.startsWith('min:') && fieldValueStr.trim() !== ''){
                    const minVal = parseInt(rule.split(':')[1], 10);
                    if(!isNaN(minVal) && fieldValueStr.trim().length < minVal){
                        this.errors[field] = this.getErrorMessage(field, 'min', minVal);
                        break;
                    }
                }

                if(rule.startsWith('max:') && fieldValueStr.trim() !== ''){
                    const maxVal = parseInt(rule.split(':')[1], 10);
                    if(!isNaN(maxVal) && fieldValueStr.trim().length > maxVal){
                        this.errors[field] = this.getErrorMessage(field, 'max', maxVal);
                        break;
                    }
                }
            }
        }

        if(this.form){
            const inputs = this.form.querySelectorAll('input, select, textarea');
            inputs.forEach(input => {
                const hasError = this.errors[input.name] && this.errors[input.name].trim() !== '';

                if(hasError){
                    input.classList.add('is-invalid');
                } else {
                    input.classList.remove('is-invalid');
                }

                let errorEl = input.nextElementSibling;
                if(!errorEl || !errorEl.classList.contains('error-message')){
                    errorEl = document.createElement('div');
                    errorEl.className = 'error-message';
                    errorEl.style.color = 'red';
                    errorEl.style.fontSize = '12px';
                    errorEl.style.marginTop = '5px';
                    input.insertAdjacentElement('afterend', errorEl);
                }
                errorEl.innerText = this.errors[input.name] || '';
            });
        }

        return Object.keys(this.errors).length === 0;
    }
}
