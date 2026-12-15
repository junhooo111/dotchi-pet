import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * 문서 구조(지식 베이스)를 최소한으로 지키는 시험.
 * 문서의 내용이 아니라 "찾을 수 있는가"를 본다: 결정 번호가 이어지는지, 문서 지도의 링크가 살아 있는지,
 * 리서치 문서가 색인에 있는지. 규칙은 docs/README.md 의 "문서를 쓰는 규칙" 이 원본이다.
 */
const root = process.cwd();
const docs = path.join(root, 'docs');
const read = (f: string): string => fs.readFileSync(path.join(docs, f), 'utf8').replace(/\r\n/g, '\n');

/** 마크다운에서 `[글자](상대경로)` 의 상대경로만 뽑는다(주소·앵커 제외). */
function relativeLinks(md: string): string[] {
  const out: string[] = [];
  for (const m of md.matchAll(/\]\(([^)\s]+)\)/g)) {
    const href = m[1]!.split('#')[0]!;
    if (href && !/^[a-z]+:/i.test(href)) out.push(href);
  }
  return out;
}

describe('결정 로그(ADR)', () => {
  const adrs = [...read('DECISIONS.md').matchAll(/^## ADR-(\d+) (.+)$/gm)];

  it('번호가 001 부터 빠짐없이 이어진다(재번호하지 않는다)', () => {
    expect(adrs.length).toBeGreaterThan(0);
    adrs.forEach((m, i) => expect(Number(m[1])).toBe(i + 1));
  });

  it('모든 결정에 상태·날짜가 있다', () => {
    const body = read('DECISIONS.md');
    const sections = body.split(/^## ADR-/m).slice(1);
    expect(sections.length).toBe(adrs.length);
    for (const s of sections) {
      expect(s, `ADR-${s.slice(0, 3)} 에 "- 상태:" 가 없어요`).toMatch(/^- 상태: .+/m);
      expect(s, `ADR-${s.slice(0, 3)} 에 "- 날짜: YYYY-MM-DD" 가 없어요`).toMatch(/^- 날짜: \d{4}-\d{2}-\d{2}/m);
    }
  });

  it('대체됨(ADR-NNN) 은 실제로 있는 결정을 가리킨다', () => {
    const body = read('DECISIONS.md');
    for (const m of body.matchAll(/대체됨\(ADR-(\d+)\)/g)) {
      expect(Number(m[1])).toBeLessThanOrEqual(adrs.length);
    }
  });
});

describe('문서 지도', () => {
  it('docs/README.md 와 progress.md 의 상대 링크가 모두 실제 파일을 가리킨다', () => {
    for (const f of ['README.md', 'progress.md']) {
      for (const href of relativeLinks(read(f))) {
        const target = path.resolve(docs, href);
        expect(fs.existsSync(target), `${f} 의 링크가 깨졌어요: ${href}`).toBe(true);
      }
    }
  });

  it('docs 바로 아래의 모든 .md 문서가 문서 지도에 한 번은 나온다', () => {
    const map = read('README.md');
    const files = fs.readdirSync(docs).filter((f) => f.endsWith('.md') && f !== 'README.md');
    for (const f of files) expect(map, `${f} 가 docs/README.md 문서 지도에 없어요: 표에 한 줄을 추가하세요`).toContain(`(${f})`);
  });
});

describe('리서치', () => {
  const dir = path.join(docs, 'research');
  const index = read('research/README.md');

  it('날짜 이름 규칙(YYYY-MM-DD-주제.md)을 지키고 색인에 한 줄씩 있다', () => {
    const files = fs.readdirSync(dir).filter((f) => f.endsWith('.md') && f !== 'README.md');
    expect(files.length).toBeGreaterThan(0);
    for (const f of files) {
      expect(f, `리서치 파일 이름은 YYYY-MM-DD-주제.md 여야 해요: ${f}`).toMatch(/^\d{4}-\d{2}-\d{2}-.+\.md$/);
      expect(index, `${f} 가 research/README.md 색인에 없어요`).toContain(`(${f})`);
    }
  });

  it('색인의 모든 링크가 실제 파일을 가리킨다', () => {
    for (const href of relativeLinks(index)) {
      expect(fs.existsSync(path.resolve(dir, href)), `색인 링크가 깨졌어요: ${href}`).toBe(true);
    }
  });

  it('모든 리서치 문서에 질문·신뢰도·확인하지 못한 것이 있다', () => {
    const files = fs.readdirSync(dir).filter((f) => f.endsWith('.md') && f !== 'README.md');
    for (const f of files) {
      const body = read(`research/${f}`);
      expect(body, `${f} 에 "- 질문:" 이 없어요`).toMatch(/^- 질문: .+/m);
      expect(body, `${f} 에 "- 신뢰도:" 가 없어요`).toMatch(/^- 신뢰도: .+/m);
      expect(body, `${f} 에 "## 확인하지 못한 것" 절이 없어요`).toMatch(/^## 확인하지 못한 것/m);
    }
  });
});
