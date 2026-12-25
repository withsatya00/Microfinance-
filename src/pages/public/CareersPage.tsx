import { useState } from 'react'
import { Briefcase, MapPin, Send } from 'lucide-react'
import { PageHeader } from '../../components/layout/PageHeader'
import { Card } from '../../components/ui/Card'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { Modal } from '../../components/ui/Modal'
import { useToast } from '../../context/ToastContext'
import { jobOpenings, type JobOpening } from '../../data/careers'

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
      />

      <section className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-5">
          {jobOpenings.map((job) => (
            <Card
              key={job.id}
              className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-heading text-base font-semibold text-charcoal-900">
                    {job.title}
                  </h2>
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
