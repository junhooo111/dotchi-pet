# 문서 지도 (지식 베이스)

"어떤 질문은 어느 문서를 보나"를 한 곳에 모았다. 새 세션은 [CLAUDE.md](../CLAUDE.md) → 이 문서 → [progress.md](progress.md) 순서로 읽는다.

문서를 추가하면 **이 표에 한 줄을 같이 추가한다.** 같은 내용을 두 문서에 쓰지 말고, 원본 하나를 가리킨다.

## 이어받기

| 문서 | 답하는 질문 | 언제 읽나 |
|---|---|---|
| [progress.md](progress.md) | 지금 어디까지 했고, 다음에 무엇을 하나 | 세션을 시작·종료할 때마다 |
| [worklog.md](worklog.md) | 언제 무엇을 했고 어떤 한계가 있었나(시간순 작업 기록) | 지난 작업의 맥락이 필요할 때, 작업을 마칠 때 |
| [DECISIONS.md](DECISIONS.md) | 왜 이렇게 정했나, 무엇에서 무엇으로 바뀌었나 | 결정을 바꾸려 할 때, 이유가 궁금할 때 |

## 만드는 것

| 문서 | 답하는 질문 | 언제 읽나 |
|---|---|---|
| [concept.md](concept.md) | 무엇을 만드는 앱인가 | 처음, 범위를 정할 때 |
| [development.md](development.md) | 어떻게 빌드·실행·릴리스하나 | 개발 환경을 만들 때 |
| [inspection-guide.md](inspection-guide.md) | localhost 페이지 검사는 어떻게 쓰나 | 검사 규칙을 고칠 때 |
| [theme-packs-design.md](theme-packs-design.md) | 동물을 팩으로 나눠 여는 규칙은 무엇인가 | 새 팩을 열 때 |
| [fusion-feed.md](fusion-feed.md) | 조합과 경험치 먹이기는 어떻게 판정하나 | 조합 규칙을 고칠 때 |
| [events.md](events.md) | 기간 한정 이벤트는 어떻게 여나 | 이벤트를 열 때 |
| [adventure-design.md](adventure-design.md) | 패시브는 어떻게 동작하나(모험·진화는 만들지 않음, ADR-013) | 패시브를 고칠 때 |
| [pet-sitting-design.md](pet-sitting-design.md) | 펫 맡아주기는 어떻게 만들 예정인가(미구현) | 이 기능을 시작할 때 |

## 서버·플랫폼

| 문서 | 답하는 질문 | 언제 읽나 |
|---|---|---|
| [platform-design.md](platform-design.md) | 계정·수집·거래·뽑기의 설계와 비목표 | 서버 기능을 설계할 때 |
| [server-roadmap.md](server-roadmap.md) | 서버 판정 기능을 어떤 순서로 만들었나 | 단계별 배경이 궁금할 때 |
| [backend-setup.md](backend-setup.md) | Supabase 는 어떻게 준비하나(사용자가 직접) | 서버를 새로 연결할 때 |
| [web-plan.md](web-plan.md) | 웹사이트는 어떻게 만들 계획인가 | 웹을 고칠 때 |
| [error-reporting.md](error-reporting.md) | 익명 오류 수집은 무엇을 보내고 어떻게 운영하나 | 오류 수집을 고칠 때 |
| [new-pc-setup.md](new-pc-setup.md) | 새 PC 에서 이어서 하려면 무엇을 해야 하나 | PC 를 옮길 때 |

## 조사·홍보

| 문서 | 답하는 질문 | 언제 읽나 |
|---|---|---|
| [research/README.md](research/README.md) | 어떤 조사를 했고 어떤 형식으로 쓰나 | 조사를 시작하기 전에 |
| [promotion-notes.md](promotion-notes.md) | 홍보를 어디까지 했고, 글 초안은 무엇인가 | 홍보 글을 올릴 때 |
| [dev-blog 레포](https://github.com/junhooo111/dev-blog) | 개발 블로그 글 원문·말투 규칙·조사(여러 프로젝트 공용, 이 레포 밖) | 글을 쓸 때 |
| [ocean-launch-checklist.md](ocean-launch-checklist.md) | 바다 팩을 열 때 무엇을 챙겼나(내부용) | 새 팩을 열 때 |

## 그림·참고 자료

- `images/` — README 에 쓰는 그림. `npm run readme-images` 가 만든 하위 폴더와 직접 만든 그림이 섞여 있다(ADR-012).
- `review/` — 새 동물·꾸미기를 확인받기 위해 렌더링한 시트(릴리스 전 검수용).

## 문서를 쓰는 규칙

- **결정이 바뀌면** `DECISIONS.md` 에 새 항목을 더하고 옛 항목의 상태를 `대체됨(ADR-NNN)` 으로 바꾼다.
- **조사를 하면** `research/` 에 `YYYY-MM-DD-<주제>.md` 를 만들고 `research/README.md` 색인에 한 줄을 더한다.
- **세션을 끝내면** `worklog.md` 에 기록하고 `progress.md` 를 갱신한다.
- 구조는 `src/shared/docs-structure.test.ts` 가 최소한으로 지킨다(ADR 번호, 문서 지도 링크, 리서치 색인).
