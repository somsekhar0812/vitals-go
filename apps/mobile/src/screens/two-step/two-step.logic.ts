export const authenticatorLink = (secret: string) => `otpauth://totp/VitalsGo?secret=${encodeURIComponent(secret)}&issuer=VitalsGo`;

/** Groups of four are easier to type. */
export const spacedKey = (secret: string) => secret.match(/.{1,4}/g)?.join(" ") ?? "";
