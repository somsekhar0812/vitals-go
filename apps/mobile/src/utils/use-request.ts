import { useCallback, useRef, useState } from "react";
import { useFocusEffect } from "expo-router";
import { requestErrorMessage } from "./authenticated-api";

/** Loads data each time the screen is shown, and stops if the person leaves. */
export function useLoad<T>(load: (signal: AbortSignal) => Promise<T>) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const latest = useRef(load);
  latest.current = load;
  useFocusEffect(useCallback(() => {
    const controller = new AbortController();
    setError(null);
    latest.current(controller.signal)
      .then((value) => { if (!controller.signal.aborted) setData(value); })
      .catch((cause: unknown) => { if (!controller.signal.aborted) setError(requestErrorMessage(cause)); });
    return () => controller.abort();
  }, [attempt]));
  return { data, error, reload: () => setAttempt((count) => count + 1) };
}

/** Runs one action at a time and keeps its result for the screen. */
export function useAction() {
  const running = useRef(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const run = async (work: () => Promise<void>): Promise<boolean> => {
    if (running.current) return false;
    running.current = true;
    setBusy(true);
    setError(null);
    try {
      await work();
      return true;
    } catch (cause) {
      setError(requestErrorMessage(cause));
      return false;
    } finally {
      running.current = false;
      setBusy(false);
    }
  };
  return { busy, error, setError, run };
}
