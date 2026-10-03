import { createContext, useContext } from 'react'
import type { Vector3 } from 'three'

export type Registry = Map<string, Vector3>

export const RegistryContext = createContext<Registry>(new Map())

export function useRegistry() {
  return useContext(RegistryContext)
}
