// Counter state transitions. The counter never goes below zero.
export const increment = (n) => n + 1;
export const decrement = (n) => Math.max(0, n - 1);
export const reset = () => 0;

// Restores a stored value; anything that is not a non-negative integer becomes 0.
export const sanitize = (v) => (Number.isInteger(v) && v >= 0 ? v : 0);
