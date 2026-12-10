export default function NinNameMismatchPrompt({ onContinue, onNotNow, business = false }) {
  return (
    <div>
      <p className="text-sm text-gray-700">
        {business
          ? "Your profile name doesn't match your NIN. Contact support to correct it, then try verification again."
          : "Your profile name doesn't match your NIN. Update it to match your NIN record, then try verification again."}
      </p>
      <div className="mt-5 flex items-center gap-4">
        <button type="button" onClick={onContinue} className="rounded-md bg-[#005823] px-4 py-2.5 text-sm font-semibold text-white">
          {business ? "Get help" : "Update name"}
        </button>
        <button type="button" onClick={onNotNow} className="text-sm font-medium text-gray-600">
          Not now
        </button>
      </div>
    </div>
  );
}
