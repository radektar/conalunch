import { getTenantFromHeaders, getDefaultRestaurant } from '@/lib/tenant'
import RestaurantPage from '@/components/RestaurantPage'

export default async function Page() {
  let restaurant = await getTenantFromHeaders()
  
  // If no restaurant found from headers/domain, try to get default restaurant
  if (!restaurant) {
    restaurant = await getDefaultRestaurant()
  }
  
  if (!restaurant) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900 mb-4">Restaurant not found</h1>
          <p className="text-gray-600">No restaurants are currently available.</p>
          <p className="text-sm text-gray-500 mt-2">
            Please ensure the database migration has been run and restaurants have been configured.
          </p>
        </div>
      </div>
    )
  }
  
  return <RestaurantPage restaurant={restaurant} />
}
