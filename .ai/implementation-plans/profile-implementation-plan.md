## API Endpoint Implementation Plan: GET /api/profiles/me

### 1. Przegląd punktu końcowego

- **Cel**: Zwraca profil bieżącego, uwierzytelnionego użytkownika wraz z informacjami o planie.
- **Kontekst**: Dane pochodzą z tabel `profiles` i `plans` (Supabase/PostgreSQL), z wykorzystaniem RLS (Row-Level Security).
- **Identyfikacja użytkownika**: Wyłącznie na podstawie sesji/auth Supabase (ciasteczka/Token Bearer). Brak parametrów wejściowych.

### 2. Szczegóły żądania

- **Metoda HTTP**: GET
- **URL**: `/api/profiles/me`
- **Parametry**:
  - **Wymagane**: brak
  - **Opcjonalne**: brak
- **Nagłówki**:
  - `Accept: application/json`
  - Nagłówki autoryzacyjne zależne od sposobu integracji Supabase (cookie lub `Authorization: Bearer <token>`)
- **Body**: brak

### 3. Wykorzystywane typy

- `ProfileDTO` z `src/types/profiles.ts` (rozszerza `DbProfile`, dodaje pole `plan`)
- `PlanSummaryDTO` z `src/types/plans.ts` (Pick: `id`, `name`, `project_limit`, `transaction_limit`)
- Brak Command modeli (endpoint tylko do odczytu)

### 4. Szczegóły odpowiedzi

- **Statusy**:
  - `200 OK` (sukces)
  - `401 Unauthorized` (brak/niepoprawna sesja)
  - `404 Not Found` (profil nie istnieje dla użytkownika)
  - `500 Internal Server Error` (błąd serwera/DB)
- **Nagłówki odpowiedzi**:
  - `Content-Type: application/json; charset=utf-8`
  - `Cache-Control: no-store`
- **Struktura odpowiedzi 200** (zgodnie ze specyfikacją):

```json
{
	"id": "c3a4b1d2-...",
	"plan_id": 1,
	"created_at": "2025-10-16T10:00:00Z",
	"plan": {
		"id": 1,
		"name": "Free",
		"project_limit": 2,
		"transaction_limit": 50
	}
}
```

### 5. Przepływ danych

1. Serwer (Astro API route) pozyskuje kontekst żądania (cookies/nagłówki) i tworzy serwerowego klienta Supabase.
2. Weryfikacja sesji/auth w Supabase:
   - Jeśli brak ważnej sesji → zwróć `401`.
3. Pobranie `user.id` z sesji.
4. Zapytanie do DB o rekord w `profiles` z `id = user.id` oraz powiązany plan z `plans`:
   - Preferencja: jedno zapytanie z relacją/INNER JOIN (Supabase: wybór relacyjny po FK `plan_id`).
   - Alternatywa: dwa zapytania (najpierw `profiles`, potem `plans`), jeśli relacyjny select jest niedostępny.
5. Mapowanie wyniku do `ProfileDTO` + osadzone `PlanSummaryDTO`.
6. Zwrócenie `200` z JSON; ustawienie nagłówków `Content-Type`/`Cache-Control`.
7. Scenariusze brzegowe: jeśli rekord profilu nie istnieje → `404`; jeśli błąd DB → log + `500`.

### 6. Względy bezpieczeństwa

- **Uwierzytelnianie**: Wymagana aktywna sesja Supabase (cookies/Authorization Bearer). Brak parametrów wejściowych → brak ryzyka IDOR pod warunkiem pobrania userId z sesji.
- **Autoryzacja/RLS**: Upewnić się, że polityki RLS zezwalają wyłącznie na dostęp do wiersza profilu bieżącego użytkownika.
- **Minimalizacja danych**: Selekcja tylko wymaganych pól (`id`, `plan_id`, `created_at` + pola planu używane w `PlanSummaryDTO`).
- **Błędy**: Nie ujawniać szczegółów SQL/stacktrace w odpowiedzi. Zwracać zwięzłe komunikaty.
- **CORS**: Dla SPA na tym samym pochodzeniu domyślnie bez zmian; w razie potrzeby ograniczyć pochodzenia.
- **Nagłówki**: `Cache-Control: no-store` (dane wrażliwe, użytkownik-specyficzne).

### 7. Obsługa błędów

- `401 Unauthorized`: brak sesji/nieprawidłowy token.
- `404 Not Found`: brak rekordu profilu dla `user.id`.
- `500 Internal Server Error`: błąd połączenia/zapytania do DB, inne wyjątki serwera.
- Struktura ciała błędu (przykład):

```json
{
	"error": {
		"code": "PROFILE_NOT_FOUND",
		"message": "Profile not found"
	}
}
```

- **Rejestrowanie błędów**: jeśli istnieje tabela logów błędów (np. `error_logs`), zapisywać: timestamp, endpoint, userId (jeśli dostępny), kod błędu, payload kontekstu, komunikat/stack (zredukowany). W przeciwnym wypadku log na serwerze.

### 8. Rozważania dotyczące wydajności

- Jedno zapytanie z relacją (JOIN) do `profiles` → `plans` minimalizuje RTT i uniknie N+1.
- Selekcja tylko potrzebnych kolumn.
- Brak cache po stronie klienta/pośredników (`no-store`) ze względu na wrażliwe dane.
- Indeksy: PK `profiles.id`, FK `profiles.plan_id` (indeks wspierający join zwykle istnieje). W razie potrzeby dodać indeks na `plan_id`.

### 9. Etapy wdrożenia

1. **Service**: `src/lib/profiles.service.ts`
   - Utwórz funkcję `fetchProfileWithPlan(supabaseClient, userId) -> Promise<ProfileDTO | null>`.
   - Zaimplementuj relacyjny select (Supabase) ograniczony do wymaganych pól; zwróć `null` gdy brak profilu.
2. **Endpoint**: `src/pages/api/profiles/me.ts`
   - Exportuj `GET` (Astro `APIRoute`).
   - Utwórz serwerowego klienta Supabase z kontekstu żądania (cookies/nagłówki).
   - Jeśli brak sesji → `401`.
   - Wywołaj `fetchProfileWithPlan(...)` z `user.id`.
   - Jeśli `null` → `404`; inaczej `200` z JSON i nagłówkami (`Content-Type`, `Cache-Control: no-store`).
   - Sanitarnie obsłuż wyjątki → log + `500`.
3. **Walidacja**: Brak parametrów; waliduj jedynie obecność sesji. Opcjonalnie sprawdź `Accept` na `application/json` i w razie niezgodności zwróć `406` (opcjonalnie, jeśli polityka API to przewiduje).
4. **Typy**: Korzystaj z `ProfileDTO` i `PlanSummaryDTO` bez duplikacji definicji; ewentualnie dodaj barrel-export do `src/types/index.ts` (jeśli potrzebne w wielu miejscach).
5. **Logowanie błędów**: Jeżeli istnieje tabela logów, dodaj niewielką funkcję helper do inserta w `src/lib/logger.ts` i wywołuj ją z endpointu przy 5xx.
6. **Testy**:
   - Test jednostkowy serwisu (mock Supabase) dla ścieżek: sukces, brak profilu, błąd DB.
   - Test integracyjny endpointu: 401 (brak sesji), 200 (sukces), 404 (brak profilu), 500 (symulacja błędu).
7. **Kontrola jakości**: Uruchom linter/typy; popraw ewentualne ostrzeżenia.
8. **Observability**: Upewnij się, że logi zawierają identyfikator żądania (jeżeli infrastruktura go dostarcza) dla korelacji.
9. **Wdrożenie**: Deploy; zweryfikuj RLS i uprawnienia do tabel `profiles` oraz `plans`.
