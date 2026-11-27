import { useEffect, useRef } from "react";
import { useBlocker } from "react-router-dom";

export function useProjectDirtyState({
  initialValue,
  currentValue,
  emptyValue,
  isNew,
  createdProjectId,
  ready,
  saving,
  deleting,
  confirm,
}: {
  initialValue: string;
  currentValue: string;
  emptyValue: string;
  isNew: boolean;
  createdProjectId: string | null;
  ready: boolean;
  saving: boolean;
  deleting: boolean;
  confirm: (message: string, confirmLabel?: string) => Promise<boolean>;
}) {
  const initialState = useRef(initialValue);
  const baseline = isNew && !createdProjectId ? emptyValue : initialState.current;
  const isDirty = ready && baseline !== currentValue;
  const blocker = useBlocker(isDirty && !saving && !deleting);
  const blockedLocationKey =
    blocker.state === "blocked" ? blocker.location.key : null;

  useEffect(() => {
    if (blocker.state !== "blocked") return undefined;
    let active = true;
    void confirm(
      "You have unsaved changes. Leave this page and discard them?",
      "Discard changes",
    ).then((proceed) => {
      if (!active) return;
      if (proceed) blocker.proceed();
      else blocker.reset();
    });
    return () => {
      active = false;
    };
  }, [blocker.state, blockedLocationKey, confirm]);

  return { initialState, isDirty };
}
