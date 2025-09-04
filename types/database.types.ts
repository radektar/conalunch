export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export interface Database {
  public: {
    Tables: {
      customers: {
        Row: {
          id: string
          restaurant_id: string
          email: string | null
          phone: string | null
          first_name: string | null
          last_name: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          restaurant_id: string
          email?: string | null
          phone?: string | null
          first_name?: string | null
          last_name?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          restaurant_id?: string
          email?: string | null
          phone?: string | null
          first_name?: string | null
          last_name?: string | null
          created_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "customers_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants"
            referencedColumns: ["id"]
          }
        ]
      }
      menu_items: {
        Row: {
          id: string
          restaurant_id: string
          name: string
          description: string | null
          price: number
          available: boolean
          category: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id: string
          restaurant_id: string
          name: string
          description?: string | null
          price: number
          available?: boolean
          category?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          restaurant_id?: string
          name?: string
          description?: string | null
          price?: number
          available?: boolean
          category?: string | null
          created_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "menu_items_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants"
            referencedColumns: ["id"]
          }
        ]
      }
      order_events: {
        Row: {
          id: string
          order_id: string
          event_type: string
          event_timestamp: string
          event_data: Json | null
          user_agent: string | null
          ip_address: string | null
          created_at: string
        }
        Insert: {
          id?: string
          order_id: string
          event_type: string
          event_timestamp?: string
          event_data?: Json | null
          user_agent?: string | null
          ip_address?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          order_id?: string
          event_type?: string
          event_timestamp?: string
          event_data?: Json | null
          user_agent?: string | null
          ip_address?: string | null
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "order_events_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          }
        ]
      }
      orders: {
        Row: {
          id: string
          restaurant_id: string
          customer_id: string | null
          order_method: string
          pickup_time: string
          order_date: string
          status: string
          total_amount: number
          delivery_street: string | null
          delivery_house_number: string | null
          delivery_apartment_number: string | null
          delivery_postal_code: string | null
          delivery_city: string | null
          notes: string | null
          order_placed_at: string | null
          payment_initiated_at: string | null
          payment_completed_at: string | null
          confirmed_at: string | null
          ready_at: string | null
          completed_at: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          restaurant_id: string
          customer_id?: string | null
          order_method: string
          pickup_time: string
          order_date: string
          status?: string
          total_amount: number
          delivery_street?: string | null
          delivery_house_number?: string | null
          delivery_apartment_number?: string | null
          delivery_postal_code?: string | null
          delivery_city?: string | null
          notes?: string | null
          order_placed_at?: string | null
          payment_initiated_at?: string | null
          payment_completed_at?: string | null
          confirmed_at?: string | null
          ready_at?: string | null
          completed_at?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          restaurant_id?: string
          customer_id?: string | null
          order_method?: string
          pickup_time?: string
          order_date?: string
          status?: string
          total_amount?: number
          delivery_street?: string | null
          delivery_house_number?: string | null
          delivery_apartment_number?: string | null
          delivery_postal_code?: string | null
          delivery_city?: string | null
          notes?: string | null
          created_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "orders_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orders_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants"
            referencedColumns: ["id"]
          }
        ]
      }
      order_items: {
        Row: {
          id: string
          order_id: string
          menu_item_id: string
          quantity: number
          unit_price: number
          total_price: number
          created_at: string
        }
        Insert: {
          id?: string
          order_id: string
          menu_item_id: string
          quantity: number
          unit_price: number
          total_price: number
          created_at?: string
        }
        Update: {
          id?: string
          order_id?: string
          menu_item_id?: string
          quantity?: number
          unit_price?: number
          total_price?: number
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "order_items_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_items_menu_item_id_fkey"
            columns: ["menu_item_id"]
            isOneToOne: false
            referencedRelation: "menu_items"
            referencedColumns: ["id"]
          }
        ]
      }
      payments: {
        Row: {
          id: string
          order_id: string
          payment_provider: string
          payment_status: string
          stripe_payment_intent_id: string | null
          amount: number
          currency: string
          initiated_at: string
          completed_at: string | null
          failed_at: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          order_id: string
          payment_provider: string
          payment_status?: string
          stripe_payment_intent_id?: string | null
          amount: number
          currency?: string
          initiated_at?: string
          completed_at?: string | null
          failed_at?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          order_id?: string
          payment_provider?: string
          payment_status?: string
          stripe_payment_intent_id?: string | null
          amount?: number
          currency?: string
          created_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "payments_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          }
        ]
      }
      restaurants: {
        Row: {
          id: string
          name: string
          slug: string
          status: string
          logo_url: string | null
          timezone: string
          contact_email: string | null
          contact_phone: string | null
          address: string | null
          resend_from_email: string | null
          resend_reply_to: string | null
          stripe_connect_account_id: string | null // Reserved for future Stripe Connect (unused)
          ordering_hours: Json | null
          fulfillment_hours: Json | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          name: string
          slug: string
          status?: string
          logo_url?: string | null
          timezone?: string
          contact_email?: string | null
          contact_phone?: string | null
          address?: string | null
          resend_from_email?: string | null
          resend_reply_to?: string | null
          stripe_connect_account_id?: string | null // Reserved for future Stripe Connect (unused)
          ordering_hours?: Json | null
          fulfillment_hours?: Json | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          name?: string
          slug?: string
          status?: string
          logo_url?: string | null
          timezone?: string
          contact_email?: string | null
          contact_phone?: string | null
          address?: string | null
          resend_from_email?: string | null
          resend_reply_to?: string | null
          stripe_connect_account_id?: string | null // Reserved for future Stripe Connect (unused)
          ordering_hours?: Json | null
          fulfillment_hours?: Json | null
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      restaurant_domains: {
        Row: {
          id: string
          restaurant_id: string
          host: string
          is_primary: boolean
          verified_at: string | null
          created_at: string
        }
        Insert: {
          id?: string
          restaurant_id: string
          host: string
          is_primary?: boolean
          verified_at?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          restaurant_id?: string
          host?: string
          is_primary?: boolean
          verified_at?: string | null
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "restaurant_domains_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants"
            referencedColumns: ["id"]
          }
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      order_method: "pickup" | "dinein" | "delivery"
      order_status: "pending" | "confirmed" | "preparing" | "ready" | "completed" | "cancelled"
      payment_provider: "apple" | "google" | "blik" | "stripe"
      payment_status: "pending" | "processing" | "completed" | "failed" | "cancelled"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}
