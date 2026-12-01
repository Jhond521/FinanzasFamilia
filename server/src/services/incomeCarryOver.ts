import { Prisma } from '@prisma/client';

type MonthRef = { id: string; year: number; month: number };
type SourceIncome = { userId: string; label: string; amount: Prisma.Decimal };

/**
 * Mes del que se copian los ingresos al crear un mes nuevo (ticket ##110): el ultimo mes existente
 * con (year, month) menor al que se crea -- no necesariamente el mes calendario inmediatamente
 * anterior, porque se pueden crear meses con huecos. null si no hay ninguno anterior.
 */
export function pickIncomeSourceMonth<M extends MonthRef>(months: M[], year: number, month: number): M | null {
  const key = (m: { year: number; month: number }) => m.year * 12 + (m.month - 1);
  const target = key({ year, month });
  return months
    .filter((m) => key(m) < target)
    .reduce<M | null>((best, m) => (best === null || key(m) > key(best) ? m : best), null);
}

/**
 * Filas de ingreso para el mes nuevo, copiadas del mes origen y marcadas con copiedFromMonthId
 * para que "Ingresos del mes" avise que hay que revisarlas (la marca se pierde al guardar, porque
 * el PUT de ingresos recrea las filas).
 */
export function carriedOverIncomes(sourceMonthId: string, incomes: SourceIncome[]) {
  return incomes.map((income) => ({
    userId: income.userId,
    label: income.label,
    amount: new Prisma.Decimal(income.amount),
    copiedFromMonthId: sourceMonthId,
  }));
}
