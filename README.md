# 🍽️ Restauracja Cechowa - System Zamówień Lunchowych

Nowoczesna aplikacja webowa do zamawiania lunchy online w Restauracji Cechowej. Aplikacja została zaprojektowana z myślą o urządzeniach mobilnych i oferuje intuicyjny interfejs do składania zamówień na lunch.

## 📱 O Projekcie

Aplikacja umożliwia klientom restauracji składanie zamówień lunchowych online w określonych godzinach (6:00-11:00). System obsługuje różne metody realizacji zamówień oraz płatności, zapewniając wygodne doświadczenie użytkownika.

## ✨ Główne Funkcjonalności

### 🕐 Zarządzanie Czasem
- **Okno zamówień**: Przyjmowanie zamówień od 6:00 do 11:00
- **Okno realizacji**: Wydawanie zamówień od 12:00 do 16:00
- **Timer odliczający**: Pokazuje pozostały czas do zamknięcia zamówień
- **Zamawianie na przyszłość**: Możliwość złożenia zamówienia na inny dzień

### 🍔 Menu i Zamówienia
- **Menu dnia**: Wyświetlanie dostępnych dań lunchowych
- **Stepper ilości**: Intuicyjne dodawanie/odejmowanie pozycji
- **Kalkulacja cen**: Automatyczne przeliczanie łącznej kwoty
- **Walidacja zamówień**: Sprawdzanie kompletności danych

### 🚚 Metody Realizacji
1. **Odbiór osobisty** - Odbierz w restauracji
2. **Na miejscu** - Zjedz w lokalu (rezerwacja stolika)
3. **Dostawa** - Dostarczymy pod wskazany adres

### 💳 Metody Płatności
- **Apple Pay** - Szybka płatność dla użytkowników iOS
- **Google Pay** - Płatność dla użytkowników Android
- **BLIK** - Popularna metoda płatności mobilnej w Polsce
- **Płatność kartą** - Tradycyjna płatność kartą kredytową/debetową

### 📍 Obsługa Dostaw
- **Formularz adresowy**: Kompletne dane do dostawy
- **Walidacja adresu**: Sprawdzanie wymaganych pól
- **Wybór czasu dostawy**: 30-minutowe przedziały czasowe

## 🛠️ Technologie

### Frontend
- **Next.js 15** - React framework z App Router
- **TypeScript** - Typowanie statyczne
- **Tailwind CSS** - Utility-first CSS framework
- **shadcn/ui** - Komponenty UI
- **Lucide React** - Ikony

### Płatności
- **Stripe** - Obsługa płatności kartą
- **Payment Request API** - Apple Pay i Google Pay
- **Symulacja BLIK** - Mockup polskiej metody płatności

### Funkcjonalności
- **Responsive Design** - Optymalizacja pod urządzenia mobilne
- **Real-time Timer** - Odliczanie czasu w czasie rzeczywistym
- **Form Validation** - Walidacja formularzy po stronie klienta
- **Toast Notifications** - Powiadomienia o statusie operacji

## 🚀 Instalacja i Uruchomienie

\`\`\`bash
# Klonowanie repozytorium
git clone [repository-url]
cd lunch-order

# Instalacja zależności
npm install

# Konfiguracja zmiennych środowiskowych
cp .env.example .env.local

# Uruchomienie w trybie deweloperskim
npm run dev
\`\`\`

### Wymagane Zmienne Środowiskowe

\`\`\`env
STRIPE_SECRET_KEY=sk_test_...
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_...
\`\`\`

## 📋 Struktura Projektu

\`\`\`
├── app/
│   ├── layout.tsx          # Layout główny
│   ├── page.tsx            # Strona główna
│   ├── return/             # Strona powrotu z płatności
│   └── api/                # API routes
├── components/
│   ├── ui/                 # Komponenty shadcn/ui
│   ├── quantity-stepper.tsx # Stepper ilości
│   └── simple-stripe-checkout.tsx # Formularz płatności
├── lib/
│   └── stripe.ts           # Konfiguracja Stripe
└── actions/
    └── fetch-client-secret.ts # Server Actions
\`\`\`

## 🎯 Główne Komponenty

### QuantityStepper
Komponent do zarządzania ilością pozycji w zamówieniu z przyciskami +/- i walidacją min/max.

### SimpleStripeCheckout
Modal z formularzem płatności kartą, obsługujący formatowanie numeru karty i walidację.

### useLunchAvailability Hook
Custom hook zarządzający logiką dostępności zamówień i odliczaniem czasu.

## 🔧 Konfiguracja

### Tryb Testowy
Aplikacja posiada tryb testowy (\`TEST_MODE = true\`), który:
- Pozwala na składanie zamówień poza godzinami
- Używa testowych kluczy Stripe
- Symuluje płatności bez rzeczywistych transakcji

### Godziny Działania
- **Zamówienia**: 6:00 - 11:00
- **Realizacja**: 12:00 - 16:00
- **Przedziały czasowe**: Co 30 minut

## 🌟 Funkcjonalności UX/UI

- **Mobile-first design** - Zoptymalizowane pod telefony
- **Sticky header** - Nagłówek pozostaje widoczny podczas przewijania
- **Smooth animations** - Płynne przejścia i animacje
- **Loading states** - Wskaźniki ładowania dla lepszego UX
- **Error handling** - Obsługa błędów z przyjaznymi komunikatami

## 📱 Responsywność

Aplikacja jest w pełni responsywna i zoptymalizowana dla:
- **Telefony** (320px+)
- **Tablety** (768px+)
- **Desktopy** (1024px+)

## 🔒 Bezpieczeństwo

- **Walidacja po stronie klienta i serwera**
- **Bezpieczne przechowywanie kluczy API**
- **HTTPS dla wszystkich transakcji**
- **Tokenizacja danych karty przez Stripe**

## 🚀 Deployment

Aplikacja jest gotowa do wdrożenia na platformach takich jak:
- **Vercel** (zalecane dla Next.js)
- **Netlify**
- **AWS**
- **Google Cloud Platform**

## 📞 Wsparcie

W przypadku problemów lub pytań, skontaktuj się z zespołem deweloperskim lub otwórz issue w repozytorium.

---

**Restauracja Cechowa** - Smaczne lunche, zamówione online! 🍽️
