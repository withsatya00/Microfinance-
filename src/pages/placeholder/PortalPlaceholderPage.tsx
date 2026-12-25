import { Construction, LogOut } from 'lucide-react'
import { Logo } from '../../components/layout/Logo'
import { DemoBanner } from '../../components/layout/DemoBanner'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { useAuth } from '../../context/AuthContext'
import { useNavigate } from 'react-router-dom'

interface PortalPlaceholderPageProps {
  portalName: string
  phaseNote: string
}

export function PortalPlaceholderPage({
  portalName,
  phaseNote,
}: PortalPlaceholderPageProps) {
  const { session, logout } = useAuth()
  const navigate = useNavigate()

  const handleLogout = async () => {
    await logout()
    navigate('/login')
  }

  return (
    <div className="flex min-h-screen flex-col bg-ivory-100">
      <DemoBanner />
      <header className="flex items-center justify-between border-b border-charcoal-100 bg-white px-4 py-4 sm:px-6 lg:px-8">
        <Logo />
        <Button
          variant="outline"
          size="sm"
          onClick={handleLogout}
          className="flex items-center gap-1.5"
        >
          <LogOut className="size-4" aria-hidden="true" />
          Logout
        </Button>
      </header>
      <main className="flex flex-1 items-center justify-center px-4 py-12">
        <Card className="max-w-lg text-center">
          <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-gold-50 text-gold-600">
            <Construction className="size-6" aria-hidden="true" />
          </div>
          <h1 className="mt-4 font-heading text-xl font-bold text-charcoal-900">
            {portalName}
          </h1>
          <p className="mt-2 text-sm text-charcoal-500">
            You are signed in as <strong>{session?.name}</strong> (demo role:{' '}
            <strong>{session?.role}</strong>). {phaseNote}
          </p>
          <p className="mt-4 rounded-lg bg-ivory-100 p-3 text-xs text-charcoal-500">
            This is a demo authentication session stored only in your browser&apos;s local
            storage. No real login, KYC or financial data is involved.
          </p>
        </Card>
      </main>
    </div>
  )
}
