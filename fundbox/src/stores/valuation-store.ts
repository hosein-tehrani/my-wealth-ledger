"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";

/**
 * Client-side VIEW state only (spec §68).
 * Never stores tokens, passwords, or any authority over financial mutations.
 */
interface ValuationState {
  /** Dashboard/fund valuation display currency — a viewing preference. */
  displayAssetCode: string;
  setDisplayAssetCode: (assetCode: string) => void;
  /** Last known price snapshot, cached for offline read-only display. */
  cachedPrices: Record<string, { valueRial: string; status: string; businessTime: string | null }>;
  setCachedPrices: (
    prices: { assetCode: string; valueRial: string; status: string; businessTime: string | null }[],
  ) => void;
}

export const useValuationStore = create<ValuationState>()(
  persist(
    (set) => ({
      displayAssetCode: "IRR",
      setDisplayAssetCode: (assetCode) => set({ displayAssetCode: assetCode }),
      cachedPrices: {},
      setCachedPrices: (prices) =>
        set((state) => ({
          cachedPrices: prices.reduce(
            (acc, price) => ({
              ...acc,
              [price.assetCode]: {
                valueRial: price.valueRial,
                status: price.status,
                businessTime: price.businessTime,
              },
            }),
            { ...state.cachedPrices },
          ),
        })),
    }),
    { name: "fundbox-valuation-view" },
  ),
);
