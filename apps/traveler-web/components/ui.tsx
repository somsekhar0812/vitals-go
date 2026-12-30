import type React from "react";

export type FormStatus = "idle" | "loading" | "success" | "error";

export function Icon({ name, size = 20 }: { name: string; size?: number }) {
  const paths: Record<string, React.ReactNode> = {
    cross: <><path d="M12 4v16M4 12h16" /></>,
    search: <><circle cx="10.8" cy="10.8" r="6.6" /><path d="m16 16 4 4" /></>,
    heart: <path d="M20.5 8.8c0 4.2-8.5 10-8.5 10s-8.5-5.8-8.5-10A4.7 4.7 0 0 1 12 7a4.7 4.7 0 0 1 8.5 1.8Z" />,
    pin: <><path d="M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 1 1 14 0Z" /><circle cx="12" cy="10" r="2" /></>,
    calendar: <><rect x="4" y="5" width="16" height="15" rx="2" /><path d="M8 3v4m8-4v4M4 10h16" /></>,
    file: <><path d="M6 3h8l4 4v14H6z" /><path d="M14 3v5h5M9 13h6m-6 3h6" /></>,
    lock: <><rect x="5" y="10" width="14" height="11" rx="2" /><path d="M8 10V7a4 4 0 0 1 8 0v3" /></>,
    bell: <><path d="M18 9a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9m-8 12h4" /></>,
    arrow: <><path d="M5 12h14m-6-6 6 6-6 6" /></>,
    back: <><path d="m14 6-6 6 6 6" /></>,
    plus: <><path d="M12 5v14M5 12h14" /></>,
    check: <path d="m5 12 4 4L19 6" />,
    shield: <><path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Z" /><path d="m9 12 2 2 4-4" /></>,
    home: <><path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-6v-7h-4v7H4a1 1 0 0 1-1-1z" /></>,
    journey: <><rect x="4" y="5" width="16" height="15" rx="2" /><path d="M8 3v4m8-4v4M4 10h16m3 2h-3m0 0 2-2m-2 2 2 2" /></>,
    profile: <><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></>,
    compass: <><circle cx="12" cy="12" r="9.5" /><path d="m16.2 7.8-2.1 6.3-6.3 2.1 2.1-6.3z" /></>,
    bookings: <><rect x="3" y="4" width="18" height="18" rx="2" /><path d="M8 2v4m8-4v4M3 10h18M8 14h.01M12 14h.01M16 14h.01M8 18h.01M12 18h.01M16 18h.01" /></>,
    locker: <><rect x="3" y="10" width="18" height="12" rx="2" /><path d="M7 10V7a5 5 0 0 1 10 0v3" /><circle cx="12" cy="16" r="1" /></>,
    account: <><circle cx="12" cy="12" r="9.5" /><circle cx="12" cy="10" r="4" /><path d="M18 19.5a6 6 0 0 0-12 0" /></>,
    care: <><rect x="3" y="3" width="18" height="18" rx="2" /><path d="M8 12h8m-4-4v8" /></>,
    emergency: <><path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Z" /><path d="M12 8v4m0 4h.01" /></>,
    help: <><circle cx="12" cy="12" r="9.5" /><path d="M9.1 9a3 3 0 0 1 5.8 1c0 2-2.9 3-2.9 3m0 4h.01" /></>,
    menu: <><path d="M4 6h16M4 12h16M4 18h16" /></>,
  };
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      {paths[name] ?? paths.cross}
    </svg>
  );
}

export function DemoTag() {
  return <span className="demo-tag"><span className="demo-dot" /> Sample</span>;
}

export function Button({
  children, onClick, variant = "primary", type = "button", disabled = false,
}: {
  children: React.ReactNode; onClick?: () => void; variant?: "primary" | "secondary" | "text" | "danger"; type?: "button" | "submit"; disabled?: boolean;
}) {
  return <button className={`button button-${variant}`} type={type} onClick={onClick} disabled={disabled}>{children}</button>;
}

export function Field({ label, placeholder, type = "text", required = false, defaultValue, autoComplete, minLength, name, disabled = false }: {
  label: string; placeholder?: string; type?: string; required?: boolean; defaultValue?: string; autoComplete?: string; minLength?: number; name?: string; disabled?: boolean;
}) {
  return <label className="field"><span>{label}{required && <span className="required"> *</span>}</span><input type={type} placeholder={placeholder} required={required} disabled={disabled} pattern={required && type === "text" ? ".*\\S.*" : undefined} title={required && type === "text" ? "Enter at least one non-space character." : undefined} defaultValue={defaultValue} autoComplete={autoComplete} minLength={minLength} name={name} /></label>;
}

export function StatusNote({ status, success, error }: { status: FormStatus; success: string; error?: string }) {
  if (status === "loading") return <p className="status status-loading" role="status">Please wait…</p>;
  if (status === "success") return <p className="status status-success" role="status">{success}</p>;
  if (status === "error") return <p className="status status-error" role="alert">{error ?? "Something went wrong. Please try again."}</p>;
  return null;
}
