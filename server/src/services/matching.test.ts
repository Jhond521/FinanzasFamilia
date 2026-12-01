import { describe, expect, it } from 'vitest';
import { findMatchCandidates, type MatchableQuickEntry, type MatchableTransaction } from './matching';

const johnEntry = (overrides: Partial<MatchableQuickEntry> = {}): MatchableQuickEntry => ({
  id: 'qe1',
  userId: 'john',
  amount: '-132900',
  date: '2026-06-15',
  ...overrides,
});

const johnTx = (overrides: Partial<MatchableTransaction> = {}): MatchableTransaction => ({
  ownerUserId: 'john',
  amount: '-132900',
  date: '2026-06-15',
  ...overrides,
});

describe('findMatchCandidates', () => {
  it('encuentra un candidato con mismo dueño, monto exacto y misma fecha', () => {
    const result = findMatchCandidates(johnTx(), [johnEntry()]);
    expect(result).toHaveLength(1);
  });

  it('no matchea si la fecha es distinta, aunque sea un dia (##114)', () => {
    expect(findMatchCandidates(johnTx({ date: '2026-06-16' }), [johnEntry({ date: '2026-06-15' })])).toHaveLength(0);
    expect(findMatchCandidates(johnTx({ date: '2026-06-14' }), [johnEntry({ date: '2026-06-15' })])).toHaveLength(0);
  });

  it('no matchea si el dueño es distinto', () => {
    const result = findMatchCandidates(johnTx(), [johnEntry({ userId: 'lina' })]);
    expect(result).toHaveLength(0);
  });

  it('no matchea si el monto no es exacto', () => {
    const result = findMatchCandidates(johnTx({ amount: '-132900' }), [johnEntry({ amount: '-132901' })]);
    expect(result).toHaveLength(0);
  });

  it('retorna varios candidatos cuando hay ambiguedad (para resolucion manual)', () => {
    const result = findMatchCandidates(johnTx(), [johnEntry({ id: 'qe1' }), johnEntry({ id: 'qe2' })]);
    expect(result.map((e) => e.id).sort()).toEqual(['qe1', 'qe2']);
  });

  it('no matchea un gasto anotado contra un abono del mismo valor (signo distinto, ##114)', () => {
    // En /r el gasto se digita positivo pero se guarda negativo; la transaction +84661 es un abono.
    expect(findMatchCandidates(johnTx({ amount: '84661' }), [johnEntry({ amount: '-84661' })])).toHaveLength(0);
  });

  it('un ingreso anotado (guardado positivo) matchea con un abono del mismo valor y dia (##114)', () => {
    expect(findMatchCandidates(johnTx({ amount: '250000' }), [johnEntry({ amount: '250000' })])).toHaveLength(1);
  });
});
