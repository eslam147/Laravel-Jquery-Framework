/**
 * MakeControllerCommand - إنشاء Controller class جديد
 */

const BaseCommand = require('./BaseCommand');
const fs = require('fs');
const path = require('path');

class MakeControllerCommand extends BaseCommand {
    handle(args) {
        if (!args || args.length === 0) {
            console.error('\x1b[31mError: Controller name is required\x1b[0m');
            console.log('Example: node artisanJs make:controller ButtonController');
            console.log('Example: node artisanJs make:controller ButtonController --id');
            console.log('Example: node artisanJs make:controller ButtonController --class');
            console.log('Example: node artisanJs make:controller TestReadController --match="_"');
            console.log('Example: node artisanJs make:controller TestReadController --match="-"');
            return;
        }

        const name = args[0];
        
        // Parse options
        let selectorType = 'class'; // default
        let matchChar = '.';
        const supportedEvents = new Set([
            'submit', 'reset',
            'change', 'input', 'blur', 'focus', 'focusin', 'focusout', 'select', 'invalid',
            'click', 'dblclick', 'contextmenu', 'mouseenter', 'mouseleave', 'mouseover', 'mouseout', 'mousedown', 'mouseup', 'mousemove', 'wheel',
            'keyup', 'keydown', 'keypress',
            'touchstart', 'touchend', 'touchmove', 'touchcancel',
            'drag', 'dragstart', 'dragend', 'dragover', 'dragenter', 'dragleave', 'drop',
            'scroll', 'resize', 'load', 'beforeunload', 'error',
            'play', 'pause', 'ended', 'volumechange', 'timeupdate'
        ]);
        const selectedEvents = [];
        
        for (let i = 1; i < args.length; i++) {
            const arg = args[i];
            if (arg === '--id') {
                selectorType = 'id';
            } else if (arg === '--class') {
                selectorType = 'class';
            } else if (arg === '--match' && i + 1 < args.length) {
                const matchValue = args[++i];
                matchChar = matchValue.replace(/^["']|["']$/g, '');
                // If empty after removing quotes, use the original value
                if (!matchChar && matchValue) {
                    matchChar = matchValue;
                }
            } else if (arg.startsWith('--')) {
                const eventNames = arg.slice(2).split(',');
                for (const rawName of eventNames) {
                    const eventName = rawName.trim().toLowerCase();
                    if (supportedEvents.has(eventName) && !selectedEvents.includes(eventName)) {
                        selectedEvents.push(eventName);
                    }
                }
            }
        }
        
        const parsed = this.parseControllerName(name, selectorType, matchChar);

        // Check if file exists
        if (fs.existsSync(parsed.filePath)) {
            console.log('\x1b[33mWarning: File already exists: ' + parsed.filePath + '\x1b[0m');
            return;
        }

        // Read template
        let template = this.readTemplate('Controller.js.template');

        // إذا تم تحديد أحداث معينة مثل --click --change، أنشئ تلك الدوال فقط
        if (selectedEvents.length > 0) {
            const methodsBlock = selectedEvents
                .map(ev => `    ${ev}() {\n\n    }`)
                .join('\n');

            template = [
                "import Controller from '../../../../jquery-framework/scripts/Controller.js';",
                '',
                'export default class {{CLASS_NAME}} extends Controller',
                '{',
                '    selector()',
                '    {',
                "        return '{{SELECTOR}}';",
                '    }',
                '',
                methodsBlock,
                '}',
            ].join('\n');
        }

        // Prepare data
        const replacements = {
            CLASS_NAME: parsed.className,
            FULL_PATH: parsed.filePath,
            SELECTOR: parsed.selector
        };

        // Replace placeholders
        const content = this.replacePlaceholders(template, replacements);

        // Write file
        this.writeFile(parsed.filePath, content);

        console.log('\x1b[32m✅ Controller created successfully: ' + parsed.filePath + '\x1b[0m');
    }

    /**
     * Parse controller name and generate selector
     */
    parseControllerName(name, selectorType, matchChar) {
        const parts = name.split('/');
        const className = parts[parts.length - 1];
        const namespace = parts.slice(0, -1).join('/');
        
        // Generate selector from class name
        let selector = '';
        if (selectorType === 'id') {
            // Convert ButtonController to #button
            selector = '#' + this.toKebabCase(className.replace(/Controller$/, ''));
        } else {
            // Convert ButtonController to .button
            selector = '.' + this.toKebabCase(className.replace(/Controller$/, ''));
        }
        
        // Apply match character if specified
        if (matchChar && matchChar !== '.') {
            selector = selector.replace(/\./g, matchChar);
        }
        
        return {
            className: className,
            namespace: namespace,
            fullPath: name,
            directory: namespace ? path.join('public/Jquery-Framework/app/Http/controllers', namespace) : 'public/Jquery-Framework/app/Http/controllers',
            filePath: namespace 
                ? path.join('public/Jquery-Framework/app/Http/controllers', namespace, className + '.js')
                : path.join('public/Jquery-Framework/app/Http/controllers', className + '.js'),
            selector: selector
        };
    }

    /**
     * Convert string to kebab-case
     */
    toKebabCase(str) {
        return str
            .replace(/([a-z])([A-Z])/g, '$1-$2')
            .replace(/([A-Z])([A-Z][a-z])/g, '$1-$2')
            .toLowerCase();
    }
}

module.exports = MakeControllerCommand;

