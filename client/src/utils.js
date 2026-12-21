export const money = value => new Intl.NumberFormat('ka-GE', { style: 'currency', currency: 'GEL', maximumFractionDigits: 0 }).format(Number(value || 0));
export const categoryLabels = { CPU: 'პროცესორები', GPU: 'ვიდეოკარტები', MOTHERBOARD: 'დედაპლატები', RAM: 'ოპერატიული მეხსიერება', STORAGE: 'SSD / HDD', PSU: 'კვების ბლოკები', CASE: 'კომპიუტერის კეისები', COOLER: 'ქულერები', FAN: 'ვენტილატორები', MONITOR: 'მონიტორები', KEYBOARD: 'კლავიატურები', MOUSE: 'მაუსები', HEADSET: 'ყურსასმენები', PERIPHERAL: 'პერიფერია', OTHER: 'სხვა' };
export const categoryIcons = { CPU: 'Cpu', GPU: 'PanelsTopLeft', MOTHERBOARD: 'CircuitBoard', RAM: 'MemoryStick', STORAGE: 'HardDrive', PSU: 'Zap', CASE: 'Monitor', COOLER: 'Fan', FAN: 'Wind', MONITOR: 'Monitor', KEYBOARD: 'Keyboard', MOUSE: 'Mouse', HEADSET: 'Headphones', PERIPHERAL: 'Cable', OTHER: 'Package' };
export const getError = err => err?.response?.data?.message || err?.userMessage || 'მოულოდნელი შეცდომა მოხდა.';
export const checkoutDeliveryLocation = value => {
  const location = typeof value === 'string' ? value.trim() : '';
  const parts = location.split(',').map(part => part.trim()).filter(Boolean);
  if (parts.length > 1) {
    const last = parts[parts.length - 1].toLowerCase();
    if (last === 'tbilisi' || last === 'თბილისი') {
      return { address: parts.slice(0, -1).join(', '), city: 'თბილისი' };
    }
    return { address: parts[0], city: parts[parts.length - 1] };
  }
  return { address: '', city: location || 'თბილისი' };
};
