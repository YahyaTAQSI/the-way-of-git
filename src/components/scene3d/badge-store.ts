import { createContext } from 'react'

export type BadgeKind = 'branch' | 'current' | 'tag' | 'remote' | 'head'

interface BadgeInfo {
  id: string
  text: string
  color: string
  kind: BadgeKind
}

export class BadgeStore {
  private items = new Map<string, BadgeInfo>()
  private listeners = new Set<() => void>()
  private list: BadgeInfo[] = []
  readonly elements = new Map<string, HTMLElement>()

  set(info: BadgeInfo) {
    this.items.set(info.id, info)
    this.emit()
  }

  remove(id: string) {
    this.items.delete(id)
    this.elements.delete(id)
    this.emit()
  }

  subscribe = (listener: () => void) => {
    this.listeners.add(listener)
    return () => {
      this.listeners.delete(listener)
    }
  }

  snapshot = () => this.list

  private emit() {
    this.list = [...this.items.values()]
    for (const listener of this.listeners) listener()
  }
}

export const BadgeContext = createContext<BadgeStore | null>(null)
