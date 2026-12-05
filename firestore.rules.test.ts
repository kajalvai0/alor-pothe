/**
 * Security Rules Specification Verification Tests (Phase 0 TDD)
 * Validates Dirty Dozen adversarial payloads against firestore.rules expectations.
 */

export const DIRTY_DOZEN_CASES = [
  { name: 'Unauthenticated site_settings tamper', collection: 'site_settings/main', expected: 'PERMISSION_DENIED' },
  { name: 'Unverified admin email spoof', collection: 'site_settings/main', expected: 'PERMISSION_DENIED' },
  { name: 'Unauthenticated leaderboard submission', collection: 'leaderboard/e0', expected: 'PERMISSION_DENIED' },
  { name: 'UID spoofing on leaderboard', collection: 'leaderboard/e0b', expected: 'PERMISSION_DENIED' },
  { name: 'Non-admin standalone question injection', collection: 'questions/q999', expected: 'PERMISSION_DENIED' },
  { name: 'Non-admin book catalog tamper', collection: 'books/book-1', expected: 'PERMISSION_DENIED' },
  { name: 'Foreign blog overwrite attempt', collection: 'blogs/blog-a', expected: 'PERMISSION_DENIED' },
  { name: 'Self-assigned admin escalation', collection: 'admins/attacker', expected: 'PERMISSION_DENIED' },
  { name: 'Shadow field injection on leaderboard', collection: 'leaderboard/e1', expected: 'PERMISSION_DENIED' },
  { name: 'Score inflation attack (> 500)', collection: 'leaderboard/e2', expected: 'PERMISSION_DENIED' },
  { name: '1MB string exhaustion on name', collection: 'leaderboard/e4', expected: 'PERMISSION_DENIED' },
  { name: 'Path ID poisoning with illegal chars', collection: 'leaderboard/bad$id', expected: 'PERMISSION_DENIED' },
  { name: 'Client-forged createdAt timestamp', collection: 'leaderboard/e5', expected: 'PERMISSION_DENIED' },
  { name: 'Non-admin admins collection list', collection: 'admins', expected: 'PERMISSION_DENIED' },
];
