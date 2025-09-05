'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { useToast } from '@/hooks/use-toast'
import { ArrowLeft, Save, Utensils } from 'lucide-react'

interface RestaurantFormData {
  name: string
  slug: string
  contact_email: string
  contact_phone: string
  address: string
  resend_from_email: string
  resend_reply_to: string
  logo_url: string
  timezone: string
  status: string
  ordering_hours: {
    start: string
    end: string
  }
  fulfillment_hours: {
    start: string
    end: string
  }
}

export default function NewRestaurantPage() {
  const router = useRouter()
  const { toast } = useToast()
  const [loading, setLoading] = useState(false)
  const [formData, setFormData] = useState<RestaurantFormData>({
    name: '',
    slug: '',
    contact_email: '',
    contact_phone: '',
    address: '',
    resend_from_email: '',
    resend_reply_to: '',
    logo_url: '',
    timezone: 'Europe/Warsaw',
    status: 'active',
    ordering_hours: {
      start: '06:00',
      end: '11:00'
    },
    fulfillment_hours: {
      start: '12:00',
      end: '16:00'
    }
  })

  // Auto-generate slug from name
  const handleNameChange = (name: string) => {
    setFormData(prev => ({
      ...prev,
      name,
      slug: name
        .toLowerCase()
        .replace(/[^a-z0-9\s-]/g, '')
        .replace(/\s+/g, '-')
        .replace(/-+/g, '-')
        .trim()
    }))
  }

  // Auto-generate email settings from name
  const handleEmailFieldsUpdate = (name: string, email: string) => {
    if (name && !formData.resend_from_email) {
      setFormData(prev => ({
        ...prev,
        resend_from_email: `${name} <noreply@conaobiad.com>`
      }))
    }
    if (email && !formData.resend_reply_to) {
      setFormData(prev => ({
        ...prev,
        resend_reply_to: email
      }))
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)

    try {
      // Validate required fields
      if (!formData.name || !formData.slug || !formData.contact_email) {
        toast({
          title: 'Validation Error',
          description: 'Name, slug, and contact email are required',
          variant: 'destructive'
        })
        return
      }

      // Validate slug format
      if (!/^[a-z0-9-]+$/.test(formData.slug)) {
        toast({
          title: 'Validation Error',
          description: 'Slug can only contain lowercase letters, numbers, and hyphens',
          variant: 'destructive'
        })
        return
      }

      // Validate email format
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
      if (!emailRegex.test(formData.contact_email)) {
        toast({
          title: 'Validation Error',
          description: 'Please enter a valid email address',
          variant: 'destructive'
        })
        return
      }

      const response = await fetch('/api/admin/restaurants', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formData),
      })

      const result = await response.json()

      if (result.success) {
        toast({
          title: 'Success!',
          description: result.message,
        })
        router.push(`/admin/restaurants/${result.data.id}`)
      } else {
        toast({
          title: 'Error',
          description: result.error || 'Failed to create restaurant',
          variant: 'destructive'
        })
      }
    } catch (error) {
      console.error('Error creating restaurant:', error)
      toast({
        title: 'Error',
        description: 'Failed to create restaurant',
        variant: 'destructive'
      })
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center space-x-4">
        <Link href="/admin/restaurants">
          <Button variant="outline" size="sm">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Restaurants
          </Button>
        </Link>
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Add New Restaurant</h1>
          <p className="text-gray-600 mt-2">
            Create a new restaurant profile with subdomain and configuration
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Basic Information */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <Utensils className="w-5 h-5 mr-2" />
              Basic Information
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="name">Restaurant Name *</Label>
                <Input
                  id="name"
                  value={formData.name}
                  onChange={(e) => {
                    handleNameChange(e.target.value)
                    handleEmailFieldsUpdate(e.target.value, formData.contact_email)
                  }}
                  placeholder="e.g., Restauracja Centrum"
                  required
                />
              </div>
              <div>
                <Label htmlFor="slug">URL Slug *</Label>
                <Input
                  id="slug"
                  value={formData.slug}
                  onChange={(e) => setFormData(prev => ({ ...prev, slug: e.target.value }))}
                  placeholder="e.g., centrum"
                  required
                />
                <p className="text-xs text-gray-500 mt-1">
                  Will create: {formData.slug || 'slug'}.conaobiad.com
                </p>
              </div>
            </div>

            <div>
              <Label htmlFor="address">Address</Label>
              <Textarea
                id="address"
                value={formData.address}
                onChange={(e) => setFormData(prev => ({ ...prev, address: e.target.value }))}
                placeholder="Full restaurant address"
                rows={2}
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="status">Status</Label>
                <Select value={formData.status} onValueChange={(value) => setFormData(prev => ({ ...prev, status: value }))}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="active">Active</SelectItem>
                    <SelectItem value="inactive">Inactive</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="timezone">Timezone</Label>
                <Select value={formData.timezone} onValueChange={(value) => setFormData(prev => ({ ...prev, timezone: value }))}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Europe/Warsaw">Europe/Warsaw</SelectItem>
                    <SelectItem value="Europe/Berlin">Europe/Berlin</SelectItem>
                    <SelectItem value="Europe/London">Europe/London</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div>
              <Label htmlFor="logo_url">Logo URL (Optional)</Label>
              <Input
                id="logo_url"
                type="url"
                value={formData.logo_url}
                onChange={(e) => setFormData(prev => ({ ...prev, logo_url: e.target.value }))}
                placeholder="https://example.com/logo.png"
              />
            </div>
          </CardContent>
        </Card>

        {/* Contact Information */}
        <Card>
          <CardHeader>
            <CardTitle>Contact Information</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="contact_email">Contact Email *</Label>
                <Input
                  id="contact_email"
                  type="email"
                  value={formData.contact_email}
                  onChange={(e) => {
                    setFormData(prev => ({ ...prev, contact_email: e.target.value }))
                    handleEmailFieldsUpdate(formData.name, e.target.value)
                  }}
                  placeholder="contact@restaurant.com"
                  required
                />
              </div>
              <div>
                <Label htmlFor="contact_phone">Contact Phone</Label>
                <Input
                  id="contact_phone"
                  type="tel"
                  value={formData.contact_phone}
                  onChange={(e) => setFormData(prev => ({ ...prev, contact_phone: e.target.value }))}
                  placeholder="+48 123 456 789"
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Email Settings */}
        <Card>
          <CardHeader>
            <CardTitle>Email Configuration</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label htmlFor="resend_from_email">From Email</Label>
              <Input
                id="resend_from_email"
                value={formData.resend_from_email}
                onChange={(e) => setFormData(prev => ({ ...prev, resend_from_email: e.target.value }))}
                placeholder="Restaurant Name <noreply@conaobiad.com>"
              />
              <p className="text-xs text-gray-500 mt-1">
                Format: "Restaurant Name &lt;email@domain.com&gt;"
              </p>
            </div>
            <div>
              <Label htmlFor="resend_reply_to">Reply-To Email</Label>
              <Input
                id="resend_reply_to"
                type="email"
                value={formData.resend_reply_to}
                onChange={(e) => setFormData(prev => ({ ...prev, resend_reply_to: e.target.value }))}
                placeholder="contact@restaurant.com"
              />
            </div>
          </CardContent>
        </Card>

        {/* Business Hours */}
        <Card>
          <CardHeader>
            <CardTitle>Business Hours</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <Label className="text-base font-medium">Ordering Hours</Label>
                <p className="text-sm text-gray-600 mb-3">When customers can place orders</p>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <Label htmlFor="ordering_start">Start</Label>
                    <Input
                      id="ordering_start"
                      type="time"
                      value={formData.ordering_hours.start}
                      onChange={(e) => setFormData(prev => ({
                        ...prev,
                        ordering_hours: { ...prev.ordering_hours, start: e.target.value }
                      }))}
                    />
                  </div>
                  <div>
                    <Label htmlFor="ordering_end">End</Label>
                    <Input
                      id="ordering_end"
                      type="time"
                      value={formData.ordering_hours.end}
                      onChange={(e) => setFormData(prev => ({
                        ...prev,
                        ordering_hours: { ...prev.ordering_hours, end: e.target.value }
                      }))}
                    />
                  </div>
                </div>
              </div>
              
              <div>
                <Label className="text-base font-medium">Fulfillment Hours</Label>
                <p className="text-sm text-gray-600 mb-3">When orders are prepared/delivered</p>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <Label htmlFor="fulfillment_start">Start</Label>
                    <Input
                      id="fulfillment_start"
                      type="time"
                      value={formData.fulfillment_hours.start}
                      onChange={(e) => setFormData(prev => ({
                        ...prev,
                        fulfillment_hours: { ...prev.fulfillment_hours, start: e.target.value }
                      }))}
                    />
                  </div>
                  <div>
                    <Label htmlFor="fulfillment_end">End</Label>
                    <Input
                      id="fulfillment_end"
                      type="time"
                      value={formData.fulfillment_hours.end}
                      onChange={(e) => setFormData(prev => ({
                        ...prev,
                        fulfillment_hours: { ...prev.fulfillment_hours, end: e.target.value }
                      }))}
                    />
                  </div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Submit */}
        <div className="flex justify-end space-x-4">
          <Link href="/admin/restaurants">
            <Button variant="outline" type="button">
              Cancel
            </Button>
          </Link>
          <Button type="submit" disabled={loading} className="bg-orange-600 hover:bg-orange-700">
            {loading ? (
              <>
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                Creating...
              </>
            ) : (
              <>
                <Save className="w-4 h-4 mr-2" />
                Create Restaurant
              </>
            )}
          </Button>
        </div>
      </form>
    </div>
  )
}
