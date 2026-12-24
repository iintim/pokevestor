import { accountSetupGaps } from "@/lib/accounts/config";

export function AccountSetupNotice() {
  const gaps = accountSetupGaps();
  if (gaps.length === 0) return null;
  return (
    <div className="empty-state" role="status">
      <p>Accounts need persistent storage on the live host. These values are not set yet:</p>
      <ul className="setup-gap-list">
        {gaps.map((gap) => (
          <li key={gap.name}>
            <strong>{gap.name}</strong>
            <span className="muted"> {gap.why}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
