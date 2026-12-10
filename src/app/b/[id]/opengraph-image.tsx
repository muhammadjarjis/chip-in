import { io } from 'next/cache'
import { ImageResponse } from 'next/og'
import { getBillState } from '@/db/bills'
import { rupiah } from '@/lib/format'

export const alt = 'Rincian patungan'
export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'

// Only the merchant, total, and head count: no names or amounts per person in a link preview.
export default async function Image({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  await io()
  const state = await getBillState(id)
  const merchant = state?.merchant ?? 'Patungan'
  const people = state?.participants.length ?? 0
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', background: '#dcebe2', padding: 64, color: '#14201b' }}>
        <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', background: '#ffffff', width: '100%', padding: 56, borderRadius: 8 }}>
          <div style={{ fontSize: 36, fontWeight: 800 }}>patungan</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div style={{ fontSize: 72, fontWeight: 800, lineHeight: 1.05 }}>{merchant}</div>
            <div style={{ fontSize: 40, color: '#4f6158' }}>
              {state ? `Total ${rupiah(state.totalPaid)}, ${people} orang` : 'Bill tidak ditemukan'}
            </div>
          </div>
          <div style={{ fontSize: 36, color: '#11734a', fontWeight: 700 }}>Tap yang kamu makan, bagianmu langsung kehitung.</div>
        </div>
      </div>
    ),
    size,
  )
}
