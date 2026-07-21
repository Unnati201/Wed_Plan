import { useEffect, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { fetchVendors, createVendor, updateVendor, deleteVendor } from '../store/vendorsSlice.js'
import VendorForm from '../components/VendorForm.jsx'
import { PlusIcon, PencilIcon, TrashIcon, MapPinIcon, CurrencyRupeeIcon } from '@heroicons/react/24/outline'
import toast from 'react-hot-toast'

const CATS = ['all','photography','catering','decoration','music','makeup','transport','other']

const CAT_META = {
  photography: { icon: '📸', color: 'bg-violet-100 text-violet-700' },
  catering:    { icon: '🍽️',  color: 'bg-amber-100 text-amber-700' },
  decoration:  { icon: '🌸',  color: 'bg-rose-100 text-rose-700' },
  music:       { icon: '🎵',  color: 'bg-blue-100 text-blue-700' },
  makeup:      { icon: '💄',  color: 'bg-pink-100 text-pink-700' },
  transport:   { icon: '🚌',  color: 'bg-green-100 text-green-700' },
  other:       { icon: '🏢',  color: 'bg-gray-100 text-gray-600' },
}

function Stars({ rating }) {
  const full = Math.round(rating || 0)
  return (
    <span className="flex items-center gap-0.5">
      {[1,2,3,4,5].map(i => (
        <span key={i} className={`text-sm ${i <= full ? 'text-amber-400' : 'text-gray-200'}`}>★</span>
      ))}
      {rating > 0 && <span className="text-xs text-gray-400 ml-1">{Number(rating).toFixed(1)}</span>}
    </span>
  )
}

function fmt(n) {
  if (!n) return '—'
  const v = Number(n)
  if (v >= 10_000_000) return `₹${(v/10_000_000).toFixed(1)}Cr`
  if (v >= 100_000) return `₹${(v/100_000).toFixed(1)}L`
  if (v >= 1000) return `₹${(v/1000).toFixed(0)}K`
  return `₹${v}`
}

function VendorCard({ vendor, onEdit, onDelete }) {
  const meta = CAT_META[vendor.category] || CAT_META.other
  return (
    <div className="card p-4 hover:shadow-md hover:border-rose-100 transition-all duration-200 group">
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-3 flex-1 min-w-0">
          <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-lg flex-shrink-0 ${meta.color}`}>
            {meta.icon}
          </div>
          <div className="min-w-0">
            <p className="font-semibold text-gray-900 truncate group-hover:text-rose-700 transition-colors">{vendor.name}</p>
            <p className="text-xs text-gray-500 capitalize mt-0.5">{vendor.category}</p>
          </div>
        </div>
        <div className="flex gap-1 flex-shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
          <button onClick={() => onEdit(vendor)} className="p-1.5 hover:bg-gray-100 rounded-lg" title="Edit">
            <PencilIcon className="w-3.5 h-3.5 text-gray-400" />
          </button>
          <button onClick={() => onDelete(vendor)} className="p-1.5 hover:bg-red-50 rounded-lg" title="Delete">
            <TrashIcon className="w-3.5 h-3.5 text-red-400" />
          </button>
        </div>
      </div>

      <div className="mt-3 space-y-2">
        <Stars rating={vendor.rating} />

        <div className="flex items-center gap-1.5 text-xs text-gray-500">
          <MapPinIcon className="w-3.5 h-3.5 text-gray-400" />
          {vendor.location || 'Location not set'}
        </div>

        <div className="flex items-center gap-1.5 text-xs font-semibold text-gray-700">
          <CurrencyRupeeIcon className="w-3.5 h-3.5 text-rose-400" />
          {fmt(vendor.budget_min)} – {fmt(vendor.budget_max)}
        </div>

        {vendor.style_tags?.length > 0 && (
          <div className="flex gap-1 flex-wrap pt-1">
            {vendor.style_tags.map(s => (
              <span key={s} className="badge bg-rose-50 text-rose-600 text-[10px] capitalize">{s}</span>
            ))}
          </div>
        )}
      </div>

      {vendor.pinecone_synced_at && (
        <div className="mt-3 pt-2.5 border-t border-gray-50">
          <span className="text-[10px] text-green-600 font-medium flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-green-500 inline-block" />
            Indexed in AI
          </span>
        </div>
      )}
    </div>
  )
}

export default function Vendors() {
  const dispatch = useDispatch()
  const { items, loading } = useSelector(s => s.vendors)
  const [cat, setCat] = useState('all')
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState(null)
  const [deleting, setDeleting] = useState(null)

  useEffect(() => { dispatch(fetchVendors()) }, [dispatch])

  const filtered = cat === 'all' ? items : items.filter(v => v.category === cat)

  const handleSave = async (data) => {
    try {
      if (editing) {
        await dispatch(updateVendor({ id: editing.vendor_id, data })).unwrap()
        toast.success('Vendor updated')
      } else {
        await dispatch(createVendor(data)).unwrap()
        toast.success('Vendor added & indexed in AI 🎉')
      }
      setShowForm(false)
      setEditing(null)
    } catch (e) {
      toast.error(e?.message || 'Save failed')
    }
  }

  const handleDelete = async (id) => {
    try {
      await dispatch(deleteVendor(id)).unwrap()
      toast.success('Vendor removed')
    } catch {
      toast.error('Delete failed')
    }
    setDeleting(null)
  }

  const catCounts = CATS.reduce((acc, c) => {
    acc[c] = c === 'all' ? items.length : items.filter(v => v.category === c).length
    return acc
  }, {})

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Vendor Catalog</h1>
          <p className="text-sm text-gray-500 mt-0.5">{items.length} vendors · AI-indexed for smart matching</p>
        </div>
        <button onClick={() => { setEditing(null); setShowForm(true) }} className="btn-primary flex items-center gap-1.5">
          <PlusIcon className="w-4 h-4" /> Add Vendor
        </button>
      </div>

      {/* Category tabs */}
      <div className="flex gap-1.5 overflow-x-auto pb-1 scrollbar-thin">
        {CATS.map(c => {
          const count = catCounts[c] || 0
          const meta = CAT_META[c]
          return (
            <button key={c} onClick={() => setCat(c)}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all duration-150 flex items-center gap-1.5
                ${cat === c
                  ? 'bg-rose-600 text-white shadow-sm shadow-rose-200'
                  : 'bg-white text-gray-600 border border-gray-200 hover:border-rose-300 hover:text-rose-600'
                }`}>
              {meta && <span>{meta.icon}</span>}
              {c.charAt(0).toUpperCase() + c.slice(1)}
              {count > 0 && <span className={`text-[10px] rounded-full px-1.5 py-0.5 font-bold ${cat === c ? 'bg-white/20 text-white' : 'bg-gray-100 text-gray-500'}`}>{count}</span>}
            </button>
          )
        })}
      </div>

      {loading ? (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[...Array(6)].map((_, i) => <div key={i} className="card h-36 animate-pulse bg-gray-50" />)}
        </div>
      ) : filtered.length === 0 ? (
        <div className="card text-center py-20">
          <p className="text-4xl mb-3">🏢</p>
          <p className="font-semibold text-gray-600">No vendors in this category</p>
          <button onClick={() => { setEditing(null); setShowForm(true) }}
            className="mt-4 btn-primary text-sm">Add First Vendor</button>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map(v => (
            <VendorCard key={v.vendor_id} vendor={v}
              onEdit={v => { setEditing(v); setShowForm(true) }}
              onDelete={v => setDeleting(v)} />
          ))}
        </div>
      )}

      {showForm && (
        <VendorForm vendor={editing} onSave={handleSave} onClose={() => { setShowForm(false); setEditing(null) }} />
      )}

      {deleting && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm">
          <div className="bg-white rounded-2xl p-6 max-w-sm w-full shadow-xl">
            <div className="w-12 h-12 rounded-full bg-red-100 flex items-center justify-center mx-auto mb-4">
              <TrashIcon className="w-6 h-6 text-red-500" />
            </div>
            <h3 className="font-semibold text-gray-900 text-center mb-1">Remove Vendor?</h3>
            <p className="text-sm text-gray-500 text-center mb-5">{deleting.name} will be removed from the catalog and AI index.</p>
            <div className="flex gap-2">
              <button onClick={() => handleDelete(deleting.vendor_id)} className="btn-danger flex-1">Yes, Remove</button>
              <button onClick={() => setDeleting(null)} className="btn-secondary flex-1">Cancel</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
