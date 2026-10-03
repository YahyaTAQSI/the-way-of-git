import ReactThreeTestRenderer from '@react-three/test-renderer'
import type { ReactNode } from 'react'
import { createElement } from 'react'
import { RegistryProvider } from '@/components/scene3d/registry'

export async function renderScene(children: ReactNode) {
  return ReactThreeTestRenderer.create(createElement(RegistryProvider, null, children))
}

export async function frames(renderer: Awaited<ReturnType<typeof ReactThreeTestRenderer.create>>, count = 60, delta = 0.05) {
  await ReactThreeTestRenderer.act(async () => {
    await renderer.advanceFrames(count, delta)
  })
}

export { ReactThreeTestRenderer }
