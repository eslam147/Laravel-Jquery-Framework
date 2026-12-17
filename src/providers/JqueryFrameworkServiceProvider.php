<?php

namespace JqueryFramework\Providers;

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

                return response()->json([
                    'controllers' => $scanMtimes(public_path('Jquery-Framework/app/Http/Controllers')),
                    'requests' => $scanMtimes(public_path('Jquery-Framework/app/Http/Requests')),
                    'routes' => $scanMtimes(public_path('Jquery-Framework/routes')),
                ]);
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
            })->where('path', '.*');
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
