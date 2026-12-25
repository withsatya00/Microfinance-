import { useState, type FormEvent } from 'react'
import { CheckCircle2, Mail, MapPin, Phone, Send } from 'lucide-react'
import { PageHeader } from '../../components/layout/PageHeader'
import { Card } from '../../components/ui/Card'
import { Input, Textarea } from '../../components/ui/FormField'
import { Button } from '../../components/ui/Button'
import { Reveal } from '../../components/ui/Reveal'
import { useToast } from '../../context/ToastContext'

interface FormState {
  name: string
  email: string
  message: string
}

interface FormErrors {
  name?: string
  email?: string
  message?: string
}

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function ContactPage() {
  const [form, setForm] = useState<FormState>({ name: '', email: '', message: '' })
  const [errors, setErrors] = useState<FormErrors>({})
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [justSubmitted, setJustSubmitted] = useState(false)
  const { showToast } = useToast()

  const validate = () => {
    const nextErrors: FormErrors = {}
    if (!form.name.trim()) nextErrors.name = 'Name is required.'
    if (!form.email.trim()) {
      nextErrors.email = 'Email is required.'
    } else if (!emailPattern.test(form.email.trim())) {
      nextErrors.email = 'Enter a valid email address.'
    }
    if (!form.message.trim()) {
      nextErrors.message = 'Message is required.'
    } else if (form.message.trim().length < 10) {
      nextErrors.message = 'Message should be at least 10 characters.'
    }
    setErrors(nextErrors)
    return Object.keys(nextErrors).length === 0
  }

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault()
    setJustSubmitted(false)
    if (!validate()) return

    setIsSubmitting(true)
    window.setTimeout(() => {
      setIsSubmitting(false)
      setJustSubmitted(true)
      setForm({ name: '', email: '', message: '' })
      showToast(
        'Message sent (demo). Our team would usually respond within 2 business days.',
        'success',
      )
    }, 600)
  }

  return (
    <div>
      <PageHeader
        title="Contact Us"
        subtitle="Have a question about our loans or branches? Reach out — we're happy to help."
        breadcrumbItems={[{ label: 'Contact Us' }]}
      />

      <section className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-5">
          <Reveal className="lg:col-span-3">
            <Card>
              <h2 className="font-heading text-lg font-semibold text-charcoal-900">
                Send a Message
              </h2>

              {justSubmitted && (
                <div className="mt-4 flex items-start gap-2 rounded-lg border border-success/30 bg-success-bg p-3">
                  <CheckCircle2
                    className="mt-0.5 size-4 shrink-0 text-success"
                    aria-hidden="true"
                  />
                  <p className="text-sm text-charcoal-700">
                    Message sent. This is a demo — no real support ticket was created.
                  </p>
                </div>
              )}

              <form className="mt-5 flex flex-col gap-4" onSubmit={handleSubmit} noValidate>
                <Input
                  id="contact-name"
                  label="Full Name"
                  required
                  value={form.name}
                  onChange={(event) => {
                    setJustSubmitted(false)
                    setForm((f) => ({ ...f, name: event.target.value }))
                  }}
                  error={errors.name}
                />
                <Input
                  id="contact-email"
                  label="Email Address"
                  type="email"
                  required
                  value={form.email}
                  onChange={(event) => {
                    setJustSubmitted(false)
                    setForm((f) => ({ ...f, email: event.target.value }))
                  }}
                  error={errors.email}
                />
                <Textarea
                  id="contact-message"
                  label="Message"
                  required
                  value={form.message}
                  onChange={(event) => {
                    setJustSubmitted(false)
                    setForm((f) => ({ ...f, message: event.target.value }))
                  }}
                  error={errors.message}
                />
                <Button type="submit" loading={isSubmitting} className="mt-1">
                  {isSubmitting ? (
                    'Sending…'
                  ) : (
                    <span className="flex items-center gap-1.5">
                      <Send className="size-4" aria-hidden="true" />
                      Send Message
                    </span>
                  )}
                </Button>
              </form>
            </Card>
          </Reveal>

          <Reveal delayMs={80} className="flex flex-col gap-4 lg:col-span-2">
            <Card className="overflow-hidden p-0">
              <div className="relative h-32 bg-primary-50">
                <div
                  className="absolute inset-0 opacity-40"
                  style={{
                    backgroundImage:
                      'linear-gradient(to right, rgba(27,94,60,0.12) 1px, transparent 1px), linear-gradient(to bottom, rgba(27,94,60,0.12) 1px, transparent 1px)',
                    backgroundSize: '24px 24px',
                  }}
                  aria-hidden="true"
                />
                <span className="absolute left-1/2 top-1/2 flex size-9 -translate-x-1/2 -translate-y-full items-center justify-center rounded-full border-2 border-white bg-gold-400 text-charcoal-900 shadow-md">
                  <MapPin className="size-4" aria-hidden="true" />
                </span>
              </div>
              <div className="p-5">
                <h3 className="font-heading text-sm font-semibold text-charcoal-900">
                  Registered Office
                </h3>
                <p className="mt-2 text-sm text-charcoal-500">
                  2nd Floor, Vibhuti Khand, Gomti Nagar, Lucknow, Uttar Pradesh – 226010
                </p>
              </div>
            </Card>
            <Card>
              <h3 className="font-heading text-sm font-semibold text-charcoal-900">
                Customer Support
              </h3>
              <p className="mt-2 flex items-center gap-2 text-sm text-charcoal-500">
                <Phone className="size-4 shrink-0 text-primary-700" aria-hidden="true" />
                1800-123-4567 (Toll-free, demo)
              </p>
              <p className="mt-2 flex items-center gap-2 text-sm text-charcoal-500">
                <Mail className="size-4 shrink-0 text-primary-700" aria-hidden="true" />
                support@techvunex-demo.in
              </p>
            </Card>
            <p className="text-xs text-charcoal-300">
              This contact form is for demo purposes only. Messages submitted here are not
              sent to any real support team.
            </p>
          </Reveal>
        </div>
      </section>
    </div>
  )
}
