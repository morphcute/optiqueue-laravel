<!DOCTYPE html>
<html lang="{{ str_replace('_', '-', app()->getLocale()) }}">
    <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1">
        <meta name="csrf-token" content="{{ csrf_token() }}">

        <title inertia>{{ config('app.name', 'Laravel') }}</title>

        <!-- Fonts -->
        <link rel="preconnect" href="https://fonts.bunny.net">
        <link href="https://fonts.bunny.net/css?family=figtree:400,500,600&display=swap" rel="stylesheet" />

        <!-- Scripts -->
        <script>
            (() => {
                try {
                    const root = document.documentElement;
                    const mode = localStorage.getItem('theme-mode') || 'system';
                    const color = localStorage.getItem('theme-color') || 'theme-zinc';
                    const prefersDark =
                        window.matchMedia &&
                        window.matchMedia('(prefers-color-scheme: dark)').matches;
                    const isDark = mode === 'dark' || (mode === 'system' && prefersDark);
                    root.classList.toggle('dark', isDark);
                    const themes = [
                        'theme-zinc',
                        'theme-blue',
                        'theme-green',
                        'theme-orange',
                        'theme-rose',
                        'theme-violet',
                        'theme-yellow',
                    ];
                    themes.forEach((t) => root.classList.remove(t));
                    root.classList.add(color);
                } catch {
                    return;
                }
            })();
        </script>
        @routes
        @viteReactRefresh
        @vite('resources/js/app.tsx')
        @inertiaHead
    </head>
    <body class="font-sans antialiased">
        @inertia
    </body>
</html>
