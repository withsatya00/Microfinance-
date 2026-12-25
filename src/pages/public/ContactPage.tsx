import { useState, type FormEvent } from 'react'
import { Mail, MapPin, Phone, Send } from 'lucide-react'
import { PageHeader } from '../../components/layout/PageHeader'
import { Card } from '../../components/ui/Card'
import { Input, Textarea } from '../../components/ui/FormField'
import { Button } from '../../components/ui/Button'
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
    if (!validate()) return

    setIsSubmitting(true)
    window.setTimeout(() => {
      setIsSubmitting(false)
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
          <Card className="lg:col-span-3">
            <h2 className="font-heading text-lg font-semibold text-charcoal-900">
              Send a Message
            </h2>
            <form className="mt-5 flex flex-col gap-4" onSubmit={handleSubmit} noValidate>
              <Input
                id="contact-name"
                label="Full Name"
                required
                value={form.name}
                onChange={(event) => setForm((f) => ({ ...f, name: event.target.value }))}
                error={errors.name}
              />
              <Input
                id="contact-email"
                label="Email Address"
                type="email"
                required
                value={form.email}
                onChange={(event) =>
                  setForm((f) => ({ ...f, email: event.target.value }))
                }
                error={errors.email}
              />
              <Textarea
                id="contact-message"
                label="Message"
                required
                value={form.message}
                onChange={(event) =>
                  setForm((f) => ({ ...f, message: event.target.value }))
                }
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

          <div className="flex flex-col gap-4 lg:col-span-2">
            <Card>
              <h3 className="font-heading text-sm font-semibold text-charcoal-900">
                Registered Office
              </h3>
              <p className="mt-2 flex items-start gap-2 text-sm text-charcoal-500">
                <MapPin
                  className="mt-0.5 size-4 shrink-0 text-primary-700"
                  aria-hidden="true"
                />
                2nd Floor, Vibhuti Khand, Gomti Nagar, Lucknow, Uttar Pradesh – 226010
              </p>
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
          </div>
        </div>
      </section>
    </div>
  )
}
