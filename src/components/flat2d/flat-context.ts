import { createContext, useContext } from 'react'

export type FlatPositions = Map<string, { x: number, z: number }>

export const FlatContext = createContext<FlatPositions>(new Map())

export function useFlatPositions() {
  return useContext(FlatContext)
}
