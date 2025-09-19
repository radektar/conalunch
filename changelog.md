# Changelog

All notable changes to the ConaLunch project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [1.6.0] - 2025-09-19

### Added - Multi-Tenant Production Deployment ✅
- **Complete Subdomain Setup**: All 4 restaurants now operational with production domains
- **DNS & SSL Configuration**: Wildcard domain `*.conaobiad.com` with automatic SSL certificates
- **Live Production URLs**: 
  - `cechowa.conaobiad.com` (Restauracja Cechowa)
  - `mokotow.conaobiad.com` (Bistro Mokotów)
  - `wilanow.conaobiad.com` (Restauracja Wilanów)
  - `praga.conaobiad.com` (Kuchnia Praga)
- **Domain Verification**: All subdomains verified and SSL certificates provisioned by Vercel
- **Restaurant Data Completion**: Full contact information and business hours for all restaurants

### Enhanced
- **Documentation Updates**: Complete VERCEL_DEPLOYMENT.md revision with production status
- **Multi-Tenant Architecture**: Fully operational tenant isolation with subdomain routing
- **Production Readiness**: All restaurants ready for live customer orders
- **Vercel Configuration**: Optimized function timeouts and security headers for production

### Technical Implementation
- **Domain Mapping**: Complete restaurant_domains table configuration with verified production domains
- **Environment Variables**: Multi-tenant configuration deployed to Vercel production
- **Database Schema**: All restaurants with complete business information and menu items
- **SSL Security**: Automatic HTTPS enforcement across all subdomains

## [1.5.2] - 2025-09-06

### Fixed
- **Menu Loading Issue**: Fixed 404 error on restaurant pages where menu API couldn't resolve restaurant from localhost:3000
- **Admin Orders API**: Fixed database schema mismatch in admin orders endpoint that was trying to select non-existent customer columns directly from orders table
- **Domain Mapping**: Added missing localhost:3000 domain mapping to point to default restaurant (Restauracja Cechowa)
- **Customer Data Join**: Updated admin orders API to properly join with customers table to retrieve customer information

### Enhanced
- **Database Cleanup Tools**: Created comprehensive cleanup scripts for removing old orders without restaurant information
- **Tenant Resolution**: Improved localhost development experience with proper domain mappings for all ports
- **Error Handling**: Better error messages and debugging for menu loading failures

### Technical Implementation
- **Admin API Fix**: Modified `/app/api/admin/restaurants/[id]/orders/route.ts` to use proper Supabase joins with customers table
- **Domain Management**: Added localhost:3000 → Restauracja Cechowa mapping in restaurant_domains table
- **Cleanup Scripts**: Created `cleanup-old-orders.js` and `supabase/cleanup_simple.sql` for database maintenance
- **Multi-tenant Support**: Enhanced tenant resolution to handle all localhost development scenarios

## [1.5.1] - 2025-01-08

### Fixed
- **Admin Panel Database Connection**: Connected orders page to real Supabase data instead of mock/placeholder data
- **Orders API Implementation**: Added missing `/api/admin/restaurants/[id]/orders` endpoint for fetching real order data
- **Real-Time Order Display**: Orders page now shows actual customer orders, menu items, and transaction data from database
- **Dynamic Filtering**: Fixed date and status filtering to work with real database queries and live data updates

### Technical Improvements
- **Database Integration**: Proper Supabase queries with joins for orders, order_items, and menu_items tables
- **API Error Handling**: Enhanced error handling and user feedback for failed order data requests
- **Data Transformation**: Correct data mapping between database schema and frontend components
- **Performance**: Added pagination support for large order datasets

## [1.5.0] - 2025-09-05

### Added - Phase 6: Operator Admin Interface ✅
- **Complete Admin Panel**: Full-featured operator interface for managing multiple restaurants from centralized location
- **Restaurant Management**: CRUD operations for restaurants with automatic subdomain configuration
- **CSV Menu Import System**: Professional CSV upload with preview, validation, and batch processing
- **Real-Time Analytics**: Dashboard with restaurant statistics, order counts, and revenue tracking
- **Business Configuration**: Restaurant-specific hours, contact details, and email settings management
- **Order Management**: Per-restaurant order viewing with filtering, search, and detailed customer information
- **Domain Automation**: Automatic subdomain creation and mapping for new restaurants

### Enhanced
- **Simplified Business Model**: Restaurants send CSV files → Operators import via admin panel → Live instantly
- **Centralized Operations**: Single interface for managing unlimited restaurants efficiently
- **Professional UI**: Modern admin interface with responsive design and intuitive navigation
- **Data Validation**: Comprehensive CSV validation with detailed error reporting and preview
- **Multi-Tenant Security**: Complete data isolation per restaurant with secure admin authentication

### Technical Implementation
- **Admin File Structure**: Complete `/app/admin/` directory with layout, dashboard, and management pages
- **Admin API Endpoints**: RESTful APIs at `/api/admin/` for restaurant and menu management
- **CSV Processing**: Advanced CSV parser with validation, batch import, and error handling
- **Authentication System**: Environment-based admin access with `ADMIN_ACCESS_KEY`
- **Database Integration**: Full Supabase integration with multi-tenant restaurant management
- **TypeScript Support**: Complete type safety for admin operations and restaurant data

### User Experience
- **Operator Dashboard**: Real-time statistics, quick actions, and restaurant overview
- **Restaurant Creation**: Step-by-step form with auto-generation of slug and email settings
- **Menu Import**: Drag & drop CSV upload with real-time preview and validation feedback
- **Error Handling**: User-friendly error messages and comprehensive troubleshooting guidance
- **Performance**: Optimized queries, pagination, and batch processing for large datasets

## [1.4.0] - 2025-01-04

### Added - Phase 5: Frontend Multi-Tenant Support ✅
- **Dynamic Menu Loading**: Frontend now fetches restaurant-specific menu items from API instead of hardcoded data
- **Restaurant Context System**: React context provider with `useRestaurant()` hook for global restaurant data access
- **Restaurant-Branded UI**: Dynamic restaurant names, logos, business hours, and branding throughout interface
- **Loading States & Error Handling**: Professional UX with loading spinners and user-friendly error messages
- **Dynamic Order Creation**: Order system uses restaurant-specific menu items with proper validation
- **SEO Optimization**: Dynamic metadata generation per restaurant for improved search engine indexing
- **Menu State Management**: Dynamic quantity tracking for all menu items with proper state management

### Enhanced
- **Multi-Tenant Frontend**: Complete frontend multi-tenancy implementation with restaurant-specific content
- **User Experience**: Smooth loading states, error boundaries, and restaurant-specific content display
- **Business Hours Integration**: Frontend respects restaurant-specific ordering and fulfillment windows
- **Type Safety**: Full TypeScript integration with restaurant and menu item types

### Technical Implementation
- **New Components**: `RestaurantPage.tsx` with dynamic menu loading and restaurant context
- **New Context**: `contexts/RestaurantContext.tsx` for global restaurant data sharing
- **Updated Layout**: Dynamic metadata generation in `app/layout.tsx` per restaurant
- **Enhanced API Integration**: Frontend properly consumes restaurant-specific `/api/menu` endpoint

## [1.3.4] - 2025-08-27

### Fixed
- **Email Notifications Fully Working**: Successfully resolved webhook delivery issues and email sending functionality
- **Deployment Consolidation**: Consolidated to single production deployment at conalunchweb.vercel.app
- **Permissions Policy Violations**: Fixed Stripe payment iframe security issues with proper policy syntax
- **Webhook Configuration**: Properly configured Stripe webhook endpoints and environment variables

### Enhanced
- **Production Email Flow**: Complete email notification system now working in production environment
- **Deployment Strategy**: Streamlined to single deployment for better maintenance and reliability
- **Security Headers**: Improved Permissions Policy configuration for Stripe payment integration
- **Webhook Reliability**: Enhanced webhook timeout configuration and proper environment variable setup

### Technical Implementation
- **Environment Variable Configuration**: Properly configured all required API keys and secrets in production
- **Webhook URL Management**: Updated Stripe webhook configuration to point to correct deployment
- **API Route Verification**: Confirmed all API endpoints are properly deployed and accessible
- **Email Service Integration**: Successfully integrated Resend email service with proper configuration

## [1.3.3] - 2025-08-27

### Fixed
- **Multiple Order Creation Bug**: Fixed issue where switching payment methods created duplicate orders instead of reusing existing order
- **Payment Method Interface Bug**: Fixed BLIK payment showing card payment interface when switching from other payment methods
- **Email Configuration Issue**: Fixed invalid email format validation error preventing email notifications from sending

### Enhanced
- **Order Reuse Logic**: When switching payment methods, system now properly reuses existing order and creates new payment intent with correct payment method types
- **Payment Method Switching**: Each payment method now shows its proper interface (BLIK shows BLIK UI, cards show card UI)
- **Email Notification System**: Enhanced email configuration validation and error handling with detailed logging
- **User Experience**: Added visual feedback when order is created and option to cancel/restart order process

### Technical Implementation
- **Payment Intent Management**: Created `createPaymentIntentForExistingOrder()` function for proper payment method switching
- **State Management**: Improved order state management to prevent duplicate order creation
- **Email Testing**: Added `/api/test-email` endpoint for email configuration testing and debugging
- **Webhook Logging**: Enhanced webhook logging for better email notification debugging
- **Order Cleanup**: Added order state reset functionality for better user control

### Developer Experience
- **Enhanced Debugging**: Added comprehensive console logging for order creation, payment switching, and email processing
- **Better Error Messages**: Improved error handling and user feedback for payment and email issues
- **Testing Tools**: Added email configuration testing endpoint for development and debugging

## [1.3.2] - 2025-08-26

### Fixed
- Fixed third-party iframe payment error by configuring Permissions Policy for Stripe integration
- Added proper headers configuration in vercel.json to allow payment requests from custom domains

## [1.3.1] - 2025-08-26

### Fixed
- **Vercel Deployment Environment**: Resolved invalid URL errors in Vercel build caused by missing environment variables
- **Stripe Configuration Validation**: Enhanced conditional Stripe initialization to prevent authentication errors in production
- **Database Connection Stability**: Verified and tested Supabase database integration with proper customer ID handling
- **Payment Flow Reliability**: Confirmed all payment methods work correctly with database persistence

### Enhanced
- **Environment Setup**: Created comprehensive Vercel environment variable setup guide and automation scripts
- **Deployment Configuration**: Improved Vercel deployment configuration with proper environment handling
- **Error Handling**: Better error messages and graceful fallbacks for missing configuration
- **Local Development**: Verified complete local development workflow with database integration

### Technical
- **Vercel Environment Setup**: Added `vercel-env-setup.sh` script for automated environment variable configuration
- **Build Process**: Fixed production build issues related to environment variable validation
- **Database Schema**: Confirmed proper database triggers and event logging functionality
- **Customer Management**: Verified customer creation and order linking works correctly

## [1.3.0] - 2025-08-26

### Added
- **Customer Contact Collection**: Added email and phone number fields to order form with validation
- **Email Notification System**: Integrated Resend service for automated email notifications
- **Order Confirmation Emails**: Customers receive professional HTML email confirmations after successful payment
- **Order Status Updates**: Infrastructure for sending email notifications when order status changes
- **Beautiful Email Templates**: Mobile-responsive HTML email templates with branding and order details

### Enhanced
- **Order Form Validation**: Added comprehensive validation for customer contact information with Polish phone number support
- **Stripe Webhook Integration**: Enhanced webhook to trigger email notifications after successful payments
- **Customer Data Management**: Improved customer data storage and retrieval in Supabase database
- **Error Handling**: Robust error handling for email delivery with fallback logging

### Technical Implementation
- **NotificationService**: New service class for email management and template generation
- **Resend Integration**: Professional email delivery service with conditional initialization
- **Customer Contact Form**: Responsive form section with email/phone validation
- **Database Schema**: Enhanced customer data collection and storage
- **Email Templates**: Rich HTML templates with order details, status updates, and branding

## [1.2.0] - 2025-08-20

### Changed
- **Payment Architecture**: All payment methods (Apple Pay, Google Pay, BLIK, Card) now process through Stripe Payment Gateway
- **Unified Payment Processing**: Centralized payment handling via Stripe PaymentIntents for improved security and reliability
- **Documentation Updates**: Updated architecture diagrams and documentation to reflect Stripe-centric payment approach

### Added
- **Stripe Payment Element Integration**: Replaced simulated payments with real Stripe Payment Element
- **Dynamic Payment Method Types**: Server actions now specify appropriate payment method types for each provider
- **Enhanced Payment UI**: Payment modal now shows provider-specific titles (Apple Pay, Google Pay, BLIK, Card)
- **Complete Stripe Integration**: All payments now create PaymentIntents with proper metadata and database linking

### Technical Implementation
- **Server Actions**: Updated `createOrderWithPayment` to create PaymentIntents for all providers
- **Frontend Logic**: Modified payment flow to use Stripe for all payment methods
- **Payment Component**: Enhanced Stripe Payment Element to accept clientSecret and paymentProvider props
- **Database Integration**: All payments now have Stripe PaymentIntent IDs for complete audit trail

## [1.1.1] - 2025-08-20

### Fixed
- **Stripe Configuration Issues**: Fixed invalid Stripe client initialization that was preventing non-Stripe payment methods from working
- **Payment Method Isolation**: Apple Pay, Google Pay, and BLIK payments now work correctly without requiring Stripe configuration
- **Error Handling**: Improved error handling for missing Stripe credentials with clear error messages
- **Development Experience**: Non-Stripe payments now work seamlessly in development environment

### Enhanced
- **Payment Flow Reliability**: All payment methods now function independently of Stripe configuration status
- **Conditional Stripe Loading**: Stripe client only initializes when properly configured, preventing authentication errors

## [1.1.0] - 2025-08-20

### Added
- **Supabase Database Integration**: Complete database persistence for all orders
- **Order Management System**: Every order is now saved to PostgreSQL database via Supabase
- **Database Schema**: Comprehensive schema with customers, menu_items, orders, order_items, and payments tables
- **TypeScript Database Types**: Fully typed database operations with auto-generated types
- **Order Service Layer**: Dedicated service class for all database operations
- **Payment Tracking**: Complete audit trail linking Stripe payments to database orders
- **Row Level Security**: Database security policies for data protection
- **Real-time Capabilities**: Foundation for real-time order tracking and restaurant dashboard
- **API Routes**: RESTful endpoints for order and menu management
- **Database Setup Guide**: Complete documentation for Supabase configuration

### Enhanced
- **Order Flow**: Integrated database persistence into existing payment flow
- **Error Handling**: Improved error handling with database transaction support
- **User Experience**: Added loading states for async database operations
- **Payment Integration**: Enhanced Stripe integration with order linking
- **Form Validation**: Server-side validation for order data integrity

### Technical
- **Database Client**: Supabase client configuration with admin capabilities
- **Schema Migration**: SQL schema file for easy database setup
- **Environment Configuration**: Extended environment variables for database connection
- **Order Types**: Comprehensive TypeScript interfaces for all database entities
- **Service Architecture**: Clean separation between UI, business logic, and data layers

## [1.0.1] - 2025-08-20

### Fixed
- Resolved React 19 dependency conflicts with vaul package using legacy peer deps
- Added ESLint configuration for Next.js development
- Fixed npm scripts compatibility (replaced pnpm dependencies)

### Added
- ESLint setup with Next.js configuration
- Complete development environment setup
- All npm scripts verified and working

## [1.0.0] - 2025-08-20

### Added
- Initial project setup for Restauracja Cechowa lunch ordering system
- Complete Next.js 15 application with TypeScript support
- Stripe integration for payment processing (Apple Pay, Google Pay, BLIK, Card payments)
- Mobile-first responsive design using Tailwind CSS
- shadcn/ui component library integration
- Time-based ordering system (6:00-11:00 ordering window, 12:00-16:00 fulfillment)
- Multiple fulfillment methods (pickup, dine-in, delivery)
- Quantity stepper component for menu items
- Address validation for delivery orders
- Real-time countdown timer for ordering window
- Toast notifications for user feedback
- Complete menu system with pricing calculation
- Order validation and form handling
- Polish language localization
- Test mode configuration for development

### Technical Features
- Next.js 15 with App Router
- TypeScript for type safety
- Tailwind CSS for styling
- Radix UI components via shadcn/ui
- React Hook Form for form management
- Stripe Elements for secure payment processing
- Zod for schema validation
- Lucide React icons
- Date-fns for date manipulation
- Sonner for toast notifications

### Security
- Secure API key management
- Client-side and server-side validation
- HTTPS enforcement for all transactions
- Stripe tokenization for card data security

### Documentation
- Comprehensive README.md with setup instructions
- Complete feature documentation
- Technical stack overview
- Deployment guidelines
