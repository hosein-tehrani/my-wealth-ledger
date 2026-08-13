import { available, exceedsPrecision, normalizeForAsset, q } from "@/lib/quantity";
import { formatQuantity } from "@/lib/formatting/number";
import { precisionOf } from "@/lib/assets";
import { transaction, type Tx } from "../db/prisma";
import { errors } from "../errors";
import { PersonalBoxRepository } from "../repositories/personal-box-repository";
import { TransactionRepository } from "../repositories/transaction-repository";
import { ownedBox, toView } from "./asset-box-service";

/**
 * TransactionService — personal deposits and withdrawals.
 *
 * Every mutation is a single database transaction (spec §3 rule 4) and every
 * balance change goes through the guarded UPDATE in PersonalBoxRepository, so an
 * overdraft is impossible even under concurrency.
 */
export const TransactionService = {
  async deposit(userId: string, boxId: string, rawAmount: string, note?: string) {
    return transaction(async (tx) => {
      const box = await ownedBox(userId, boxId, tx);
      const amount = assertAmount(rawAmount, box.assetCode);

      // Deposit raises totalOwned; allocated is untouched.
      const ok = await PersonalBoxRepository.applyDelta(box.id, amount, q(0), tx);
      if (!ok) throw errors.internal();

      await TransactionRepository.record(
        {
          userId,
          personalBoxId: box.id,
          assetCode: box.assetCode,
          amount,
          direction: "IN",
          type: "DEPOSIT",
          note: note ?? null,
        },
        tx,
      );

      return refreshed(tx, box.id);
    });
  },

  async withdraw(userId: string, boxId: string, rawAmount: string, note?: string) {
    return transaction(async (tx) => {
      const box = await ownedBox(userId, boxId, tx);
      const amount = assertAmount(rawAmount, box.assetCode);

      const usable = available(
        box.totalOwned as unknown as string,
        box.allocated as unknown as string,
      );
      if (amount.gt(usable)) {
        throw errors.insufficient(
          `موجودی قابل استفاده کافی نیست. حداکثر ${formatQuantity(usable, box.assetCode, { withUnit: true })} می‌توانی برداشت کنی.`,
        );
      }

      // Withdrawal lowers totalOwned. The guard clause also re-checks
      // allocated <= totalOwned, so invested quantity can never be withdrawn.
      const ok = await PersonalBoxRepository.applyDelta(box.id, amount.neg(), q(0), tx);
      if (!ok) throw errors.insufficient();

      await TransactionRepository.record(
        {
          userId,
          personalBoxId: box.id,
          assetCode: box.assetCode,
          amount,
          direction: "OUT",
          type: "WITHDRAWAL",
          note: note ?? null,
        },
        tx,
      );

      return refreshed(tx, box.id);
    });
  },
};

/** Server-side amount validation: positive, precise, asset-appropriate (§98). */
export function assertAmount(rawAmount: string, assetCode: string) {
  const amount = q(rawAmount);
  if (!amount.isFinite() || amount.lte(0)) {
    throw errors.validation("مقدار باید بزرگ‌تر از صفر باشد.");
  }
  if (exceedsPrecision(amount, assetCode)) {
    throw errors.precision(`برای این دارایی حداکثر ${precisionOf(assetCode)} رقم اعشار مجاز است.`);
  }
  return normalizeForAsset(amount, assetCode);
}

async function refreshed(tx: Tx, boxId: string) {
  const box = await PersonalBoxRepository.findById(boxId, tx);
  if (!box) throw errors.internal();
  return toView(box);
}
