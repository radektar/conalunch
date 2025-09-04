import type React from "react"
import type { Metadata } from "next"
import { Inter } from "next/font/google"
import "./globals.css"
import { ThemeProvider } from "@/components/theme-provider"
import { Toaster } from "@/components/ui/toaster"
import { getTenantFromHeaders } from '@/lib/tenant'

const inter = Inter({ subsets: ["latin"] })

export async function generateMetadata(): Promise<Metadata> {
  const restaurant = await getTenantFromHeaders()
  
  if (restaurant) {
    return {
      title: `${restaurant.name} - Zamów lunch`,
      description: `Zamów lunch online w ${restaurant.name}`,
      generator: 'v0.app'
    }
  }
  
  return {
    title: "ConaLunch - Zamów lunch",
    description: "Zamów lunch online",
    generator: 'v0.app'
  }
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="pl" suppressHydrationWarning>
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta httpEquiv="Permissions-Policy" content="payment=(self &quot;https://js.stripe.com&quot;)" />
      </head>
      <body className={inter.className}>
        <ThemeProvider attribute="class" defaultTheme="light" enableSystem disableTransitionOnChange>
          {children}
          <Toaster />
        </ThemeProvider>
      </body>
    </html>
  )
}
