<?php

namespace JqueryFramework\Providers;

use Illuminate\Support\Facades\Lang;
use Illuminate\Support\ServiceProvider;
use Illuminate\Support\Str;
use JqueryFramework\console\commands\JqueryFrameworkPublish;
use Illuminate\Support\Facades\Route;
class JqueryFrameworkServiceProvider extends ServiceProvider
{
    public function boot()
    {
        
        Route::middleware('web')->group(function () {
            // Route لجلب controllers
            Route::get('/api/controllers', function () {
                $controllersPath = public_path('Jquery-Framework/app/Http/Controllers');

                if (!is_dir($controllersPath)) {
                    return response()->json([], 404);
                }

                $files = scandir($controllersPath);
                $controllers = [];

                foreach ($files as $file) {
                    if ($file !== '.' && $file !== '..' && pathinfo($file, PATHINFO_EXTENSION) === 'js') {
                        $controllers[] = $file;
                    }
                }

                return response()->json($controllers);
            });

            // Route لفحص تعديلات Controllers و Requests و Routes عند عودة التركيز للمتصفح
            Route::get('/api/jquery-framework/versions', function () {
                $scanMtimes = function (string $dir): array {
                    if (! is_dir($dir)) {
                        return [];
                    }
                    $result = [];
                    foreach (scandir($dir) as $file) {
                        if ($file !== '.' && $file !== '..' && pathinfo($file, PATHINFO_EXTENSION) === 'js') {
                            $result[$file] = filemtime($dir . DIRECTORY_SEPARATOR . $file) ?: 0;
                        }
                    }

                    return $result;
                };

                $scanCss = function (array $dirs): array {
                    $result = [];
                    foreach ($dirs as $dir) {
                        if (! is_dir($dir)) {
                            continue;
                        }
                        $iterator = new \RecursiveIteratorIterator(
                            new \RecursiveDirectoryIterator($dir, \FilesystemIterator::SKIP_DOTS)
                        );
                        foreach ($iterator as $fileInfo) {
                            if ($fileInfo->isFile() && strtolower($fileInfo->getExtension()) === 'css') {
                                $relative = str_replace('\\', '/', substr($fileInfo->getPathname(), strlen(public_path())));
                                $result[$relative] = $fileInfo->getMTime() ?: 0;
                            }
                        }
                    }

                    return $result;
                };

                return response()->json([
                    'controllers' => $scanMtimes(public_path('Jquery-Framework/app/Http/Controllers')),
                    'requests' => $scanMtimes(public_path('Jquery-Framework/app/Http/Requests')),
                    'routes' => $scanMtimes(public_path('Jquery-Framework/routes')),
                    'css' => $scanCss([
                        public_path('css'),
                        public_path('Jquery-Framework'),
                        public_path('jquery-framework'),
                    ]),
                ]);
            });

            // Route لجلب ملفات الترجمة مباشرة من Laravel PHP lang/
            Route::get('/api/lang/{locale}/{file?}', function (string $locale, string $file = 'validation') {
                if (! preg_match('/^[a-zA-Z0-9_-]+$/', $locale) || ! preg_match('/^[a-zA-Z0-9_.-]+$/', $file)) {
                    abort(400);
                }

                $translations = Lang::get($file, [], $locale);
                if (! is_array($translations)) {
                    $translations = [];
                }

                return response()->json($translations);
            });

            // Route لحفظ اللغة المختارة في Session و Cookie في الـ Backend
            Route::post('/api/lang/switch', function () {
                $locale = request()->input('locale', 'en');
                if (! in_array($locale, ['ar', 'en'], true)) {
                    $locale = 'en';
                }
                session(['app_locale' => $locale]);
                app()->setLocale($locale);

                return response()
                    ->json(['locale' => $locale])
                    ->cookie('app_locale', $locale, 60 * 24 * 365);
            });

            // Route افتراضي لتبديل اللغة بدون Refresh في أي مشروع جديد
            Route::post('/lang/switch', function () {
                $locale = request()->input('locale', 'en');
                if (! is_string($locale) || $locale === '') {
                    $locale = 'en';
                }

                session(['app_locale' => $locale]);
                app()->setLocale($locale);

                $requestedKeys = request()->input('keys', []);
                $translations = [];

                if (is_array($requestedKeys) && count($requestedKeys) > 0) {
                    foreach ($requestedKeys as $key) {
                        if (! is_string($key) || $key === '') {
                            continue;
                        }
                        $fullKey = str_contains($key, '.') ? $key : "ui.{$key}";
                        $translations[$key] = __($fullKey);
                    }
                } else {
                    $langDir = lang_path($locale);
                    if (is_dir($langDir)) {
                        foreach (glob($langDir . DIRECTORY_SEPARATOR . '*.php') as $filePath) {
                            $fileName = pathinfo($filePath, PATHINFO_FILENAME);
                            $translations[$fileName] = __($fileName);
                        }
                    }
                }

                return response()
                    ->json([
                        'locale' => $locale,
                        'dir' => $locale === 'ar' ? 'rtl' : 'ltr',
                        'translations' => $translations,
                        'validation' => __('validation'),
                    ])
                    ->cookie('app_locale', $locale, 60 * 24 * 365);
            });
        });

        // تسجيل مسار تحميل الـ Views حسب نوع المشروع (APP_TYPE: blade | jsx | tsx | vue)
        $this->app->booted(function () {
            Route::middleware('web')->post('/{path}', function ($path) {
                $data = (object) request()->all();
                $appType = strtolower((string) config('app.type', env('APP_TYPE', 'blade')));
                $normalized = str_replace('.', '/', $path);

                if (in_array($appType, ['jsx', 'tsx', 'vue'], true)) {
                    $component = collect(explode('/', $normalized))
                        ->map(fn (string $segment) => Str::studly($segment))
                        ->implode('/');

                    $componentFile = resource_path("js/Components/{$component}.{$appType}");
                    $pageFile = resource_path("js/Pages/{$component}.{$appType}");

                    if (file_exists($componentFile) || file_exists($pageFile)) {
                        return response()->json([
                            'app_type' => $appType,
                            'component' => $component,
                            'data' => $data,
                        ]);
                    }
                }

                $view = $normalized;
                if (! view()->exists($view)) {
                    abort(404);
                }

                return view($view, compact('data'))->render();
            })->where('path', '^(?!.*\.(?:js|css|map|png|jpg|jpeg|svg|ico|woff2?)$).*$');
        });
        if ($this->app->runningInConsole()) {
            $this->publishes([
                base_path('vendor/frontend/jquery-framework/src/scripts') => public_path('jquery-framework/scripts'),
            ], 'jquery-framework');
        }
    }

    public function register()
    {
        // تسجيل الأمر
        if ($this->app->runningInConsole()) {
            $this->commands([
                JqueryFrameworkPublish::class,
            ]);
        }
    }
}
