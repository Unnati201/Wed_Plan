import { createSlice, createAsyncThunk } from '@reduxjs/toolkit'
import { leadsApi } from '../services/api.js'

export const fetchLeads = createAsyncThunk('leads/fetchAll', async (params) => {
  const res = await leadsApi.getLeads(params)
  return res.data
})

export const fetchLead = createAsyncThunk('leads/fetchOne', async (id) => {
  const res = await leadsApi.getLead(id)
  return res.data
})

export const updateLeadStatus = createAsyncThunk('leads/updateStatus', async ({ id, status }) => {
  const res = await leadsApi.updateStatus(id, status)
  return res.data.lead
})

const leadsSlice = createSlice({
  name: 'leads',
  initialState: { items: [], total: 0, current: null, loading: false, error: null },
  reducers: {
    clearCurrent: (state) => { state.current = null },
  },
  extraReducers: (b) => {
    b.addCase(fetchLeads.pending, (s) => { s.loading = true; s.error = null })
    b.addCase(fetchLeads.fulfilled, (s, a) => { s.loading = false; s.items = a.payload.leads; s.total = a.payload.total })
    b.addCase(fetchLeads.rejected, (s, a) => { s.loading = false; s.error = a.error.message })
    b.addCase(fetchLead.pending, (s) => { s.loading = true })
    b.addCase(fetchLead.fulfilled, (s, a) => { s.loading = false; s.current = a.payload })
    b.addCase(fetchLead.rejected, (s, a) => { s.loading = false; s.error = a.error.message })
    b.addCase(updateLeadStatus.fulfilled, (s, a) => {
      const idx = s.items.findIndex(l => l.lead_id === a.payload.lead_id)
      if (idx !== -1) s.items[idx] = { ...s.items[idx], ...a.payload }
      if (s.current?.lead?.lead_id === a.payload.lead_id) s.current.lead = { ...s.current.lead, ...a.payload }
    })
  },
})

export const { clearCurrent } = leadsSlice.actions
export default leadsSlice.reducer
