const express = require('express')
const router = express.Router()
const supabase = require('../services/supabase')
const { embedVendors } = require('../services/agentClient')

router.get('/', async (req, res, next) => {
  try {
    const { category, location, budget_min, budget_max } = req.query
    let q = supabase.from('vendors').select('*').eq('is_active', true).order('rating', { ascending: false })
    if (category) q = q.eq('category', category)
    if (location) q = q.ilike('location', `%${location}%`)
    if (budget_min) q = q.lte('budget_min', +budget_min)
    if (budget_max) q = q.gte('budget_max', +budget_max)
    const { data, error } = await q
    if (error) throw error
    res.json({ success: true, data: { vendors: data } })
  } catch (err) { next(err) }
})

router.post('/', async (req, res, next) => {
  try {
    const { data, error } = await supabase.from('vendors').insert(req.body).select().single()
    if (error) throw error
    embedVendors([data]).catch(console.error)
    res.json({ success: true, data: { vendor: data } })
  } catch (err) { next(err) }
})

router.put('/:id', async (req, res, next) => {
  try {
    const { data, error } = await supabase.from('vendors').update(req.body).eq('vendor_id', req.params.id).select().single()
    if (error) throw error
    embedVendors([data]).catch(console.error)
    res.json({ success: true, data: { vendor: data } })
  } catch (err) { next(err) }
})

router.delete('/:id', async (req, res, next) => {
  try {
    await supabase.from('vendors').update({ is_active: false }).eq('vendor_id', req.params.id)
    res.json({ success: true })
  } catch (err) { next(err) }
})

module.exports = router
