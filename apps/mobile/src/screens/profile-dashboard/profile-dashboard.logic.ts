export function profileInitials(name: string | null | undefined) {
  return name?.trim().split(/\s+/).slice(0, 2).map((part) => part.charAt(0).toUpperCase()).join("") || "V";
}
