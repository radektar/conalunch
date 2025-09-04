import { Resend } from 'resend'
import type { OrderWithItems } from '@/types/order.types'

// Check if Resend is configured
const isResendConfigured = process.env.RESEND_API_KEY && 
  process.env.RESEND_API_KEY !== "re_..." && 
  process.env.RESEND_API_KEY.length > 10

const resend = isResendConfigured ? new Resend(process.env.RESEND_API_KEY!) : null

export class NotificationService {
  /**
   * Send order confirmation email to customer
   */
  static async sendOrderConfirmation(
    order: OrderWithItems, 
    customerEmail: string,
    restaurant?: any  // Optional restaurant context for multi-tenant support
  ) {
    try {
      const restaurantName = restaurant?.name || 'ConaLunch'
      console.log(`📧 Sending ${restaurantName} order confirmation email to:`, customerEmail)
      
      if (!isResendConfigured || !resend) {
        console.warn('⚠️ Resend not configured, skipping email notification')
        return { success: false, error: 'Resend not configured' }
      }

      // Use restaurant-specific email settings if available
      const fromEmail = restaurant?.resend_from_email || 
                       process.env.RESEND_FROM_EMAIL || 
                       `${restaurantName} <noreply@conalunch.com>`
      
      const { data, error } = await resend.emails.send({
        from: fromEmail,
        to: [customerEmail],
        replyTo: restaurant?.resend_reply_to,
        subject: `Potwierdzenie zamówienia - ${restaurantName} #${order.id.slice(-8).toUpperCase()}`,
        html: this.generateOrderConfirmationHtml(order, restaurant)
      })

      if (error) {
        console.error('❌ Error sending email:', error)
        return { success: false, error }
      }

      console.log(`✅ ${restaurantName} order confirmation email sent successfully:`, data)
      return { success: true, data }
    } catch (error) {
      console.error('❌ Error in sendOrderConfirmation:', error)
      return { success: false, error }
    }
  }

  /**
   * Generate HTML email template for order confirmation
   */
  private static generateOrderConfirmationHtml(order: OrderWithItems, restaurant?: any): string {
    const orderNumber = order.id.slice(-8).toUpperCase()
    const orderDate = new Date(order.order_date).toLocaleDateString('pl-PL', {
      day: '2-digit',
      month: 'long',
      year: 'numeric'
    })
    
    // Use restaurant data or defaults
    const restaurantName = restaurant?.name || 'ConaLunch'
    const restaurantLogo = restaurant?.logo_url
    const restaurantAddress = restaurant?.address
    const restaurantPhone = restaurant?.contact_phone
    const restaurantEmail = restaurant?.contact_email
    
    const methodLabels = {
      pickup: 'Odbiór osobisty',
      dinein: 'Na miejscu',
      delivery: 'Dostawa'
    }
    
    const statusLabels = {
      pending: 'Oczekuje na potwierdzenie',
      confirmed: 'Potwierdzone',
      preparing: 'W przygotowaniu',
      ready: 'Gotowe do odbioru',
      completed: 'Zakończone',
      cancelled: 'Anulowane'
    }

    let itemsHtml = ''
    order.order_items?.forEach(item => {
      const total = item.quantity * item.unit_price
      itemsHtml += `
        <tr style="border-bottom: 1px solid #e5e7eb;">
          <td style="padding: 12px 0; color: #374151;">
            <strong>${item.menu_item.name}</strong><br>
            <span style="color: #6b7280; font-size: 14px;">${item.menu_item.description || ''}</span>
          </td>
          <td style="padding: 12px 0; text-align: center; color: #374151;">${item.quantity}</td>
          <td style="padding: 12px 0; text-align: right; color: #374151;">${total.toFixed(2)} zł</td>
        </tr>
      `
    })

    let deliveryAddressHtml = ''
    if (order.order_method === 'delivery') {
      deliveryAddressHtml = `
        <div style="margin-top: 20px; padding: 16px; background-color: #f9fafb; border-radius: 8px;">
          <h3 style="margin: 0 0 8px 0; color: #374151; font-size: 16px;">Adres dostawy:</h3>
          <p style="margin: 0; color: #6b7280;">
            ${order.delivery_street} ${order.delivery_house_number}${order.delivery_apartment_number ? `/${order.delivery_apartment_number}` : ''}<br>
            ${order.delivery_postal_code} ${order.delivery_city}
          </p>
        </div>
      `
    }

    return `
      <!DOCTYPE html>
      <html lang="pl">
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Potwierdzenie zamówienia</title>
      </head>
      <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
        
        <div style="text-align: center; margin-bottom: 30px;">
          ${restaurantLogo ? 
            `<img src="${restaurantLogo}" alt="${restaurantName}" style="max-height: 60px; margin-bottom: 16px; border-radius: 8px;">` : 
            `<div style="display: inline-flex; align-items: center; justify-content: center; width: 60px; height: 60px; background: linear-gradient(135deg, #f97316, #f59e0b); border-radius: 50%; margin-bottom: 16px;">
              <span style="color: white; font-size: 24px;">🍽️</span>
            </div>`
          }
          <h1 style="color: #f97316; margin: 0; font-size: 28px;">${restaurantName}</h1>
          <p style="color: #6b7280; margin: 8px 0 0 0;">Dziękujemy za zamówienie!</p>
        </div>

        <div style="background-color: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 8px; padding: 20px; margin-bottom: 24px;">
          <h2 style="color: #166534; margin: 0 0 8px 0; font-size: 20px;">✅ Zamówienie potwierdzone</h2>
          <p style="color: #166534; margin: 0;">
            Numer zamówienia: <strong>#${orderNumber}</strong><br>
            Status: <strong>${statusLabels[order.status as keyof typeof statusLabels] || order.status}</strong>
          </p>
        </div>

        <div style="margin-bottom: 24px;">
          <h3 style="color: #374151; margin: 0 0 16px 0; font-size: 18px;">Szczegóły zamówienia</h3>
          
          <div style="background-color: #ffffff; border: 1px solid #e5e7eb; border-radius: 8px; overflow: hidden;">
            <table style="width: 100%; border-collapse: collapse;">
              <thead>
                <tr style="background-color: #f9fafb;">
                  <th style="padding: 12px 0; text-align: left; color: #374151; font-weight: 600;">Pozycja</th>
                  <th style="padding: 12px 0; text-align: center; color: #374151; font-weight: 600;">Ilość</th>
                  <th style="padding: 12px 0; text-align: right; color: #374151; font-weight: 600;">Cena</th>
                </tr>
              </thead>
              <tbody>
                ${itemsHtml}
                <tr style="background-color: #f9fafb;">
                  <td colspan="2" style="padding: 16px 0; color: #374151; font-weight: 600;">SUMA:</td>
                  <td style="padding: 16px 0; text-align: right; color: #f97316; font-weight: 700; font-size: 18px;">
                    ${order.total_amount.toFixed(2)} zł
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <div style="margin-bottom: 24px;">
          <h3 style="color: #374151; margin: 0 0 12px 0; font-size: 18px;">Informacje o realizacji</h3>
          <div style="background-color: #fef3c7; border: 1px solid #fbbf24; border-radius: 8px; padding: 16px;">
            <p style="margin: 0; color: #92400e;">
              <strong>Sposób realizacji:</strong> ${methodLabels[order.order_method as keyof typeof methodLabels]}<br>
              <strong>Data:</strong> ${orderDate}<br>
              <strong>Godzina:</strong> ${order.pickup_time}
            </p>
            ${deliveryAddressHtml}
          </div>
        </div>

        <div style="margin-bottom: 24px;">
          <h3 style="color: #374151; margin: 0 0 12px 0; font-size: 18px;">Co dalej?</h3>
          <ul style="color: #6b7280; padding-left: 20px;">
            <li>Otrzymasz SMS z potwierdzeniem, gdy zamówienie będzie gotowe</li>
            <li>W przypadku pytań skontaktuj się z nami pod numerem telefonu</li>
            <li>Przypominamy o punktualności przy odbiorze</li>
          </ul>
        </div>

        <div style="border-top: 1px solid #e5e7eb; padding-top: 20px; text-align: center; color: #6b7280; font-size: 14px;">
          <p>${restaurantName}<br>
          <a href="mailto:${restaurantEmail || 'kontakt@conalunch.com'}" style="color: #f97316;">${restaurantEmail || 'kontakt@conalunch.com'}</a></p>
          <p style="margin-top: 12px; font-size: 12px;">
            Ten email został wysłany automatycznie. Prosimy nie odpowiadać na tę wiadomość.
          </p>
        </div>

      </body>
      </html>
    `
  }

  /**
   * Send order status update to customer
   */
  static async sendOrderStatusUpdate(order: OrderWithItems, customerEmail: string, newStatus: string, restaurant?: any) {
    try {
      console.log(`📧 Sending status update (${newStatus}) email to:`, customerEmail)
      
      if (!isResendConfigured || !resend) {
        console.warn('⚠️ Resend not configured, skipping email notification')
        return { success: false, error: 'Resend not configured' }
      }

      const statusMessages = {
        confirmed: 'Twoje zamówienie zostało potwierdzone!',
        preparing: 'Rozpoczęliśmy przygotowywanie Twojego zamówienia!',
        ready: 'Twoje zamówienie jest gotowe do odbioru!',
        completed: 'Zamówienie zostało zakończone. Dziękujemy!',
        cancelled: 'Zamówienie zostało anulowane.'
      }

      const subject = statusMessages[newStatus as keyof typeof statusMessages] || `Aktualizacja zamówienia #${order.id.slice(-8).toUpperCase()}`

      const { data, error } = await resend.emails.send({
        from: process.env.RESEND_FROM_EMAIL || 'ConaLunch <noreply@conalunch.com>',
        to: [customerEmail],
        subject: subject,
        html: this.generateStatusUpdateHtml(order, newStatus, restaurant)
      })

      if (error) {
        console.error('❌ Error sending status update email:', error)
        return { success: false, error }
      }

      console.log('✅ Status update email sent successfully:', data)
      return { success: true, data }
    } catch (error) {
      console.error('❌ Error in sendOrderStatusUpdate:', error)
      return { success: false, error }
    }
  }

  /**
   * Generate HTML for status update email
   */
  private static generateStatusUpdateHtml(order: OrderWithItems, newStatus: string, restaurant?: any): string {
    const orderNumber = order.id.slice(-8).toUpperCase()
    
    // Use restaurant data or defaults
    const restaurantName = restaurant?.name || 'ConaLunch'
    const restaurantLogo = restaurant?.logo_url
    const restaurantAddress = restaurant?.address
    const restaurantPhone = restaurant?.contact_phone
    const restaurantEmail = restaurant?.contact_email
    
    const statusConfig = {
      confirmed: { color: '#10b981', icon: '✅', message: 'Twoje zamówienie zostało potwierdzone!' },
      preparing: { color: '#f59e0b', icon: '👨‍🍳', message: 'Rozpoczęliśmy przygotowywanie Twojego zamówienia!' },
      ready: { color: '#8b5cf6', icon: '🎉', message: 'Twoje zamówienie jest gotowe do odbioru!' },
      completed: { color: '#10b981', icon: '✅', message: 'Zamówienie zostało zakończone. Dziękujemy!' },
      cancelled: { color: '#ef4444', icon: '❌', message: 'Zamówienie zostało anulowane.' }
    }

    const config = statusConfig[newStatus as keyof typeof statusConfig] || {
      color: '#6b7280',
      icon: '📋',
      message: 'Status Twojego zamówienia został zaktualizowany.'
    }

    return `
      <!DOCTYPE html>
      <html lang="pl">
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Aktualizacja zamówienia</title>
      </head>
      <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
        
        <div style="text-align: center; margin-bottom: 30px;">
          <div style="display: inline-flex; align-items: center; justify-content: center; width: 60px; height: 60px; background: linear-gradient(135deg, #f97316, #f59e0b); border-radius: 50%; margin-bottom: 16px;">
            <span style="color: white; font-size: 24px;">🍽️</span>
          </div>
          <h1 style="color: #f97316; margin: 0; font-size: 28px;">${restaurantName}</h1>
        </div>

        <div style="background-color: #f9fafb; border: 2px solid ${config.color}; border-radius: 12px; padding: 24px; margin-bottom: 24px; text-align: center;">
          <div style="font-size: 48px; margin-bottom: 16px;">${config.icon}</div>
          <h2 style="color: ${config.color}; margin: 0 0 8px 0; font-size: 24px;">${config.message}</h2>
          <p style="color: #6b7280; margin: 0; font-size: 16px;">
            Zamówienie: <strong>#${orderNumber}</strong>
          </p>
        </div>

        <div style="background-color: #ffffff; border: 1px solid #e5e7eb; border-radius: 8px; padding: 20px; margin-bottom: 24px;">
          <h3 style="color: #374151; margin: 0 0 12px 0; font-size: 18px;">Przypomnienie szczegółów</h3>
          <p style="color: #6b7280; margin: 0;">
            <strong>Sposób realizacji:</strong> ${order.order_method === 'pickup' ? 'Odbiór osobisty' : order.order_method === 'dinein' ? 'Na miejscu' : 'Dostawa'}<br>
            <strong>Data:</strong> ${new Date(order.order_date).toLocaleDateString('pl-PL')}<br>
            <strong>Godzina:</strong> ${order.pickup_time}<br>
            <strong>Wartość:</strong> ${order.total_amount.toFixed(2)} zł
          </p>
        </div>

        <div style="border-top: 1px solid #e5e7eb; padding-top: 20px; text-align: center; color: #6b7280; font-size: 14px;">
          <p>${restaurantName}<br>
          <a href="mailto:${restaurantEmail || 'kontakt@conalunch.com'}" style="color: #f97316;">${restaurantEmail || 'kontakt@conalunch.com'}</a></p>
        </div>

      </body>
      </html>
    `
  }
}
