import { Prisma } from '@prisma/client';
import { describe, expect, it } from 'vitest';
import { carriedOverIncomes, pickIncomeSourceMonth } from './incomeCarryOver';

const m = (id: string, year: number, month: number) => ({ id, year, month });

describe('pickIncomeSourceMonth (##110)', () => {
  it('null si no hay meses anteriores', () => {
    expect(pickIncomeSourceMonth([], 2026, 12)).toBeNull();
    expect(pickIncomeSourceMonth([m('ene27', 2027, 1)], 2026, 12)).toBeNull();
  });

  it('toma el mes calendario anterior si existe', () => {
    expect(pickIncomeSourceMonth([m('oct', 2026, 10), m('nov', 2026, 11)], 2026, 12)?.id).toBe('nov');
  });

  it('con huecos toma el ultimo mes existente anterior', () => {
    expect(pickIncomeSourceMonth([m('ene', 2026, 1), m('abr', 2026, 4)], 2026, 3)?.id).toBe('ene');
  });

  it('cruza el cambio de anio', () => {
    expect(pickIncomeSourceMonth([m('dic25', 2025, 12), m('nov25', 2025, 11)], 2026, 1)?.id).toBe('dic25');
  });

  it('ignora el mismo mes y los posteriores', () => {
    expect(pickIncomeSourceMonth([m('mar', 2026, 3), m('feb', 2026, 2)], 2026, 3)?.id).toBe('feb');
  });
});

describe('carriedOverIncomes (##110)', () => {
  it('copia persona, label y monto y marca el mes origen', () => {
    const rows = carriedOverIncomes('nov', [{ userId: 'john', label: 'Salario', amount: new Prisma.Decimal('6000000.50') }]);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ userId: 'john', label: 'Salario', copiedFromMonthId: 'nov' });
    expect(rows[0].amount.toString()).toBe('6000000.5');
  });

  it('sin ingresos en el origen no devuelve filas', () => {
    expect(carriedOverIncomes('nov', [])).toEqual([]);
  });
});
