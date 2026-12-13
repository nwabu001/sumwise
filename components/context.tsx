"use client";
import { createContext, useCallback, useContext, useState } from "react";
import { useGetFieldValue, useSetFieldValue, useIsStreaming } from "@openuidev/react-lang";

export interface AskContextValue {
  /** Send a follow-up question, with optional hidden context from the screen. */
  ask: (message: string, context?: unknown) => void;
  busy: boolean;
}

export const AskContext = createContext<AskContextValue>({ ask: () => {}, busy: false });
export const useAsk = () => useContext(AskContext);

export const CurrencyContext = createContext<string>("USD");
export const useCurrency = () => useContext(CurrencyContext);

/**
 * A value the person can change on a screen. Until they touch it, it follows
 * the model's number (which may still be streaming in). Their change is kept
 * in OpenUI's form state, so a pinned screen reopens with their numbers.
 */
export function useOverride<T>(scope: string | undefined, key: string, modelValue: T): [T, (v: T) => void, boolean] {
  const form = `sw:${scope ?? "screen"}`;
  const get = useGetFieldValue();
  const set = useSetFieldValue();
  const stored = get(form, key) as T | undefined;
  const [local, setLocal] = useState<T | undefined>(stored);
  const value = local !== undefined ? local : stored !== undefined ? stored : modelValue;
  const update = useCallback(
    (v: T) => {
      setLocal(v);
      set(form, "Sumwise", key, v, true);
    },
    [form, key, set],
  );
  return [value, update, local !== undefined || stored !== undefined];
}

export function useStreaming() {
  return useIsStreaming();
}
