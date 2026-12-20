/**
 * Escapes regex metacharacters in user search input to avoid malformed queries
 * or catastrophic backtracking (ReDoS).
 */
function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Trims string input safely; returns empty string for non-string values.
 */
function cleanString(value) {
  return typeof value === 'string' ? value.trim() : '';
}

module.exports = { escapeRegex, cleanString };
