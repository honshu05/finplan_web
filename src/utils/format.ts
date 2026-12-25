export const formatToCrores = (valInRupees: number): string => {
  if (valInRupees < 0) return '₹ 0.00 Cr';
  const crores = valInRupees / 1e7;
  return `₹ ${crores.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} Cr`;
};

export const formatLakhs = (valInRupees: number): string => {
  if (valInRupees <= 0) return '–';
  return `₹ ${(valInRupees / 1e5).toFixed(2)} L`;
};

export const formatAxisCrores = (valInRupees: number): string => (valInRupees / 1e7).toFixed(1);
