import { describe, expect, it } from 'vitest';
import { jointSpent, jointSpentByUser, personalSpent, provisionalSpent, type SpendingEntry } from './spending';

const joint = (amount: string, status: SpendingEntry['status'] = 'pending', userId = 'john'): SpendingEntry => ({
  userId,
  amount,
  kind: 'joint',
  status,
});

const personal = (userId: string, amount: string, status: SpendingEntry['status'] = 'pending'): SpendingEntry => ({
  userId,
  amount,
  kind: 'personal',
  status,
});

describe('jointSpent', () => {
  it('suma los montos negativos como gasto positivo', () => {
    expect(jointSpent([joint('-132900'), joint('-48200')]).toString()).toBe('181100');
  });

  it('ignora registros de tipo personal', () => {
    expect(jointSpent([joint('-100'), personal('john', '-999')]).toString()).toBe('100');
  });

  it('excluye registros con status matched (se cuentan por la transaccion, Fase 3)', () => {
    expect(jointSpent([joint('-100'), joint('-50', 'matched')]).toString()).toBe('100');
  });

  it('incluye no_match_expected (no es lo mismo que matched)', () => {
    expect(jointSpent([joint('-100', 'no_match_expected')]).toString()).toBe('100');
  });

  it('arreglo vacio da cero', () => {
    expect(jointSpent([]).toString()).toBe('0');
  });
});

describe('personalSpent', () => {
  it('suma solo los registros personales de la persona pedida', () => {
    const entries = [personal('john', '-50000'), personal('lina', '-30000'), personal('john', '-20000')];
    expect(personalSpent(entries, 'john').toString()).toBe('70000');
    expect(personalSpent(entries, 'lina').toString()).toBe('30000');
  });

  it('ignora registros de tipo joint', () => {
    expect(personalSpent([joint('-100'), personal('john', '-200')], 'john').toString()).toBe('200');
  });

  it('excluye registros con status matched', () => {
    expect(personalSpent([personal('john', '-100'), personal('john', '-50', 'matched')], 'john').toString()).toBe(
      '100',
    );
  });

  it('persona sin registros da cero', () => {
    expect(personalSpent([personal('john', '-100')], 'lina').toString()).toBe('0');
  });

  it('un abono/interes positivo tipo personal resta del gastado (docs/02-modelo-de-datos.md)', () => {
    // 100 de gasto real, pero llega un abono de 30 (ej. reembolso) -> el gastado neto es 70.
    expect(personalSpent([personal('john', '-100'), personal('john', '30')], 'john').toString()).toBe('70');
  });

  it('acepta entradas sin status (transactions de Fase 3), siempre cuentan', () => {
    const entry: SpendingEntry = { userId: 'john', amount: '-100', kind: 'personal' };
    expect(personalSpent([entry], 'john').toString()).toBe('100');
  });

  it('un registro tipo movement no cuenta ni como personal ni como conjunto (##73)', () => {
    const movement: SpendingEntry = { userId: 'john', amount: '-500', kind: 'movement' };
    expect(personalSpent([movement], 'john').toString()).toBe('0');
    expect(jointSpent([movement]).toString()).toBe('0');
  });
});

describe('jointSpentByUser', () => {
  it('suma solo los registros conjuntos de la persona pedida', () => {
    const entries = [
      joint('-50000', 'pending', 'john'),
      joint('-30000', 'pending', 'lina'),
      joint('-20000', 'pending', 'john'),
    ];
    expect(jointSpentByUser(entries, 'john').toString()).toBe('70000');
    expect(jointSpentByUser(entries, 'lina').toString()).toBe('30000');
  });

  it('ignora registros de tipo personal', () => {
    expect(jointSpentByUser([personal('john', '-100'), joint('-200', 'pending', 'john')], 'john').toString()).toBe(
      '200',
    );
  });

  it('excluye registros con status matched', () => {
    const entries = [joint('-100', 'pending', 'john'), joint('-50', 'matched', 'john')];
    expect(jointSpentByUser(entries, 'john').toString()).toBe('100');
  });

  it('persona sin registros da cero', () => {
    expect(jointSpentByUser([joint('-100', 'pending', 'john')], 'lina').toString()).toBe('0');
  });
});

describe('provisionalSpent (##113)', () => {
  const movement = (amount: string): SpendingEntry => ({ userId: 'john', amount, kind: 'movement', status: 'pending' });

  it('suma todos los registros del kind, sin importar el estado (matched tambien cuenta)', () => {
    const entries = [joint('-300000', 'pending'), joint('-200000', 'matched', 'lina'), joint('-50000', 'no_match_expected')];
    expect(provisionalSpent(entries, 'joint').toString()).toBe('550000');
  });

  it('filtra por persona', () => {
    const entries = [joint('-300000', 'matched', 'john'), joint('-200000', 'pending', 'lina')];
    expect(provisionalSpent(entries, 'joint', 'john').toString()).toBe('300000');
    expect(provisionalSpent(entries, 'joint', 'lina').toString()).toBe('200000');
  });

  it('separa personal de conjunto y excluye movement', () => {
    const entries = [joint('-100'), personal('john', '-40'), movement('-999')];
    expect(provisionalSpent(entries, 'personal', 'john').toString()).toBe('40');
    expect(provisionalSpent(entries, 'joint').toString()).toBe('100');
  });

  it('un monto positivo (ingreso puntual, ##67) resta', () => {
    expect(provisionalSpent([personal('lina', '-50000'), personal('lina', '20000')], 'personal', 'lina').toString()).toBe('30000');
  });

  it('sin registros da 0', () => {
    expect(provisionalSpent([], 'joint').toString()).toBe('0');
  });
});
