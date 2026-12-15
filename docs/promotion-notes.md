# 홍보 진행 메모 (2026-12-02 기준)

집 PC에서 이어서 하려고 남긴 메모입니다. 개인 연락처·비밀번호는 적지 않습니다.

## 지금까지 한 것 / 기다리는 것

| 곳 | 상태 | 다음 |
|---|---|---|
| Hacker News | 계정 있음. 댓글 활동 중(Theo Notes, Tachlon 글에 댓글 작성) | 하루 1~2개씩 댓글. 신규 계정은 Show HN이 덜 보일 수 있어 댓글을 먼저 쌓는 중 |
| GeekNews | 2026-12-01 가입. **가입 후 약 7일이 지나야 글 등록 가능**(화면 안내) | 12-08 이후 등록 가능 여부 확인 |
| Reddit / Product Hunt | 가입은 선택 | 서브레딧마다 계정 나이·규칙이 다르니 올릴 곳의 규칙을 먼저 읽기 |
| dev.to | 아직 안 올림 | 아래 "dev.to 글" 참고. **이미지 업로드가 되는 집 PC에서** 올리기 |

일주일쯤 뒤 GeekNews · Show HN · Reddit을 같은 날 함께 올리는 계획입니다. **글에 "macOS 빌드는 실제 Mac에서 검증하지 못했다"는 문구를 꼭 넣을 것.**

## HN 댓글 규칙(스스로 정한 것)

- 내 앱 링크는 댓글에 넣지 않는다(프로필 about에 한 줄만).
- 직접 읽거나 써 본 글에만 쓴다. 써 본 척하지 않는다(README만 읽었으면 "README를 읽고 궁금했다"로 쓴다).
- 하루 1~2개, 구체적인 질문이나 경험 하나를 담는다. 업보트 부탁·다중 계정 금지.
- 댓글 후보는 `https://news.ycombinator.com/show` 와 `newest`에서 점수·댓글이 적은 글.

## dev.to 글

### 올리는 순서
1. dev.to에 GitHub로 로그인 → **Create Post**
2. 제목, 대표 이미지(Add a cover image), 태그 최대 4개(`showdev`, `electron`, `typescript`, `opensource` 등)
3. 본문 Markdown 붙여 넣기, 이미지는 끌어다 놓기
4. **Save draft** → 미리보기 → **Publish**
5. 글 끝에 저장소 링크: https://github.com/junhooo111/dotchi-pet
6. AI 도움을 받았다면 본문 끝에 한 줄로 밝히고, 올리기 전에 dev.to의 AI 관련 가이드라인을 한 번 읽을 것

### 쓸 이미지(저장소에 이미 있음)
`docs/images/gif/` 의 `gacha.gif`, `growth.gif`, `inspect.gif`, `wardrobe.gif`, `zoo.gif`, 그리고 `docs/images/hero.svg`.
GitHub raw 주소로 링크해도 보입니다: `https://raw.githubusercontent.com/junhooo111/dotchi-pet/main/docs/images/gif/zoo.gif`

### 글 주제 후보
1. **이미지 파일 없이 문자 격자만으로 그린 픽셀아트 엔진**(추천, 아래 초안)
2. Supabase RLS·RPC로 뽑기·경매·친구 기능을 만들고 SQL을 PGlite로 테스트한 방법
3. 의존성 없이 만든 GIF 인코더로 README GIF 만들기
4. 코드 서명이 없어서 겪는 설치 경고와 SignPath 무료 서명 준비 과정
5. 1인 개발에서 AI 에이전트와 릴리스 절차를 자동화한 경험

### 초안: 픽셀아트 엔진 (DRAFT — 사실 확인 후 다듬어서 사용)

> 제목 후보: *I drew 39 pixel pets without a single image file*
>
> 아래는 코드에서 확인한 사실 기준의 뼈대입니다. 숫자(종 수, 꾸미기 수)는 올리기 전에 최신 README와 맞추세요.

```markdown
Dotchi Pet is a free, open-source desktop pet (Electron + TypeScript): a pixel animal that lives on your desktop, reacts to what you do, and can be collected, dressed up and shared with friends.

One decision shaped the whole project: **there are no image files for the pets.** Every animal, outfit and animation is generated from code.

## Sprites are just strings

Each frame is an array of strings. A `.` is transparent, and every other character is a palette key:

(여기에 짧은 격자 예시 코드 블록을 넣기: 실제 프레임 몇 줄을 `spriteSet('cat', 'adult')` 결과에서 뽑아 붙이기)

A species is a small spec (body shape, ears, tail, colors), not a drawing. The engine renders the spec into dozens of frames: standing, sitting, walking, running, sleeping, eating, jumping, climbing and more.

## Dressing up is a layer, not a new drawing

Hats, neck items, effects and props are placed on top of the generated frames, so every outfit works on every animal and every pose. Color variants are palette tints.

Headwear is drawn relative to each animal's head size and then snapped to the same 2x2-pixel grid as the body, so a cap, a chef hat or a pair of wings keeps the animals' pixel size instead of looking sharper than the pet wearing it. Legendary items go one step further: they animate when worn (wings flap, flame crowns flicker, necklaces glint) by post-processing the finished frames in two phases.

(여기에 `docs/images/gif/wardrobe.gif` 또는 `zoo.gif`)

## Why this was worth it

- Adding an animal means writing a spec, not drawing a sprite sheet.
- Tests can check the art: a snapshot of image hashes catches accidental changes.
- The same code draws the pets on the desktop, in the web app, and on shareable profile cards.

Code: https://github.com/junhooo111/dotchi-pet
```

(본문 영어 문장은 올리기 전에 직접 읽고 어색한 부분을 고칠 것. 코드 예시와 숫자는 저장소 코드에서 확인해서 채우기.)

## 개발 쪽 현황(참고)
- v0.30.0: 종별 이동속도·활동성, 새 종류는 날아다님.
- v0.31.0: 종마다 고유 행동(펭귄은 배로 미끄러지기, 앵무새는 노래 등 39종 모두), 거북이·현무 그림 다듬기, FE 지식 확인 보상. 홍보 글에 "동물마다 습성에 맞는 행동이 있다"를 넣을 수 있음.
- v0.32.0(2026-12-03): 머리·목 장식을 동물과 같은 도트 크기로 다시 그림, 전설 꾸미기 고유 애니메이션(날개 파닥·불꽃 왕관 일렁임 등), 크리스마스 소품 보강, 친구 펫도 벽타기·매달리기. 영상·GIF 에 전설 꾸미기를 입은 모습을 쓰면 눈에 잘 띔(docs/images/gif/wardrobe.gif 는 아직 옛 그림이라 다시 만들지 확인).
- v0.29.0: 크리스마스 이벤트(2026-12-02 12:00 ~ 12-27 0시 KST). 하루 1개씩 한정 꾸미기 6종.
- v0.29.1: 내 펫 목록 초상화가 꾸미기를 입고 움직임.
- 이벤트 선물이 실제 계정에 잘 오는지는 12시 이후 확인 필요(SQL 테스트로만 검증함).

## 2026-12-15 런칭 초안 (올리기 전에 사실·문장 확인)

현황: 저장소 별 2개, 최신 v0.41.1. macOS 빌드는 사용자가 실제 Mac 에서 테스트를 마치고 잘 동작함을 확인했다(2026-12-15) — 위쪽의 "macOS 미검증 문구를 꼭 넣을 것" 메모는 이제 적용하지 않는다(앱이 아직 '시험판' 표기라면 표기와 맞출 것). 올리는 건 사용자가 직접 한다. 숫자(종 수 등)는 README 와 앱을 보고 맞출 것.

### 순서(같은 날 몰아서, 평일)
1. 올리기 전: README 첫 화면 점검(GIF 3개·설치 링크), `wardrobe.gif` 가 옛 그림이면 갱신, 최신 릴리스 확인, 설치해서 첫 실행 한 번.
2. **Show HN**: 평일 미국 오전(한국 밤 10~11시) 권장. 올린 뒤 2~3시간은 댓글에 바로 답한다.
3. **GeekNews**(한국어), **Reddit**(r/SideProject, r/electronjs, r/opensource — 규칙·자기홍보 비율 먼저 읽기), dev.to 글은 따로.
4. 업보트 요청·다중 계정 금지. 비판 댓글에는 방어하지 말고 인정할 건 인정.

### Show HN 초안 (2026-12-15 다듬음)
**제목**(80자 이하, 아래 중 하나): `Show HN: Dotchi Pet – a desktop pixel pet that flags accessibility basics` (73자) / `Show HN: Dotchi Pet – a pixel desktop pet that nags you about a11y basics` (72자)
제출 URL = GitHub 저장소. 아래 글은 제출 폼의 **text 칸**에 넣는다(url 이 있으면 text 는 선택이고, HN 이 글 맨 위 첫 댓글로 보여 준다. 제출 화면 안내문으로 확인함).
```
Hi HN, I'm a solo developer. Dotchi Pet is a free, MIT-licensed Tamagotchi-style pet (Electron + TypeScript) that walks around your desktop on Windows and macOS. You feed it, play with it, collect more animals through gacha (random draws with in-app tickets), and dress them up.

The part aimed at developers: when you have a localhost page open, the pet checks it and tells you, in a speech bubble, about basics you probably missed, such as missing image alt text, unnamed buttons, low text contrast and keyboard focus. It's a nudge, not a substitute for a real audit. It only looks at localhost pages, and nothing about them leaves your machine.

A few things I enjoyed building:

- There are no image files for the animals. Every sprite, outfit and animation is generated from small code specs, so adding an animal means writing a spec, not drawing a sprite sheet. Tests snapshot image hashes to catch accidental art changes.
- Each species has its own behaviors (a penguin belly-slides, a parrot sings).
- You can show your pets on your GitHub profile as an animated SVG card, from one pet up to a yard of 20. It's pure CSS animation, so it works inside a README <img>. Far pets draw smaller, and water animals swim in a pond.
- Accounts, gacha, an auction house and friends run on Supabase. The SQL is tested with PGlite.

Caveats: the installers aren't code-signed yet, so Windows SmartScreen and macOS Gatekeeper will warn on first run. I develop mostly with an AI coding assistant (Claude Code), if that matters to you.

Site: https://dotchi-pet.vercel.app

I'd especially like feedback on false positives in the accessibility hints, and on the GitHub profile card.
```
(검사가 localhost 만 본다는 문장은 README 개인정보 절이 근거. 서명 문구는 현재 상태에 맞게 확인. AI 사용 문구는 넣는 쪽을 권장.)

### HN 등록 방법(Show HN)
1. **로그인**: https://news.ycombinator.com 에 내 계정으로 로그인. (신규 계정은 글이 잘 안 보일 수 있어서 댓글 활동을 먼저 쌓는 중)
2. **규칙 읽기**: https://news.ycombinator.com/showhn.html — Show HN 은 "직접 만든, 남이 써 볼 수 있는 것"만 가능. 설치 없이 못 써 보는 건 영상·스크린샷이 아니라 직접 쓸 수 있어야 하고, 업보트 부탁·친구 동원 금지.
3. **제출**: 상단 메뉴 `submit` (https://news.ycombinator.com/submit) 에서
   - `title`: 위 제목(맨 앞 `Show HN: ` 포함, 80자 이하)
   - `url`: `https://github.com/junhooo111/dotchi-pet`
   - `text`: 위 영어 본문(`Repo:` 줄은 뺀 것). 폼 안내문대로 url 이 있으면 text 는 선택이고, 넣으면 HN 이 첫 댓글로 올려 준다(처음에 "같이 쓰면 무시된다"고 적은 건 틀렸다)
4. **제출 후 확인**: 글 페이지에서 첫 댓글 모양(문단·목록)을 확인한다. 깨지면 약 2시간 안에 `edit` 로 고친다.
5. **시간**: 평일(화~목) 미국 동부 오전 8~10시 = 한국 밤 10~12시 전후가 노출에 유리. 올린 뒤 2~3시간은 자리에서 댓글에 바로 답한다. 비판은 방어하지 말고 인정하고 고치겠다고 답한다.
6. **목록 확인**: `https://news.ycombinator.com/shownew` (새 Show HN 목록)에 내 글이 보이는지 확인. 처음엔 `new`→`show` 순으로 올라가며, 몇 개의 업보트가 필요하다. 글이 안 보이면(죽은 글) 내 프로필의 `show dead` 를 켜서 확인하고, 필요하면 `hn@ycombinator.com` 에 정중히 문의한다.
7. **하지 말 것**: 업보트 요청(SNS·메신저·DM 포함), 여러 계정, 제목 고쳐서 재제출 반복(재제출은 며칠 간격 두고 1회 정도만, 모더레이터 안내가 있을 때). 이미 올린 글의 제목·URL 은 제출 후 일정 시간(약 2시간) 안에만 `edit` 로 고칠 수 있다.
8. **사후**: 글 주소를 이 문서에 적고, 받은 피드백(오탐·macOS 문제)은 이슈로 옮긴다.

### GeekNews 초안
**제목**: `Dotchi Pet: 바탕화면을 돌아다니는 픽셀 펫 (localhost 접근성 힌트 + GitHub 프로필 카드)`
```
혼자 만든 무료 오픈소스(MIT) 데스크톱 펫입니다. Electron + TypeScript, Windows·macOS.
- 밥 주기·놀기·산책·뽑기·꾸미기·친구 기능이 있는 다마고치형 앱
- 개발 중인 localhost 페이지를 펫이 살펴보고 놓친 기본기(이미지 대체 텍스트, 버튼 이름, 글자 대비 등)를 말풍선으로 알려 줌
- 동물 그림은 이미지 파일 없이 코드(문자 격자·타원 조합)로 전부 생성
- 내 펫을 GitHub 프로필에 움직이는 SVG 카드(최대 20마리)로 붙일 수 있음
피드백 환영합니다.
https://github.com/junhooo111/dotchi-pet
```

### Reddit 초안(r/SideProject 기준, 규칙 확인 후)
제목: `I built a free pixel desktop pet that nags you about accessibility basics on your localhost pages`. 본문은 위 첫 댓글을 줄이고 `inspect.gif` 하나 첨부.

### 반응 대비
- "왜 접근성 검사?": localhost 페이지만 로컬에서 본다(화면 전체를 외부로 보내지 않음). 정확한 항목은 README 표에서 인용.
- "서명 안 된 설치 파일": 소스 공개·CI 릴리스. 서명 준비 현황은 사실대로.
- "AI로 만들었나": Claude Code 에게 지시해 개발(worklog 기록). 물으면 숨기지 말고 답한다.

## 진행 기록

- **2026-12-15 HN**: Show HN 제출이 막혀 있었다(신규·미활동 계정 임시 제한 안내 "Update re Show HNs"). 해제 시점·기준은 안내에 없음. 댓글 활동을 쌓는 중이고, 올릴 수 있게 되면 위 초안(제목·URL·text)을 그대로 쓴다. 일반 글(Show 없이)로 우회 제출은 하지 않기로 함.
- **2026-12-15 GeekNews**: Show GN 등록 완료 — https://news.hada.io/topic?id=39025 ("Show GN: Dotchi Pet - 바탕화면을 돌아다니는 픽셀 펫, localhost 접근성 힌트와 GitHub 프로필 카드"). 같은 프로젝트는 일정 기간 재등록 불가라 수정은 글 아래 수정 링크로만 한다. 글 쓴 뒤 받은 질문·피드백은 여기에 모은다.
- GeekNews 규칙 요약: 내가 만든 건 Show 타입, 직접 써 볼 수 있어야 함, 업보트 요청 금지, AI 에이전트의 자동 작성·등록 금지(사람이 붙여 넣고 직접 등록), 이미지 미지원·Markdown 지원.

### GeekNews 글 아래 첫 댓글(설치 안내) 초안
```
설치 안내를 남깁니다.

**Windows**
1. 릴리스 페이지(https://github.com/junhooo111/dotchi-pet/releases/latest)에서 `Dotchi-Pet-Setup-<버전>.exe`를 받아 실행합니다. 관리자 권한은 필요 없습니다.
2. "Windows의 PC 보호" 경고가 뜨면 `추가 정보` → `실행`을 누릅니다. 코드 서명이 아직 없어서 나오는 경고입니다.

**macOS**
1. Apple Silicon은 `-mac-arm64.zip`, Intel은 `-mac-x64.zip`을 받아 압축을 풀고 `Desktop Tamagotchi.app`을 응용 프로그램 폴더로 옮깁니다.
2. 처음 열 때 막히면 터미널에서 `xattr -cr "/Applications/Desktop Tamagotchi.app"`을 실행한 뒤 우클릭 → 열기로 허용합니다.

알이 나타나면 클릭해서 쓰다듬고(약 10번이면 부화), 우클릭하면 메뉴가 열립니다. localhost 페이지를 열어 두면 펫이 접근성 힌트를 말풍선으로 알려 줍니다. 안 되는 점이나 오탐이 있으면 이 댓글이나 GitHub 이슈로 알려 주세요.
```
(서명 경고·xattr 명령은 README 설치 절 기준. 사람이 직접 붙여 넣어 등록한다.)
