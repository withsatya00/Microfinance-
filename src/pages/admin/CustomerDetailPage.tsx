import { useState } from 'react'
import { useParams } from 'react-router-dom'
import { Card } from '../../components/ui/Card'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { ButtonLink } from '../../components/ui/ButtonLink'
import { Input } from '../../components/ui/FormField'
import { Reveal } from '../../components/ui/Reveal'
import { LoadingState } from '../../components/ui/StateViews'
import { ApiErrorState } from '../../components/ui/ApiErrorState'
import { RequireAdminPermission } from '../../routes/RequireAdminPermission'
import { useAsync } from '../../hooks/useAsync'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'
import { adminApi } from '../../lib/adminApi'
import { ApiClientError } from '../../lib/apiTypes'
import { statusToVariant, formatStatusLabel } from '../../utils/statusBadge'
import { formatCurrencyINR } from '../../utils/format'

function CustomerDetailContent() {
  const { id } = useParams<{ id: string }>()
  const { hasPermission } = useAuth()
  const { showToast } = useToast()
  const { data: customer, loading, error, retry } = useAsync(() => adminApi.getCustomer(id ?? ''), [id])

  const [isEditing, setIsEditing] = useState(false)
  const [form, setForm] = useState({ addressLine: '', city: '', state: '', pincode: '', employerName: '', monthlyIncome: 0 })
  const [isSaving, setIsSaving] = useState(false)
  const [formError, setFormError] = useState('')

  if (loading) return <LoadingState label="Loading customer..." />
  if (error) return <ApiErrorState error={error} onRetry={retry} />
  if (!customer) return null

  const startEdit = () => {
    setForm({
      addressLine: customer.addressLine,
      city: customer.city,
      state: customer.state,
      pincode: customer.pincode,
      employerName: customer.employerName,
      monthlyIncome: customer.monthlyIncome,
    })
    setIsEditing(true)
    setFormError('')
  }

  const saveEdit = async () => {
    setIsSaving(true)
    setFormError('')
    try {
      await adminApi.updateCustomer(customer.id, form)
      setIsEditing(false)
      retry()
      showToast('Customer profile updated.', 'success')
    } catch (err) {
      setFormError(err instanceof ApiClientError ? err.message : 'Could not update profile.')
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <Reveal>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <ButtonLink to="/admin/customers" variant="ghost" size="sm" className="mb-1 -ml-2">
              ← Back to Customers
            </ButtonLink>
            <h2 className="font-heading text-xl font-bold text-charcoal-900">{customer.user.name}</h2>
            <p className="mt-1 text-xs text-charcoal-500">
              {customer.mobile} • {customer.user.email}
            </p>
          </div>
          <Badge variant={statusToVariant(customer.kycStatus)}>KYC {formatStatusLabel(customer.kycStatus)}</Badge>
        </div>
      </Reveal>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Reveal delayMs={40} className="lg:col-span-2">
          <Card>
            <div className="flex items-center justify-between">
              <h3 className="font-heading text-base font-semibold text-charcoal-900">Profile</h3>
              {hasPermission('customers.manage') && !isEditing && (
                <Button variant="outline" size="sm" onClick={startEdit}>
                  Edit
                </Button>
              )}
            </div>

            {!isEditing ? (
              <dl className="mt-4 grid grid-cols-2 gap-4 text-sm sm:grid-cols-3">
                <div>
                  <dt className="text-xs text-charcoal-500">Address</dt>
                  <dd className="font-medium text-charcoal-900">{customer.addressLine}</dd>
                </div>
                <div>
                  <dt className="text-xs text-charcoal-500">City / State</dt>
                  <dd className="font-medium text-charcoal-900">{customer.city}, {customer.state}</dd>
                </div>
                <div>
                  <dt className="text-xs text-charcoal-500">Pincode</dt>
                  <dd className="font-medium text-charcoal-900">{customer.pincode}</dd>
                </div>
                <div>
                  <dt className="text-xs text-charcoal-500">Employment</dt>
                  <dd className="font-medium text-charcoal-900">{customer.employmentType} — {customer.employerName}</dd>
                </div>
                <div>
                  <dt className="text-xs text-charcoal-500">Monthly Income</dt>
                  <dd className="font-medium text-charcoal-900">{formatCurrencyINR(customer.monthlyIncome)}</dd>
                </div>
                <div>
                  <dt className="text-xs text-charcoal-500">Assigned Officer</dt>
                  <dd className="font-medium text-charcoal-900">{customer.assignedOfficer?.name ?? 'Unassigned'}</dd>
                </div>
              </dl>
            ) : (
              <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Input id="edit-address" label="Address" value={form.addressLine} onChange={(e) => setForm({ ...form, addressLine: e.target.value })} className="sm:col-span-2" />
                <Input id="edit-city" label="City" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} />
                <Input id="edit-state" label="State" value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} />
                <Input id="edit-pincode" label="Pincode" value={form.pincode} onChange={(e) => setForm({ ...form, pincode: e.target.value })} />
                <Input id="edit-employer" label="Employer/Business" value={form.employerName} onChange={(e) => setForm({ ...form, employerName: e.target.value })} />
                <Input
                  id="edit-income"
                  label="Monthly Income"
                  type="number"
                  value={form.monthlyIncome}
                  onChange={(e) => setForm({ ...form, monthlyIncome: Number(e.target.value) })}
                />
                {formError && <p className="text-sm text-danger sm:col-span-2">{formError}</p>}
                <div className="flex gap-2 sm:col-span-2">
                  <Button onClick={saveEdit} loading={isSaving}>
                    {isSaving ? 'Saving…' : 'Save Changes'}
                  </Button>
                  <Button variant="outline" onClick={() => setIsEditing(false)} disabled={isSaving}>
                    Cancel
                  </Button>
                </div>
              </div>
            )}

            <h4 className="mt-6 font-heading text-sm font-semibold text-charcoal-900">Documents</h4>
            <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
              {customer.documents.length === 0 ? (
                <p className="text-sm text-charcoal-500">No documents uploaded yet.</p>
              ) : (
                customer.documents.map((doc) => (
                  <div key={doc.id} className="flex items-center justify-between rounded-lg bg-ivory-100 px-3 py-2 text-xs">
                    <span className="text-charcoal-700">{doc.type}</span>
                    <Badge variant={statusToVariant(doc.status)}>{formatStatusLabel(doc.status)}</Badge>
                  </div>
                ))
              )}
            </div>

            <h4 className="mt-6 font-heading text-sm font-semibold text-charcoal-900">Loan Applications</h4>
            <div className="mt-3 flex flex-col gap-2">
              {customer.loanApplications.length === 0 ? (
                <p className="text-sm text-charcoal-500">No loan applications yet.</p>
              ) : (
                customer.loanApplications.map((app) => (
                  <ButtonLink
                    key={app.id}
                    to={`/admin/applications/${app.id}`}
                    variant="outline"
                    size="sm"
                    className="flex items-center justify-between"
                  >
                    <span>
                      {app.referenceCode} • {app.product.name} • {formatCurrencyINR(app.requestedAmount)}
                    </span>
                    <Badge variant={statusToVariant(app.status)}>{formatStatusLabel(app.currentStage)}</Badge>
                  </ButtonLink>
                ))
              )}
            </div>
          </Card>
        </Reveal>

        <Reveal delayMs={80}>
          <Card className="flex flex-col gap-3">
            <h3 className="font-heading text-base font-semibold text-charcoal-900">Loan History</h3>
            {customer.loans && customer.loans.length > 0 ? (
              customer.loans.map((loan, i) => (
                <div key={i} className="rounded-lg bg-ivory-100 p-3 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-charcoal-900">{formatCurrencyINR(loan.outstandingAmount)} outstanding</span>
                    <Badge variant={statusToVariant(loan.status)}>{formatStatusLabel(loan.status)}</Badge>
                  </div>
                </div>
              ))
            ) : (
              <p className="text-sm text-charcoal-500">No loans yet.</p>
            )}
            <p className="mt-2 text-xs text-charcoal-400">
              {customer.unreadNotifications} unread notification{customer.unreadNotifications === 1 ? '' : 's'}
            </p>
          </Card>
        </Reveal>
      </div>
    </div>
  )
}

export function CustomerDetailPage() {
  return (
    <RequireAdminPermission permission="customers.view">
      <CustomerDetailContent />
    </RequireAdminPermission>
  )
}
