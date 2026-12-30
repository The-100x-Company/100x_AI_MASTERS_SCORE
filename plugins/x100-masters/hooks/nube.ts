// 0.11: is this session a cloud container of Claude Code (claude.ai/code, a scheduled cloud task)? It starts with an empty store every time,
// so what it knows of the person is one session: until 0.10.3 it sent 0 points over the row the person's computer had just written, and it
// took a new token on each start. In the cloud the mod neither registers nor sends, and calls no model.
// `CLAUDE_CODE_REMOTE` is "true" there and is not set on a computer (https://code.claude.com/docs/en/hooks, read 2026-12-30).
import type { EngineInterface } from 'claude-code'

export async function enNube($: Pick<EngineInterface, 'env'>): Promise<boolean> {
  try {
    return (await $.env.get('CLAUDE_CODE_REMOTE')) === 'true'
  } catch {
    return false
  }
}
