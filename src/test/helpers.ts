import { runCommand, type CommandOutput } from '@/lib/git/commands'
import { Sandbox } from '@/lib/git/sandbox'

let counter = 0

export function freshSandbox() {
  counter += 1
  return new Sandbox(`test-${Date.now()}-${counter}`)
}

export async function run(sandbox: Sandbox, ...commands: string[]): Promise<CommandOutput[]> {
  const outputs: CommandOutput[] = []
  for (const command of commands)
    outputs.push(...await runCommand(sandbox, command))
  return outputs
}

export function textOf(outputs: CommandOutput[]) {
  return outputs.map(o => o.text).join('\n')
}

export function errorsOf(outputs: CommandOutput[]) {
  return outputs.filter(o => o.kind === 'error')
}

export async function headCommit(sandbox: Sandbox) {
  return sandbox.readCommit(await sandbox.resolveRef('HEAD'))
}
