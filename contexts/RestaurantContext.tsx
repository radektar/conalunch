'use client'

import { createContext, useContext } from 'react'
import type { Restaurant } from '@/lib/tenant'

const RestaurantContext = createContext<Restaurant | null>(null)

export function RestaurantProvider({ 
  children, 
  restaurant 
}: { 
  children: React.ReactNode
  restaurant: Restaurant 
}) {
  return (
    <RestaurantContext.Provider value={restaurant}>
      {children}
    </RestaurantContext.Provider>
  )
}

export function useRestaurant() {
  const context = useContext(RestaurantContext)
  if (!context) {
    throw new Error('useRestaurant must be used within a RestaurantProvider')
  }
  return context
}
