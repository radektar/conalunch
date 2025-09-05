'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { useToast } from '@/hooks/use-toast'
import { 
  ArrowLeft, 
  ShoppingCart, 
  TrendingUp, 
  Calendar,
  Clock,
  User,
  MapPin,
  Phone,
  Mail
} from 'lucide-react'

interface OrderItem {
  id: string
  quantity: number
  unit_price: number
  total_price: number
  menu_item: {
    name: string
    description?: string
  }
}

interface Order {
  id: string
  order_date: string
  pickup_time: string
  order_method: string
  status: string
  total_amount: number
  notes?: string
  delivery_street?: string
  delivery_house_number?: string
  delivery_apartment_number?: string
  delivery_postal_code?: string
  delivery_city?: string
  created_at: string
  customer: {
    first_name?: string
    last_name?: string
    email?: string
    phone?: string
  }
  order_items: OrderItem[]
}

interface Restaurant {
  id: string
  name: string
  slug: string
}

export default function RestaurantOrdersPage({ params }: { params: { id: string } }) {
  const router = useRouter()
  const { toast } = useToast()
  const [restaurant, setRestaurant] = useState<Restaurant | null>(null)
  const [orders, setOrders] = useState<Order[]>([])
  const [loading, setLoading] = useState(true)
  const [dateFilter, setDateFilter] = useState('today')
  const [statusFilter, setStatusFilter] = useState('all')

  // Fetch restaurant and orders
  useEffect(() => {
    const fetchData = async () => {
      try {
        // Fetch restaurant details
        const restaurantResponse = await fetch(`/api/admin/restaurants/${params.id}`)
        const restaurantResult = await restaurantResponse.json()

        if (restaurantResult.success) {
          setRestaurant(restaurantResult.data)
        } else {
          toast({
            title: 'Error',
            description: 'Restaurant not found',
            variant: 'destructive'
          })
          router.push('/admin/restaurants')
          return
        }

        // Fetch orders for this restaurant
        await fetchOrders(restaurantResult.data.id)
      } catch (error) {
        console.error('Error fetching data:', error)
        toast({
          title: 'Error',
          description: 'Failed to load restaurant data',
          variant: 'destructive'
        })
      } finally {
        setLoading(false)
      }
    }

    fetchData()
  }, [params.id, router, toast])

  const fetchOrders = async (restaurantId: string) => {
    try {
      // For now, we'll use a mock implementation since we need to create the orders API
      // In a real implementation, this would fetch from /api/admin/restaurants/[id]/orders
      
      // Mock data for demonstration
      const mockOrders: Order[] = [
        {
          id: 'order-1',
          order_date: new Date().toISOString().split('T')[0],
          pickup_time: '12:30',
          order_method: 'pickup',
          status: 'confirmed',
          total_amount: 25.50,
          notes: 'Extra napkins please',
          created_at: new Date().toISOString(),
          customer: {
            first_name: 'Jan',
            last_name: 'Kowalski',
            email: 'jan.kowalski@example.com',
            phone: '+48 123 456 789'
          },
          order_items: [
            {
              id: 'item-1',
              quantity: 1,
              unit_price: 18.50,
              total_price: 18.50,
              menu_item: {
                name: 'Kotlet Schabowy',
                description: 'Z ziemniakami i surówką'
              }
            },
            {
              id: 'item-2',
              quantity: 1,
              unit_price: 7.00,
              total_price: 7.00,
              menu_item: {
                name: 'Kawa Americano'
              }
            }
          ]
        },
        {
          id: 'order-2',
          order_date: new Date().toISOString().split('T')[0],
          pickup_time: '13:00',
          order_method: 'delivery',
          status: 'preparing',
          total_amount: 32.00,
          delivery_street: 'Krakowska',
          delivery_house_number: '15',
          delivery_apartment_number: '3',
          delivery_postal_code: '00-001',
          delivery_city: 'Warszawa',
          created_at: new Date().toISOString(),
          customer: {
            first_name: 'Anna',
            last_name: 'Nowak',
            email: 'anna.nowak@example.com',
            phone: '+48 987 654 321'
          },
          order_items: [
            {
              id: 'item-3',
              quantity: 2,
              unit_price: 15.00,
              total_price: 30.00,
              menu_item: {
                name: 'Pierogi Ruskie',
                description: 'Z twarogiem i ziemniakami'
              }
            },
            {
              id: 'item-4',
              quantity: 1,
              unit_price: 2.00,
              total_price: 2.00,
              menu_item: {
                name: 'Sos śmietanowy'
              }
            }
          ]
        }
      ]

      setOrders(mockOrders)
    } catch (error) {
      console.error('Error fetching orders:', error)
      setOrders([])
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending':
        return 'bg-yellow-100 text-yellow-800'
      case 'confirmed':
        return 'bg-blue-100 text-blue-800'
      case 'preparing':
        return 'bg-orange-100 text-orange-800'
      case 'ready':
        return 'bg-green-100 text-green-800'
      case 'completed':
        return 'bg-gray-100 text-gray-800'
      case 'cancelled':
        return 'bg-red-100 text-red-800'
      default:
        return 'bg-gray-100 text-gray-800'
    }
  }

  const getMethodIcon = (method: string) => {
    switch (method) {
      case 'pickup':
        return '🥡'
      case 'delivery':
        return '🚚'
      case 'dinein':
        return '🍽️'
      default:
        return '📦'
    }
  }

  const formatTime = (timeString: string) => {
    return timeString
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('pl-PL', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    })
  }

  const filteredOrders = orders.filter(order => {
    if (statusFilter !== 'all' && order.status !== statusFilter) return false
    
    const today = new Date().toISOString().split('T')[0]
    const orderDate = order.order_date
    
    switch (dateFilter) {
      case 'today':
        return orderDate === today
      case 'week':
        const weekAgo = new Date()
        weekAgo.setDate(weekAgo.getDate() - 7)
        return new Date(orderDate) >= weekAgo
      case 'month':
        const monthAgo = new Date()
        monthAgo.setMonth(monthAgo.getMonth() - 1)
        return new Date(orderDate) >= monthAgo
      default:
        return true
    }
  })

  const totalRevenue = filteredOrders.reduce((sum, order) => sum + order.total_amount, 0)

  if (loading) {
    return (
      <div className="text-center py-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-orange-600 mx-auto"></div>
        <p className="text-gray-600 mt-2">Loading orders...</p>
      </div>
    )
  }

  if (!restaurant) {
    return (
      <div className="text-center py-8">
        <p className="text-gray-600">Restaurant not found</p>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <Link href={`/admin/restaurants/${restaurant.id}`}>
            <Button variant="outline" size="sm">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Settings
            </Button>
          </Link>
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Orders Management</h1>
            <p className="text-gray-600 mt-2">
              View and manage orders for {restaurant.name}
            </p>
          </div>
        </div>
      </div>

      {/* Stats Overview */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Total Orders</p>
                <p className="text-2xl font-bold">{filteredOrders.length}</p>
              </div>
              <ShoppingCart className="h-8 w-8 text-blue-600" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Total Revenue</p>
                <p className="text-2xl font-bold">{totalRevenue.toFixed(2)} zł</p>
              </div>
              <TrendingUp className="h-8 w-8 text-green-600" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Average Order</p>
                <p className="text-2xl font-bold">
                  {filteredOrders.length > 0 ? (totalRevenue / filteredOrders.length).toFixed(2) : '0.00'} zł
                </p>
              </div>
              <TrendingUp className="h-8 w-8 text-purple-600" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Pending Orders</p>
                <p className="text-2xl font-bold">
                  {filteredOrders.filter(o => ['pending', 'confirmed', 'preparing'].includes(o.status)).length}
                </p>
              </div>
              <Clock className="h-8 w-8 text-orange-600" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex flex-col sm:flex-row gap-4">
            <div>
              <label className="text-sm font-medium text-gray-700 mb-2 block">Date Range</label>
              <Select value={dateFilter} onValueChange={setDateFilter}>
                <SelectTrigger className="w-48">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="today">Today</SelectItem>
                  <SelectItem value="week">Last 7 days</SelectItem>
                  <SelectItem value="month">Last 30 days</SelectItem>
                  <SelectItem value="all">All time</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="text-sm font-medium text-gray-700 mb-2 block">Status</label>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-48">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Statuses</SelectItem>
                  <SelectItem value="pending">Pending</SelectItem>
                  <SelectItem value="confirmed">Confirmed</SelectItem>
                  <SelectItem value="preparing">Preparing</SelectItem>
                  <SelectItem value="ready">Ready</SelectItem>
                  <SelectItem value="completed">Completed</SelectItem>
                  <SelectItem value="cancelled">Cancelled</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Orders List */}
      {filteredOrders.length === 0 ? (
        <Card>
          <CardContent className="text-center py-12">
            <ShoppingCart className="w-16 h-16 mx-auto text-gray-300 mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No orders found</h3>
            <p className="text-gray-600">
              {dateFilter !== 'all' || statusFilter !== 'all' 
                ? 'Try adjusting your filters to see more orders.'
                : 'No orders have been placed yet.'
              }
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-6">
          {filteredOrders.map((order) => (
            <Card key={order.id} className="hover:shadow-md transition-shadow">
              <CardHeader>
                <div className="flex justify-between items-start">
                  <div className="flex items-center space-x-4">
                    <div className="text-2xl">{getMethodIcon(order.order_method)}</div>
                    <div>
                      <CardTitle className="text-lg">
                        Order #{order.id.slice(-8).toUpperCase()}
                      </CardTitle>
                      <div className="flex items-center space-x-4 text-sm text-gray-600 mt-1">
                        <div className="flex items-center">
                          <Calendar className="w-4 h-4 mr-1" />
                          {formatDate(order.order_date)}
                        </div>
                        <div className="flex items-center">
                          <Clock className="w-4 h-4 mr-1" />
                          {formatTime(order.pickup_time)}
                        </div>
                        <div className="capitalize">
                          {order.order_method === 'pickup' ? 'Pickup' : 
                           order.order_method === 'delivery' ? 'Delivery' : 
                           order.order_method === 'dinein' ? 'Dine In' : order.order_method}
                        </div>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center space-x-3">
                    <div className="text-right">
                      <div className="text-lg font-bold">{order.total_amount.toFixed(2)} zł</div>
                      <Badge variant="secondary" className={getStatusColor(order.status)}>
                        {order.status}
                      </Badge>
                    </div>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  {/* Customer Info */}
                  <div>
                    <h4 className="font-medium text-gray-900 mb-3 flex items-center">
                      <User className="w-4 h-4 mr-2" />
                      Customer Information
                    </h4>
                    <div className="space-y-2 text-sm">
                      <div>
                        <strong>Name:</strong> {order.customer.first_name} {order.customer.last_name}
                      </div>
                      {order.customer.email && (
                        <div className="flex items-center">
                          <Mail className="w-4 h-4 mr-2 text-gray-400" />
                          {order.customer.email}
                        </div>
                      )}
                      {order.customer.phone && (
                        <div className="flex items-center">
                          <Phone className="w-4 h-4 mr-2 text-gray-400" />
                          {order.customer.phone}
                        </div>
                      )}
                      
                      {/* Delivery Address */}
                      {order.order_method === 'delivery' && (order.delivery_street || order.delivery_city) && (
                        <div className="mt-3">
                          <div className="flex items-center mb-1">
                            <MapPin className="w-4 h-4 mr-2 text-gray-400" />
                            <strong>Delivery Address:</strong>
                          </div>
                          <div className="ml-6 text-gray-600">
                            {order.delivery_street} {order.delivery_house_number}
                            {order.delivery_apartment_number && `/${order.delivery_apartment_number}`}
                            <br />
                            {order.delivery_postal_code} {order.delivery_city}
                          </div>
                        </div>
                      )}
                      
                      {/* Notes */}
                      {order.notes && (
                        <div className="mt-3">
                          <strong>Notes:</strong>
                          <div className="text-gray-600 italic">{order.notes}</div>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Order Items */}
                  <div>
                    <h4 className="font-medium text-gray-900 mb-3">
                      Order Items ({order.order_items.length})
                    </h4>
                    <div className="space-y-2">
                      {order.order_items.map((item) => (
                        <div key={item.id} className="flex justify-between items-start p-2 bg-gray-50 rounded">
                          <div className="flex-1">
                            <div className="font-medium">{item.menu_item.name}</div>
                            {item.menu_item.description && (
                              <div className="text-sm text-gray-600">{item.menu_item.description}</div>
                            )}
                            <div className="text-sm text-gray-500">
                              {item.unit_price.toFixed(2)} zł × {item.quantity}
                            </div>
                          </div>
                          <div className="font-medium">
                            {item.total_price.toFixed(2)} zł
                          </div>
                        </div>
                      ))}
                      <div className="flex justify-between items-center pt-2 border-t border-gray-200 font-bold">
                        <span>Total:</span>
                        <span>{order.total_amount.toFixed(2)} zł</span>
                      </div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
