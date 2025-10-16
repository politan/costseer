# Dokument wymagań produktu (PRD) - Costseer

## 1. Przegląd produktu

Costseer to aplikacja internetowa przeznaczona do zarządzania przepływem gotówki, skierowana do twórców projektów, takich jak startupy, agencje, freelancerzy i małe firmy. Głównym celem aplikacji jest zapewnienie prostego i scentralizowanego narzędzia do bieżącego monitorowania kosztów i przychodów projektów. Dzięki Costseer użytkownicy mogą w łatwy sposób podejmować świadome decyzje finansowe, analizować rentowność i mieć pełną kontrolę nad finansami swoich przedsięwzięć. Wersja MVP (Minimum Viable Product) skupia się na podstawowych funkcjonalnościach, takich jak zarządzanie projektami, ręczne wprowadzanie transakcji, podstawowa analityka oraz bezpieczna autoryzacja użytkownika.

## 2. Problem użytkownika

Twórcy projektów i właściciele małych firm często borykają się z problemem rozproszonych danych finansowych. Informacje o kosztach i przychodach znajdują się w wielu miejscach – na fakturach, w arkuszach kalkulacyjnych, na różnych kontach bankowych i w systemach księgowych. Taka fragmentacja danych uniemożliwia szybką i rzetelną ocenę kondycji finansowej projektu. Brak jednego, spójnego źródła prawdy prowadzi do trudności w podejmowaniu kluczowych decyzji, prognozowaniu rentowności i efektywnym zarządzaniu budżetem, co w konsekwencji zwiększa ryzyko biznesowe.

## 3. Wymagania funkcjonalne

### 3.1. Zarządzanie kontem użytkownika

- Rejestracja użytkownika za pomocą adresu e-mail i hasła.
- Logowanie do systemu.
- Możliwość resetowania hasła.
- Bezpieczne przechowywanie danych użytkownika i przypisanie ich do konkretnego konta.

### 3.2. Zarządzanie projektami

- Możliwość tworzenia, edycji i usuwania projektów.
- Każdy projekt ma swoją nazwę i dedykowany dashboard.
- Ograniczenie do 2 projektów dla użytkowników na planie darmowym.

### 3.3. Zarządzanie transakcjami

- Ręczne dodawanie transakcji przychodowych i kosztowych.
- Każda transakcja zawiera kwotę, datę, opis, kategorię i typ (przychód/koszt).
- System predefiniowanych kategorii (np. Infrastruktura, Marketing, Licencje) z możliwością dodawania własnych tagów.
- Obsługa wielu walut (PLN, USD, EUR) z automatycznym przeliczaniem kursów na podstawie danych z NBP (kursy są cachowane).
- Możliwość załączania plików do transakcji (np. skanów faktur).
- Definiowanie transakcji cyklicznych z określoną częstotliwością (miesięczna, kwartalna, roczna).
- Limit do 50 transakcji miesięcznie dla użytkowników na planie darmowym.

### 3.4. Analityka i raportowanie

- Dashboard projektu z podsumowaniem finansowym: suma przychodów, suma kosztów, bilans (zysk/strata).
- Podstawowy wykres liniowy przedstawiający trendy miesięcznych przychodów i kosztów.
- Proste "insights" generowane na podstawie reguł (np. informacja o procentowym wzroście kosztów w danej kategorii miesiąc do miesiąca).
- Możliwość eksportu danych transakcyjnych do pliku CSV (w planie darmowym eksport ograniczony do danych z ostatnich 3 miesięcy).

### 3.5. Onboarding i monetyzacja

- Interaktywny, 3-krokowy onboarding dla nowych użytkowników, przeprowadzający przez kluczowe funkcje aplikacji.
- Możliwość stworzenia projektu demonstracyjnego z przykładowymi danymi.
- Prosty model subskrypcyjny: plan darmowy z ograniczeniami oraz plan płatny z pełną funkcjonalnością.
- 14-dniowy darmowy okres próbny dla planu płatnego.

## 4. Granice produktu

Następujące funkcjonalności nie wchodzą w zakres wersji MVP i mogą zostać rozważone w przyszłych iteracjach produktu:

- Automatyczne zaczytywanie danych z faktur za pomocą technologii OCR.
- Zaawansowane prognozowanie przyszłych kosztów i przychodów.
- Analizy i rekomendacje oparte na sztucznej inteligencji (np. sugestie oszczędności).
- Integracje z zewnętrznymi systemami (bankowymi, fakturowymi, księgowymi).
- Rozbudowane, konfigurowalne dashboardy z zaawansowanym filtrowaniem.
- Złożone modele monetyzacji i różne plany płatne.
- Obsługa wielu użytkowników i ról w ramach jednego projektu.
- System powiadomień (e-mail, push).

## 5. Historyjki użytkowników

### US-001: Rejestracja nowego użytkownika

- ID: US-001
- Tytuł: Rejestracja nowego użytkownika
- Opis: Jako nowy użytkownik chcę mieć możliwość założenia konta w aplikacji przy użyciu mojego adresu e-mail i hasła, aby móc bezpiecznie przechowywać moje dane finansowe.
- Kryteria akceptacji:
  1. Formularz rejestracyjny wymaga podania prawidłowego adresu e-mail oraz hasła.
  2. Hasło musi spełniać minimalne wymogi bezpieczeństwa (np. 8 znaków).
  3. System weryfikuje, czy podany adres e-mail nie jest już zarejestrowany.
  4. Po pomyślnej rejestracji użytkownik jest automatycznie zalogowany i przekierowany do procesu onboardingu.

### US-002: Logowanie użytkownika

- ID: US-002
- Tytuł: Logowanie użytkownika
- Opis: Jako zarejestrowany użytkownik chcę móc zalogować się do aplikacji przy użyciu mojego adresu e-mail i hasła, aby uzyskać dostęp do moich projektów i danych.
- Kryteria akceptacji:
  1. Formularz logowania zawiera pola na e-mail i hasło.
  2. Po poprawnym uwierzytelnieniu użytkownik jest przekierowywany do głównego dashboardu.
  3. W przypadku podania błędnych danych logowania wyświetlany jest odpowiedni komunikat.
  4. Użytkownik ma dostęp do funkcji "Zapomniałem hasła".

### US-003: Tworzenie nowego projektu

- ID: US-003
- Tytuł: Tworzenie nowego projektu
- Opis: Jako zalogowany użytkownik chcę mieć możliwość utworzenia nowego projektu, nadając mu unikalną nazwę, abym mógł rozpocząć śledzenie jego finansów.
- Kryteria akceptacji:
  1. Użytkownik może utworzyć nowy projekt z poziomu głównego dashboardu.
  2. Formularz tworzenia projektu wymaga podania jego nazwy.
  3. Nowo utworzony projekt pojawia się na liście moich projektów.
  4. Użytkownik na planie darmowym nie może utworzyć więcej niż 2 projektów. Próba utworzenia trzeciego projektu skutkuje wyświetleniem komunikatu o limicie i zachęty do przejścia na plan płatny.

### US-004: Dodawanie transakcji

- ID: US-004
- Tytuł: Dodawanie transakcji przychodu lub kosztu
- Opis: Jako użytkownik chcę ręcznie dodać transakcję przychodu lub kosztu do wybranego projektu, podając kluczowe informacje, takie jak kwota, data i kategoria, aby moje dane finansowe były zawsze aktualne.
- Kryteria akceptacji:
  1. W widoku projektu mogę dodać nową transakcję, określając jej typ (przychód/koszt).
  2. Formularz transakcji zawiera pola na: tytuł, kwotę, datę, walutę (PLN, USD, EUR) oraz kategorię.
  3. Lista kategorii zawiera predefiniowane opcje oraz pozwala na dodanie własnych tagów.
  4. Po dodaniu transakcja jest widoczna na liście transakcji projektu.
  5. Użytkownik na planie darmowym nie może dodać więcej niż 50 transakcji w miesiącu.

### US-005: Przeglądanie dashboardu projektu

- ID: US-005
- Tytuł: Przeglądanie dashboardu projektu
- Opis: Jako użytkownik chcę mieć dostęp do przejrzystego dashboardu dla każdego projektu, który w prosty sposób podsumowuje jego sytuację finansową, abym mógł szybko ocenić jego rentowność.
- Kryteria akceptacji:
  1. Dashboard wyświetla sumę przychodów, sumę kosztów oraz aktualny bilans (zysk/strata).
  2. Na dashboardzie znajduje się wykres przedstawiający miesięczne trendy kosztów i przychodów.
  3. Dane na dashboardzie aktualizują się automatycznie po dodaniu nowej transakcji.

### US-006: Definiowanie transakcji cyklicznej

- ID: US-006
- Tytuł: Definiowanie transakcji cyklicznej
- Opis: Jako użytkownik chcę mieć możliwość zdefiniowania transakcji cyklicznych (np. miesięcznych opłat za subskrypcje), aby były one automatycznie dodawane do projektu, oszczędzając mój czas.
- Kryteria akceptacji:
  1. Podczas dodawania transakcji mogę oznaczyć ją jako cykliczną.
  2. Dla transakcji cyklicznej mogę ustawić częstotliwość (miesięcznie, kwartalnie, rocznie) oraz datę rozpoczęcia i zakończenia.
  3. System automatycznie generuje transakcje zgodnie z ustalonym harmonogramem.
  4. Mogę zarządzać (edytować, usuwać) zdefiniowanymi transakcjami cyklicznymi.

### US-007: Dodawanie załącznika do transakcji

- ID: US-007
- Tytuł: Dodawanie załącznika do transakcji
- Opis: Jako użytkownik chcę dołączyć plik (np. skan faktury) do transakcji, aby przechowywać wszystkie powiązane dokumenty w jednym miejscu.
- Kryteria akceptacji:
  1. Formularz transakcji umożliwia dodanie jednego załącznika.
  2. Obsługiwane formaty plików to m.in. PDF, JPG, PNG.
  3. Załączony plik można pobrać z widoku szczegółów transakcji.

### US-008: Onboarding nowego użytkownika

- ID: US-008
- Tytuł: Onboarding nowego użytkownika
- Opis: Jako nowy użytkownik, po pierwszym zalogowaniu, chcę zostać przeprowadzony przez krótki samouczek, aby szybko zrozumieć podstawowe funkcje aplikacji.
- Kryteria akceptacji:
  1. Po pierwszym zalogowaniu automatycznie uruchamia się interaktywny przewodnik.
  2. Przewodnik pokazuje, jak utworzyć pierwszy projekt i dodać pierwszą transakcję.
  3. Użytkownik ma możliwość pominięcia onboardingu.
  4. Użytkownik może utworzyć projekt demonstracyjny, aby zapoznać się z funkcjonalnością na przykładowych danych.

### US-009: Eksport danych do CSV

- ID: US-009
- Tytuł: Eksport danych do CSV
- Opis: Jako użytkownik chcę mieć możliwość wyeksportowania danych o transakcjach z mojego projektu do pliku CSV, aby móc je dalej analizować w innych narzędziach.
- Kryteria akceptacji:
  1. W widoku projektu dostępna jest opcja eksportu danych.
  2. Wygenerowany plik CSV zawiera listę transakcji z podziałem na kolumny: data, tytuł, typ, kwota, waluta, kategorie/tagi.
  3. Użytkownicy na planie darmowym mogą wyeksportować dane jedynie z ostatnich 3 miesięcy.

### US-010: Aktualizacja planu na wyższy

- ID: US-010
- Tytuł: Aktualizacja planu na wyższy
- Opis: Jako użytkownik planu darmowego chcę mieć możliwość łatwego przejścia na plan płatny, aby znieść limity i uzyskać dostęp do dodatkowych funkcji.
- Kryteria akceptacji:
  1. W aplikacji znajdują się wyraźne przyciski i linki zachęcające do aktualizacji planu.
  2. Strona z planami jasno przedstawia korzyści płynące z wersji płatnej.
  3. Użytkownik może aktywować 14-dniowy okres próbny planu płatnego.
  4. Po dokonaniu płatności lub aktywacji okresu próbnego, funkcje premium są odblokowywane natychmiast.

## 6. Metryki sukcesu

### 6.1. Metryki biznesowe

- Liczba aktywnych użytkowników: Osiągnięcie progu 30-50 użytkowników, którzy regularnie (co najmniej raz w tygodniu) dodają dane przez minimum 3 tygodnie.
- Satysfakcja użytkowników: Co najmniej 70% użytkowników ocenia aplikację jako "łatwą w użyciu" w ankietach i badaniach opinii.
- Efektywność: Użytkownicy są w stanie sprawdzić bilans finansowy swojego projektu w czasie krótszym niż 2 minuty od zalogowania.
- Konwersja: Rejestracja pierwszych płatnych subskrypcji lub uzyskanie deklaracji od użytkowników darmowych o chęci zakupu planu płatnego.

### 6.2. Metryki produktowe (monitorowane za pomocą Posthog)

- Aktywacja: Współczynnik ukończenia onboardingu na poziomie powyżej 80%.
- Zaangażowanie:
  - Średnia częstotliwość logowań na poziomie co najmniej 2 razy w tygodniu na aktywnego użytkownika.
  - Średnia liczba transakcji dodawanych przez użytkownika tygodniowo.
- Retencja: Utrzymanie aktywności użytkowników przez okres co najmniej 3 tygodni od rejestracji.
- Adopcja funkcji: Monitorowanie wykorzystania kluczowych funkcji, takich jak transakcje cykliczne, eksport danych i "insights".
