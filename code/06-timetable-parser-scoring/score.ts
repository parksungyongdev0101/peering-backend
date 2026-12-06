/**
 * 채점 규칙.
 *
 * 정답 라벨이 붙은 파일은 라벨 기준으로, 없는 파일은 라벨 없이 계산 가능한 대리지표로 잰다.
 * 대리지표는 "다 받아주면 점수가 오르는" 방향으로 게임되지 않게 설계했다:
 *   - 회수율(recall)은 올리기 쉽지만, 충돌률과 축 정합성이 같이 떨어지면 총점이 내려간다.
 *   - 그래서 총점은 회수율 × 정합성으로 곱한다.
 */
import type { InterpretResult, Slot } from "../src/algorithms/types";
import { allSlots } from "../src/algorithms/types";
import { isKnownSubject } from "./subjectDict";

export interface FileScore {
  file: string;
  /** 시간표를 하나라도 뽑아냈는가 */
  produced: boolean;
  slotCount: number;
  days: number;
  periods: number;
  /** 같은 (반,요일,교시)에 서로 다른 과목이 배정된 비율 — 낮을수록 좋다 */
  conflictRate: number;
  /** 요일×교시 격자에서 채워진 칸 비율 */
  gridDensity: number;
  /** subject가 null이 아닌 슬롯 비율 */
  subjectRate: number;
  /** 뽑은 과목명이 실제로 과목 사전에 있는 비율 — 정확도 대리지표 */
  knownSubjectRate: number;
  /** 라벨이 있을 때만: 슬롯 단위 F1 */
  f1?: number;
  ms: number;
  error?: string;
}

export function scoreResult(
  file: string,
  result: InterpretResult,
  ms: number,
  label?: LabeledSlots,
): FileScore {
  const slots = allSlots(result);
  const days = new Set(slots.map((s) => s.day_of_week));
  const periods = new Set(slots.map((s) => s.period));

  // 충돌: 같은 (반,요일,교시)에 다른 과목
  const byKey = new Map<string, Set<string>>();
  for (const c of result.classes) {
    for (const s of c.slots) {
      const key = `${c.classCode ?? ""}|${s.day_of_week}|${s.period}`;
      const set = byKey.get(key) ?? new Set<string>();
      set.add(s.subject ?? "");
      byKey.set(key, set);
    }
  }
  const conflicts = [...byKey.values()].filter((v) => v.size > 1).length;
  const conflictRate = byKey.size ? conflicts / byKey.size : 0;

  const cells = days.size * periods.size;
  const gridDensity = cells ? Math.min(1, byKey.size / cells) : 0;
  const subjectRate = slots.length ? slots.filter((s) => s.subject).length / slots.length : 0;
  const withSubject = slots.filter((s) => s.subject);
  const knownSubjectRate = withSubject.length
    ? withSubject.filter((s) => isKnownSubject(s.subject!)).length / withSubject.length
    : 0;

  const score: FileScore = {
    file,
    produced: slots.length > 0,
    slotCount: slots.length,
    days: days.size,
    periods: periods.size,
    conflictRate,
    gridDensity,
    subjectRate,
    knownSubjectRate,
    ms,
  };
  if (label) score.f1 = f1Against(result, label);
  return score;
}

export interface LabeledSlots {
  /**
   * "반|요일:교시" → 과목명. 반이 없으면 빈 문자열.
   * 반을 키에 넣는 이유: 반별 열 시간표(학교 전체 시간표)는 같은 (요일,교시)에 반 수만큼
   * 슬롯이 있다. "요일:교시"만 쓰면 반 6개가 서로 덮어써서 210칸이 35칸으로 뭉개진다.
   */
  expected: Record<string, string>;
}

export function labelKey(classCode: string | null, day: number, period: number): string {
  return `${classCode ?? ""}|${day}:${period}`;
}

function f1Against(result: InterpretResult, label: LabeledSlots): number {
  const got = new Map<string, string>();
  for (const c of result.classes) {
    for (const s of c.slots) {
      got.set(labelKey(c.classCode, s.day_of_week, s.period), normalize(s.subject ?? ""));
    }
  }
  const want = new Map<string, string>();
  for (const [k, v] of Object.entries(label.expected)) want.set(k, normalize(v));

  let tp = 0;
  for (const [k, v] of want) if (got.get(k) === v && v) tp++;
  const precision = got.size ? tp / got.size : 0;
  const recall = want.size ? tp / want.size : 0;
  return precision + recall === 0 ? 0 : (2 * precision * recall) / (precision + recall);
}

/** 과목명 비교 정규화 — "자 율"/"자율", "체육"/"체 육" 를 같게 본다. */
export function normalize(s: string): string {
  return s.replace(/\s+/g, "").replace(/[()（）]/g, "").trim();
}

export interface Aggregate {
  algorithm: string;
  files: number;
  producedRate: number;
  meanSlots: number;
  meanConflict: number;
  meanDensity: number;
  meanSubjectRate: number;
  meanKnownRate: number;
  /** 라벨 있는 파일들의 평균 F1 (없으면 null) */
  meanF1: number | null;
  labeledCount: number;
  p50ms: number;
  p95ms: number;
  /** 종합점수 — 알고리즘 채택 판정에 쓰는 단일 숫자 */
  total: number;
}

export function aggregate(algorithm: string, scores: FileScore[]): Aggregate {
  const n = scores.length || 1;
  const produced = scores.filter((s) => s.produced);
  const mean = (f: (s: FileScore) => number, from = produced) =>
    from.length ? from.reduce((a, s) => a + f(s), 0) / from.length : 0;

  const labeled = scores.filter((s) => s.f1 != null);
  const meanF1 = labeled.length ? labeled.reduce((a, s) => a + (s.f1 ?? 0), 0) / labeled.length : null;

  const ms = scores.map((s) => s.ms).sort((a, b) => a - b);
  const producedRate = produced.length / n;
  const meanConflict = mean((s) => s.conflictRate);
  const meanDensity = mean((s) => s.gridDensity);
  const meanSubjectRate = mean((s) => s.subjectRate);
  const meanKnownRate = mean((s) => s.knownSubjectRate);

  // 라벨이 있으면 F1이 진실. 없으면 대리지표 곱.
  // 곱으로 묶는 이유: "다 받아주기"로 producedRate만 올리면 충돌률이 올라 총점이 되레 내려간다.
  //
  // iteration 4에서 subjectRate → knownSubjectRate로 교체했다. subjectRate는 "subject가
  // null이 아닌가"라 항상 100%였고(무의미), 남은 물음은 "그게 정말 과목명인가"이기 때문.
  const proxy = producedRate * (1 - meanConflict) * meanDensity * meanKnownRate;
  const total = meanF1 != null ? 0.7 * meanF1 + 0.3 * proxy : proxy;

  return {
    algorithm,
    files: scores.length,
    producedRate,
    meanSlots: mean((s) => s.slotCount),
    meanConflict,
    meanDensity,
    meanSubjectRate,
    meanKnownRate,
    meanF1,
    labeledCount: labeled.length,
    p50ms: ms[Math.floor(ms.length * 0.5)] ?? 0,
    p95ms: ms[Math.floor(ms.length * 0.95)] ?? 0,
    total,
  };
}

export function formatAggregate(a: Aggregate): string {
  const pct = (x: number) => `${(x * 100).toFixed(1)}%`;
  return [
    `  ${a.algorithm}`,
    `    총점        ${a.total.toFixed(4)}`,
    `    파싱성공률   ${pct(a.producedRate)}  (${a.files}개 중)`,
    `    평균슬롯     ${a.meanSlots.toFixed(1)}`,
    `    충돌률      ${pct(a.meanConflict)}   (낮을수록 좋음)`,
    `    격자밀도     ${pct(a.meanDensity)}`,
    `    과목추출률   ${pct(a.meanSubjectRate)}`,
    `    ★과목사전일치 ${pct(a.meanKnownRate)}  (정확도 대리지표)`,
    a.meanF1 != null ? `    F1(라벨 ${a.labeledCount}개) ${a.meanF1.toFixed(3)}` : `    F1          (라벨 없음)`,
    `    해석시간     p50 ${a.p50ms}ms  p95 ${a.p95ms}ms`,
  ].join("\n");
}
