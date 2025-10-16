## API Endpoint Implementation Plan: Categories (GET/POST /api/categories)

### 1. Przegląd punktu końcowego

Punkt końcowy zarządza kategoriami transakcji użytkownika:

- GET /api/categories: zwraca listę kategorii dostępnych dla zalogowanego użytkownika (jego własne oraz wstępnie zdefiniowane publiczne).
- POST /api/categories: tworzy nową, własną kategorię użytkownika.

Wdrożenie wykorzystuje Astro 5 (routes pod `src/pages/api`), Supabase (Postgres + RLS), TypeScript 5 i walidację Zod. Autoryzacja oparta o token Supabase (Bearer), z egzekwowaniem RLS i serwerowym przypisaniem `user_id`.

### 2. Szczegóły żądania

- **Metody HTTP**: GET, POST
- **URL**: `/api/categories`
- **Nagłówki**:
  - Wymagane: `Authorization: Bearer <supabase-access-token>`
  - `Content-Type: application/json` (dla POST)
- **Parametry**:
  - Wymagane: brak (poza autoryzacją)
  - Opcjonalne: brak
- **Request Body (POST)**:
  ```json
  { "name": "My Custom Category" }
  ```

### 3. Wykorzystywane typy

- `src/types/categories.ts`:
  - `CategoryDTO` (Pick<DbCategory, "id" | "name" | "user_id">)
  - `CreateCategoryCommand` { name: string }
  - (referencyjnie) `CategorySummaryDTO` dla spójności ze światem transakcji
- `src/db/database.types.ts` → `Database["public"]["Tables"]["categories"]`

### 4. Szczegóły odpowiedzi

- **GET 200**: `CategoryDTO[]`
  - Filtr: `archived_at IS NULL` oraz `(user_id = auth.uid() OR user_id IS NULL)`
  - Sortowanie: po `name` rosnąco (deterministycznie)
- **POST 201**: utworzony `CategoryDTO`
  - Nagłówek: `Location: /api/categories/<id>`
- **Błędy** (wspólna konwencja):
  - 400: nieprawidłowe dane wejściowe lub unikalność (duplikat nazwy w obrębie użytkownika)
  - 401: brak ważnego tokenu lub użytkownika
  - 500: błąd serwera
  - Kształt błędu (JSON): `{ "error": { "code": "<STRING>", "message": "<HUMAN_READABLE>", "details": <OPTIONAL> } }`

### 5. Przepływ danych

1. Klient wysyła żądanie z `Authorization: Bearer <token>`.
2. Astro route (`src/pages/api/categories.ts`) korzysta z `context.locals.supabase` (klient request-scoped) i pobiera użytkownika: `supabase.auth.getUser()`.
3. Walidacja danych wejściowych (Zod) po stronie serwera.
4. Wywołanie serwisu domenowego (np. `src/lib/categories.service.ts`):
   - `listCategories(supabase, userId)` → SELECT `id,name,user_id` FROM `categories` WHERE `archived_at IS NULL` AND `(user_id IS NULL OR user_id = userId)` ORDER BY `name` ASC
   - `createCategory(supabase, userId, command)` → INSERT `{ name: trimmedName, user_id: userId }` RETURNING `id,name,user_id`
5. Zwrócenie odpowiedzi JSON z odpowiednim kodem statusu i nagłówkami.

### 6. Względy bezpieczeństwa

- **Autoryzacja**: wymagany Bearer token Supabase w każdym żądaniu; brak → 401.
- **RLS**:
  - `categories SELECT`: pozwól, gdy `user_id IS NULL` (publiczne) lub `user_id = auth.uid()` oraz `archived_at IS NULL`.
  - `categories INSERT`: `WITH CHECK (user_id = auth.uid())`.
  - Dzięki temu nawet przy błędnej filtracji aplikacyjnej, dostęp pozostaje ograniczony.
- **Przypisanie user_id po stronie serwera**: nie przyjmujemy `user_id` z klienta, ustawiamy zawsze `auth.uid()`.
- **Walidacja wejścia**: trim, limit długości, normalizacja Unicode; blokada pustych wartości.
- **Unikalność**: konflikt `(user_id, name)` przekłada się na 400 z jasnym komunikatem.
- **Twarde nagłówki**: `Content-Type: application/json; charset=utf-8` dla odpowiedzi JSON.
- **Opcjonalnie**: proste rate limiting na poziomie edge (Cloudflare Workers) per IP/user dla POST.

### 7. Obsługa błędów

- Mapowanie wyjątków i błędów Supabase:
  - Brak użytkownika/tokenu → 401 `{ error.code: "UNAUTHORIZED" }`
  - Walidacja Zod → 400 `{ error.code: "VALIDATION_ERROR", details: zodIssues }`
  - Unique violation `(user_id, name)` → 400 `{ error.code: "DUPLICATE_CATEGORY" }`
  - Inne błędy bazy/Supabase → 500 `{ error.code: "INTERNAL_ERROR" }`
- Logowanie błędów:
  - Serwer: `console.error` z korelacją (request id, user id jeśli dostępny).
  - Jeżeli istnieje tabela logów błędów, rejestrować wpisy przez prosty helper (asynchronicznie, bez blokowania odpowiedzi).

### 8. Rozważania dotyczące wydajności

- Zapytanie GET korzysta z indeksów: PK po `id`, unikalny `(user_id, name)`; filtr po `user_id` jest wydajny.
- Wybieramy tylko potrzebne kolumny (`id,name,user_id`).
- Brak N+1 i joinów w tym endpointcie.
- Można dodać nagłówek `Cache-Control: private, max-age=60` dla GET (krótki cache po stronie przeglądarki); dane niekrytyczne, a aktualność zachowana.

### 9. Etapy wdrożenia

1. **Middleware (request-scoped Supabase)**
   - Rozszerz `src/middleware/index.ts`, aby tworzyć klienta Supabase per request z nagłówkiem `Authorization` (jeśli obecny) i umieszczać go w `context.locals.supabase`.
   - Upewnij się, że `auth.persistSession=false`, `detectSessionInUrl=false` (środowisko serwerowe).
2. **Schematy walidacji (Zod)**
   - Dodaj `src/lib/validation/categories.ts`:
     - `CreateCategoryCommandSchema = z.object({ name: z.string().trim().min(1).max(64) })`.
3. **Serwis domenowy** `src/lib/categories.service.ts`
   - `async function listCategories(supabase, userId): Promise<CategoryDTO[]>`
   - `async function createCategory(supabase, userId, cmd: CreateCategoryCommand): Promise<CategoryDTO>`
   - W obydwu funkcjach wybieraj tylko kolumny: `id,name,user_id` i filtruj `archived_at IS NULL`.
4. **Route API** `src/pages/api/categories.ts`
   - Eksportuj `GET` i `POST` zgodnie ze standardem Astro 5.
   - Wspólna funkcja `requireUser(context)` pobierająca `userId` przez `supabase.auth.getUser()`; brak → 401.
   - GET: zwróć `200` z listą kategorii.
   - POST: waliduj body Zod, utwórz kategorię, zwróć `201` z Location.
   - Zwracaj sensowne kody i komunikaty błędów (patrz sekcje powyżej).
5. **Polityki RLS (jeśli nie skonfigurowane)**
   - `SELECT`: allow public categories (`user_id IS NULL`) oraz kategorie właściciela (`user_id = auth.uid()`) gdy `archived_at IS NULL`.
   - `INSERT`: `WITH CHECK (user_id = auth.uid())`.
6. **Nagłówki i format odpowiedzi**
   - Ustaw `Content-Type: application/json; charset=utf-8`.
   - Dla `POST` ustaw `Location`.
   - Opcjonalnie `Cache-Control` dla GET.
7. **Testy**
   - Scenariusze: brak tokenu (401), puste `name` (400), duplikat (400), poprawne utworzenie (201), lista zawiera publiczne + własne (200), archiwizacja nie zwracana.
8. **Observability**
   - Strukturalne logi błędów (message, code, requestId, userId, stack) i metryki czasu odpowiedzi.

### 10. Przykładowe szkice (skrót)

```ts
// src/lib/validation/categories.ts
import { z } from "zod";
export const CreateCategoryCommandSchema = z.object({
	name: z.string().trim().min(1).max(64),
});
```

```ts
// src/lib/categories.service.ts
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "../db/database.types";
import type { CategoryDTO, CreateCategoryCommand } from "../types/categories";

type Db = SupabaseClient<Database>;

export async function listCategories(db: Db, userId: string): Promise<CategoryDTO[]> {
	const { data, error } = await db
		.from("categories")
		.select("id,name,user_id")
		.is("archived_at", null)
		.or(`user_id.is.null,user_id.eq.${userId}`)
		.order("name", { ascending: true });
	if (error) throw error;
	return data ?? [];
}

export async function createCategory(
	db: Db,
	userId: string,
	cmd: CreateCategoryCommand,
): Promise<CategoryDTO> {
	const { data, error } = await db
		.from("categories")
		.insert({ name: cmd.name.trim(), user_id: userId })
		.select("id,name,user_id")
		.single();
	if (error) throw error;
	return data!;
}
```

```ts
// src/pages/api/categories.ts
import type { APIContext } from "astro";
import { CreateCategoryCommandSchema } from "../../lib/validation/categories";
import { createCategory, listCategories } from "../../lib/categories.service";

async function requireUser(context: APIContext): Promise<string> {
	const { data, error } = await context.locals.supabase.auth.getUser();
	if (error || !data?.user) {
		return Promise.reject({
			status: 401,
			body: { error: { code: "UNAUTHORIZED", message: "Missing or invalid token" } },
		});
	}
	return data.user.id;
}

export async function GET(context: APIContext) {
	try {
		const userId = await requireUser(context);
		const categories = await listCategories(context.locals.supabase, userId);
		return new Response(JSON.stringify(categories), {
			status: 200,
			headers: {
				"Content-Type": "application/json; charset=utf-8",
				"Cache-Control": "private, max-age=60",
			},
		});
	} catch (err: any) {
		if (err?.status) return new Response(JSON.stringify(err.body), { status: err.status });
		return new Response(
			JSON.stringify({ error: { code: "INTERNAL_ERROR", message: "Unexpected error" } }),
			{ status: 500 },
		);
	}
}

export async function POST(context: APIContext) {
	try {
		const userId = await requireUser(context);
		const json = await context.request.json().catch(() => ({}));
		const parse = CreateCategoryCommandSchema.safeParse(json);
		if (!parse.success) {
			return new Response(
				JSON.stringify({
					error: { code: "VALIDATION_ERROR", message: "Invalid body", details: parse.error.issues },
				}),
				{ status: 400 },
			);
		}
		try {
			const created = await createCategory(context.locals.supabase, userId, parse.data);
			return new Response(JSON.stringify(created), {
				status: 201,
				headers: {
					"Content-Type": "application/json; charset=utf-8",
					Location: `/api/categories/${created.id}`,
				},
			});
		} catch (e: any) {
			const message = String(e?.message ?? "");
			if (message.includes("duplicate key value") || message.includes("unique")) {
				return new Response(
					JSON.stringify({
						error: {
							code: "DUPLICATE_CATEGORY",
							message: "Category with this name already exists",
						},
					}),
					{ status: 400 },
				);
			}
			throw e;
		}
	} catch (err: any) {
		if (err?.status) return new Response(JSON.stringify(err.body), { status: err.status });
		return new Response(
			JSON.stringify({ error: { code: "INTERNAL_ERROR", message: "Unexpected error" } }),
			{ status: 500 },
		);
	}
}
```

```ts
// src/middleware/index.ts (kierunek zmian)
import { defineMiddleware } from "astro:middleware";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "../db/database.types";

export const onRequest = defineMiddleware((context, next) => {
	const authHeader = context.request.headers.get("authorization");
	const supabase = createClient<Database>(
		import.meta.env.SUPABASE_URL,
		import.meta.env.SUPABASE_KEY,
		{
			global: { headers: authHeader ? { Authorization: authHeader } : {} },
			auth: { persistSession: false, detectSessionInUrl: false },
		},
	);
	context.locals.supabase = supabase;
	return next();
});
```
