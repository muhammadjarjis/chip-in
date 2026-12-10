import type { Metadata, Viewport } from 'next'
import { Bricolage_Grotesque, IBM_Plex_Mono } from 'next/font/google'
import './globals.css'

const bricolage = Bricolage_Grotesque({ variable: '--font-bricolage', subsets: ['latin'] })
const plexMono = IBM_Plex_Mono({ variable: '--font-plex-mono', subsets: ['latin'], weight: ['400', '600'] })

export const metadata: Metadata = {
  title: 'Patungan — bagi tagihan dari foto struk',
  description: 'Foto struk, kirim link ke grup, semua tahu harus bayar berapa.',
}

export const viewport: Viewport = { themeColor: '#dcebe2' }

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="id" className={`${bricolage.variable} ${plexMono.variable} antialiased`}>
      <body className="min-h-dvh font-sans">{children}</body>
    </html>
  )
}
