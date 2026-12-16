// 세션을 끝낼 때 "코드는 바뀌었는데 작업 기록·진행 상태 문서는 그대로인가"를 판정하는 순수 함수.
// Stop 훅(scripts/claude-require-progress.mjs)이 쓴다.

const CODE_PREFIXES = ['src/', 'supabase/', 'web/', 'extension/', 'scripts/'];
const RECORD_FILES = ['docs/worklog.md', 'docs/progress.md'];

/** `git status --porcelain` 한 줄에서 경로만 꺼낸다(이름 변경은 새 경로). */
export function pathOfStatusLine(line) {
  const rest = line.slice(3).trim();
  const arrow = rest.lastIndexOf(' -> ');
  const path = arrow >= 0 ? rest.slice(arrow + 4) : rest;
  return path.replace(/^"|"$/g, '').replace(/\\/g, '/');
}

/** 코드를 바꿨는데 worklog/progress 는 안 바꿨으면 true. 테스트 파일만 바뀐 경우도 코드 변경으로 본다. */
export function needsProgressNote(statusLines) {
  const paths = statusLines.filter((l) => l.trim() !== '').map(pathOfStatusLine);
  const codeChanged = paths.some((p) => CODE_PREFIXES.some((prefix) => p.startsWith(prefix)));
  const recordChanged = paths.some((p) => RECORD_FILES.includes(p));
  return codeChanged && !recordChanged;
}

export const REMINDER =
  '코드를 바꿨는데 docs/worklog.md 와 docs/progress.md 가 그대로입니다. 한 줄이라도 기록하세요: ' +
  '무엇을 했는지·확인한 것과 하지 못한 것(worklog), 지금 상태·다음 작업(progress). ' +
  '이미 일하는 동안 남긴 메모가 있다면 정리만 하면 됩니다.';
