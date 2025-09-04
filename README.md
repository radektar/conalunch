# 🍽️ ConaLunch - Multi-Tenant Restaurant Ordering System

Nowoczesna aplikacja webowa do zamawiania lunchy online obsługująca wiele restauracji. Aplikacja została zaprojektowana z myślą o urządzeniach mobilnych i oferuje intuicyjny interfejs do składania zamówień na lunch z obsługą wielu restauracji poprzez subdomeny.

## 📱 O Projekcie

ConaLunch to **multi-tenant system zamówień** umożliwiający wielu restauracjom obsługę zamówień lunchowych online. Każda restauracja działa na własnej subdomenie (np. `cechowa.conaobiad.com`) z niezależnymi danymi, menu, płatnościami i powiadomieniami email.

### 🏢 Multi-Tenant Architecture
- **Subdomeny**: Każda restauracja ma własną subdomenę
- **Izolacja danych**: Pełne rozdzielenie danych między restauracjami  
- **Centralne płatności**: Wszystkie płatności przez jedno konto Stripe z identyfikacją restauracji
- **Branded emails**: Personalizowane powiadomienia email dla każdej restauracji
- **Indywidualne godziny**: Każda restauracja może mieć własne godziny zamówień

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

### 💳 Metody Płatności (wszystkie przez Stripe)
- **Apple Pay** - Szybka płatność dla użytkowników iOS (via Stripe)
- **Google Pay** - Płatność dla użytkowników Android (via Stripe)
- **BLIK** - Popularna metoda płatności mobilnej w Polsce (via Stripe)
- **Płatność kartą** - Tradycyjna płatność kartą kredytową/debetową (via Stripe)
- **Smart Payment Switching** - Możliwość zmiany metody płatności bez tworzenia nowego zamówienia
- **Method-Specific UI** - Każda metoda płatności wyświetla dedykowany interfejs

### 📍 Obsługa Dostaw
- **Formularz adresowy**: Kompletne dane do dostawy
- **Walidacja adresu**: Sprawdzanie wymaganych pól
- **Wybór czasu dostawy**: 30-minutowe przedziały czasowe

## 🏗️ Architektura Systemu

ConaLunch to kompletny system zamówień zintegrowany z nowoczesnymi platformami cloudowymi:

- **🖥️ Frontend**: Next.js 15 z TypeScript i Tailwind CSS
- **☁️ Hosting**: Vercel z automatycznym wdrażaniem
- **🗄️ Baza danych**: Supabase PostgreSQL z Row Level Security
- **💳 Płatności**: Stripe API z obsługą Apple Pay, Google Pay, BLIK
- **📊 Analytics**: Zaawansowane śledzenie zamówień z precyzyjnymi timestampami

### Szczegółowa dokumentacja architektury:
👉 **[ARCHITECTURE.md](ARCHITECTURE.md)** - Pełna dokumentacja architektury systemu z diagramami

## 🚀 Production Status

- ✅ **Frontend**: Kompletny interfejs użytkownika z responsywnym designem + **Multi-tenant UI** + **Dynamic Menu Loading** ✅
- ✅ **Backend**: API endpoints dla zamówień, menu i płatności + **Multi-tenant API** + **Business Logic** ✅
- ✅ **Database**: Pełna integracja z Supabase + **Multi-tenant support** ✅
- ✅ **Multi-tenancy**: Subdomain routing, tenant resolution + **Complete Backend + Frontend Multi-tenancy** - **FULLY IMPLEMENTED** ✅
- ✅ **Business Logic**: Restaurant hours, validation, analytics + **Restaurant-specific rules** - **IMPLEMENTED** ✅
- ✅ **Payments**: Wszystkie metody płatności przez Stripe + **Restaurant metadata** ✅
- ✅ **Email Notifications**: System powiadomień email przez Resend + **Restaurant branding** - **FULLY WORKING** ✅
- ✅ **Deployment**: Gotowe do wdrożenia na Vercel - **PRODUCTION READY** ✅
- 🌐 **Live URL**: https://conalunchweb.vercel.app
- 🏢 **Multi-tenant ready**: Phase 1, 2, 3, 4 & 5 completed - **Complete backend + frontend multi-tenancy implemented**

## 🛠️ Stack Technologiczny

### Frontend
- **Next.js 15** - React framework z App Router
- **TypeScript** - Typowanie statyczne  
- **Tailwind CSS** - Utility-first CSS framework
- **shadcn/ui** - Komponenty UI
- **Lucide React** - Ikony

### Backend & Database
- **Supabase** - PostgreSQL database-as-a-service z multi-tenant support
- **Multi-tenant schema** - Rozdzielenie danych między restauracjami
- **Row Level Security** - Zabezpieczenia na poziomie bazy danych
- **Real-time subscriptions** - Możliwość live updates per restaurant
- **RESTful API** - Tenant-aware endpoints dla zamówień i menu
- **Subdomain routing** - Middleware do rozpoznawania restauracji
- **Business Logic** - Restaurant-specific hours, validation, analytics
- **Order Validation** - Restaurant rules, minimum amounts, pickup times

### Płatności & Integracje
- **Stripe Payment Gateway** - Centralna obsługa wszystkich płatności
- **Stripe PaymentIntents** - Bezpieczne przetwarzanie płatności
- **Apple Pay via Stripe** - Integracja z Apple Pay przez Stripe
- **Google Pay via Stripe** - Integracja z Google Pay przez Stripe
- **BLIK via Stripe** - Obsługa BLIK przez Stripe
- **Webhook handling** - Automatyczne aktualizacje statusów płatności

### Email & Komunikacja
- **Resend Email Service** - Profesjonalna wysyłka powiadomień email
- **Automated Order Confirmations** - Automatyczne potwierdzenia zamówień
- **Email Templates** - Responsywne szablony HTML z brandingiem
- **Order Status Notifications** - Powiadomienia o zmianie statusu zamówienia
- **Customer Communication** - Zbieranie kontaktów klientów (email/telefon)
- **Email Testing API** - Endpoint `/api/test-email` do testowania konfiguracji email

### Deployment & DevOps
- **Vercel** - Hosting i CI/CD
- **Environment Variables** - Bezpieczne zarządzanie kluczami API
- **Automatic deployments** - Wdrażanie z GitHub
- **Edge Functions** - Globalne API endpoints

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
# Stripe Payment Gateway
STRIPE_SECRET_KEY=sk_test_...
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_...

# Supabase Database
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...
SUPABASE_SERVICE_ROLE_KEY=eyJ...

# Resend Email Service
RESEND_API_KEY=re_...
RESEND_FROM_EMAIL=ConaLunch <noreply@yourdomain.com>

# Application Settings
TEST_MODE=true
\`\`\`

## 📋 Struktura Projektu

\`\`\`
├── app/
│   ├── layout.tsx          # Layout główny z dynamic metadata
│   ├── page.tsx            # Strona główna
│   ├── return/             # Strona powrotu z płatności
│   └── api/                # API routes (tenant-aware)
├── components/
│   ├── ui/                 # Komponenty shadcn/ui
│   ├── quantity-stepper.tsx # Stepper ilości
│   ├── RestaurantPage.tsx  # 🆕 Main restaurant page with dynamic menu
│   └── simple-stripe-checkout.tsx # Formularz płatności
├── lib/
│   ├── stripe.ts           # Konfiguracja Stripe
│   ├── supabase.ts         # Konfiguracja Supabase
│   ├── tenant.ts           # 🆕 Tenant resolution utilities
│   ├── order-service.ts    # Serwis do obsługi zamówień (multi-tenant)
│   └── notification-service.ts # Serwis powiadomień email
├── contexts/               # 🆕 React context providers
│   └── RestaurantContext.tsx # 🆕 Restaurant context for multi-tenancy
├── middleware.ts           # 🆕 Subdomain routing middleware
├── supabase/
│   ├── schema.sql          # Database schema
│   └── multi_tenant_migration.sql # 🆕 Multi-tenant migration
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

### OrderService
Serwis do obsługi wszystkich operacji związanych z zamówieniami w bazie danych z pełnym wsparciem multi-tenancy i logiką biznesową restauracji.

### NotificationService
Serwis do wysyłania powiadomień email przez Resend z profesjonalnymi szablonami HTML i brandingiem restauracji.

### Restaurant Business Logic
Zaawansowana logika biznesowa obejmująca godziny działania, walidację zamówień, analitykę i reguły specyficzne dla restauracji.

### RestaurantPage
Główny komponent strony restauracji z dynamicznym ładowaniem menu, kontekstem restauracji i brandingiem.

### RestaurantContext
React context provider zapewniający globalny dostęp do danych restauracji w całej aplikacji z hook'iem `useRestaurant()`.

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

## 🛠️ Debugging i Testowanie

### Email Configuration Testing

**Production Email Testing:**
```bash
# Test email configuration on production
curl -X POST https://conalunchweb.vercel.app/api/test-email \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com"}'
```

**Local Development Testing:**
```bash
# Test email configuration locally
curl -X POST http://localhost:3000/api/test-email \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com"}'
```

### Payment Flow Debugging
- **Enhanced Console Logging** - Szczegółowe logi procesu zamówień i płatności
- **Order State Management** - Monitoring stanu zamówień podczas przełączania metod płatności
- **Webhook Debugging** - Rozszerzone logowanie webhook'ów Stripe

### Common Issues & Solutions
- **Multiple Orders**: ✅ FIXED - System automatycznie wykorzystuje istniejące zamówienie przy zmianie metody płatności
- **Wrong Payment UI**: ✅ FIXED - Każda metoda płatności tworzy dedykowany PaymentIntent z właściwymi parametrami  
- **Email Not Sending**: ✅ FIXED - Resend integration fully working in production
- **Deployment Issues**: ✅ FIXED - Consolidated to single deployment with proper environment variables

### Production Configuration Status
- **Live URL**: https://conalunchweb.vercel.app
- **Stripe Webhooks**: Properly configured and working
- **Email Notifications**: Fully functional via Resend
- **All Payment Methods**: Apple Pay, Google Pay, BLIK, Cards - all working
- **Environment Variables**: All API keys and secrets properly configured

## 🚀 Deployment

### Szybkie wdrożenie:
👉 **[README_DEPLOYMENT.md](README_DEPLOYMENT.md)** - Przewodnik szybkiego wdrożenia

### Kompletna konfiguracja:
- **[VERCEL_DEPLOYMENT.md](VERCEL_DEPLOYMENT.md)** - Szczegółowy przewodnik wdrożenia na Vercel
- **[SUPABASE_SETUP.md](SUPABASE_SETUP.md)** - Konfiguracja bazy danych Supabase
- **[TIMESTAMP_TRACKING.md](TIMESTAMP_TRACKING.md)** - Zaawansowana analityka zamówień

### Platformy hostingowe:
- **Vercel** ✅ (zalecane dla Next.js) - automatyczne wdrażanie z GitHub
- **Netlify** - alternatywa z podobną funkcjonalnością
- **AWS** / **Google Cloud Platform** - dla zaawansowanych konfiguracji

## 📚 Dokumentacja

### Przewodniki dla różnych ról:

**🎯 Dla menadżerów i właścicieli:**
- **[README.md](README.md)** - Ten plik - przegląd projektu
- **[changelog.md](changelog.md)** - Historia zmian i nowych funkcji

**👨‍💻 Dla deweloperów:**  
- **[ARCHITECTURE.md](ARCHITECTURE.md)** - Architektura systemu i integracje API
- **[DOCUMENTATION_GUIDE.md](DOCUMENTATION_GUIDE.md)** - Nawigacja po dokumentacji

**⚙️ Dla DevOps:**
- **[VERCEL_DEPLOYMENT.md](VERCEL_DEPLOYMENT.md)** - Wdrażanie na Vercel
- **[SUPABASE_SETUP.md](SUPABASE_SETUP.md)** - Konfiguracja bazy danych

**📊 Dla analityków:**
- **[TIMESTAMP_TRACKING.md](TIMESTAMP_TRACKING.md)** - Analityka i monitoring

**🤖 Dla AI/odtworzenia:**
- **[RECREATION_PROMPT.md](RECREATION_PROMPT.md)** - Prompt do odtworzenia projektu

## 📞 Wsparcie

W przypadku problemów lub pytań:
1. Sprawdź odpowiednią dokumentację powyżej
2. Przejrzyj **[DOCUMENTATION_GUIDE.md](DOCUMENTATION_GUIDE.md)** dla nawigacji
3. Skontaktuj się z zespołem deweloperskim lub otwórz issue w repozytorium

---

**Restauracja Cechowa** - Smaczne lunche, zamówione online! 🍽️
