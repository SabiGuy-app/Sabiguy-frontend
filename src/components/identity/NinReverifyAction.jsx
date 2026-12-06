import { useState } from "react";

export default function NinReverifyAction({ attemptsRemaining, loading, onConfirm }) {
  const [confirming, setConfirming] = useState(false);
  const noAttemptsLeft = Number.isInteger(attemptsRemaining) && attemptsRemaining <= 0;

  if (noAttemptsLeft) {
    return <p className="mt-2 text-sm text-red-600">No rechecks remain. Please contact support for help.</p>;
  }

  if (!confirming) {
    return (
      <button type="button" onClick={() => setConfirming(true)} disabled={loading} className="mt-2 text-sm font-semibold text-[#005823] underline underline-offset-2 disabled:opacity-50">
        Recheck saved NIN
      </button>
    );
  }

  return (
    <div className="mt-2 text-sm text-gray-700">
      <p>
        Recheck only after correcting your profile name. A failed check uses one attempt
        {Number.isInteger(attemptsRemaining) ? ` (${attemptsRemaining} remaining).` : "."}
      </p>
      <div className="mt-2 flex items-center gap-4">
        <button type="button" onClick={() => setConfirming(false)} disabled={loading} className="font-medium text-gray-600 disabled:opacity-50">Cancel</button>
        <button type="button" onClick={() => { setConfirming(false); onConfirm(); }} disabled={loading} className="font-semibold text-[#005823] disabled:opacity-50">Confirm recheck</button>
      </div>
    </div>
  );
}
