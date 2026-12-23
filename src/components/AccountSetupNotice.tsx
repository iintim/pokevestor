import { accountSetupGaps } from "@/lib/accounts/config";

export function AccountSetupNotice() {
  const gaps = accountSetupGaps();
  if (gaps.length === 0) return null;
  return (
    <div className="empty-state" role="status">
      <p>
        Accounts need a mail provider for the verification code and, on the live host, persistent storage. These values are not set yet:
      </p>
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
