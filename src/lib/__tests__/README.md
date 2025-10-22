# Testing Documentation

This directory contains unit and integration tests for the application's service layer.

## Setup

### Install Testing Dependencies

To run tests, you need to install Vitest and related dependencies:

```bash
pnpm add -D vitest @vitest/ui @vitest/coverage-v8
```

### Running Tests

Add the following scripts to your `package.json`:

```json
{
  "scripts": {
    "test": "vitest",
    "test:ui": "vitest --ui",
    "test:run": "vitest run",
    "test:coverage": "vitest run --coverage"
  }
}
```

Then run tests with:

```bash
# Run tests in watch mode
pnpm test

# Run tests once
pnpm test:run

# Run tests with UI
pnpm test:ui

# Generate coverage report
pnpm test:coverage
```

## Testing Strategy

### Mock Data

All tests use mocked data and the `DEFAULT_USER_ID` constant from `src/db/supabase.client.ts`:

```typescript
export const DEFAULT_USER_ID = '4464afa5-e4cc-4d3e-a05e-3a2e26890916';
```

**Important:** Do NOT use real Supabase authentication or RLS in tests. Always mock the Supabase client.

### Test Structure

Tests are organized following this pattern:

```
src/
├── lib/
│   ├── __tests__/
│   │   ├── README.md (this file)
│   │   ├── profiles.service.test.ts
│   │   └── [other-service].test.ts
│   ├── profiles.service.ts
│   └── [other-service].ts
└── pages/
    └── api/
        └── __tests__/
            └── [endpoint].test.ts (integration tests)
```

### Unit Tests

Unit tests for service layer functions should:
- Mock all Supabase client calls
- Use `DEFAULT_USER_ID` for user identification
- Test happy path scenarios
- Test error scenarios (DB errors, missing data)
- Test edge cases (null values, different user IDs)

Example:

```typescript
import { describe, it, expect, vi } from 'vitest';
import { fetchProfileWithPlan } from '../profiles.service';
import { DEFAULT_USER_ID } from '../../db/supabase.client';

describe('fetchProfileWithPlan', () => {
  it('should return profile with plan data', async () => {
    const mockSupabase = createMockSupabaseClient();
    // ... test implementation
  });
});
```

### Integration Tests

Integration tests for API endpoints should:
- Mock the Supabase client via `locals.supabase`
- Test HTTP status codes (200, 404, 500, etc.)
- Test response headers (`Content-Type`, `Cache-Control`)
- Test response body structure
- Use `DEFAULT_USER_ID` for mocked authentication

## Test Coverage

Aim for at least 80% code coverage for:
- Service layer functions
- API endpoints
- Error handling logic

## Mocking Best Practices

### Mocking Supabase Client

Always mock the entire Supabase client chain:

```typescript
const mockSupabase = {
  from: vi.fn().mockReturnValue({
    select: vi.fn().mockReturnValue({
      eq: vi.fn().mockReturnValue({
        single: vi.fn().mockResolvedValue({
          data: mockData,
          error: null,
        }),
      }),
    }),
  }),
} as unknown as SupabaseClient;
```

### Mocking Error Scenarios

Test different Supabase error codes:

```typescript
// No rows found
error: { code: 'PGRST116', message: 'No rows found' }

// Database error
error: { code: '42P01', message: 'relation does not exist' }

// Generic error
error: { message: 'Something went wrong' }
```

## Writing New Tests

When adding new service functions or endpoints:

1. Create a test file in the same directory structure
2. Import and use `DEFAULT_USER_ID`
3. Mock all external dependencies
4. Follow the existing test patterns
5. Test both success and failure cases
6. Run tests before committing: `pnpm test:run`

## CI/CD Integration

Tests should be run in CI/CD pipelines before deployment:

```yaml
# Example GitHub Actions workflow
- name: Run tests
  run: pnpm test:run

- name: Generate coverage
  run: pnpm test:coverage
```

## Troubleshooting

### Import Errors

If you see "Cannot find module 'vitest'":
```bash
pnpm add -D vitest
```

### Type Errors

Ensure `vitest/globals` is enabled in `vitest.config.ts`:
```typescript
test: {
  globals: true,
}
```

### Mock Not Working

Ensure you're using `vi.fn()` from vitest, not jest:
```typescript
import { vi } from 'vitest';
```

## Resources

- [Vitest Documentation](https://vitest.dev/)
- [Vitest API Reference](https://vitest.dev/api/)
- [Mocking in Vitest](https://vitest.dev/guide/mocking.html)