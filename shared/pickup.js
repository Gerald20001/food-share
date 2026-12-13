// Shared by the PostgreSQL API and the standalone browser demo.
export const transitions = {
  approve: { from: 'pending', to: 'approved', listingStatus: 'confirmed' },
  reject: { from: 'pending', to: 'rejected', listingStatus: 'active' },
  cancel: { from: 'pending', to: 'cancelled', listingStatus: 'active' },
  complete: { from: 'approved', to: 'completed', listingStatus: 'completed' }
}

// Kilograms with gram precision. Missing measurements must stay unknown.
export function validWeight(value) {
  return value == null || (
    (typeof value === 'number' || typeof value === 'string') &&
    /^\d{1,6}(?:\.\d{1,3})?$/.test(String(value)) && Number(value) > 0
  )
}
