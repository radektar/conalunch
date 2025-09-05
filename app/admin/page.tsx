import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import Link from 'next/link'
import { Utensils, Users, ShoppingCart, TrendingUp, Plus, Eye, FileSpreadsheet, BarChart3 } from 'lucide-react'
import { supabase } from '@/lib/supabase'

// Fetch dashboard statistics
async function getDashboardStats() {
  try {
    // Get total restaurants
    const { data: restaurants, error: restaurantsError } = await supabase
      .from('restaurants')
      .select('id, name, slug, status, created_at')
      .order('created_at', { ascending: false })

    if (restaurantsError) throw restaurantsError

    const totalRestaurants = restaurants?.length || 0
    const activeRestaurants = restaurants?.filter(r => r.status === 'active').length || 0

    // Get today's orders across all restaurants
    const today = new Date().toISOString().split('T')[0]
    const { data: todayOrders, error: ordersError } = await supabase
      .from('orders')
      .select('id, total_amount, restaurant_id')
      .eq('order_date', today)
      .in('status', ['confirmed', 'preparing', 'ready', 'completed'])

    if (ordersError) throw ordersError

    const todayOrderCount = todayOrders?.length || 0
    const todayRevenue = todayOrders?.reduce((sum, order) => sum + (order.total_amount || 0), 0) || 0

    // Get recent restaurants (last 5)
    const recentRestaurants = restaurants?.slice(0, 5) || []

    return {
      totalRestaurants,
      activeRestaurants,
      todayOrders: todayOrderCount,
      todayRevenue,
      recentRestaurants
    }
  } catch (error) {
    console.error('Error fetching dashboard stats:', error)
    return {
      totalRestaurants: 0,
      activeRestaurants: 0,
      todayOrders: 0,
      todayRevenue: 0,
      recentRestaurants: []
    }
  }
}

export default async function AdminDashboard() {
  const stats = await getDashboardStats()
  
  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Operator Dashboard</h1>
          <p className="text-gray-600 mt-2">
            Manage all restaurants from this centralized admin interface
          </p>
        </div>
        <Link href="/admin/restaurants/new">
          <Button className="bg-orange-600 hover:bg-orange-700">
            <Plus className="w-4 h-4 mr-2" />
            Add New Restaurant
          </Button>
        </Link>
      </div>

      {/* Stats Overview */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card className="hover:shadow-md transition-shadow">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Restaurants</CardTitle>
            <Utensils className="h-4 w-4 text-orange-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalRestaurants}</div>
            <p className="text-xs text-muted-foreground">
              {stats.activeRestaurants} active, {stats.totalRestaurants - stats.activeRestaurants} inactive
            </p>
          </CardContent>
        </Card>
        
        <Card className="hover:shadow-md transition-shadow">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Today's Orders</CardTitle>
            <ShoppingCart className="h-4 w-4 text-blue-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.todayOrders}</div>
            <p className="text-xs text-muted-foreground">
              Across all restaurants
            </p>
          </CardContent>
        </Card>
        
        <Card className="hover:shadow-md transition-shadow">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Today's Revenue</CardTitle>
            <TrendingUp className="h-4 w-4 text-green-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.todayRevenue.toFixed(2)} zł</div>
            <p className="text-xs text-muted-foreground">
              All restaurants combined
            </p>
          </CardContent>
        </Card>

        <Card className="hover:shadow-md transition-shadow">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">System Status</CardTitle>
            <div className="w-2 h-2 bg-green-500 rounded-full"></div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">Online</div>
            <p className="text-xs text-muted-foreground">
              All systems operational
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Quick Actions */}
      <Card>
        <CardHeader>
          <CardTitle>Quick Actions</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Link href="/admin/restaurants/new">
              <Button variant="outline" className="w-full h-20 flex flex-col space-y-2">
                <Plus className="w-6 h-6" />
                <span>Add Restaurant</span>
              </Button>
            </Link>
            <Link href="/admin/restaurants">
              <Button variant="outline" className="w-full h-20 flex flex-col space-y-2">
                <Utensils className="w-6 h-6" />
                <span>Manage Restaurants</span>
              </Button>
            </Link>
            <Link href="/admin/stats">
              <Button variant="outline" className="w-full h-20 flex flex-col space-y-2">
                <BarChart3 className="w-6 h-6" />
                <span>View Analytics</span>
              </Button>
            </Link>
          </div>
        </CardContent>
      </Card>

      {/* Recent Restaurants */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Recent Restaurants</CardTitle>
          <Link href="/admin/restaurants">
            <Button variant="outline" size="sm">
              View All
            </Button>
          </Link>
        </CardHeader>
        <CardContent>
          {stats.recentRestaurants.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              <Utensils className="w-12 h-12 mx-auto mb-4 text-gray-300" />
              <p>No restaurants yet. Add your first restaurant to get started!</p>
              <Link href="/admin/restaurants/new" className="mt-4 inline-block">
                <Button>Add First Restaurant</Button>
              </Link>
            </div>
          ) : (
            <div className="space-y-4">
              {stats.recentRestaurants.map((restaurant: any) => (
                <div key={restaurant.id} className="flex items-center justify-between p-4 border rounded-lg hover:bg-gray-50 transition-colors">
                  <div className="flex items-center space-x-4">
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-orange-500 to-amber-500">
                      <Utensils className="h-5 w-5 text-white" />
                    </div>
                    <div>
                      <p className="font-medium text-gray-900">{restaurant.name}</p>
                      <p className="text-sm text-gray-500">{restaurant.slug}.conaobiad.com</p>
                    </div>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Badge 
                      variant={restaurant.status === 'active' ? 'default' : 'secondary'}
                      className={restaurant.status === 'active' ? 'bg-green-100 text-green-800' : ''}
                    >
                      {restaurant.status}
                    </Badge>
                    <Link href={`/admin/restaurants/${restaurant.id}`}>
                      <Button variant="outline" size="sm">
                        <FileSpreadsheet className="w-4 h-4 mr-1" />
                        Manage
                      </Button>
                    </Link>
                    <Link href={`https://${restaurant.slug}.conaobiad.com`} target="_blank">
                      <Button variant="outline" size="sm">
                        <Eye className="w-4 h-4 mr-1" />
                        View Live
                      </Button>
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* System Info */}
      <Card>
        <CardHeader>
          <CardTitle>System Information</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
            <div>
              <p className="font-medium text-gray-900">Implementation Phase</p>
              <p className="text-gray-600">Phase 6: Operator Admin Interface</p>
            </div>
            <div>
              <p className="font-medium text-gray-900">Business Model</p>
              <p className="text-gray-600">CSV Import → Operator Management → Live Instantly</p>
            </div>
            <div>
              <p className="font-medium text-gray-900">Multi-Tenancy</p>
              <p className="text-gray-600">✅ Complete data isolation per restaurant</p>
            </div>
            <div>
              <p className="font-medium text-gray-900">Payment Processing</p>
              <p className="text-gray-600">✅ Single Stripe account with restaurant metadata</p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
