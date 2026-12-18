/**
 * MakeViewCommand - إنشاء View / Component حسب نوع المشروع (APP_TYPE: blade | jsx | tsx | vue)
 */

const BaseCommand = require('./BaseCommand');
const fs = require('fs');
const path = require('path');

class MakeViewCommand extends BaseCommand {
    handle(args) {
        if (!args || args.length === 0) {
            console.error('\x1b[31mError: View name is required\x1b[0m');
            console.log('Example: node artisanJs make:view form-result');
            console.log('Example: node artisanJs make:view auth/login --jsx');
            console.log('Example: node artisanJs make:view user-card --tsx');
            console.log('Example: node artisanJs make:view profile --vue');
            return;
        }

        const name = args[0];
        let appType = this.detectAppType(args.slice(1));
        const parsed = this.parseViewName(name, appType);

        if (fs.existsSync(parsed.filePath)) {
            console.log('\x1b[33mWarning: File already exists: ' + parsed.filePath + '\x1b[0m');
            return;
        }

        const content = this.buildContent(appType, parsed);
        this.writeFile(parsed.filePath, content);

        console.log(`\x1b[32m✅ View (${appType}) created successfully: ${parsed.filePath}\x1b[0m`);
    }

    detectAppType(flags) {
        const supported = ['blade', 'jsx', 'tsx', 'vue'];
        for (const flag of flags) {
            const clean = flag.replace(/^--/, '').toLowerCase();
            if (supported.includes(clean)) {
                return clean;
            }
        }

        const envPath = path.join(process.cwd(), '.env');
        if (fs.existsSync(envPath)) {
            const envContent = fs.readFileSync(envPath, 'utf8');
            const match = envContent.match(/^APP_TYPE=(.+)$/m);
            if (match && match[1]) {
                const envType = match[1].trim().toLowerCase();
                if (supported.includes(envType)) {
                    return envType;
                }
            }
        }

        return 'blade';
    }

    toStudly(str) {
        return str
            .split(/[-_]+/)
            .filter(Boolean)
            .map(part => part.charAt(0).toUpperCase() + part.slice(1))
            .join('');
    }

    parseViewName(name, appType) {
        const parts = name.split('/');
        const rawName = parts[parts.length - 1];
        const namespace = parts.slice(0, -1).join('/');

        if (appType === 'blade') {
            return {
                viewName: rawName,
                componentName: this.toStudly(rawName),
                filePath: namespace
                    ? path.join('resources/views', namespace, `${rawName}.blade.php`)
                    : path.join('resources/views', `${rawName}.blade.php`)
            };
        }

        const componentName = this.toStudly(rawName);
        const studlyNamespace = namespace
            ? namespace.split('/').map(s => this.toStudly(s)).join('/')
            : '';

        return {
            viewName: rawName,
            componentName,
            filePath: studlyNamespace
                ? path.join('resources/js/Components', studlyNamespace, `${componentName}.${appType}`)
                : path.join('resources/js/Components', `${componentName}.${appType}`)
        };
    }

    buildContent(appType, parsed) {
        if (appType === 'jsx') {
            return `export default function ${parsed.componentName}({ data = {} }) {
    return (
        <div>
            {/* ${parsed.componentName} Component */}
            <pre>{JSON.stringify(data, null, 2)}</pre>
        </div>
    );
}
`;
        }

        if (appType === 'tsx') {
            return `interface ${parsed.componentName}Props {
    data?: Record<string, any>;
}

export default function ${parsed.componentName}({ data = {} }: ${parsed.componentName}Props) {
    return (
        <div>
            {/* ${parsed.componentName} Component */}
            <pre>{JSON.stringify(data, null, 2)}</pre>
        </div>
    );
}
`;
        }

        if (appType === 'vue') {
            return `<script setup>
defineProps({
    data: {
        type: Object,
        default: () => ({})
    }
});
</script>

<template>
    <div>
        <!-- ${parsed.componentName} Component -->
        <pre>{{ data }}</pre>
    </div>
</template>
`;
        }

        return `<div>
    {{-- ${parsed.viewName} Blade View --}}
    <pre>{{ json_encode($data ?? [], JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE) }}</pre>
</div>
`;
    }
}

module.exports = MakeViewCommand;
