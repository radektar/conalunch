# 🔄 Stripe Migration Implementation Plan

## Phase 1: Update Server Actions (Backend)

### File: `actions/fetch-client-secret.ts`

**Current Logic:**
```typescript
if (paymentProvider === 'stripe') {
  // Create Stripe PaymentIntent
} else {
  // Simulate other payments
}
```

**New Logic:**
```typescript
// ALL payment methods create Stripe PaymentIntent
const paymentIntent = await stripe.paymentIntents.create({
  amount: Math.round(orderData.totalAmount * 100),
  currency: 'pln',
  payment_method_types: getPaymentMethodTypes(paymentProvider),
  metadata: { order_id: orderId }
})
```

**Helper Function to Add:**
```typescript
function getPaymentMethodTypes(provider: PaymentProvider): string[] {
  switch (provider) {
    case 'apple': return ['card'] // Apple Pay uses card payment method
    case 'google': return ['card'] // Google Pay uses card payment method  
    case 'blik': return ['blik'] // BLIK specific
    case 'stripe': return ['card'] // Regular card
    default: return ['card']
  }
}
```

## Phase 2: Update Frontend Logic

### File: `app/page.tsx`

**Current `handlePay` function:**
```typescript
if (provider === "stripe") {
  setShowStripePayment(true)
  return
}
// Simulate other payments
await handlePaymentSuccess(provider)
```

**New `handlePay` function:**
```typescript
// ALL payment methods now use Stripe
const result = await createOrderWithPayment(orderData, provider)
if (result.clientSecret) {
  setCurrentClientSecret(result.clientSecret)
  setCurrentPaymentProvider(provider)
  setShowStripePayment(true)
} else {
  throw new Error('Failed to create payment intent')
}
```

## Phase 3: Update Payment Component

### Option A: Extend Existing Stripe Component
Update `SimpleStripeCheckout` to handle different payment methods

### Option B: Use Stripe Payment Element
Replace with Stripe's unified Payment Element that automatically shows available payment methods

## Phase 4: Environment Variables

Ensure these are set:
```env
STRIPE_SECRET_KEY=sk_test_...
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_...
```

## Phase 5: Testing

1. **Apple Pay**: Test on Safari (macOS/iOS)
2. **Google Pay**: Test on Chrome with saved payment methods
3. **BLIK**: Test with Polish test numbers (if available)
4. **Card**: Test with 4242 4242 4242 4242

## Implementation Order

1. ✅ Configure Stripe Dashboard
2. 🔧 Update server actions 
3. 🔧 Update frontend logic
4. 🔧 Update payment components
5. 🧪 Test all payment methods
6. 🚀 Deploy and verify
