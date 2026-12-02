/** $1,234 · −$50 · +$20 (with sign = true). */
export const money = (n, sign = false) => {
  const v = Math.round(Number(n || 0) * 100) / 100;
  const abs = Math.abs(v).toLocaleString(undefined, { maximumFractionDigits: 2 });
  return `${v < 0 ? '−$' : sign && v > 0 ? '+$' : '$'}${abs}`;
};
