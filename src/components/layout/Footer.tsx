'use client'

export function Footer() {
  const currentYear = new Date().getFullYear()

  return (
    <footer className="bg-[#3a4664] text-white py-4 mt-auto">
      <div className="container mx-auto px-4 text-center">
        <div className="flex flex-col items-center gap-4">
          <p className="text-sm text-white/80">
            © {currentYear} TE・A・TE. All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  )
} 