export function truncate(text: string, max: number) {
  return text.length > max ? `${text.slice(0, max - 2).trimEnd()}...` : text
}

export function wrapLabel(text: string, max: number): string[] {
  const lines: string[] = []
  let line = ''
  for (const word of text.split(/\s+/).filter(Boolean)) {
    const next = line ? `${line} ${word}` : word
    if (next.length <= max) {
      line = next
      continue
    }
    if (line)
      lines.push(line)
    line = word
  }
  lines.push(line)
  if (lines.length > 2 || lines.some(l => l.length > max)) {
    const second = lines.slice(1).join(' ')
    return [truncate(lines[0], max), ...(second ? [truncate(second, max)] : [])]
  }
  return lines
}
