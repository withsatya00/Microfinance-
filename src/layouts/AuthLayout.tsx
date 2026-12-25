import { Outlet } from 'react-router-dom'
import { DemoBanner } from '../components/layout/DemoBanner'
import { Logo } from '../components/layout/Logo'
import { ToastContainer } from '../components/ui/Toast'

export function AuthLayout() {
  return (
    <div className="flex min-h-screen flex-col bg-ivory-100">
      <DemoBanner />
      <header className="border-b border-charcoal-100 bg-white px-4 py-4 sm:px-6 lg:px-8">
        <Logo />
      </header>
      <main className="flex flex-1 items-center justify-center px-4 py-10">
        <Outlet />
      </main>
      <ToastContainer />
    </div>
  )
}
