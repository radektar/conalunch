# Changelog

All notable changes to the ConaLunch project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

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
