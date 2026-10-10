import type { ConceptObject } from '@/components/concept3d/types'
import type { FileState, GraphModel } from '@/lib/git/types'

type Commit = Extract<ConceptObject, { kind: 'commit' }>
type Card = Extract<ConceptObject, { kind: 'card' }>

function list(items: string[]) {
  if (items.length <= 1)
    return items.join('')
  return `${items.slice(0, -1).join(', ')} and ${items.at(-1)}`
}

function quote(text: string) {
  return `"${text}"`
}

function plural(count: number, word: string) {
  return `${count} ${word}${count === 1 ? '' : 's'}`
}

export function describeStep(objects: ConceptObject[]): string {
  const commits = objects.filter((o): o is Commit => o.kind === 'commit').sort((a, b) => a.at[0] - b.at[0])
  const cards = objects.filter((o): o is Card => o.kind === 'card')
  const names = new Map(commits.map(c => [c.id, c.label]))
  const used = new Set<ConceptObject>()
  const sentences: string[] = []

  for (const o of objects) {
    if (o.kind !== 'zone' && o.kind !== 'cloud')
      continue
    const halfWidth = (o.kind === 'zone' ? o.size[0] : o.width) / 2
    const halfDepth = o.kind === 'zone' ? o.size[1] / 2 : 1.2
    const inside = [...commits, ...cards].filter(item => Math.abs(item.at[0] - o.at[0]) <= halfWidth && Math.abs(item.at[1] - o.at[1]) <= halfDepth)
    inside.forEach(item => used.add(item))
    const contents = inside.map(item => (item.kind === 'commit' ? quote(item.label) : item.note ? `${item.text} (${item.note})` : item.text))
    sentences.push(contents.length ? `${o.label} holds ${list(contents)}.` : `${o.label} is empty.`)
  }

  const loose = commits.filter(c => !used.has(c))
  if (loose.length)
    sentences.unshift(`Snapshots from oldest to newest: ${list(loose.map(c => quote(c.label)))}.`)

  const pointers = objects.flatMap((o) => {
    if (o.kind === 'flag' || o.kind === 'remote' || o.kind === 'tag')
      return [`${o.text} points to ${quote(names.get(o.on) ?? o.on)}`]
    return []
  })
  if (pointers.length)
    sentences.push(`${list(pointers)}.`)

  const head = objects.find(o => o.kind === 'head')
  if (head)
    sentences.push(`You are here: ${quote(names.get(head.on) ?? head.on)}.`)

  return sentences.join(' ')
}

export function describeGraph(graph: GraphModel, initialized: boolean): string {
  if (!graph.commits.length)
    return initialized ? 'History: repository created, no snapshots yet.' : 'History: no repository yet.'
  const names = new Map(graph.commits.map(c => [c.oid, c.message]))
  const ordered = [...graph.commits].sort((a, b) => a.depth - b.depth)
  const sentences = [`History with ${plural(ordered.length, 'snapshot')}, oldest to newest: ${list(ordered.map(c => quote(c.message)))}.`]
  const pointers = graph.refs.map((ref) => {
    const kind = ref.kind === 'tag' ? 'tag' : ref.kind === 'remote-branch' ? 'remote branch' : 'branch'
    return `${kind} ${ref.name} points to ${quote(names.get(ref.oid) as string)}`
  })
  if (pointers.length)
    sentences.push(`${list(pointers)}.`)
  if (graph.head.oid) {
    const at = quote(names.get(graph.head.oid) as string)
    sentences.push(graph.head.detached || !graph.head.branch ? `You are on snapshot ${at} directly, not on a branch.` : `You are on branch ${graph.head.branch}, at ${at}.`)
  }
  return sentences.join(' ')
}

const WORKING_WORDS: Record<FileState['working'], string> = {
  none: '',
  same: 'unchanged',
  changed: 'edited',
  new: 'new',
  ignored: 'ignored',
}

const STAGED_WORDS: Record<FileState['staged'], string> = {
  none: '',
  same: 'same as saved',
  changed: 'edit staged',
  new: 'new file staged',
}

export function describeFiles(files: FileState[], initialized: boolean): string {
  if (!files.length)
    return 'Files: no files yet.'
  const area = (label: string, entries: string[]) => (entries.length ? `${label}: ${list(entries)}.` : `${label}: empty.`)
  const sentences = [
    area('Your folder', files.filter(f => f.working !== 'none').map(f => `${f.path} (${WORKING_WORDS[f.working]})`)),
    area('Staging area', files.filter(f => f.staged !== 'none').map(f => `${f.path} (${STAGED_WORDS[f.staged]})`)),
    area('Saved history', files.filter(f => f.saved).map(f => f.path)),
  ]
  if (!initialized)
    sentences.push('There is no repository yet, so nothing can be staged or saved.')
  return sentences.join(' ')
}
