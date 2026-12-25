import { useEffect, useState } from 'react'
import { UserPlus } from 'lucide-react'
import { Card } from '../../components/ui/Card'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { ButtonLink } from '../../components/ui/ButtonLink'
import { Input, Select } from '../../components/ui/FormField'
import { Modal } from '../../components/ui/Modal'
import { Reveal } from '../../components/ui/Reveal'
import { EmptyState, LoadingState } from '../../components/ui/StateViews'
import { ApiErrorState } from '../../components/ui/ApiErrorState'
import { PortalPageHeader } from '../../components/layout/PortalPageHeader'
import { AdminPagination } from '../../components/admin/AdminPagination'
import { RequireAdminPermission } from '../../routes/RequireAdminPermission'
import { adminApi, type ApiAdminCustomer, type CreateCustomerInput } from '../../lib/adminApi'
import { statusToVariant, formatStatusLabel } from '../../utils/statusBadge'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'
import { ApiClientError } from '../../lib/apiTypes'

const emptyOnboardForm: CreateCustomerInput = {
  fullName: '',
  email: '',
  mobile: '',
  dob: '',
  panMasked: '',
  aadhaarMasked: '',
  addressLine: '',
  city: '',
  state: '',
  pincode: '',
  employmentType: 'salaried',
  employerName: '',
  monthlyIncome: 0,
}

function CustomersContent() {
  const { hasPermission } = useAuth()
  const { showToast } = useToast()
  const [items, setItems] = useState<ApiAdminCustomer[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [q, setQ] = useState('')
  const [kycStatus, setKycStatus] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<ApiClientError | null>(null)
  const [reloadToken, setReloadToken] = useState(0)

  const [isOnboardOpen, setIsOnboardOpen] = useState(false)
  const [form, setForm] = useState<CreateCustomerInput>(emptyOnboardForm)
  const [formError, setFormError] = useState('')
  const [isSaving, setIsSaving] = useState(false)

  const pageSize = 12

  useEffect(() => {
    adminApi
      .listCustomers({ q: q || undefined, kycStatus: kycStatus || undefined, page, pageSize })
      .then((result) => {
        setItems(result.items)
        setTotal(result.total)
      })
      .catch((err: unknown) => {
        setError(err instanceof ApiClientError ? err : new ApiClientError('server', 0, 'UNKNOWN_ERROR', 'Something went wrong.'))
      })
      .finally(() => setLoading(false))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reloadToken, page])

  const applyFilters = () => {
    setLoading(true)
    setError(null)
    setPage(1)
    setReloadToken((t) => t + 1)
  }

  const handleOnboard = async () => {
    if (!form.fullName.trim() || !form.email.trim() || !form.mobile.trim()) {
      setFormError('Full name, email and mobile are required.')
      return
    }
    setIsSaving(true)
    setFormError('')
    try {
      await adminApi.createCustomer(form)
      setIsOnboardOpen(false)
      setForm(emptyOnboardForm)
      setLoading(true)
      setReloadToken((t) => t + 1)
      showToast('Customer onboarded.', 'success')
    } catch (err) {
      setFormError(err instanceof ApiClientError ? err.message : 'Could not onboard customer.')
    } finally {
      setIsSaving(false)
    }
  }

  const handleExport = async () => {
    try {
      await adminApi.exportCustomersCsv()
    } catch {
      showToast('Could not export customers.', 'error')
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <PortalPageHeader
        title="Customers"
        description="Authorized customer directory, search and assisted onboarding."
        actions={
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={handleExport}>
              Export CSV
            </Button>
            {hasPermission('customers.manage') && (
              <Button size="sm" onClick={() => setIsOnboardOpen(true)} className="flex items-center gap-1.5">
                <UserPlus className="size-4" /> Onboard Customer
              </Button>
            )}
          </div>
        }
      />

      <Card className="flex flex-wrap items-end gap-3">
        <Input
          id="customer-search"
          label="Search"
          placeholder="Name, email or mobile"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          className="max-w-xs"
        />
        <Select id="customer-kyc-filter" label="KYC Status" value={kycStatus} onChange={(e) => setKycStatus(e.target.value)}>
          <option value="">All</option>
          <option value="pending">Pending</option>
          <option value="verified">Verified</option>
          <option value="rejected">Rejected</option>
        </Select>
        <Button size="sm" onClick={applyFilters}>
          Apply
        </Button>
      </Card>

      {loading && <LoadingState label="Loading customers..." />}
      {error && <ApiErrorState error={error} onRetry={applyFilters} />}

      {!loading &&
        !error &&
        (items.length === 0 ? (
          <EmptyState title="No customers found" description="Try adjusting your search or filters." />
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((customer, index) => (
              <Reveal key={customer.id} delayMs={Math.min(index * 30, 300)}>
                <Card interactive className="flex h-full flex-col">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate font-heading text-sm font-semibold text-charcoal-900">{customer.user.name}</p>
                      <p className="text-xs text-charcoal-500">{customer.mobile}</p>
                      <p className="text-xs text-charcoal-500">{customer.city}, {customer.state}</p>
                    </div>
                    <Badge variant={statusToVariant(customer.kycStatus)}>KYC {formatStatusLabel(customer.kycStatus)}</Badge>
                  </div>
                  <p className="mt-3 text-xs text-charcoal-500">
                    Officer: {customer.assignedOfficer?.name ?? 'Unassigned'}
                  </p>
                  <ButtonLink to={`/admin/customers/${customer.id}`} variant="outline" size="sm" className="mt-4 w-full justify-center">
                    View Details
                  </ButtonLink>
                </Card>
              </Reveal>
            ))}
          </div>
        ))}

      <AdminPagination page={page} pageSize={pageSize} total={total} onPageChange={setPage} />

      <Modal open={isOnboardOpen} onClose={() => !isSaving && setIsOnboardOpen(false)} title="Assisted Customer Onboarding">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Input id="onboard-fullName" label="Full Name" required value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} />
          <Input id="onboard-email" label="Email" type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          <Input id="onboard-mobile" label="Mobile" required value={form.mobile} onChange={(e) => setForm({ ...form, mobile: e.target.value })} />
          <Input id="onboard-dob" label="Date of Birth" type="date" required value={form.dob} onChange={(e) => setForm({ ...form, dob: e.target.value })} />
          <Input id="onboard-pan" label="PAN (masked)" required value={form.panMasked} onChange={(e) => setForm({ ...form, panMasked: e.target.value })} />
          <Input id="onboard-aadhaar" label="Aadhaar (masked)" required value={form.aadhaarMasked} onChange={(e) => setForm({ ...form, aadhaarMasked: e.target.value })} />
          <Input id="onboard-address" label="Address" required value={form.addressLine} onChange={(e) => setForm({ ...form, addressLine: e.target.value })} className="sm:col-span-2" />
          <Input id="onboard-city" label="City" required value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} />
          <Input id="onboard-state" label="State" required value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} />
          <Input id="onboard-pincode" label="Pincode" required value={form.pincode} onChange={(e) => setForm({ ...form, pincode: e.target.value })} />
          <Input id="onboard-employer" label="Employer/Business" required value={form.employerName} onChange={(e) => setForm({ ...form, employerName: e.target.value })} />
          <Input
            id="onboard-income"
            label="Monthly Income"
            type="number"
            required
            value={form.monthlyIncome || ''}
            onChange={(e) => setForm({ ...form, monthlyIncome: Number(e.target.value) })}
          />
        </div>
        {formError && <p className="mt-3 text-sm text-danger">{formError}</p>}
        <div className="mt-5 flex justify-end gap-3">
          <Button variant="outline" onClick={() => setIsOnboardOpen(false)} disabled={isSaving}>
            Cancel
          </Button>
          <Button onClick={handleOnboard} loading={isSaving}>
            {isSaving ? 'Saving…' : 'Onboard Customer'}
          </Button>
        </div>
      </Modal>
    </div>
  )
}

export function CustomersPage() {
  return (
    <RequireAdminPermission permission="customers.view">
      <CustomersContent />
    </RequireAdminPermission>
  )
}
