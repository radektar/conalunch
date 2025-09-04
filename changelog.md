# Changelog

All notable changes to the ConaLunch project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [2.0.0] - 2025-09-04

### 🏢 MAJOR: Multi-Tenant Architecture Implementation

**Phase 1: Database Schema & Core Infrastructure - COMPLETED**
- **Multi-tenant database schema**: Created `restaurants` and `restaurant_domains` tables
- **Data isolation**: Added `restaurant_id` foreign keys to all tenant-owned tables (`customers`, `menu_items`, `orders`)
- **Default restaurant setup**: Backfilled existing data with "Restauracja Cechowa" as default tenant
- **Performance optimization**: Created composite indexes for multi-tenant queries
- **Database security**: Implemented Row Level Security policies for new tables

**Phase 2: Tenant Resolution & Middleware - COMPLETED**
- **Subdomain routing**: Implemented middleware for automatic tenant detection from subdomains
- **Tenant utilities**: Created `lib/tenant.ts` with functions for restaurant resolution
- **Header-based resolution**: Support for `x-restaurant-slug` header injection
- **Domain mapping**: Full support for custom domains per restaurant (e.g., `cechowa.conaobiad.com`)

### 🔧 Technical Implementation
- **Database migration**: `supabase/multi_tenant_migration.sql` with full backward compatibility
- **Type safety**: Updated `types/database.types.ts` with new multi-tenant table definitions  
- **Middleware**: `middleware.ts` for Next.js subdomain routing
- **Service layer**: Updated `OrderService` to support restaurant context (backward compatible)
- **Testing**: Comprehensive test suite for database migration and tenant resolution

### 🚀 Infrastructure Ready
- **Subdomain support**: Infrastructure ready for `*.conaobiad.com` routing
- **Data separation**: Complete isolation between restaurant tenants
- **Scalable architecture**: Foundation for unlimited restaurant onboarding
- **API compatibility**: Existing API endpoints maintain backward compatibility

### 📋 Next Steps
- Phase 3: API Routes Multi-Tenancy (pending)
- Phase 4: Service Layer Updates (pending)  
- Phase 5: Frontend Multi-Tenant Support (pending)
- Admin interface for restaurant management (pending)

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
