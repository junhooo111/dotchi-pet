# 진행 상태 (이어받기용)

마지막 갱신: 2026-12-15

새 세션은 이 문서로 "지금 어디까지 했고 다음에 무엇을 하나"를 파악한다. 세션을 끝낼 때 이 문서를 고친다(시간순 기록은 [worklog.md](worklog.md), 결정의 이유는 [DECISIONS.md](DECISIONS.md)).

## 현재 상태

- **릴리스**: v0.41.1(맥에서 앱이 켜지지 않던 문제 수정). 직전 v0.41.0 은 프로필 카드의 원근감·크기 조절·연못·썰매.
- **서버**: 마이그레이션 0073(`card_mode/card_party/card_size`)까지 운영 DB 에 적용, Edge Function `card` 배포됨.
- **문서**: README 한·영 전체 최신화 완료(2026-12-15). 문서 지도와 결정 로그 구조를 도입했다(ADR-015).
- **홍보**: GeekNews 에 Show GN 등록 완료(2026-12-15). Hacker News 는 신규 계정 Show HN 제한 중이라 댓글 활동을 쌓는 중. 개발 블로그(velog 등)는 시작 단계. 상세는 [promotion-notes.md](promotion-notes.md), 조사는 [research/](research/README.md).
- **로컬 커밋**: `main` 이 `origin/main` 보다 앞서 있을 수 있다(홍보 문서 커밋). 푸시는 사용자가 요청할 때만 한다.

## 다음 작업

1. `[사용자]` Hacker News 댓글 활동을 이어가고, Show HN 이 풀리면 `promotion-notes.md` 의 초안으로 올린다.
2. `[사용자]` GeekNews 글에서 받은 질문·피드백을 `promotion-notes.md` 진행 기록에 모은다.
3. `[사용자]` velog 첫 글 초안(`docs/blog/velog-01-repo-as-memory.md`, 병아리 마스코트)을 읽고 고쳐 올린다. 이미지가 GitHub 주소라서 **`docs/blog/img/` 를 push 한 뒤**에 velog 미리보기에서 보인다. 올리기 전에 파일 맨 위 주석의 확인 목록을 본다.
4. `[Claude]` 둘째 글 후보: `docs/blog/velog-02-pixel-engine-draft.md`(코드로 그린 픽셀 동물). 독자가 가져갈 한 가지(그림 지문 테스트 같은 기법) 중심으로 다시 구성한 뒤에 쓴다.
5. `[사용자]` dev.to 계정을 만든다(개인 계정으로).

## 열린 질문

- SignPath 무료 서명 승인 여부(승인되면 README 의 서명 문구와 ADR-010 을 고친다).
- 개발 블로그에 쓸 이미지를 어디에 둘지(공개 저장소의 `docs/blog/img/` 를 쓰면 회사 PC 에서 업로드 없이 링크로 넣을 수 있다).

## 이 문서를 고치는 규칙

- 마지막 갱신 날짜, 현재 상태, 다음 작업(우선순위순, `[Claude]`/`[사용자]` 표기), 열린 질문을 항상 최신으로 둔다.
- 끝난 작업은 지우고 `worklog.md` 에 남긴다. 이 문서는 짧게 유지한다.
- 대화에만 남은 결정·맥락은 이 문서나 `DECISIONS.md` 로 옮긴다.
