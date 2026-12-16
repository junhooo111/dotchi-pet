import { describe, expect, it } from 'vitest';
// @ts-expect-error 순수 JS 모듈(타입 선언 없음)
import { needsProgressNote, pathOfStatusLine } from './progress-check.mjs';

describe('pathOfStatusLine', () => {
  it('상태 표시를 떼고 경로만 돌려준다', () => {
    expect(pathOfStatusLine(' M src/main/index.ts')).toBe('src/main/index.ts');
    expect(pathOfStatusLine('?? docs/new.md')).toBe('docs/new.md');
  });

  it('이름 변경은 새 경로를 돌려준다', () => {
    expect(pathOfStatusLine('R  docs/a.md -> docs/b.md')).toBe('docs/b.md');
  });
});

describe('needsProgressNote', () => {
  it('코드만 바뀌면 기록이 필요하다', () => {
    expect(needsProgressNote([' M src/shared/pet.ts'])).toBe(true);
  });

  it('테스트 파일만 바뀌어도 코드 변경으로 본다', () => {
    expect(needsProgressNote([' M src/shared/pet.test.ts'])).toBe(true);
  });

  it('코드와 worklog 가 함께 바뀌면 통과한다', () => {
    expect(needsProgressNote([' M src/shared/pet.ts', ' M docs/worklog.md'])).toBe(false);
  });

  it('코드와 progress 가 함께 바뀌어도 통과한다', () => {
    expect(needsProgressNote([' M supabase/migrations/0074_x.sql', ' M docs/progress.md'])).toBe(false);
  });

  it('문서만 바뀌면 통과한다', () => {
    expect(needsProgressNote([' M docs/DECISIONS.md', ' M README.md'])).toBe(false);
  });

  it('바뀐 게 없거나 빈 줄뿐이면 통과한다', () => {
    expect(needsProgressNote([])).toBe(false);
    expect(needsProgressNote(['', '  '])).toBe(false);
  });
});
