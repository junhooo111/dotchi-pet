// Claude Code Stop 훅: 코드를 바꾸고 작업 기록 없이 끝내려 하면 한 번만 되돌려 보낸다.
// 사용량 한도나 창 닫기로 끊긴 세션은 이 훅이 실행되지 않으므로, 작업 중 한 줄 메모 규칙(CLAUDE.md)이 먼저다.
import { execFileSync } from 'node:child_process';
import { needsProgressNote, REMINDER } from './lib/progress-check.mjs';

let input = {};
try {
  input = JSON.parse(await new Promise((resolve) => {
    let data = '';
    process.stdin.on('data', (c) => (data += c));
    process.stdin.on('end', () => resolve(data || '{}'));
  }));
} catch {
  // 입력이 없거나 깨져도 훅이 세션을 막지 않는다.
}

// 한 번 되돌려 보낸 뒤 다시 끝나는 경우에는 막지 않는다(무한 반복 방지).
if (input.stop_hook_active) process.exit(0);

let status = '';
try {
  status = execFileSync('git', ['status', '--porcelain'], { encoding: 'utf8' });
} catch {
  process.exit(0); // git 을 못 읽으면 조용히 통과
}

if (needsProgressNote(status.split('\n'))) {
  process.stdout.write(JSON.stringify({ decision: 'block', reason: REMINDER }));
}
