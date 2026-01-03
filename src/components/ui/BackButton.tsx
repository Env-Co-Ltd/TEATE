'use client'

import { useRouter } from 'next/navigation'
import { ArrowLeft } from 'lucide-react'

export function BackButton({ className }: { className?: string }) {
  const router = useRouter()

  return (
    <button
      onClick={() => router.back()}
      className={`p-0 rounded-full bg-white shadow-lg hover:bg-blue-100 transition-colors text-primary flex items-center justify-center focus:outline-none focus:ring-2 focus:ring-blue-300 z-40 ${className || ''}`}
      style={{ width: 48, height: 48, fontSize: 28, border: 'none', outline: 'none', cursor: 'pointer' }}
      aria-label="戻る"
      title="戻る"
    >
      <ArrowLeft size={28} />
    </button>
  )
} 