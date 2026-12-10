/** 프로필 카드 속 동물 크기 배율(한 마리·여러 마리 카드 공통). 1 이 기본 크기다. */
export const SIZE_MIN = 0.5;
export const SIZE_MAX = 2;
export const SIZE_STEP = 0.05;

/** 크기 배율을 허용 범위로 맞춘다(0.05 단위, 숫자가 아니면 1) */
export const clampSize = (v: unknown): number => (typeof v === 'number' && Number.isFinite(v) ? Math.min(SIZE_MAX, Math.max(SIZE_MIN, Math.round(v * 20) / 20)) : 1);
