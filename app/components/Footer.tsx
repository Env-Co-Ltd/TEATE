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
          <div className="flex items-center gap-2">
            <span className="text-white/60 text-xs">Built by</span>
            <a href="https://bolt.new" target="_blank" rel="noopener noreferrer">
              <img 
                src="https://social-img.staticblitz.com/bolt-projects/badge.svg" 
                alt="Built with Bolt.new" 
                className="w-24 h-auto"
              />
            </a>
          </div>
        </div>
      </div>
    </footer>
  )
} 