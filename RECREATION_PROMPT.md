# 🔄 Prompt do Odtworzenia Projektu

Ten dokument zawiera dokładny prompt niezbędny do odtworzenia całego projektu "Restauracja Cechowa - System Zamówień Lunchowych" w modelu językowym.

---

## 📝 Główny Prompt

\`\`\`
Stwórz kompletną aplikację webową do zamawiania lunchy online z obsługą wielu restauracji (multi-tenant). Aplikacja ma być mobile-first z następującymi wymaganiami:

## Specyfikacja Techniczna:
- Next.js 15 z App Router
- TypeScript
- Tailwind CSS + shadcn/ui
- Integracja z Stripe do płatności (jeden account, identyfikacja przez metadata)
- Supabase PostgreSQL z multi-tenant schema
- Middleware do obsługi subdomen
- Responsive design (mobile-first)

## Multi-Tenant Architecture:
- **Subdomeny**: Każda restauracja na własnej subdomenie (np. cechowa.conaobiad.com)
- **Izolacja danych**: Pełne rozdzielenie danych między restauracjami
- **Tenant resolution**: Middleware + lib/tenant.ts do identyfikacji restauracji
- **Database schema**: Tabele restaurants, restaurant_domains + restaurant_id w istniejących tabelach
- **Centralne płatności**: Jeden Stripe account z metadata dla identyfikacji restauracji
- **Branded emails**: Powiadomienia email z brandingiem restauracji

## Funkcjonalności Biznesowe:

### 1. Zarządzanie Czasem
- Okno przyjmowania zamówień: 6:00-11:00
- Okno realizacji zamówień: 12:00-16:00 (30-minutowe przedziały)
- Timer odliczający czas do zamknięcia zamówień
- Możliwość zamawiania na przyszłe dni (kalendarz)
- Tryb testowy (TEST_MODE = true) pozwalający na zamówienia poza godzinami

### 2. Menu i Zamówienia
- 2 przykładowe dania: "Burger z frytkami" (32 PLN), "Kurczak po tajsku" (29.50 PLN)
- Komponent QuantityStepper z przyciskami +/- (min: 0, max: 20)
- Automatyczne przeliczanie łącznej kwoty w PLN
- Walidacja: minimum 1 pozycja w koszyku

### 3. Metody Realizacji (radio buttons w expandable cards)
- **Odbiór osobisty**: wybór godziny odbioru
- **Na miejscu**: wybór godziny rezerwacji stolika  
- **Dostawa**: wybór godziny + kompletny formularz adresowy (ulica, numer domu, mieszkanie, kod pocztowy, miasto)

### 4. Płatności (wszystkie przez Stripe)
- Apple Pay (przez Stripe Payment Gateway)
- Google Pay (przez Stripe Payment Gateway)
- BLIK (przez Stripe Payment Gateway)
- Płatność kartą (przez Stripe Payment Gateway)

### 5. UI/UX
- Sticky header z logo restauracji i datą
- Alert z statusem (zielony: otwarte, czerwony: zamknięte)
- Toast notifications dla potwierdzeń
- Modal dla płatności kartą z formularzem (numer karty, data ważności, CVC, imię)
- Instrukcje testowe: karta 4242 4242 4242 4242

## Struktura Komponentów:

### QuantityStepper
- Props: value, onChange, min, max, ariaLabel
- Przyciski z ikonami Minus/Plus z Lucide
- Wyłączanie przycisków przy osiągnięciu limitów
- Formatowanie liczb (tabular-nums)

### SimpleStripeCheckout  
- Modal z formularzem płatności
- Formatowanie numeru karty (4 cyfry + spacje)
- Formatowanie daty ważności (MM/RR)
- Walidacja CVC (3-4 cyfry)
- Loading state podczas przetwarzania
- Symulacja 2-sekundowego opóźnienia

### useLunchAvailability Hook
- Sprawdzanie czy jesteśmy w oknie zamówień
- Timer odliczający (HH:MM:SS)
- Aktualizacja co sekundę

## Integracja Stripe:
- Server Action: fetchClientSecret dla wszystkich metod płatności
- PaymentIntent dla Card, Apple Pay, Google Pay, BLIK
- Unified payment processing przez Stripe Gateway
- Obsługa błędów iframe (permissions policy)
- Fallback dla środowiska testowego

## Styling:
- Gradient tło: from-orange-50 via-white to-amber-50
- Kolory główne: orange-500, amber-500
- Karty z ring-1 ring-gray-200/50 zamiast border
- Przyciski płatności: różne style (Apple Pay czarny, inne outline)
- Mobile-optimized spacing i typography

## Dodatkowe Wymagania:
- Polski język interfejsu
- Format waluty: PLN
- Format daty: polski (dd MMM yyyy)
- Accessibility: aria-labels, semantic HTML
- Error handling z przyjaznymi komunikatami
- Console.log dla debugowania

Stwórz kompletny, działający projekt z wszystkimi plikami, komponentami i funkcjonalnościami.
\`\`\`

---

## 🎯 Dodatkowe Wskazówki dla Modelu

### Kolejność Implementacji:
1. Podstawowa struktura Next.js z layout
2. Główna strona z menu i stepper'ami
3. Logika czasu i dostępności
4. Metody realizacji z formularzami
5. Integracja płatności
6. Styling i responsywność
7. Obsługa błędów i walidacja

### Kluczowe Detale:
- Użyj \`"use client"\` dla komponentów interaktywnych
- Implementuj proper TypeScript typing
- Dodaj console.log dla debugowania
- Użyj Intl.NumberFormat dla formatowania cen
- Implementuj proper error boundaries
- Dodaj loading states wszędzie gdzie potrzeba

### Pliki Środowiskowe:
\`\`\`env
STRIPE_SECRET_KEY=sk_test_...
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_...
\`\`\`

### Testowanie:
- Karta testowa: 4242 4242 4242 4242
- Dowolna przyszła data ważności
- Dowolny 3-cyfrowy CVC
- Tryb testowy zawsze aktywny

---

## 🔧 Prompt dla Konkretnych Komponentów

### Jeśli potrzebujesz tylko QuantityStepper:
\`\`\`
Stwórz komponent React TypeScript QuantityStepper z:
- Przyciskami +/- z ikonami Lucide (Plus, Minus)
- Props: value, onChange, min, max, className, ariaLabels
- Wyłączaniem przycisków przy limitach
- Stylowaniem shadcn/ui Button
- Wyśrodkowaną wartością z tabular-nums
- Hover effects i transitions
\`\`\`

### Jeśli potrzebujesz tylko płatności:
\`\`\`
Stwórz unified payment system Stripe z:
- Obsługą wszystkich metod płatności (Card, Apple Pay, Google Pay, BLIK)
- PaymentIntent API dla każdej metody
- Formularzem karty (numer, data, CVC, imię)
- Formatowaniem numeru karty (spacje co 4 cyfry)
- Formatowaniem daty (MM/RR)
- Loading state z spinnerem
- Walidacją pól
- Instrukcjami testowymi
- Stylowaniem Tailwind + shadcn/ui
\`\`\`

---

## 📋 Checklist Weryfikacji

Po odtworzeniu projektu sprawdź czy:

- [ ] Timer odlicza czas w czasie rzeczywistym
- [ ] Stepper'y dodają/odejmują pozycje
- [ ] Kwota przelicza się automatycznie
- [ ] Metody realizacji rozwijają odpowiednie formularze
- [ ] Walidacja działa (brak pozycji, brak czasu, brak adresu)
- [ ] Modal płatności otwiera się i zamyka
- [ ] Formatowanie karty działa (4242 4242 4242 4242)
- [ ] Toast'y pokazują się po "płatności"
- [ ] Aplikacja jest responsywna na mobile
- [ ] Wszystkie przyciski reagują na kliknięcia
- [ ] Console.log pokazuje debug info
- [ ] Kolory i styling są zgodne z projektem

---

## 🚨 Częste Problemy i Rozwiązania

### Problem: Przyciski nie reagują
**Rozwiązanie**: Sprawdź czy funkcje handlePay są poprawnie podłączone i czy nie ma błędów walidacji

### Problem: Timer nie działa
**Rozwiązanie**: Upewnij się że useEffect z setInterval jest poprawnie zaimplementowany

### Problem: Stripe błędy iframe
**Rozwiązanie**: Użyj prostego formularza zamiast Stripe Elements w środowisku iframe

### Problem: Toast'y nie pokazują się
**Rozwiązanie**: Sprawdź czy Toaster jest dodany do layout.tsx i czy useToast jest poprawnie zaimportowany

---

*Ten prompt został wygenerowany automatycznie na podstawie analizy kompletnego projektu "Restauracja Cechowa".*
