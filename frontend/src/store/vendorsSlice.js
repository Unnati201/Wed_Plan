import { createSlice, createAsyncThunk } from '@reduxjs/toolkit'
import { vendorsApi } from '../services/api.js'

export const fetchVendors = createAsyncThunk('vendors/fetchAll', async (params) => {
  const res = await vendorsApi.getVendors(params)
  return res.data.vendors
})
export const createVendor = createAsyncThunk('vendors/create', async (data) => {
  const res = await vendorsApi.createVendor(data)
  return res.data.vendor
})
export const updateVendor = createAsyncThunk('vendors/update', async ({ id, data }) => {
  const res = await vendorsApi.updateVendor(id, data)
  return res.data.vendor
})
export const deleteVendor = createAsyncThunk('vendors/delete', async (id) => {
  await vendorsApi.deleteVendor(id)
  return id
})

const vendorsSlice = createSlice({
  name: 'vendors',
  initialState: { items: [], loading: false, error: null },
  reducers: {},
  extraReducers: (b) => {
    b.addCase(fetchVendors.pending, (s) => { s.loading = true })
    b.addCase(fetchVendors.fulfilled, (s, a) => { s.loading = false; s.items = a.payload })
    b.addCase(fetchVendors.rejected, (s, a) => { s.loading = false; s.error = a.error.message })
    b.addCase(createVendor.fulfilled, (s, a) => { s.items.unshift(a.payload) })
    b.addCase(updateVendor.fulfilled, (s, a) => {
      const i = s.items.findIndex(v => v.vendor_id === a.payload.vendor_id)
      if (i !== -1) s.items[i] = a.payload
    })
    b.addCase(deleteVendor.fulfilled, (s, a) => {
      s.items = s.items.filter(v => v.vendor_id !== a.payload)
    })
  },
})

export default vendorsSlice.reducer
