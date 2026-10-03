import type { Sandbox } from './sandbox'

export async function commitFile(sandbox: Sandbox, filepath: string, content: string, message: string) {
  await sandbox.writeFile(filepath, content)
  await sandbox.addAll()
  return sandbox.commit(message)
}

export async function seedEmptyFolder(sandbox: Sandbox) {
  await sandbox.createFolder()
}

export async function seedLinearHistory(sandbox: Sandbox, commitCount = 3) {
  await sandbox.init()
  let content = ''
  for (let i = 1; i <= commitCount; i++) {
    content += `line ${i}\n`
    await commitFile(sandbox, 'notes.md', content, `commit ${i}`)
  }
}
