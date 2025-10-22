import { defineConfig } from 'vitest/config';

export default defineConfig({
    test: {
        globals: true,
        environment: 'node',
        include: ['**/*.test.ts', '**/*.spec.ts'],
        exclude: ['node_modules', 'dist', '.astro'],
        coverage: {
            provider: 'v8',
            reporter: ['text', 'json', 'html'],
            exclude: [
                'node_modules/',
                'dist/',
                '.astro/',
                '**/*.config.ts',
                '**/*.d.ts',
                '**/types/**',
            ],
        },
    },
    resolve: {
        alias: {
            '@': '/src',
        },
    },
});
