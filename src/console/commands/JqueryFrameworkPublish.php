<?php

namespace JqueryFramework\Console\Commands;

use Illuminate\Console\Command;
use Illuminate\Support\Facades\File;

class JqueryFrameworkPublish extends Command
{
    protected $signature = 'jquery:publish {--type= : Project type (blade, jsx, tsx, vue)}';
    protected $description = 'Publish Jquery-Framework folder structure and scripts';

    public function handle()
    {
        $appType = $this->option('type');
        if (! $appType) {
            $appType = $this->choice(
                'What project type are you using? (اختر نوع المشروع)',
                ['blade', 'jsx', 'tsx', 'vue'],
                0
            );
        }

        $appType = strtolower(trim((string) $appType));
        if (! in_array($appType, ['blade', 'jsx', 'tsx', 'vue'], true)) {
            $appType = 'blade';
        }

        $this->updateEnvAppType($appType);
        $this->info("Configured APP_TYPE={$appType}");

        $basePath = public_path('Jquery-Framework');
        $artisanTarget = base_path('artisanJs');
        $artisanSource = base_path('vendor/frontend/jquery-framework/src/artisanJs');
        $directories = [
            $basePath . '/app/Http/Controllers',
            $basePath . '/app/Http/Requests',
            $basePath . '/routes',
        ];

        if ($appType === 'blade') {
            $directories[] = resource_path('views');
        } else {
            $directories[] = resource_path('js/Components');
            $directories[] = resource_path('js/Pages');
        }
        $this->info("Checking folder structure...");
        foreach ($directories as $dir) {
            if (!File::isDirectory($dir)) {
                File::makeDirectory($dir, 0755, true);
                $this->line("<info>Created:</info> " . str_replace(public_path(), '', $dir));
            }
        }
        if (!File::exists($artisanTarget)) {
            if (File::exists($artisanSource)) {
                File::copy($artisanSource, $artisanTarget);
        
                // Make executable on Unix systems
                if (PHP_OS_FAMILY !== 'Windows') {
                    chmod($artisanTarget, 0755);
                }
        
                $this->info("artisanJs file published to project root.");
            } else {
                $this->warn("artisanJs source file not found in vendor.");
            }
        } else {
            $this->line("artisanJs already exists, skipped.");
        }
        $files = [
            $basePath . '/routes/web.js' => "import Route from '../../jquery-framework/scripts/Route.js';\n\n// Route.get('example', [ExampleController, 'click']);",
        ];

        // نشر ملفات الترجمة PHP إلى lang/ إذا لم تكن موجودة
        $langFiles = [
            'ar/validation.php' => base_path('vendor/frontend/jquery-framework/src/lang/ar/validation.php'),
            'ar/ui.php' => base_path('vendor/frontend/jquery-framework/src/lang/ar/ui.php'),
            'en/ui.php' => base_path('vendor/frontend/jquery-framework/src/lang/en/ui.php'),
        ];
        foreach ($langFiles as $rel => $srcLang) {
            $destLang = lang_path($rel);
            if (File::exists($srcLang) && ! File::exists($destLang)) {
                if (! File::isDirectory(dirname($destLang))) {
                    File::makeDirectory(dirname($destLang), 0755, true);
                }
                File::copy($srcLang, $destLang);
                $this->line("<info>Lang Published:</info> lang/{$rel}");
            }
        }

        // نشر وإعداد Vite Plugin وملف الدخول عند اختيار jsx / tsx / vue
        if (in_array($appType, ['jsx', 'tsx', 'vue'], true)) {
            $this->publishVitePlugin();
            $this->wireViteConfig();
            $this->wireFrontendEntry($appType);
        }

        $this->registerServiceProvider();
        $this->wireBladeLayout($appType);
        foreach ($files as $path => $content) {
            if (!File::exists($path)) {
                File::put($path, $content);
                $this->line("<info>File Created:</info> " . str_replace(public_path(), '', $path));
            }
        }
        // 4. عملية الربط (Symlink) - تم دمجها هنا مباشرة بدلاً من دالة خارجية
        $target = public_path('jquery-framework/scripts');
        $source = base_path('vendor/frontend/jquery-framework/src/scripts');
        if (PHP_OS_FAMILY === 'Windows') {
            if (File::exists($target)) {
                $this->info("Removing old link...");
                exec("rmdir /s /q \"$target\"");
            }
            if (!File::isDirectory(dirname($target))) {
                File::makeDirectory(dirname($target), 0755, true);
            }
            $this->info("Creating Junction Link...");
            exec("mklink /J \"$target\" \"$source\"");
        } else {
            if (!File::exists($target)) {
                exec("ln -s \"$source\" \"$target\"");
            }
        }
        $this->info("Published successfully!");
        $this->info("Source: $source");
        $this->info("Target: $target");
    }

    protected function updateEnvAppType(string $appType): void
    {
        $envPath = base_path('.env');
        if (! File::exists($envPath)) {
            return;
        }

        $content = File::get($envPath);
        if (preg_match('/^APP_TYPE=.*$/m', $content)) {
            $content = preg_replace('/^APP_TYPE=.*$/m', "APP_TYPE={$appType}", $content);
        } else {
            $content = rtrim($content) . "\nAPP_TYPE={$appType}\n";
        }
        File::put($envPath, $content);
    }

    protected function publishVitePlugin(): void
    {
        $source = base_path('vendor/frontend/jquery-framework/src/vite/jqueryFrameworkPlugin.js');
        $target = base_path('vite-plugins/jqueryFrameworkPlugin.js');

        if (! File::exists($source)) {
            $this->warn('Vite plugin source not found in vendor.');
            return;
        }

        if (! File::isDirectory(dirname($target))) {
            File::makeDirectory(dirname($target), 0755, true);
        }

        File::copy($source, $target);
        $this->info('Published vite-plugins/jqueryFrameworkPlugin.js');
    }

    protected function wireViteConfig(): void
    {
        $viteConfigPath = base_path('vite.config.js');
        if (! File::exists($viteConfigPath)) {
            return;
        }

        $content = File::get($viteConfigPath);
        if (! str_contains($content, 'jqueryFrameworkPlugin')) {
            $content = "import jqueryFrameworkPlugin from './vite-plugins/jqueryFrameworkPlugin.js';\n" . $content;
            $content = preg_replace(
                '/(plugins:\s*\[)/',
                "$1\n        jqueryFrameworkPlugin(import.meta.dirname),",
                $content,
                1
            );
            File::put($viteConfigPath, $content);
            $this->info('Updated vite.config.js with jqueryFrameworkPlugin.');
        }
    }

    protected function wireFrontendEntry(string $appType): void
    {
        $ext = $appType === 'vue' ? 'js' : $appType;
        $candidates = [
            resource_path("js/app.{$ext}"),
            resource_path('js/app.js'),
            resource_path('js/app.jsx'),
            resource_path('js/app.tsx'),
        ];

        foreach ($candidates as $entryPath) {
            if (File::exists($entryPath)) {
                $content = File::get($entryPath);
                if (! str_contains($content, 'virtual:jquery-framework-manifest')) {
                    $content = "import 'virtual:jquery-framework-manifest';\n" . $content;
                    File::put($entryPath, $content);
                    $this->info('Added virtual:jquery-framework-manifest to ' . basename($entryPath));
                }
                break;
            }
        }
    }

    /**
     * تسجيل JqueryFrameworkServiceProvider تلقائياً في bootstrap/providers.php إذا لم يكن مسجلاً.
     */
    protected function registerServiceProvider(): void
    {
        $providersPath = base_path('bootstrap/providers.php');
        if (! File::exists($providersPath)) {
            return;
        }

        $content = File::get($providersPath);
        $providerClass = 'JqueryFramework\\Providers\\JqueryFrameworkServiceProvider::class';

        if (str_contains($content, 'JqueryFrameworkServiceProvider')) {
            return;
        }

        if (preg_match('/return\s*\[(.*?)\];/s', $content, $matches)) {
            $inner = rtrim($matches[1]);
            $needsComma = $inner !== '' && ! str_ends_with($inner, ',');
            $updatedInner = $inner . ($needsComma ? ',' : '') . "\n    {$providerClass},\n";
            $updated = str_replace($matches[0], "return [{$updatedInner}];", $content);
            File::put($providersPath, $updated);
            $this->info('Registered JqueryFrameworkServiceProvider in bootstrap/providers.php');
        }
    }

    /**
     * إضافة csrf-token و jQuery و boot.js تلقائياً إلى ملف Blade الرئيسي.
     */
    protected function wireBladeLayout(string $appType): void
    {
        $candidates = in_array($appType, ['jsx', 'tsx', 'vue'], true)
            ? [resource_path('views/app.blade.php'), resource_path('views/welcome.blade.php')]
            : [resource_path('views/welcome.blade.php'), resource_path('views/app.blade.php')];

        $layoutPath = null;
        foreach ($candidates as $candidate) {
            if (File::exists($candidate)) {
                $layoutPath = $candidate;
                break;
            }
        }

        if ($layoutPath === null) {
            return;
        }

        $content = File::get($layoutPath);
        $changed = false;

        if (! str_contains($content, 'csrf-token') && str_contains($content, '</head>')) {
            $csrfTag = "    <meta name=\"csrf-token\" content=\"{{ csrf_token() }}\">\n";
            $content = str_replace('</head>', $csrfTag . '</head>', $content);
            $changed = true;
        }

        if (! str_contains($content, 'jquery-framework/scripts/boot.js') && str_contains($content, '</body>')) {
            $scripts = '';
            if (! preg_match('/jquery(?:-[0-9.]+)?(?:\.min)?\.js/i', $content)) {
                $scripts .= "    <script src=\"https://code.jquery.com/jquery-3.7.1.min.js\"></script>\n";
            }
            $scripts .= "    <script type=\"module\" src=\"{{ asset('jquery-framework/scripts/boot.js') }}\"></script>\n";
            $content = str_replace('</body>', $scripts . '</body>', $content);
            $changed = true;
        }

        if ($changed) {
            File::put($layoutPath, $content);
            $this->info('Updated Blade layout: ' . basename($layoutPath));
        }
    }
}
