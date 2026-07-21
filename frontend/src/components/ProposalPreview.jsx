import { useDispatch } from 'react-redux'
import { approveAction, rejectAction } from '../store/appSlice.js'
import { ExclamationTriangleIcon, DocumentArrowDownIcon, CheckIcon, XMarkIcon } from '@heroicons/react/24/outline'
import toast from 'react-hot-toast'

function fmt(n) {
  if (!n) return '—'
  const v = Number(n)
  if (v >= 10_000_000) return `₹${(v/10_000_000).toFixed(1)}Cr`
  if (v >= 100_000) return `₹${(v/100_000).toFixed(1)}L`
  if (v >= 1000) return `₹${(v/1000).toFixed(0)}K`
  return `₹${v.toLocaleString('en-IN')}`
}

const CAT_ICONS = {
  photography: '📸', catering: '🍽️', decoration: '🌸', music: '🎵',
  makeup: '💄', transport: '🚌', venue: '🏰', other: '✨',
}

export default function ProposalPreview({ proposal, leadName, approvalId }) {
  const dispatch = useDispatch()

  if (!proposal) return (
    <div className="card p-8 text-center">
      <p className="text-4xl mb-3">📋</p>
      <p className="font-medium text-gray-600">No proposal yet</p>
      <p className="text-sm text-gray-400 mt-1">AI will generate one once the profile is complete</p>
    </div>
  )

  const c = proposal.content_json || {}
  const isFlagged = proposal.status === 'flagged'
  const isDraft = proposal.status === 'draft' || isFlagged
  const isSent = proposal.status === 'sent'

  const handleApprove = async () => {
    if (!approvalId) return toast.error('No pending approval found')
    try {
      await dispatch(approveAction(approvalId)).unwrap()
      toast.success('Proposal approved and sent! 🎉')
    } catch {
      toast.error('Approval failed')
    }
  }

  const handleReject = async () => {
    if (!approvalId) return
    try {
      await dispatch(rejectAction(approvalId)).unwrap()
      toast('Proposal rejected')
    } catch {
      toast.error('Rejection failed')
    }
  }

  return (
    <div className="card overflow-hidden">
      {/* Header */}
      <div className="bg-gradient-to-br from-rose-600 via-rose-600 to-pink-700 px-5 py-5 text-white">
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="font-bold text-lg leading-tight">{c.title || 'Wedding Proposal'}</p>
            {leadName && <p className="text-rose-200 text-sm mt-1">Crafted for {leadName}</p>}
          </div>
          <span className={`badge text-xs font-semibold flex-shrink-0 mt-1 ${
            isSent ? 'bg-green-100 text-green-800'
            : isFlagged ? 'bg-yellow-100 text-yellow-800'
            : 'bg-white/20 text-white border border-white/30'}`}>
            {isSent ? '✓ Sent' : isFlagged ? '⚠ Flagged' : '◦ Draft'}
          </span>
        </div>
        {(c.budget_breakdown?.total_min || c.budget_breakdown?.total_max) && (
          <div className="mt-3 pt-3 border-t border-white/20 flex gap-6">
            <div>
              <p className="text-xs text-rose-300">Min. Estimate</p>
              <p className="font-bold text-lg">{fmt(c.budget_breakdown?.total_min)}</p>
            </div>
            <div>
              <p className="text-xs text-rose-300">Max. Estimate</p>
              <p className="font-bold text-lg">{fmt(c.budget_breakdown?.total_max)}</p>
            </div>
          </div>
        )}
      </div>

      <div className="p-5 space-y-5">
        {/* Flag warning */}
        {isFlagged && (
          <div className="flex gap-3 p-3 bg-yellow-50 border border-yellow-200 rounded-xl">
            <ExclamationTriangleIcon className="w-5 h-5 text-yellow-600 flex-shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-yellow-800">Price Deviation Detected</p>
              <p className="text-xs text-yellow-700 mt-0.5">{proposal.flag_reason}</p>
            </div>
          </div>
        )}

        {/* Summary */}
        {c.summary && (
          <p className="text-sm text-gray-600 leading-relaxed border-l-2 border-rose-200 pl-3 italic">
            {c.summary}
          </p>
        )}

        {/* Recommended Vendors */}
        {c.recommended_vendors?.length > 0 && (
          <div>
            <h4 className="text-sm font-semibold text-gray-900 mb-3 flex items-center gap-1.5">
              <span>🏅</span> Recommended Vendors
            </h4>
            <div className="space-y-2">
              {c.recommended_vendors.map((v, i) => (
                <div key={i} className="flex items-center gap-3 p-3 bg-gray-50 rounded-xl">
                  <span className="text-lg flex-shrink-0">
                    {CAT_ICONS[v.category] || '✨'}
                  </span>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-gray-900 truncate">{v.vendor_name}</p>
                    <p className="text-xs text-gray-500 capitalize">{v.category}</p>
                  </div>
                  <p className="text-sm font-bold text-rose-700 flex-shrink-0">{fmt(v.estimated_price)}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Next Steps */}
        {c.next_steps?.length > 0 && (
          <div>
            <h4 className="text-sm font-semibold text-gray-900 mb-3 flex items-center gap-1.5">
              <span>📌</span> Next Steps
            </h4>
            <div className="space-y-2">
              {c.next_steps.map((s, i) => (
                <div key={i} className="flex gap-2.5 text-sm text-gray-600">
                  <span className="w-5 h-5 rounded-full bg-rose-100 text-rose-600 font-bold text-xs flex items-center justify-center flex-shrink-0 mt-0.5">{i + 1}</span>
                  {s}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Actions */}
        <div className="flex gap-2 pt-3 border-t border-gray-100">
          {proposal.pdf_url && (
            <a href={proposal.pdf_url} target="_blank" rel="noreferrer"
              className="btn-secondary flex items-center gap-1.5 text-xs">
              <DocumentArrowDownIcon className="w-4 h-4" /> PDF
            </a>
          )}
          {isDraft && approvalId && (
            <>
              <button onClick={handleApprove}
                className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 bg-rose-600 hover:bg-rose-700 text-white text-sm font-semibold rounded-xl transition-colors">
                <CheckIcon className="w-4 h-4" /> Approve & Send
              </button>
              <button onClick={handleReject}
                className="px-3 py-2 bg-gray-100 hover:bg-red-50 text-gray-600 hover:text-red-600 text-sm rounded-xl transition-colors">
                <XMarkIcon className="w-4 h-4" />
              </button>
            </>
          )}
          {isSent && (
            <div className="flex items-center gap-2 text-sm text-green-600 font-medium">
              <CheckIcon className="w-4 h-4" /> Sent to client via WhatsApp
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
