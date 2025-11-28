// Currency and date formatting utilities

export const formatCurrency = (amount) => {
  if (!amount && amount !== 0) return 'OMR 0.000';
  return new Intl.NumberFormat('en-OM', {
    style: 'currency',
    currency: 'OMR',
    minimumFractionDigits: 3,
    maximumFractionDigits: 3
  }).format(amount);
};

export const formatDate = (dateString) => {
  if (!dateString) return 'N/A';
  return new Date(dateString).toLocaleDateString('en-OM', {
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  });
};
