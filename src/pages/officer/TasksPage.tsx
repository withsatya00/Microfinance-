import { useState, type FormEvent } from 'react'
import { Plus } from 'lucide-react'
import { Card } from '../../components/ui/Card'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { Modal } from '../../components/ui/Modal'
import { Input, Select, Textarea } from '../../components/ui/FormField'
import { Reveal } from '../../components/ui/Reveal'
import { EmptyState, LoadingState } from '../../components/ui/StateViews'
import { ApiErrorState } from '../../components/ui/ApiErrorState'
import { PortalPageHeader } from '../../components/layout/PortalPageHeader'
import { useAsync } from '../../hooks/useAsync'
import { officerApi, type ApiTask } from '../../lib/officerApi'
import { useToast } from '../../context/ToastContext'
import { ApiClientError } from '../../lib/apiTypes'
import { formatDate } from '../../utils/format'
import { formatStatusLabel } from '../../utils/statusBadge'

export function TasksPage() {
  const {
    data: tasks,
    loading,
    error,
    retry,
  } = useAsync(() => officerApi.listTasks(), [])
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [title, setTitle] = useState('')
  const [priority, setPriority] = useState('medium')
  const [dueDate, setDueDate] = useState('')
  const [description, setDescription] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [statusOverrides, setStatusOverrides] = useState<Record<string, ApiTask['status']>>({})
  const { showToast } = useToast()

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    if (!title.trim()) return
    setIsSubmitting(true)
    try {
      await officerApi.createTask({
        title: title.trim(),
        priority,
        dueDate: dueDate ? new Date(dueDate).toISOString() : undefined,
        description: description || undefined,
      })
      setIsModalOpen(false)
      setTitle('')
      setDueDate('')
      setDescription('')
      retry()
      showToast('Task created.', 'success')
    } catch (err) {
      showToast(
        err instanceof ApiClientError ? err.message : 'Could not create task.',
        'error',
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleToggle = async (task: ApiTask) => {
    const nextStatus = task.status === 'completed' ? 'pending' : 'completed'
    setStatusOverrides((o) => ({ ...o, [task.id]: nextStatus }))
    try {
      await officerApi.updateTask(task.id, { status: nextStatus })
      retry()
    } catch (err) {
      setStatusOverrides((o) => ({ ...o, [task.id]: task.status }))
      showToast(
        err instanceof ApiClientError ? err.message : 'Could not update task.',
        'error',
      )
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <PortalPageHeader
        title="Tasks"
        description="Your daily task list — follow-ups, reminders and to-dos."
        actions={
          <Button
            onClick={() => setIsModalOpen(true)}
            className="flex items-center gap-1.5"
          >
            <Plus className="size-4" aria-hidden="true" />
            New Task
          </Button>
        }
      />

      {loading && <LoadingState label="Loading tasks..." />}
      {error && <ApiErrorState error={error} onRetry={retry} />}

      {tasks &&
        (tasks.length === 0 ? (
          <EmptyState
            title="No tasks yet"
            description="Create a task to keep track of your follow-ups."
          />
        ) : (
          <div className="flex flex-col gap-3">
            {tasks.map((task, index) => {
              const displayStatus = statusOverrides[task.id] ?? task.status
              return (
              <Reveal key={task.id} delayMs={Math.min(index * 30, 300)}>
                <Card className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <input
                      type="checkbox"
                      checked={displayStatus === 'completed'}
                      onChange={() => handleToggle(task)}
                      className="mt-1 size-4"
                    />
                    <div>
                      <p
                        className={`text-sm font-medium ${displayStatus === 'completed' ? 'text-charcoal-400 line-through' : 'text-charcoal-900'}`}
                      >
                        {task.title}
                      </p>
                      {task.description && (
                        <p className="mt-0.5 text-xs text-charcoal-500">
                          {task.description}
                        </p>
                      )}
                      {task.dueDate && (
                        <p className="mt-0.5 text-xs text-charcoal-500">
                          Due {formatDate(task.dueDate)}
                        </p>
                      )}
                    </div>
                  </div>
                  <Badge
                    variant={
                      task.priority === 'high'
                        ? 'danger'
                        : task.priority === 'low'
                          ? 'neutral'
                          : 'warning'
                    }
                  >
                    {formatStatusLabel(task.priority)}
                  </Badge>
                </Card>
              </Reveal>
              )
            })}
          </div>
        ))}

      <Modal open={isModalOpen} onClose={() => setIsModalOpen(false)} title="New Task">
        <form className="flex flex-col gap-4" onSubmit={handleSubmit} noValidate>
          <Input
            id="title"
            label="Title"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
          <Textarea
            id="description-optional"
            label="Description (optional)"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
          <div className="grid grid-cols-2 gap-4">
            <Select
              id="priority"
              label="Priority"
              value={priority}
              onChange={(e) => setPriority(e.target.value)}
            >
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </Select>
            <Input
              id="due-date-optional"
              label="Due Date (optional)"
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
            />
          </div>
          <div className="mt-1 flex justify-end gap-3">
            <Button
              type="button"
              variant="outline"
              onClick={() => setIsModalOpen(false)}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button type="submit" loading={isSubmitting}>
              {isSubmitting ? 'Creating…' : 'Create Task'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
