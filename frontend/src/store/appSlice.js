import { createSlice, createAsyncThunk } from '@reduxjs/toolkit'
import { approvalsApi, analyticsApi } from '../services/api.js'

export const fetchApprovals = createAsyncThunk('app/fetchApprovals', async (params) => {
  const res = await approvalsApi.getApprovals(params)
  return res.data.approvals
})
export const approveAction = createAsyncThunk('app/approve', async (id) => {
  const res = await approvalsApi.approve(id)
  return res.data.approval
})
export const rejectAction = createAsyncThunk('app/reject', async (id) => {
  const res = await approvalsApi.reject(id)
  return res.data.approval
})
export const fetchStats = createAsyncThunk('app/fetchStats', async () => {
  const res = await analyticsApi.getStats()
  return res.data.stats
})

const appSlice = createSlice({
  name: 'app',
  initialState: { approvals: [], stats: null, loading: false, error: null },
  reducers: {},
  extraReducers: (b) => {
    b.addCase(fetchApprovals.fulfilled, (s, a) => { s.approvals = a.payload })
    b.addCase(approveAction.fulfilled, (s, a) => {
      s.approvals = s.approvals.filter(x => x.approval_id !== a.payload.approval_id)
    })
    b.addCase(rejectAction.fulfilled, (s, a) => {
      s.approvals = s.approvals.filter(x => x.approval_id !== a.payload.approval_id)
    })
    b.addCase(fetchStats.pending, (s) => { s.loading = true })
    b.addCase(fetchStats.fulfilled, (s, a) => { s.loading = false; s.stats = a.payload })
    b.addCase(fetchStats.rejected, (s) => { s.loading = false })
  },
})

export default appSlice.reducer
