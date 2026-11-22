"use client";

export default function ReferralEmployeeSelector({ checked, onCheckedChange, name, onNameChange, disabled = false }) {
  const handleToggle = e => {
    onCheckedChange(e.target.checked);
    if (!e.target.checked) onNameChange("");
  };

  return (
    <div className="rounded-xl border border-orange-200 bg-orange-50/40 p-4">
      <label className="flex cursor-pointer items-start gap-3">
        <input type="checkbox" checked={checked} onChange={handleToggle} disabled={disabled} className="mt-1 h-4 w-4 accent-[#F6490D]" />
        <span>
          <span className="block text-sm font-semibold text-gray-800">Are you referring on behalf of someone else?</span>
          <span className="mt-1 block text-xs text-gray-500">The referral will remain under your account. You can optionally mention the person on whose behalf you are referring.</span>
        </span>
      </label>

      {checked && (
        <div className="mt-4">
          <label htmlFor="on_behalf_of_name" className="mb-1.5 block text-sm font-medium text-gray-700">
            Name of the Person <span className="text-red-500">*</span>
          </label>
          <input
            id="on_behalf_of_name"
            type="text"
            value={name}
            onChange={e => onNameChange(e.target.value)}
            disabled={disabled}
            placeholder="Enter the person's full name"
            maxLength={150}
            required
            className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20"
          />
          <p className="mt-1.5 text-xs text-gray-500">This name is for reference only and does not change the actual referrer.</p>
        </div>
      )}
    </div>
  );
}