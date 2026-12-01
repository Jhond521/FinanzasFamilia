import { Prisma } from '@prisma/client';

const { Decimal } = Prisma;
type DecimalInput = InstanceType<typeof Prisma.Decimal> | string | number;

export type MatchableTransaction = {
  ownerUserId: string;
  amount: DecimalInput;
  date: string; // YYYY-MM-DD
};

export type MatchableQuickEntry = {
  id: string;
  userId: string;
  amount: DecimalInput;
  date: string; // YYYY-MM-DD
};

/**
 * Candidatos de match para una transaccion: mismo dueño, **monto exacto con signo** y **misma
 * fecha** (ticket ##114 -- reemplaza la regla original de RF5 de |valor| y +-3 dias, que proponia
 * un gasto anotado contra un abono del banco del mismo valor o contra transacciones de otro dia).
 *
 * El signo se compara sobre los montos GUARDADOS: en /r un gasto se digita positivo por velocidad,
 * pero el server lo niega al guardar (routes/quickEntries.ts), asi que en BD queda negativo igual
 * que en el extracto; un ingreso anotado (digitado negativo) queda positivo, igual que un abono.
 * Recibe solo quick entries ya filtradas por el caller a `status='pending'`; si el resultado
 * tiene mas de un candidato, no se matchea automaticamente (decision confirmada del ticket #2 —
 * el caller debe ofrecerlos en la vista de "Candidatos de match" para resolucion manual).
 */
export function findMatchCandidates(
  transaction: MatchableTransaction,
  quickEntries: MatchableQuickEntry[],
): MatchableQuickEntry[] {
  const transactionAmount = new Decimal(transaction.amount);
  return quickEntries.filter(
    (entry) =>
      entry.userId === transaction.ownerUserId &&
      new Decimal(entry.amount).equals(transactionAmount) &&
      entry.date === transaction.date,
  );
}
