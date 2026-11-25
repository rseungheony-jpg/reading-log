// PostToolUse(Edit|Write) hook: Claude가 고치거나 만든 파일을 Prettier로 정리한다.
// stdin으로 받은 JSON에서 파일 경로를 꺼내, 프로젝트 안의 파일일 때만 실행한다.
// Prettier가 모르는 형식(--ignore-unknown)이나 node_modules 파일은 건너뛴다.
import { spawnSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const projectDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..')
const prettierBin = path.join(projectDir, 'node_modules', 'prettier', 'bin', 'prettier.cjs')

let input = ''
process.stdin.setEncoding('utf8')
process.stdin.on('data', (chunk) => (input += chunk))
process.stdin.on('end', () => {
  let filePath
  try {
    const data = JSON.parse(input)
    filePath = data.tool_input?.file_path ?? data.tool_response?.filePath
  } catch {
    process.exit(0)
  }
  if (!filePath || !existsSync(prettierBin)) process.exit(0)

  const absFile = path.resolve(filePath)
  const relative = path.relative(projectDir, absFile)
  // 프로젝트 밖 파일(메모리, 임시 폴더 등)은 건드리지 않는다
  if (relative.startsWith('..') || path.isAbsolute(relative)) process.exit(0)

  const result = spawnSync(process.execPath, [prettierBin, '--write', '--ignore-unknown', absFile], {
    cwd: projectDir,
    encoding: 'utf8',
  })
  if (result.status !== 0) {
    // 문법 오류 등으로 정리하지 못했을 때: 알려 주기만 하고 작업은 막지 않는다
    process.stderr.write(`Prettier 정리 실패: ${relative}\n${result.stderr ?? ''}`)
    process.exit(1)
  }
  process.exit(0)
})
