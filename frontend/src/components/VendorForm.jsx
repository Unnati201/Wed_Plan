import { useState } from 'react'
import { XMarkIcon } from '@heroicons/react/24/outline'

const CATEGORIES = ['photography', 'catering', 'decoration', 'music', 'makeup', 'transport', 'other']
const STYLES = ['luxury', 'traditional', 'boho', 'destination', 'rustic', 'outdoor', 'floral']

export default function VendorForm({ vendor, onSave, onClose }) {
  const [form, setForm] = useState({
    name: vendor?.name || '',
    category: vendor?.category || 'photography',
    style_tags: vendor?.style_tags || [],
    budget_min: vendor?.budget_min || '',
    budget_max: vendor?.budget_max || '',
    location: vendor?.location || '',
    phone: vendor?.phone || '',
    email: vendor?.email || '',
    rating: vendor?.rating || 0,
  })
  const [errors, setErrors] = useState({})
  const [loading, setLoading] = useState(false)

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }))
  const toggleStyle = (s) => set('style_tags', form.style_tags.includes(s)
    ? form.style_tags.filter(x => x !== s)
    : [...form.style_tags, s])

  const validate = () => {
    const e = {}
    if (!form.name.trim()) e.name = 'Name is required'
    if (form.budget_max && form.budget_min && +form.budget_max < +form.budget_min) e.budget = 'Max must be ≥ Min'
    if (form.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) e.email = 'Invalid email'
    setErrors(e)
    return !Object.keys(e).length
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!validate()) return
    setLoading(true)
    await onSave({ ...form, budget_min: +form.budget_min || 0, budget_max: +form.budget_max || 999999 })
    setLoading(false)
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-md max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
          <h2 className="font-semibold text-gray-900">{vendor ? 'Edit Vendor' : 'Add Vendor'}</h2>
          <button onClick={onClose}><XMarkIcon className="w-5 h-5 text-gray-400 hover:text-gray-600" /></button>
        </div>
        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div>
            <label className="label">Vendor Name *</label>
            <input className="input" value={form.name} onChange={e => set('name', e.target.value)} placeholder="Royal Moments Photography" />
            {errors.name && <p className="text-xs text-red-500 mt-1">{errors.name}</p>}
          </div>
          <div>
            <label className="label">Category</label>
            <select className="input" value={form.category} onChange={e => set('category', e.target.value)}>
              {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div>
            <label className="label">Style Tags</label>
            <div className="flex flex-wrap gap-2">
              {STYLES.map(s => (
                <button type="button" key={s} onClick={() => toggleStyle(s)}
                  className={`px-2.5 py-1 rounded-full text-xs border transition-colors ${form.style_tags.includes(s) ? 'bg-rose-600 text-white border-rose-600' : 'border-gray-300 text-gray-600 hover:border-rose-400'}`}>
                  {s}
                </button>
              ))}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Budget Min (₹)</label>
              <input className="input" type="number" value={form.budget_min} onChange={e => set('budget_min', e.target.value)} placeholder="25000" />
            </div>
            <div>
              <label className="label">Budget Max (₹)</label>
              <input className="input" type="number" value={form.budget_max} onChange={e => set('budget_max', e.target.value)} placeholder="150000" />
            </div>
          </div>
          {errors.budget && <p className="text-xs text-red-500">{errors.budget}</p>}
          <div>
            <label className="label">Location</label>
            <input className="input" value={form.location} onChange={e => set('location', e.target.value)} placeholder="Mumbai" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Phone</label>
              <input className="input" value={form.phone} onChange={e => set('phone', e.target.value)} placeholder="+919876543210" />
            </div>
            <div>
              <label className="label">Email</label>
              <input className="input" value={form.email} onChange={e => set('email', e.target.value)} placeholder="vendor@example.com" />
              {errors.email && <p className="text-xs text-red-500 mt-1">{errors.email}</p>}
            </div>
          </div>
          <div>
            <label className="label">Rating (0–5)</label>
            <div className="flex gap-1">
              {[1,2,3,4,5].map(n => (
                <button type="button" key={n} onClick={() => set('rating', n)}
                  className={`text-xl transition-transform hover:scale-110 ${n <= form.rating ? 'text-amber-400' : 'text-gray-200'}`}>★</button>
              ))}
            </div>
          </div>
          <div className="flex gap-2 pt-2">
            <button type="submit" disabled={loading} className="btn-primary flex-1">
              {loading ? 'Saving…' : vendor ? 'Update Vendor' : 'Add Vendor'}
            </button>
            <button type="button" onClick={onClose} className="btn-secondary">Cancel</button>
          </div>
        </form>
      </div>
    </div>
  )
}
