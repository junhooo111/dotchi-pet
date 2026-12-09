/**
 * Electron 창 좌표·크기(정수 인자)로 넘길 값을 만든다.
 * Math.round(-0.3) 은 -0 인데, -0 은 V8 에서 정수(Int32)로 취급되지 않아 setPosition/setBounds 가
 * "Error processing argument at index 0, conversion failure" 로 죽는다(화면 왼쪽·위 바깥 좌표를 지날 때 생긴다).
 * 그래서 +0 으로 바꿔 주고, 유한하지 않은 값(NaN·무한)은 0 으로 돌려 창 하나 때문에 앱이 죽지 않게 한다.
 */
export const toInt = (n: number): number => (Number.isFinite(n) ? Math.round(n) + 0 : 0);
