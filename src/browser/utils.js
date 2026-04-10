/**
 * Random delay between min and max ms (default 3–10 sec).
 * Mimics human browsing pace.
 */
export function randomDelay(min = 3000, max = 10000) {
  const ms = Math.floor(Math.random() * (max - min + 1)) + min;
  return new Promise(resolve => setTimeout(resolve, ms));
}
