import type { Metadata } from 'next'
import RegedekDashboard from '@/components/regedek-dashboard'

export const metadata: Metadata = { title: 'Plateforme — REGEDEK SmartWaste' }

export default function PlateformePage() {
  return <RegedekDashboard />
}
