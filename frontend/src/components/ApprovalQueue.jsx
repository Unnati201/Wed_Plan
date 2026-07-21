import { useDispatch, useSelector } from 'react-redux'
import { approveAction, rejectAction } from '../store/appSlice.js'
import { CheckIcon, XMarkIcon, ClockIcon, DocumentTextIcon, UserIcon } from '@heroicons/react/24/outline'
import { formatDistanceToNow, differenceInHours } from 'date-fns'
import toast from 'react-hot-toast'

const ACTION_META = {
  send_proposal:   { label: 'Send Proposal', color: 'border-l-rose-500', icon: '📋' },
  confirm_booking: { label: 'Confirm Booking', color: 'border-l-green-500', icon: '✅' },
  escalate_to_human: { label: 'Human Review Required', color: 'border-l-amber-400', icon: '🚨' },
}

function Countdown({ expiresAt }) {
  if (!expiresAt) return null
  const hours = differenceInHours(new Date(expiresAt), new Date())
  const urgent = hours < 4
  return (
    <span className={`flex items-center gap-1 text-[11px] font-medium ${urgent ? 'text-red-500' : 'text-gray-400'}`}>
      <ClockIcon className="w-3 h-3" />
      {hours > 0 ? `${hours}h left` : 'Expiring'}
    </span>
  )
}

export default function ApprovalQueue({ compact = false }) {
  const dispatch = useDispatch()
  const approvals = useSelector(s => s.app.approvals)

  const handleApprove = async (id, clientName) => {
    try {
      await dispatch(approveAction(id)).unwrap()
      toast.success(`Proposal approved for ${clientName || 'client'} ✓`)
    } catch {
      toast.error('Approval failed')
    }
  }

  const handleReject = async (id) => {
    try {
      await dispatch(rejectAction(id)).unwrap()
      toast.error('Action rejected')
    } catch {
      toast.error('Rejection failed')
    }
  }

  if (!approvals.length) return (
    <div className="flex flex-col items-center py-10 text-gray-400">
      <div className="w-12 h-12 rounded-full bg-green-100 flex items-center justify-center mb-3">
        <CheckIcon className="w-6 h-6 text-green-500" />
      </div>
      <p className="text-sm font-medium text-gray-500">All caught up!</p>
      <p className="text-xs text-gray-400 mt-1">No pending approvals</p>
    </div>
  )

  return (
    <div className="space-y-3">
      {approvals.map(a => {
        const meta = ACTION_META[a.action_type] || { label: a.action_type, color: 'border-l-gray-400', icon: '📌' }
        const clientName = a.leads?.sender_name
        return (
          <div key={a.approval_id}
            className={`rounded-xl border-l-4 border border-gray-100 bg-white shadow-sm p-4 ${meta.color}`}>
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-start gap-3">
                <span className="text-xl flex-shrink-0 mt-0.5">{meta.icon}</span>
                <div>
                  <p className="text-sm font-semibold text-gray-800">{meta.label}</p>
                  {clientName && (
                    <p className="text-xs text-gray-500 mt-0.5 flex items-center gap-1">
                      <UserIcon className="w-3 h-3" /> {clientName}
                    </p>
                  )}
                  {!compact && a.requested_at && (
                    <p className="text-[11px] text-gray-400 mt-1">
                      {formatDistanceToNow(new Date(a.requested_at), { addSuffix: true })}
                    </p>
                  )}
                </div>
              </div>
              <Countdown expiresAt={a.expires_at} />
            </div>
            <div className="flex gap-2 mt-3">
              <button
                onClick={() => handleApprove(a.approval_id, clientName)}
                className="flex-1 flex items-center justify-center gap-1.5 px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold rounded-lg transition-colors shadow-sm">
                <CheckIcon className="w-3.5 h-3.5" /> Approve & Send
              </button>
              <button
                onClick={() => handleReject(a.approval_id)}
                className="px-3 py-1.5 bg-gray-100 hover:bg-red-50 text-gray-600 hover:text-red-600 text-xs font-medium rounded-lg transition-colors">
                <XMarkIcon className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )
      })}
    </div>
  )
}
