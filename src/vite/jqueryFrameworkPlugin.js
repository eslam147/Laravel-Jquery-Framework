import fs from 'fs';
import path from 'path';

function collectJsFiles(dir, baseDir = dir) {
    if (!fs.existsSync(dir)) return [];
    const results = [];
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const fullPath = path.join(dir, entry.name);
        if (entry.isDirectory()) {
            results.push(...collectJsFiles(fullPath, baseDir));
        } else if (entry.isFile() && entry.name.endsWith('.js')) {
            results.push(fullPath);
        }
    }
    return results;
}

export function transformControllerCode(code) {
    const lines = code.split('\n');
    const out = [];

    for (let line of lines) {
        const trimmed = line.trim();
        if ((trimmed.startsWith('namespace') || trimmed.startsWith('use')) && !trimmed.startsWith('import')) {
            continue;
        }

        line = line.replace(/(\s*)(public|private|protected)\s+function\s+/, '$1');

        const aliases = [];
        line = line.replace(
            /^(\s*(?:async\s+)?[a-zA-Z_$][\w$]*\s*\()([^)]+)(\)\s*\{)/,
            (full, prefix, paramsStr, suffix) => {
                const normalizedParams = paramsStr.split(',').map((param) => {
                    const typedMatch = param.trim().match(/^([A-Z][A-Za-z0-9_$]*)\s+([A-Za-z_$][A-Za-z0-9_$]*)$/);
                    if (!typedMatch) return param;
                    const [, typeName, varName] = typedMatch;
                    if (typeName === 'Request' && varName.endsWith('Request')) {
                        aliases.push(`const request = ${varName};`);
                        return varName;
                    }
                    if (typeName === 'Request') {
                        if (varName !== 'request') {
                            aliases.push(`const ${varName} = request;`);
                        }
                        return 'request';
                    }
                    if (typeName.endsWith('Request')) {
                        if (varName !== typeName) {
                            aliases.push(`const ${varName} = ${typeName};`);
                        }
                        aliases.push(`const request = ${typeName};`);
                        return typeName;
                    }
                    return varName;
                }).join(', ');
                const aliasCode = aliases.length > 0 ? ` ${aliases.join(' ')}` : '';
                return `${prefix}${normalizedParams}${suffix}${aliasCode}`;
            }
        );

        line = line.replace(
            /^(\s*(?:const|let|var)\s+([a-zA-Z_$][a-zA-Z0-9_$]*)\s*=\s*)collect\(/,
            "$1(window.__lastCollectName = '$2') && collect("
        );

        line = line.replace(
            /\bcompact\s*\(([^)]+)\)/g,
            (fullMatch, argsStr) => {
                const keys = argsStr
                    .split(',')
                    .map((s) => s.trim().replace(/^['"]|['"]$/g, ''))
                    .filter((k) => /^[a-zA-Z_$][a-zA-Z0-9_$]*$/.test(k));
                if (keys.length === 0) return fullMatch;
                const pairs = keys.map((k) => `${k}: typeof ${k} !== 'undefined' ? ${k} : globalThis['${k}']`);
                return `({ ${pairs.join(', ')} })`;
            }
        );

        out.push(line);
    }

    return out.join('\n');
}

export function transformRouteCode(code) {
    return code
        .replace(/Route::get\(/g, 'Route.get(')
        .replace(/Route::post\(/g, 'Route.post(')
        .replace(/Route::put\(/g, 'Route.put(')
        .replace(/Route::delete\(/g, 'Route.delete(')
        .replace(/Route::patch\(/g, 'Route.patch(')
        .replace(/(\w+)::class/g, '$1');
}

export default function jqueryFrameworkPlugin(rootDir) {
    const virtualId = 'virtual:jquery-framework-manifest';
    const resolvedVirtualId = '\0' + virtualId;
    const controllersDir = path.resolve(rootDir, 'public/Jquery-Framework/app/Http/Controllers');
    const routesFile = path.resolve(rootDir, 'public/Jquery-Framework/routes/web.js');

    const detectAppType = () => {
        const envPath = path.resolve(rootDir, '.env');
        if (fs.existsSync(envPath)) {
            const match = fs.readFileSync(envPath, 'utf8').match(/^APP_TYPE=(.+)$/m);
            if (match && match[1]) {
                return match[1].trim().toLowerCase();
            }
        }
        return 'blade';
    };

    return {
        name: 'jquery-framework-vite-compiler',

        resolveId(id) {
            if (id === virtualId) {
                return resolvedVirtualId;
            }
            return null;
        },

        load(id) {
            if (id !== resolvedVirtualId) return null;

            const appType = detectAppType();
            const controllerFiles = collectJsFiles(controllersDir);
            const imports = [];
            const controllerNames = [];

            controllerFiles.forEach((filePath, idx) => {
                const varName = `Ctrl_${idx}`;
                const importPath = filePath.replace(/\\/g, '/');
                imports.push(`import ${varName} from '${importPath}';`);
                controllerNames.push(varName);
            });

            if (fs.existsSync(routesFile)) {
                imports.push(`import '${routesFile.replace(/\\/g, '/')}';`);
            }

            let rendererCode = '';
            if (appType === 'vue') {
                imports.unshift(`import { createApp, h } from 'vue';`);
                rendererCode = `
const jqCompModules = import.meta.glob('/resources/js/Components/**/*.vue', { eager: true });
const jqPageModules = import.meta.glob('/resources/js/Pages/**/*.vue', { eager: true });
const jqMountedApps = new WeakMap();
if (typeof window !== 'undefined') {
    window.__jqViewRenderer = (componentName, el, data = {}) => {
        if (!el) return;
        const mod = jqCompModules[\`/resources/js/Components/\${componentName}.vue\`]
            || jqPageModules[\`/resources/js/Pages/\${componentName}.vue\`];
        if (!mod || !mod.default) {
            console.error(\`Vue component not found: \${componentName}\`);
            return;
        }
        const prevApp = jqMountedApps.get(el);
        if (prevApp) prevApp.unmount();
        const app = createApp({ render: () => h(mod.default, { data }) });
        app.mount(el);
        jqMountedApps.set(el, app);
    };
}`;
            } else if (appType === 'jsx' || appType === 'tsx') {
                imports.unshift(`import { createElement } from 'react';`, `import { createRoot } from 'react-dom/client';`);
                rendererCode = `
const jqCompModules = import.meta.glob('/resources/js/Components/**/*.{jsx,tsx}', { eager: true });
const jqPageModules = import.meta.glob('/resources/js/Pages/**/*.{jsx,tsx}', { eager: true });
const jqMountedRoots = new WeakMap();
if (typeof window !== 'undefined') {
    window.__jqViewRenderer = (componentName, el, data = {}) => {
        if (!el) return;
        const mod = jqCompModules[\`/resources/js/Components/\${componentName}.${appType}\`]
            || jqCompModules[\`/resources/js/Components/\${componentName}.jsx\`]
            || jqCompModules[\`/resources/js/Components/\${componentName}.tsx\`]
            || jqPageModules[\`/resources/js/Pages/\${componentName}.${appType}\`];
        if (!mod || !mod.default) {
            console.error(\`React component not found: \${componentName}\`);
            return;
        }
        let root = jqMountedRoots.get(el);
        if (!root) {
            root = createRoot(el);
            jqMountedRoots.set(el, root);
        }
        root.render(createElement(mod.default, { data }));
    };
}`;
            }

            return [
                ...imports,
                rendererCode,
                `if (typeof window !== 'undefined') {`,
                `    window.__jqBundledControllers = [${controllerNames.join(', ')}].filter(Boolean);`,
                `    window.__jqBundledControllers.forEach((C) => { if (C && C.name) C.__jqCompiled = true; });`,
                `    window.__jqBundledRoutesLoaded = ${fs.existsSync(routesFile) ? 'true' : 'false'};`,
                `}`,
                `if (import.meta.hot) {`,
                `    import.meta.hot.on('jq:update', (payload) => {`,
                `        window.dispatchEvent(new CustomEvent('jq:hot-update', { detail: payload }));`,
                `    });`,
                `}`,
            ].join('\n');
        },

        transform(code, id) {
            const normalized = id.replace(/\\/g, '/');
            if (normalized.includes('/public/Jquery-Framework/app/Http/Controllers/') && normalized.endsWith('.js')) {
                return {
                    code: transformControllerCode(code),
                    map: null,
                };
            }
            if (normalized.endsWith('/public/Jquery-Framework/routes/web.js')) {
                return {
                    code: transformRouteCode(code),
                    map: null,
                };
            }
            return null;
        },

        configureServer(server) {
            const watchDirs = [
                path.resolve(rootDir, 'public/Jquery-Framework'),
                path.resolve(rootDir, 'public/css'),
                path.resolve(rootDir, 'public/jquery-framework'),
            ];
            server.watcher.add(watchDirs);
            server.watcher.on('change', (filePath) => {
                const normalized = filePath.replace(/\\/g, '/');
                if (
                    normalized.includes('/public/Jquery-Framework/') ||
                    normalized.includes('/public/css/') ||
                    normalized.includes('/public/jquery-framework/')
                ) {
                    server.ws.send({
                        type: 'custom',
                        event: 'jq:update',
                        data: { file: normalized },
                    });
                }
            });
        },
    };
}
