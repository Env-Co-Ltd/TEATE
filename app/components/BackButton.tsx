'use client'

import { useRouter } from 'next/navigation'
import { ArrowLeft } from 'lucide-react'

export function BackButton({ className }: { className?: string }) {
  const router = useRouter()

  return (
    <button
      onClick={() => router.back()}
      className={`p-2 rounded-full transition-colors hover:bg-primary/10 text-text ${className}z-10`}
      aria-label="戻る"
    >
      <ArrowLeft size={28} />
    </button>
  )
} 