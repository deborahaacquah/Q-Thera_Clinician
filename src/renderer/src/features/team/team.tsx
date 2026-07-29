import { useState, type ChangeEvent } from 'react'
import { Check, ShieldCheck, Users } from 'lucide-react'
import { useTeam, useUpdateRole, useSetMemberActive } from '../../hooks/queries'
import { ErrorState, LoadingSkeleton, EmptyState } from '../../components/feedback/states'
import { PageHeader, StatusPill } from '../../components/common/primitives'
import { ConfirmationDialog } from '../../components/common/modal'
import { useToast } from '../../components/common/toast'
import { useAuthStore } from '../../stores/auth-store'
import { CLINICAL_ROLES, labelFor, type ClinicalRole } from '@shared/domain/enums'
import { PERMISSIONS, PERMISSION_LABELS, ROLE_PERMISSIONS } from '@shared/domain/permissions'
import type { TeamMember } from '@shared/domain/models'

export function TeamPage() {
  const can = useAuthStore((state) => state.can)
  const { data, isLoading, error, refetch } = useTeam()
  const updateRole = useUpdateRole()
  const setActive = useSetMemberActive()
  const { notify } = useToast()

  const [pendingMember, setPendingMember] = useState<TeamMember | null>(null)

  const canManageTeam = can('manage_team')

  if (!can('view_patients')) {
    return (
      <div>
        <PageHeader title="Team" />
        <EmptyState
          title="You do not have access to the team directory"
          description="Team information is only visible to roles with patient access."
          icon={<Users className="h-8 w-8" aria-hidden />}
        />
      </div>
    )
  }

  const handleRoleChange = async (member: TeamMember, event: ChangeEvent<HTMLSelectElement>) => {
    const role = event.target.value as ClinicalRole
    try {
      await updateRole.mutateAsync({ memberId: member.id, role })
      notify('success', 'Role updated', `${member.firstName} ${member.lastName} is now ${labelFor(role)}.`)
    } catch (err) {
      notify('error', 'Could not update role', err instanceof Error ? err.message : undefined)
    }
  }

  const confirmSetActive = async () => {
    if (!pendingMember) return
    const member = pendingMember
    const nextActive = member.status !== 'active'
    try {
      await setActive.mutateAsync({ memberId: member.id, active: nextActive })
      notify(
        'success',
        nextActive ? 'Member activated' : 'Member deactivated',
        `${member.firstName} ${member.lastName} was ${nextActive ? 'activated' : 'deactivated'}.`
      )
    } catch (err) {
      notify('error', 'Could not update member', err instanceof Error ? err.message : undefined)
    }
  }

  return (
    <div>
      <PageHeader title="Team" subtitle="Manage clinical team members, roles and access." />

      {isLoading && <LoadingSkeleton rows={5} />}
      {error && <ErrorState error={error} onRetry={() => refetch()} />}

      {data && (
        <div className="space-y-6">
          <section className="qt-card overflow-x-auto p-0">
            <table className="w-full border-collapse">
              <thead>
                <tr className="border-b border-line">
                  <th className="qt-th">Member</th>
                  <th className="qt-th">Role</th>
                  <th className="qt-th">Assigned patients</th>
                  <th className="qt-th">2FA</th>
                  <th className="qt-th">Status</th>
                  {canManageTeam && <th className="qt-th">Actions</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {data.map((member) => {
                  const isActive = member.status === 'active'
                  return (
                    <tr key={member.id}>
                      <td className="qt-td">
                        <p className="font-medium text-ink-heading">
                          {member.firstName} {member.lastName}
                        </p>
                        <p className="text-xs text-ink-muted">{member.title}</p>
                        <p className="text-xs text-ink-muted">{member.email}</p>
                      </td>
                      <td className="qt-td">
                        <label className="sr-only" htmlFor={`role-${member.id}`}>
                          Role for {member.firstName} {member.lastName}
                        </label>
                        <select
                          id={`role-${member.id}`}
                          className="qt-input"
                          value={member.role}
                          disabled={!canManageTeam || updateRole.isPending}
                          onChange={(event) => handleRoleChange(member, event)}
                        >
                          {CLINICAL_ROLES.map((role) => (
                            <option key={role} value={role}>
                              {labelFor(role)}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="qt-td tabular">{member.assignedPatientCount}</td>
                      <td className="qt-td">
                        {member.twoFactorEnabled ? (
                          <StatusPill tone="positive" label="Enabled" />
                        ) : (
                          <StatusPill tone="neutral" label="Disabled" />
                        )}
                      </td>
                      <td className="qt-td">
                        <StatusPill status={member.status} />
                      </td>
                      {canManageTeam && (
                        <td className="qt-td">
                          <button
                            className={isActive ? 'qt-btn-secondary' : 'qt-btn-primary'}
                            disabled={setActive.isPending}
                            onClick={() => setPendingMember(member)}
                          >
                            {isActive ? 'Deactivate' : 'Activate'}
                          </button>
                        </td>
                      )}
                    </tr>
                  )
                })}
                {data.length === 0 && (
                  <tr>
                    <td className="qt-td text-ink-muted" colSpan={canManageTeam ? 6 : 5}>
                      No team members found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </section>

          <section className="qt-card p-5">
            <div className="mb-3 flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-brand-primary" aria-hidden />
              <h2 className="text-base font-semibold text-ink-heading">Role permissions</h2>
            </div>
            <p className="mb-4 text-xs text-ink-muted">
              Permissions are enforced in the main process, not just the interface. Hiding a control in the UI does
              not grant or remove access on its own.
            </p>
            <div className="overflow-x-auto">
              <table className="w-full border-collapse">
                <thead>
                  <tr className="border-b border-line">
                    <th className="qt-th">Permission</th>
                    {CLINICAL_ROLES.map((role) => (
                      <th key={role} className="qt-th text-center">
                        {labelFor(role)}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {PERMISSIONS.map((permission) => (
                    <tr key={permission}>
                      <td className="qt-td font-medium text-ink-heading">{PERMISSION_LABELS[permission]}</td>
                      {CLINICAL_ROLES.map((role) => (
                        <td key={role} className="qt-td text-center">
                          {ROLE_PERMISSIONS[role].includes(permission) ? (
                            <Check className="mx-auto h-4 w-4 text-clinical-green" aria-label="Granted" />
                          ) : (
                            <span className="text-ink-muted" aria-label="Not granted">
                              —
                            </span>
                          )}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      <ConfirmationDialog
        open={pendingMember !== null}
        onOpenChange={(open) => {
          if (!open) setPendingMember(null)
        }}
        title={pendingMember?.status === 'active' ? 'Deactivate team member' : 'Activate team member'}
        message={
          pendingMember
            ? pendingMember.status === 'active'
              ? `Deactivate ${pendingMember.firstName} ${pendingMember.lastName}? They will lose access until reactivated.`
              : `Activate ${pendingMember.firstName} ${pendingMember.lastName}? They will regain access to the workspace.`
            : ''
        }
        confirmLabel={pendingMember?.status === 'active' ? 'Deactivate' : 'Activate'}
        destructive={pendingMember?.status === 'active'}
        onConfirm={confirmSetActive}
      />
    </div>
  )
}
