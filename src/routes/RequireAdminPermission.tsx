import type { ReactNode } from 'react'
import { useAuth } from '../context/AuthContext'
import { AccessDeniedState } from '../components/admin/AccessDeniedState'

interface RequireAdminPermissionProps {
  permission: string
  children: ReactNode
}

/**
 * Client-side mirror of the server's requirePermission gate. The server
 * endpoint behind this page already enforces the same permission — this
 * wrapper only stops a logged-in-but-unauthorized admin from seeing a
 * broken/forbidden page flash, by checking first and rendering a clear
 * "Access denied" state instead. It is never the actual security boundary.
 */
export function RequireAdminPermission({ permission, children }: RequireAdminPermissionProps) {
  const { hasPermission } = useAuth()
  if (!hasPermission(permission)) {
    return <AccessDeniedState permission={permission} />
  }
  return <>{children}</>
}
