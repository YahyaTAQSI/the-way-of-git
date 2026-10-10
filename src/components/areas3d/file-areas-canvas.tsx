import { Fragment, useEffect, useMemo, useRef, useState } from 'react'
import { type Tone, useScenePalette } from '@/components/scene3d/palette'
import { describeFiles } from '@/components/describe'
import { type Bounds, useSceneKit } from '@/components/scene-kit'
import type { FileState } from '@/lib/git/types'

interface FileAreasCanvasProps {
  files: FileState[]
  initialized: boolean
}


const WORKING_NOTE: Record<FileState['working'], string> = {
  none: '',
  same: 'unchanged',
  changed: 'edited',
  new: 'new, not tracked',
  ignored: 'ignored',
}

const STAGED_NOTE: Record<FileState['staged'], string> = {
  none: '',
  same: 'same as saved',
  changed: 'edit is staged',
  new: 'new file staged',
}

const LEGEND: Array<{ tone: Tone, label: string }> = [
  { tone: 'new', label: 'new file' },
  { tone: 'changed', label: 'edited' },
  { tone: 'same', label: 'matches saved' },
  { tone: 'ignored', label: 'ignored' },
]

export function FileAreasCanvas({ files, initialized }: FileAreasCanvasProps) {
  const palette = useScenePalette()
  const { Stage, Platform, FileCard } = useSceneKit()
  const container = useRef<HTMLDivElement>(null)
  const [narrow, setNarrow] = useState(false)

  useEffect(() => {
    const element = container.current as HTMLDivElement
    const observer = new ResizeObserver(([entry]) => setNarrow(entry.contentRect.width < 520))
    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  const columns = files.length <= 3 ? 1 : 2
  const cardScale = narrow && columns === 1 ? 1.35 : 1
  const areaWidth = columns === 1 ? 2.3 : 3.7
  const gap = 0.5
  const rowSpacing = 1.15 * cardScale
  const rows = Math.max(Math.ceil(files.length / columns), 1)
  const depth = rows * rowSpacing + 0.9
  const areaAt = (area: number): [number, number, number] => [(area - 1) * (areaWidth + gap), 0, 0]

  const slot = (area: number, index: number): [number, number, number] => {
    const col = index % columns
    const row = Math.floor(index / columns)
    const x = columns === 1 ? 0 : col === 0 ? -0.85 : 0.85
    return [areaAt(area)[0] + x, 0, -depth / 2 + 0.75 + row * rowSpacing]
  }

  const half = areaWidth * 1.5 + gap
  const bounds: Bounds = useMemo(() => ({ minX: -half, maxX: half, minZ: -depth / 2, maxZ: depth / 2 + 1 }), [half, depth])

  return (
    <div ref={container} className="relative h-full w-full">
      <Stage label={describeFiles(files, initialized)} bounds={bounds} tilt={0.95} padding={0.3}>
        <Platform id="area:working" position={areaAt(0)} size={[areaWidth, depth]} label="1. Your folder" sublabel="the files you edit" tint="folder" />
        <Platform id="area:staged" position={areaAt(1)} size={[areaWidth, depth]} label="2. Staging area" sublabel={initialized ? 'draft of the next snapshot' : 'needs git init'} tint="tray" />
        <Platform id="area:saved" position={areaAt(2)} size={[areaWidth, depth]} label="3. Saved history" sublabel={initialized ? 'the latest snapshot' : 'needs git init'} tint="vault" />

        {files.map((file, index) => (
          <Fragment key={file.path}>
            {file.working !== 'none' && (
              <FileCard
                id={`w:${file.path}`}
                position={slot(0, index)}
                text={file.path}
                scale={cardScale}
                tone={file.working === 'same' ? (file.staged === 'new' || file.staged === 'changed' ? file.staged : 'same') : file.working}
                note={file.working === 'same' && file.staged !== 'same' ? 'in staging' : WORKING_NOTE[file.working]}
              />
            )}
            {file.staged !== 'none' && (
              <FileCard
                id={`s:${file.path}`}
                position={slot(1, index)}
                from={slot(0, index)}
                text={file.path}
                scale={cardScale}
                tone={file.staged}
                note={STAGED_NOTE[file.staged]}
              />
            )}
            {file.saved && (
              <FileCard
                id={`h:${file.path}`}
                position={slot(2, index)}
                from={slot(1, index)}
                text={file.path}
                scale={cardScale}
                tone="same"
                note="saved"
              />
            )}
          </Fragment>
        ))}
      </Stage>

      <div className="pointer-events-none absolute top-3 left-3 flex flex-wrap gap-1.5">
        {LEGEND.map(item => (
          <span key={item.tone} className="glass flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-medium text-text-muted">
            <span className="h-2 w-2 rounded-full" style={{ background: palette.tones[item.tone] }} />
            {item.label}
          </span>
        ))}
      </div>

      {files.length === 0 && (
        <div className="pointer-events-none absolute inset-x-0 bottom-4 text-center text-sm text-text-muted">
          No files yet. Try
          <code className="mx-1 rounded bg-accent-soft px-1.5 py-0.5 font-mono text-accent">echo "hi" &gt; hello.txt</code>
        </div>
      )}
    </div>
  )
}
