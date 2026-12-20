import { useEffect, useState } from "react";
import { getAuthenticatedProfile } from "../../api/auth";
import { updateUserProfile } from "../../api/user";
import { updateProviderProfileDetails } from "../../api/provider";
import { useAuthStore } from "../../stores/auth.store";
import NinReverifyAction from "./NinReverifyAction";

const normalizeName = (value) => String(value || "").trim().replace(/\s+/g, " ");
const readProfileName = (profile) => {
  const details = profile?.data?.profile || profile?.data?.provider || profile?.data?.user || profile?.data || profile?.profile || profile;
  return normalizeName(details?.fullName);
};

export default function NinNameCorrection({ initialName = "", accountType = "buyer", onboarding = false, attemptsRemaining, onReverify, onBack, onSupport, onNameSaved, loading }) {
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");
  const [supportConfirmed, setSupportConfirmed] = useState(false);

  useEffect(() => {
    setSaved(false);
    setSupportConfirmed(false);
  }, [attemptsRemaining]);

  useEffect(() => {
    if (accountType === "business") return;
    let active = true;
    const applyName = (name) => {
      if (!active) return;
      const [first, ...rest] = normalizeName(name).split(" ");
      setFirstName(first || "");
      setLastName(rest.join(" "));
    };
    applyName(initialName);
    if (onboarding) return () => { active = false; };
    getAuthenticatedProfile()
      .then((profile) => applyName(readProfileName(profile) || initialName))
      .catch(() => {});
    return () => { active = false; };
  }, [accountType, initialName, onboarding]);

  const saveName = async (event) => {
    event.preventDefault();
    const fullName = normalizeName(`${firstName} ${lastName}`);
    if (!firstName.trim() || !lastName.trim()) {
      setError("Enter both your first name and surname.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      const saveProfile = accountType === "provider" ? updateProviderProfileDetails : updateUserProfile;
      const response = await saveProfile({ fullName });
      if (response?.success === false) throw new Error(response.message || "Could not update your name.");
      let persistedName = fullName;
      if (!onboarding) {
        const profile = await getAuthenticatedProfile();
        persistedName = readProfileName(profile);
        if (persistedName.toLowerCase() !== fullName.toLowerCase()) {
          throw new Error("Your name change could not be confirmed. Please try again or contact support.");
        }
      }
      if (!onboarding) {
        useAuthStore.getState().updateUser((current) => {
          if (!current) return current;
          const updated = { fullName: persistedName, ...(accountType === "provider" ? { ninVerified: false } : {}) };
          return current.data
            ? { ...current, data: { ...current.data, ...updated } }
            : current.user
              ? { ...current, user: { ...current.user, ...updated } }
              : { ...current, ...updated };
        });
      }
      onNameSaved?.(persistedName);
      setSaved(true);
    } catch (saveError) {
      setError(saveError?.response?.data?.message || saveError.message || "Could not update your name. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  if (accountType === "business") {
    return (
      <section aria-label="Business name correction" className="space-y-4">
        <div>
          <h2 className="text-lg font-semibold text-gray-900">Correct your profile name</h2>
          <p className="mt-1 text-sm text-gray-600">
            Business account names can't be changed here yet. Ask support to correct the name on your account before rechecking your saved NIN.
          </p>
        </div>
        <div className="flex items-center gap-4">
          <button type="button" onClick={onBack} disabled={loading} className="text-sm font-medium text-gray-600 disabled:opacity-50">Back</button>
          <button type="button" onClick={onSupport} className="rounded-md bg-[#005823] px-4 py-2.5 text-sm font-semibold text-white">Chat with support</button>
        </div>
        <label className="flex items-start gap-2 text-sm text-gray-700">
          <input
            type="checkbox"
            checked={supportConfirmed}
            onChange={(event) => setSupportConfirmed(event.target.checked)}
            disabled={loading}
            className="mt-1 accent-[#005823]"
          />
          Support has confirmed that my account name was corrected.
        </label>
        {supportConfirmed && (
          <NinReverifyAction
            attemptsRemaining={attemptsRemaining}
            loading={loading}
            onConfirm={onReverify}
          />
        )}
      </section>
    );
  }

  return (
    <section aria-label="Correct your profile name" className="space-y-4">
      <div>
        <h2 className="text-lg font-semibold text-gray-900">Correct your profile name</h2>
        <p className="mt-1 text-sm text-gray-600">Enter your name exactly as it appears on your NIN record.</p>
      </div>
      <form onSubmit={saveName} className="space-y-3">
        <label className="block text-sm font-medium text-gray-700">
          First name
          <input value={firstName} onChange={(event) => { setFirstName(event.target.value); setSaved(false); }} autoComplete="given-name" className="mt-1 w-full rounded-md border border-gray-300 px-4 py-3 text-sm focus:border-[#34805A] focus:outline-none" />
        </label>
        <label className="block text-sm font-medium text-gray-700">
          Last name (surname)
          <input value={lastName} onChange={(event) => { setLastName(event.target.value); setSaved(false); }} autoComplete="family-name" className="mt-1 w-full rounded-md border border-gray-300 px-4 py-3 text-sm focus:border-[#34805A] focus:outline-none" />
        </label>
        {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
        <div className="flex items-center gap-4">
          <button type="button" onClick={onBack} disabled={saving || loading} className="text-sm font-medium text-gray-600">Back</button>
          <button type="submit" disabled={saving || loading || !firstName.trim() || !lastName.trim()} className="rounded-md bg-[#005823] px-4 py-2.5 text-sm font-semibold text-white disabled:bg-gray-300">
            {saving ? "Saving..." : "Save name"}
          </button>
        </div>
      </form>
      {saved && (
        <div>
          <p className="text-sm text-green-700">Name saved. Recheck your NIN when you are ready.</p>
          <NinReverifyAction attemptsRemaining={attemptsRemaining} loading={loading} onConfirm={onReverify} />
        </div>
      )}
    </section>
  );
}
