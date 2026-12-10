import { useSyncExternalStore } from 'react'
import { getUpdateState, subscribeUpdate } from '../data/appUpdate.js'

export const useAppUpdate = () => useSyncExternalStore(subscribeUpdate, getUpdateState)
