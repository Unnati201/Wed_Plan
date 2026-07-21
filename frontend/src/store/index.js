import { configureStore } from '@reduxjs/toolkit'
import leadsReducer from './leadsSlice.js'
import vendorsReducer from './vendorsSlice.js'
import appReducer from './appSlice.js'

export const store = configureStore({
  reducer: {
    leads: leadsReducer,
    vendors: vendorsReducer,
    app: appReducer,
  },
})
