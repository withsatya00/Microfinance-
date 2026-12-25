import { Outlet } from 'react-router-dom'
import { DemoBanner } from '../components/layout/DemoBanner'
import { Navbar } from '../components/layout/Navbar'
import { Footer } from '../components/layout/Footer'
import { ToastContainer } from '../components/ui/Toast'
import { ChatWidget } from '../components/chat/ChatWidget'

export function PublicLayout() {
  return (
    <div className="flex min-h-screen flex-col">
      <DemoBanner />
      <Navbar />
      <main className="flex-1">
        <Outlet />
      </main>
      <Footer />
      <ToastContainer />
      <ChatWidget scope="public" title="TechvUnex Assistant" />
    </div>
  )
}
