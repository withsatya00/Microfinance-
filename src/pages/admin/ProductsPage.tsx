import { useState } from 'react'
import { Plus } from 'lucide-react'
import { Card } from '../../components/ui/Card'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { Input, Select, Textarea } from '../../components/ui/FormField'
import { Modal } from '../../components/ui/Modal'
import { Reveal } from '../../components/ui/Reveal'
import { LoadingState } from '../../components/ui/StateViews'
import { ApiErrorState } from '../../components/ui/ApiErrorState'
import { PortalPageHeader } from '../../components/layout/PortalPageHeader'
import { RequireAdminPermission } from '../../routes/RequireAdminPermission'
import { useAsync } from '../../hooks/useAsync'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'
import { adminApi, type ApiAdminLoanProduct, type CreateLoanProductInput } from '../../lib/adminApi'
import { ApiClientError } from '../../lib/apiTypes'
import { formatCurrencyINR } from '../../utils/format'

const emptyForm: CreateLoanProductInput = {
  slug: '',
  name: '',
  tagline: '',
  description: '',
  loanAmountMin: 10000,
  loanAmountMax: 100000,
  tenureMonthsMin: 3,
  tenureMonthsMax: 24,
  indicativeRateMin: 12,
  indicativeRateMax: 18,
  repaymentFrequency: 'monthly',
  processingFeePercent: null,
  maxFoirPercent: null,
  lateChargeRatePercent: null,
  lateChargeGraceDays: 3,
}

function ProductsContent() {
  const { hasPermission } = useAuth()
  const { showToast } = useToast()
  const { data: products, loading, error, retry } = useAsync(() => adminApi.listAdminProducts(), [])

  const [isCreateOpen, setIsCreateOpen] = useState(false)
  const [editing, setEditing] = useState<ApiAdminLoanProduct | null>(null)
  const [form, setForm] = useState<CreateLoanProductInput>(emptyForm)
  const [formError, setFormError] = useState('')
  const [isSaving, setIsSaving] = useState(false)

  const startCreate = () => {
    setForm(emptyForm)
    setFormError('')
    setIsCreateOpen(true)
  }

  const startEdit = (product: ApiAdminLoanProduct) => {
    setEditing(product)
    setForm({ ...product })
    setFormError('')
  }

  const handleCreate = async () => {
    setIsSaving(true)
    setFormError('')
    try {
      await adminApi.createProduct(form)
      setIsCreateOpen(false)
      retry()
      showToast('Loan product created.', 'success')
    } catch (err) {
      setFormError(err instanceof ApiClientError ? err.message : 'Could not create product.')
    } finally {
      setIsSaving(false)
    }
  }

  const handleUpdate = async () => {
    if (!editing) return
    setIsSaving(true)
    setFormError('')
    try {
      const patch = { ...form } as Partial<typeof form>
      delete patch.slug
      await adminApi.updateProduct(editing.id, patch)
      setEditing(null)
      retry()
      showToast('Loan product updated.', 'success')
    } catch (err) {
      setFormError(err instanceof ApiClientError ? err.message : 'Could not update product.')
    } finally {
      setIsSaving(false)
    }
  }

  const toggleActive = async (product: ApiAdminLoanProduct) => {
    try {
      await adminApi.updateProduct(product.id, { isActive: !product.isActive })
      retry()
      showToast(product.isActive ? 'Product deactivated.' : 'Product activated.', 'success')
    } catch {
      showToast('Could not update product status.', 'error')
    }
  }

  if (loading) return <LoadingState label="Loading loan products..." />
  if (error) return <ApiErrorState error={error} onRetry={retry} />

  const renderForm = () => (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      {!editing && <Input id="product-slug" label="Slug" required value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} className="sm:col-span-2" />}
      <Input id="product-name" label="Name" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
      <Input id="product-tagline" label="Tagline" required value={form.tagline} onChange={(e) => setForm({ ...form, tagline: e.target.value })} />
      <Textarea id="product-description" label="Description" required value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="sm:col-span-2" />
      <Input id="product-amount-min" label="Min Amount (₹)" type="number" value={form.loanAmountMin} onChange={(e) => setForm({ ...form, loanAmountMin: Number(e.target.value) })} />
      <Input id="product-amount-max" label="Max Amount (₹)" type="number" value={form.loanAmountMax} onChange={(e) => setForm({ ...form, loanAmountMax: Number(e.target.value) })} />
      <Input id="product-tenure-min" label="Min Tenure (months)" type="number" value={form.tenureMonthsMin} onChange={(e) => setForm({ ...form, tenureMonthsMin: Number(e.target.value) })} />
      <Input id="product-tenure-max" label="Max Tenure (months)" type="number" value={form.tenureMonthsMax} onChange={(e) => setForm({ ...form, tenureMonthsMax: Number(e.target.value) })} />
      <Input id="product-rate-min" label="Min Rate (% p.a.)" type="number" value={form.indicativeRateMin} onChange={(e) => setForm({ ...form, indicativeRateMin: Number(e.target.value) })} />
      <Input id="product-rate-max" label="Max Rate (% p.a.)" type="number" value={form.indicativeRateMax} onChange={(e) => setForm({ ...form, indicativeRateMax: Number(e.target.value) })} />
      <Select id="product-frequency" label="Repayment Frequency" value={form.repaymentFrequency} onChange={(e) => setForm({ ...form, repaymentFrequency: e.target.value })}>
        <option value="monthly">Monthly</option>
        <option value="weekly">Weekly</option>
      </Select>
      <Input
        id="product-processing-fee"
        label="Processing Fee (%)"
        type="number"
        value={form.processingFeePercent ?? ''}
        onChange={(e) => setForm({ ...form, processingFeePercent: e.target.value ? Number(e.target.value) : null })}
        hint="Informational — not auto-applied anywhere in this demo."
      />
      <Input
        id="product-max-foir"
        label="Max FOIR (%) override"
        type="number"
        value={form.maxFoirPercent ?? ''}
        onChange={(e) => setForm({ ...form, maxFoirPercent: e.target.value ? Number(e.target.value) : null })}
        hint="Eligibility rule — blank uses the global default."
      />
      <Input
        id="product-late-charge-rate"
        label="Late Charge Rate (%)"
        type="number"
        value={form.lateChargeRatePercent ?? ''}
        onChange={(e) => setForm({ ...form, lateChargeRatePercent: e.target.value ? Number(e.target.value) : null })}
      />
      <Input id="product-late-grace" label="Late Charge Grace Days" type="number" value={form.lateChargeGraceDays} onChange={(e) => setForm({ ...form, lateChargeGraceDays: Number(e.target.value) })} />
    </div>
  )

  return (
    <div className="flex flex-col gap-6">
      <PortalPageHeader
        title="Loan Products"
        description="Configure amount, tenure, rate, fees and eligibility rules. Editing never changes an already-approved loan's terms."
        actions={
          hasPermission('products.manage') && (
            <Button size="sm" onClick={startCreate} className="flex items-center gap-1.5">
              <Plus className="size-4" /> New Product
            </Button>
          )
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {(products ?? []).map((product, index) => (
          <Reveal key={product.id} delayMs={Math.min(index * 30, 300)}>
            <Card className={`flex h-full flex-col ${!product.isActive ? 'opacity-60' : ''}`}>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-heading text-sm font-semibold text-charcoal-900">{product.name}</p>
                  <p className="text-xs text-charcoal-500">{product.tagline}</p>
                </div>
                <Badge variant={product.isActive ? 'success' : 'neutral'}>{product.isActive ? 'Active' : 'Inactive'}</Badge>
              </div>
              <p className="mt-3 text-xs text-charcoal-500">
                {formatCurrencyINR(product.loanAmountMin)} – {formatCurrencyINR(product.loanAmountMax)} • {product.indicativeRateMin}–{product.indicativeRateMax}% p.a.
              </p>
              <p className="mt-1 text-xs text-charcoal-400">Version {product.version} • {product.repaymentFrequency}</p>
              {hasPermission('products.manage') && (
                <div className="mt-4 flex gap-2">
                  <Button variant="outline" size="sm" onClick={() => startEdit(product)} className="flex-1">
                    Edit
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => toggleActive(product)} className="flex-1">
                    {product.isActive ? 'Deactivate' : 'Activate'}
                  </Button>
                </div>
              )}
            </Card>
          </Reveal>
        ))}
      </div>

      <Modal open={isCreateOpen} onClose={() => !isSaving && setIsCreateOpen(false)} title="New Loan Product">
        {renderForm()}
        {formError && <p className="mt-3 text-sm text-danger">{formError}</p>}
        <div className="mt-5 flex justify-end gap-3">
          <Button variant="outline" onClick={() => setIsCreateOpen(false)} disabled={isSaving}>
            Cancel
          </Button>
          <Button onClick={handleCreate} loading={isSaving}>
            {isSaving ? 'Saving…' : 'Create Product'}
          </Button>
        </div>
      </Modal>

      <Modal open={Boolean(editing)} onClose={() => !isSaving && setEditing(null)} title={`Edit ${editing?.name ?? ''}`}>
        {renderForm()}
        {formError && <p className="mt-3 text-sm text-danger">{formError}</p>}
        <div className="mt-5 flex justify-end gap-3">
          <Button variant="outline" onClick={() => setEditing(null)} disabled={isSaving}>
            Cancel
          </Button>
          <Button onClick={handleUpdate} loading={isSaving}>
            {isSaving ? 'Saving…' : 'Save Changes'}
          </Button>
        </div>
      </Modal>
    </div>
  )
}

export function ProductsPage() {
  return (
    <RequireAdminPermission permission="products.view">
      <ProductsContent />
    </RequireAdminPermission>
  )
}
