import { useState } from 'react'
import { Briefcase, Heart, MapPin, Send, ShieldCheck, Sprout } from 'lucide-react'
import { PageHeader } from '../../components/layout/PageHeader'
import { Card } from '../../components/ui/Card'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { Modal } from '../../components/ui/Modal'
import { Reveal } from '../../components/ui/Reveal'
import { useToast } from '../../context/ToastContext'
import { jobOpenings, type JobOpening } from '../../data/careers'

const values = [
  {
    icon: ShieldCheck,
    title: 'Responsible Lending',
    description: 'Every decision we make puts the customer’s repayment capacity first.',
  },
  {
    icon: Sprout,
    title: 'Community First',
    description: 'We grow by helping the communities we serve grow with us.',
  },
  {
    icon: Heart,
    title: 'Integrity & Care',
    description: 'We treat customers and colleagues with transparency and respect.',
  },
]

export function CareersPage() {
  const [selectedJob, setSelectedJob] = useState<JobOpening | null>(null)
  const { showToast } = useToast()

  const handleApply = () => {
    setSelectedJob(null)
    showToast(
      'Demo application submitted. Our HR team would contact shortlisted candidates.',
      'success',
    )
  }

  return (
    <div>
      <PageHeader
        title="Careers at TechvUnex"
        subtitle="Join a team committed to responsible, community-first microfinance across India."
        breadcrumbItems={[{ label: 'Careers' }]}
        actions={<Badge variant="info">{jobOpenings.length} open roles</Badge>}
      />

      <section className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
        <Reveal>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
            {values.map((value) => {
              const Icon = value.icon
              return (
                <Card key={value.title} className="text-center sm:text-left">
                  <div className="mx-auto flex size-10 items-center justify-center rounded-lg bg-primary-50 text-primary-700 sm:mx-0">
                    <Icon className="size-5" aria-hidden="true" />
                  </div>
                  <h3 className="mt-3 font-heading text-sm font-semibold text-charcoal-900">
                    {value.title}
                  </h3>
                  <p className="mt-1 text-xs text-charcoal-500">{value.description}</p>
                </Card>
              )
            })}
          </div>
        </Reveal>

        <h2 className="mt-10 font-heading text-lg font-semibold text-charcoal-900">
          Open Positions
        </h2>
        <div className="mt-5 flex flex-col gap-5">
          {jobOpenings.map((job, index) => (
            <Reveal key={job.id} delayMs={index * 60}>
              <Card
                interactive
                className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-heading text-base font-semibold text-charcoal-900">
                      {job.title}
                    </h3>
                    <Badge variant="info">{job.department}</Badge>
                    <Badge variant="neutral">{job.type}</Badge>
                  </div>
                  <p className="mt-1.5 flex items-center gap-1.5 text-xs text-charcoal-500">
                    <MapPin className="size-3.5 shrink-0" aria-hidden="true" />
                    {job.location}
                  </p>
                  <p className="mt-2 max-w-xl text-sm text-charcoal-500">
                    {job.description}
                  </p>
                </div>
                <Button onClick={() => setSelectedJob(job)} className="shrink-0">
                  Apply Now
                </Button>
              </Card>
            </Reveal>
          ))}
        </div>
      </section>

      <Modal
        open={Boolean(selectedJob)}
        onClose={() => setSelectedJob(null)}
        title={selectedJob ? `Apply — ${selectedJob.title}` : undefined}
      >
        <div className="flex items-start gap-2 rounded-lg bg-ivory-100 p-3 text-xs text-charcoal-500">
          <Briefcase className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <p>
            This is a demo application flow. No resume is uploaded or stored — clicking
            submit below only simulates a confirmation message.
          </p>
        </div>
        <div className="mt-5 flex justify-end gap-3">
          <Button variant="outline" onClick={() => setSelectedJob(null)}>
            Cancel
          </Button>
          <Button onClick={handleApply} className="flex items-center gap-1.5">
            <Send className="size-4" aria-hidden="true" />
            Submit Demo Application
          </Button>
        </div>
      </Modal>
    </div>
  )
}
