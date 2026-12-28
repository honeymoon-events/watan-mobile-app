/**
 * Returns consistent 1–2 letter uppercase initials across the entire app.
 * e.g. "Aruna Jyothi" -> "AJ", "Aruna" -> "A", "Guest" -> "G"
 */
export function getUserInitials(name, fallback = 'W') {
  const cleaned = String(name || '').trim();
  if (!cleaned) {
    return fallback;
  }
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length === 1) {
    return parts[0].charAt(0).toUpperCase();
  }
  return (parts[0].charAt(0) + parts[1].charAt(0)).toUpperCase();
}

export function getFirstName(name, fallback = 'Guest') {
  const cleaned = String(name || '').trim();
  if (!cleaned) {
    return fallback;
  }
  return cleaned.split(/\s+/)[0] || fallback;
}
