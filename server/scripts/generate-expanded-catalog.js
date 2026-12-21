import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const serverDir = path.resolve(scriptDir, '..');
const seedDir = path.join(serverDir, 'seed-data');
const original = JSON.parse(fs.readFileSync(path.join(seedDir, 'components.json'), 'utf8'));
const knownSlugs = new Set(original.map(product => product.slug));
const products = [];
let sequence = 0;

const prices = {
  CPU: [180, 4200], GPU: [450, 12000], MOTHERBOARD: [180, 2400], RAM: [60, 1400],
  STORAGE: [35, 2400], PSU: [100, 1800], CASE: [100, 1800], COOLER: [45, 1500],
  FAN: [12, 220], MONITOR: [250, 8500], KEYBOARD: [35, 1600], MOUSE: [25, 1400],
  HEADSET: [45, 2200], PERIPHERAL: [30, 2500], OTHER: [10, 1600],
};
const summaries = {
  CPU: 'მაღალი წარმადობის პროცესორი კომპიუტერული სისტემისთვის.',
  GPU: 'ვიდეობარათი თამაშისა და ვიდეოგრაფიკისთვის.',
  MOTHERBOARD: 'კომპიუტერის ძირითადი ბარათი.',
  RAM: 'ოპერატიული მეხსიერება კომპიუტერული სისტემისთვის.',
  STORAGE: 'მონაცემების შესანახი მოწყობილობა.',
  PSU: 'კომპიუტერის კვების ბლოკი.',
  CASE: 'კომპიუტერის კორპუსი.',
  COOLER: 'პროცესორის გაგრილების სისტემა.',
  FAN: 'კომპიუტერის ვენტილატორი.',
  MONITOR: 'კომპიუტერის მონიტორი.',
  KEYBOARD: 'კომპიუტერის კლავიატურა.',
  MOUSE: 'კომპიუტერის მაუსი.',
  HEADSET: 'ყურსასმენი და მიკროფონიანი კომპლექტი.',
  PERIPHERAL: 'კომპიუტერის პერიფერიული მოწყობილობა.',
  OTHER: 'კომპიუტერის აქსესუარი.',
};

function slugify(value) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').replace(/-+/g, '-');
}

function addProduct({
  category, brand, name, specs = {}, priceRange, stock: stockOverride,
  imageUrl = '', imageAttribution = '', imageSourceUrl = '', imageLicense = '',
  imageLicenseUrl = '', imageStatus = 'no-open-license-match',
}) {
  const slug = slugify(name);
  if (knownSlugs.has(slug)) return;
  knownSlugs.add(slug);
  const [minimum, maximum] = priceRange || prices[category];
  const price = minimum + ((sequence * 7919 + category.length * 313) % (maximum - minimum + 1));
  const stock = stockOverride ?? (sequence % 11 === 0 ? 0 : 1 + (sequence % 7));
  products.push({
    name,
    slug,
    brand,
    category,
    price,
    oldPrice: null,
    stock,
    stockStatus: stock > 0 ? 'in-stock' : 'out-of-stock',
    imageUrl,
    imageStatus,
    imageAttribution,
    imageSourceUrl,
    imageLicense,
    imageLicenseUrl,
    summary: summaries[category],
    description: summaries[category],
    specs,
    isFeatured: sequence % 97 === 0,
    active: true,
    needsReview: false,
    reviewNote: '',
    priceIsEstimate: true,
    stockIsDemo: true,
    catalogSource: 'generated-demo-catalog',
  });
  sequence++;
}

function addVariants(category, models, variants, options = {}) {
  for (const model of models) {
    for (const variant of variants) {
      addProduct({
        category,
        brand: model.brand,
        name: `${model.name} ${variant.name}`,
        specs: { ...model.specs, ...variant.specs, modelLine: model.name },
        priceRange: options.priceRange,
      });
    }
  }
}

const cpus = [
  ['AMD', 'Ryzen 5 3600', 'AM4', 6, 12], ['AMD', 'Ryzen 5 5500', 'AM4', 6, 12],
  ['AMD', 'Ryzen 5 5600', 'AM4', 6, 12], ['AMD', 'Ryzen 5 5600X', 'AM4', 6, 12],
  ['AMD', 'Ryzen 7 5700X', 'AM4', 8, 16], ['AMD', 'Ryzen 7 5700X3D', 'AM4', 8, 16],
  ['AMD', 'Ryzen 7 5800X3D', 'AM4', 8, 16], ['AMD', 'Ryzen 5 7500F', 'AM5', 6, 12],
  ['AMD', 'Ryzen 5 7600', 'AM5', 6, 12], ['AMD', 'Ryzen 5 7600X', 'AM5', 6, 12],
  ['AMD', 'Ryzen 7 7700', 'AM5', 8, 16], ['AMD', 'Ryzen 7 7700X', 'AM5', 8, 16],
  ['AMD', 'Ryzen 7 7800X3D', 'AM5', 8, 16], ['AMD', 'Ryzen 9 7900X', 'AM5', 12, 24],
  ['AMD', 'Ryzen 9 7950X', 'AM5', 16, 32], ['AMD', 'Ryzen 5 9600X', 'AM5', 6, 12],
  ['AMD', 'Ryzen 7 9700X', 'AM5', 8, 16], ['AMD', 'Ryzen 7 9800X3D', 'AM5', 8, 16],
  ['AMD', 'Ryzen 9 9900X', 'AM5', 12, 24], ['AMD', 'Ryzen 9 9950X', 'AM5', 16, 32],
  ['Intel', 'Core i3-12100F', 'LGA1700', 4, 8], ['Intel', 'Core i5-12400F', 'LGA1700', 6, 12],
  ['Intel', 'Core i5-12600K', 'LGA1700', 10, 16], ['Intel', 'Core i5-13400F', 'LGA1700', 10, 16],
  ['Intel', 'Core i5-13600K', 'LGA1700', 14, 20], ['Intel', 'Core i5-14600KF', 'LGA1700', 14, 20],
  ['Intel', 'Core i7-14700K', 'LGA1700', 20, 28], ['Intel', 'Core i9-14900K', 'LGA1700', 24, 32],
  ['Intel', 'Core Ultra 5 245K', 'LGA1851', 14, 14], ['Intel', 'Core Ultra 7 265K', 'LGA1851', 20, 20],
  ['Intel', 'Core Ultra 9 285K', 'LGA1851', 24, 24],
];
for (const [brand, model, socket, cores, threads] of cpus) {
  addProduct({ category: 'CPU', brand, name: `${brand} ${model}`, specs: { socket, cores, threads } });
}

const nvidiaModels = [
  'GeForce RTX 4060 8GB', 'GeForce RTX 4060 Ti 8GB', 'GeForce RTX 4070 SUPER 12GB',
  'GeForce RTX 4070 Ti SUPER 16GB', 'GeForce RTX 4080 SUPER 16GB', 'GeForce RTX 4090 24GB',
  'GeForce RTX 5060 8GB', 'GeForce RTX 5060 Ti 16GB', 'GeForce RTX 5070 12GB',
  'GeForce RTX 5070 Ti 16GB', 'GeForce RTX 5080 16GB', 'GeForce RTX 5090 32GB',
];
const amdGpuModels = [
  'Radeon RX 7600 8GB', 'Radeon RX 7600 XT 16GB', 'Radeon RX 7700 XT 12GB',
  'Radeon RX 7800 XT 16GB', 'Radeon RX 7900 GRE 16GB', 'Radeon RX 7900 XT 20GB',
  'Radeon RX 9070 XT 16GB', 'Radeon RX 7900 XTX 24GB',
];
const nvidiaPartners = [
  ['ASUS', 'Dual'], ['ASUS', 'TUF Gaming'], ['MSI', 'Ventus 2X'], ['MSI', 'Gaming Trio'],
  ['Gigabyte', 'Eagle'], ['Gigabyte', 'Gaming OC'], ['Zotac', 'Twin Edge'], ['PNY', 'VERTO'],
  ['Palit', 'Dual'], ['Gainward', 'Ghost'],
];
const amdPartners = [
  ['Sapphire', 'Pulse'], ['Sapphire', 'NITRO+'], ['PowerColor', 'Hellhound'],
  ['PowerColor', 'Red Devil'], ['XFX', 'QICK'], ['XFX', 'MERC'],
  ['ASRock', 'Steel Legend'], ['Gigabyte', 'Gaming OC'], ['ASUS', 'TUF Gaming'], ['MSI', 'Gaming Trio'],
];
for (const gpu of nvidiaModels) {
  for (const [brand, line] of nvidiaPartners) {
    const memoryGb = Number(gpu.match(/(\d+)GB$/)?.[1] || 8);
    addProduct({ category: 'GPU', brand, name: `${brand} ${line} ${gpu}`, specs: { gpuModel: gpu, memoryGb, interface: 'PCIe' } });
  }
}
for (const gpu of amdGpuModels) {
  for (const [brand, line] of amdPartners) {
    const memoryGb = Number(gpu.match(/(\d+)GB$/)?.[1] || 8);
    addProduct({ category: 'GPU', brand, name: `${brand} ${line} ${gpu}`, specs: { gpuModel: gpu, memoryGb, interface: 'PCIe' } });
  }
}

addProduct({
  category: 'GPU',
  brand: 'Palit',
  name: 'Palit GeForce RTX 5090 GameRock 32GB',
  specs: { gpuModel: 'GeForce RTX 5090', memoryGb: 32, boardModel: 'GameRock', interface: 'PCIe' },
  priceRange: [14000, 20000],
  stock: 0,
  imageUrl: '/images/products/palit-rtx-5090-gamerock.png',
  imageAttribution: 'PantheraLeo1359531',
  imageSourceUrl: 'https://commons.wikimedia.org/wiki/File:Palit_GeForce_RTX_5090_Gamerock_20250530_HOF3879_RAW-Export.png',
  imageLicense: 'CC BY 4.0',
  imageLicenseUrl: 'https://creativecommons.org/licenses/by/4.0/',
  imageStatus: 'verified-open-license',
});

const motherboardChipsets = ['B550', 'A520', 'A620', 'B650', 'B650E', 'B850', 'X670E', 'X870E', 'H610', 'B760', 'Z790', 'Z890'];
const motherboardLines = [
  ['ASUS', 'Prime'], ['ASUS', 'ROG Strix'], ['ASUS', 'TUF Gaming'], ['MSI', 'PRO'],
  ['MSI', 'MAG Tomahawk'], ['MSI', 'MPG Edge'], ['Gigabyte', 'AORUS Elite'],
  ['Gigabyte', 'Gaming X'], ['ASRock', 'Steel Legend'], ['ASRock', 'Taichi'],
];
for (const chipset of motherboardChipsets) {
  for (const [brand, line] of motherboardLines) {
    addProduct({ category: 'MOTHERBOARD', brand, name: `${brand} ${line} ${chipset}`, specs: { chipset, formFactor: 'ATX' } });
  }
}

const ramModels = [
  ['G.Skill', 'Trident Z5 Neo'], ['G.Skill', 'Trident Z5 RGB'], ['G.Skill', 'Ripjaws S5'],
  ['G.Skill', 'Flare X5'], ['Corsair', 'Vengeance DDR5'], ['Corsair', 'Dominator Titanium'],
  ['Kingston', 'FURY Beast'], ['Kingston', 'FURY Renegade'], ['Crucial', 'Pro DDR5'],
  ['TeamGroup', 'T-Force Delta RGB'], ['TeamGroup', 'T-Force Vulcan'], ['ADATA', 'XPG Lancer'],
  ['Patriot', 'Viper Venom'], ['Lexar', 'Ares RGB'], ['Silicon Power', 'XPOWER Zenith'],
];
const ramVariants = [
  { name: '16GB (2x8GB) DDR5-5600 Black', specs: { capacityGb: 16, speedMTs: 5600 } },
  { name: '32GB (2x16GB) DDR5-5600 Black', specs: { capacityGb: 32, speedMTs: 5600 } },
  { name: '32GB (2x16GB) DDR5-6000 Black', specs: { capacityGb: 32, speedMTs: 6000 } },
  { name: '32GB (2x16GB) DDR5-6000 White', specs: { capacityGb: 32, speedMTs: 6000 } },
  { name: '32GB (2x16GB) DDR5-6400 RGB', specs: { capacityGb: 32, speedMTs: 6400 } },
  { name: '48GB (2x24GB) DDR5-6400 RGB', specs: { capacityGb: 48, speedMTs: 6400 } },
  { name: '64GB (2x32GB) DDR5-6000 Black', specs: { capacityGb: 64, speedMTs: 6000 } },
  { name: '64GB (2x32GB) DDR5-6400 RGB', specs: { capacityGb: 64, speedMTs: 6400 } },
  { name: '96GB (2x48GB) DDR5-6400 Black', specs: { capacityGb: 96, speedMTs: 6400 } },
  { name: '64GB (2x32GB) DDR4-3600 Black', specs: { capacityGb: 64, speedMTs: 3600, memoryType: 'DDR4' } },
];
addVariants('RAM', ramModels.map(([brand, name]) => ({ brand, name })), ramVariants);

const storageModels = [
  ['Samsung', '990 PRO NVMe'], ['Samsung', '990 EVO Plus NVMe'], ['Samsung', '980 PRO NVMe'],
  ['Samsung', '9100 PRO NVMe'], ['WD_BLACK', 'SN850X NVMe'], ['WD_BLACK', 'SN770 NVMe'],
  ['WD Blue', 'SN580 NVMe'], ['WD Blue', 'SN7100 NVMe'], ['Crucial', 'T500 NVMe'],
  ['Crucial', 'P3 Plus NVMe'], ['Crucial', 'MX500 SATA'], ['Kingston', 'KC3000 NVMe'],
  ['Kingston', 'NV3 NVMe'], ['Kingston', 'FURY Renegade NVMe'], ['Seagate', 'FireCuda 530R NVMe'],
  ['Seagate', 'BarraCuda HDD'],
];
const storageVariants = [
  { name: '500GB', specs: { capacityGb: 500 } }, { name: '1TB', specs: { capacityGb: 1000 } },
  { name: '2TB', specs: { capacityGb: 2000 } }, { name: '4TB', specs: { capacityGb: 4000 } },
  { name: '8TB', specs: { capacityGb: 8000 } }, { name: '1TB Heatsink Edition', specs: { capacityGb: 1000, heatsink: true } },
  { name: '2TB Heatsink Edition', specs: { capacityGb: 2000, heatsink: true } },
  { name: '2TB External USB-C', specs: { capacityGb: 2000, interface: 'USB-C' } },
  { name: '4TB External USB-C', specs: { capacityGb: 4000, interface: 'USB-C' } },
  { name: '8TB External USB-C', specs: { capacityGb: 8000, interface: 'USB-C' } },
];
addVariants('STORAGE', storageModels.map(([brand, name]) => ({ brand, name })), storageVariants);

const psuModels = [
  ['Corsair', 'RM Series'], ['Corsair', 'RMx Series'], ['Seasonic', 'FOCUS GX'],
  ['Seasonic', 'VERTEX GX'], ['be quiet!', 'Pure Power 12 M'], ['be quiet!', 'Straight Power 12'],
  ['MSI', 'MAG A Series'], ['MSI', 'MPG A Series'], ['Cooler Master', 'MWE Gold'],
  ['Thermaltake', 'Toughpower GF A3'],
];
const psuVariants = [
  { name: '550W 80+ Gold ATX', specs: { wattage: 550, efficiency: '80+ Gold' } },
  { name: '650W 80+ Gold ATX', specs: { wattage: 650, efficiency: '80+ Gold' } },
  { name: '750W 80+ Gold ATX 3.0', specs: { wattage: 750, efficiency: '80+ Gold' } },
  { name: '850W 80+ Gold ATX 3.0', specs: { wattage: 850, efficiency: '80+ Gold' } },
  { name: '1000W 80+ Gold ATX 3.0', specs: { wattage: 1000, efficiency: '80+ Gold' } },
  { name: '1200W 80+ Platinum ATX 3.0', specs: { wattage: 1200, efficiency: '80+ Platinum' } },
  { name: '1300W 80+ Platinum ATX', specs: { wattage: 1300, efficiency: '80+ Platinum' } },
  { name: '1600W 80+ Titanium ATX', specs: { wattage: 1600, efficiency: '80+ Titanium' } },
  { name: '750W SFX 80+ Gold', specs: { wattage: 750, formFactor: 'SFX' } },
  { name: '850W SFX 80+ Gold', specs: { wattage: 850, formFactor: 'SFX' } },
];
addVariants('PSU', psuModels.map(([brand, name]) => ({ brand, name })), psuVariants);

const caseModels = [
  ['NZXT', 'H5 Flow'], ['NZXT', 'H7 Flow'], ['Fractal Design', 'North'], ['Fractal Design', 'Pop Air'],
  ['Lian Li', 'LANCOOL 216'], ['Lian Li', 'O11 Dynamic EVO'], ['Corsair', '4000D Airflow'],
  ['Corsair', '5000D Airflow'], ['Phanteks', 'NV5'], ['Montech', 'AIR 903 MAX'],
];
const caseVariants = [
  { name: 'Black ATX Tempered Glass', specs: { formFactor: 'ATX', color: 'Black' } },
  { name: 'White ATX Tempered Glass', specs: { formFactor: 'ATX', color: 'White' } },
  { name: 'Black RGB ATX', specs: { formFactor: 'ATX', color: 'Black', rgb: true } },
  { name: 'White RGB ATX', specs: { formFactor: 'ATX', color: 'White', rgb: true } },
  { name: 'Black Micro-ATX', specs: { formFactor: 'Micro-ATX', color: 'Black' } },
  { name: 'White Micro-ATX', specs: { formFactor: 'Micro-ATX', color: 'White' } },
  { name: 'Black Mini-ITX', specs: { formFactor: 'Mini-ITX', color: 'Black' } },
  { name: 'White Mini-ITX', specs: { formFactor: 'Mini-ITX', color: 'White' } },
  { name: 'Black Mesh Edition', specs: { formFactor: 'ATX', color: 'Black', panel: 'Mesh' } },
  { name: 'White Mesh Edition', specs: { formFactor: 'ATX', color: 'White', panel: 'Mesh' } },
];
addVariants('CASE', caseModels.map(([brand, name]) => ({ brand, name })), caseVariants);

const coolerModels = [
  ['ARCTIC', 'Liquid Freezer III'], ['DeepCool', 'LT720'], ['DeepCool', 'AK620'],
  ['Corsair', 'iCUE H150i'], ['NZXT', 'Kraken Elite'], ['Cooler Master', 'MasterLiquid 360'],
  ['Thermalright', 'Peerless Assassin 120'], ['Noctua', 'NH-D15'], ['be quiet!', 'Dark Rock Pro 5'],
  ['Lian Li', 'Galahad II Trinity'],
];
const coolerVariants = [
  { name: '240mm Black', specs: { radiatorSizeMm: 240, color: 'Black' } },
  { name: '240mm White', specs: { radiatorSizeMm: 240, color: 'White' } },
  { name: '280mm Black', specs: { radiatorSizeMm: 280, color: 'Black' } },
  { name: '280mm White', specs: { radiatorSizeMm: 280, color: 'White' } },
  { name: '360mm Black', specs: { radiatorSizeMm: 360, color: 'Black' } },
  { name: '360mm White', specs: { radiatorSizeMm: 360, color: 'White' } },
  { name: 'Dual Tower Black', specs: { coolerType: 'Air', color: 'Black' } },
  { name: 'Dual Tower White', specs: { coolerType: 'Air', color: 'White' } },
  { name: 'ARGB Black Edition', specs: { rgb: true, color: 'Black' } },
  { name: 'ARGB White Edition', specs: { rgb: true, color: 'White' } },
];
addVariants('COOLER', coolerModels.map(([brand, name]) => ({ brand, name })), coolerVariants);

const fanModels = [
  ['Noctua', 'NF-A12x25'], ['ARCTIC', 'P12 PWM PST'], ['ARCTIC', 'P14 PWM PST'],
  ['Corsair', 'iCUE AF120 RGB'], ['Lian Li', 'UNI FAN SL-INF'], ['Lian Li', 'UNI FAN TL'],
  ['Cooler Master', 'Mobius 120'], ['be quiet!', 'Silent Wings 4'],
  ['Thermalright', 'TL-C12C-S'], ['Phanteks', 'M25-120 D-RGB'],
];
const fanVariants = [
  { name: '120mm Black', specs: { sizeMm: 120, color: 'Black' } },
  { name: '120mm White', specs: { sizeMm: 120, color: 'White' } },
  { name: '120mm ARGB Black', specs: { sizeMm: 120, rgb: true, color: 'Black' } },
  { name: '120mm ARGB White', specs: { sizeMm: 120, rgb: true, color: 'White' } },
  { name: '140mm Black', specs: { sizeMm: 140, color: 'Black' } },
  { name: '140mm White', specs: { sizeMm: 140, color: 'White' } },
  { name: '140mm ARGB Black', specs: { sizeMm: 140, rgb: true, color: 'Black' } },
  { name: '140mm ARGB White', specs: { sizeMm: 140, rgb: true, color: 'White' } },
  { name: '180mm Black', specs: { sizeMm: 180, color: 'Black' } },
  { name: '200mm Black', specs: { sizeMm: 200, color: 'Black' } },
];
addVariants('FAN', fanModels.map(([brand, name]) => ({ brand, name })), fanVariants);

const monitorModels = [
  ['LG', 'UltraGear 24GN60R'], ['LG', 'UltraGear 27GP850'], ['LG', 'UltraGear 32GS95UE'],
  ['Samsung', 'Odyssey G5'], ['Samsung', 'Odyssey G6'], ['Samsung', 'Odyssey G8'],
  ['ASUS', 'TUF Gaming VG27AQ'], ['ASUS', 'ROG Swift PG279QM'], ['ASUS', 'ProArt PA278CV'],
  ['MSI', 'G274QPF'], ['MSI', 'MAG 274QRF'], ['AOC', '24G2SP'], ['AOC', 'Q27G3XMN'],
  ['Gigabyte', 'M27Q'], ['Gigabyte', 'AORUS FO27Q3'], ['Acer', 'Nitro XV272U'],
  ['Dell', 'Alienware AW2725DF'], ['BenQ', 'ZOWIE XL2546K'],
];
const monitorVariants = [
  { name: '24-inch FHD 144Hz IPS', specs: { sizeInches: 24, resolution: '1920x1080', refreshRateHz: 144, panel: 'IPS' } },
  { name: '24-inch FHD 165Hz IPS', specs: { sizeInches: 24, resolution: '1920x1080', refreshRateHz: 165, panel: 'IPS' } },
  { name: '24-inch FHD 240Hz IPS', specs: { sizeInches: 24, resolution: '1920x1080', refreshRateHz: 240, panel: 'IPS' } },
  { name: '27-inch QHD 144Hz IPS', specs: { sizeInches: 27, resolution: '2560x1440', refreshRateHz: 144, panel: 'IPS' } },
  { name: '27-inch QHD 165Hz IPS', specs: { sizeInches: 27, resolution: '2560x1440', refreshRateHz: 165, panel: 'IPS' } },
  { name: '27-inch QHD 240Hz OLED', specs: { sizeInches: 27, resolution: '2560x1440', refreshRateHz: 240, panel: 'OLED' } },
  { name: '27-inch 4K 144Hz IPS', specs: { sizeInches: 27, resolution: '3840x2160', refreshRateHz: 144, panel: 'IPS' } },
  { name: '32-inch 4K 144Hz VA', specs: { sizeInches: 32, resolution: '3840x2160', refreshRateHz: 144, panel: 'VA' } },
  { name: '34-inch UWQHD 165Hz VA', specs: { sizeInches: 34, resolution: '3440x1440', refreshRateHz: 165, panel: 'VA' } },
  { name: '34-inch UWQHD 175Hz OLED', specs: { sizeInches: 34, resolution: '3440x1440', refreshRateHz: 175, panel: 'OLED' } },
];
addVariants('MONITOR', monitorModels.map(([brand, name]) => ({ brand, name })), monitorVariants);

const keyboardModels = [
  ['Keychron', 'Q1 Max'], ['Keychron', 'K8 Pro'], ['Razer', 'BlackWidow V4 Pro'],
  ['Razer', 'Huntsman V3 Pro'], ['Logitech', 'G Pro X TKL'], ['Corsair', 'K70 RGB Pro'],
  ['SteelSeries', 'Apex Pro TKL'], ['HyperX', 'Alloy Origins'], ['ASUS', 'ROG Azoth'],
  ['Ducky', 'One 3'],
];
const keyboardVariants = [
  { name: 'US ANSI 60% Red Switch', specs: { layout: '60%', switch: 'Linear Red' } },
  { name: 'US ANSI 65% Brown Switch', specs: { layout: '65%', switch: 'Tactile Brown' } },
  { name: 'US ANSI 75% Red Switch', specs: { layout: '75%', switch: 'Linear Red' } },
  { name: 'US ANSI TKL Red Switch', specs: { layout: 'TKL', switch: 'Linear Red' } },
  { name: 'US ANSI TKL Brown Switch', specs: { layout: 'TKL', switch: 'Tactile Brown' } },
  { name: 'US ANSI Full Size Red Switch', specs: { layout: 'Full Size', switch: 'Linear Red' } },
  { name: 'US ANSI Full Size Brown Switch', specs: { layout: 'Full Size', switch: 'Tactile Brown' } },
  { name: 'Wireless 75% RGB', specs: { layout: '75%', wireless: true, rgb: true } },
  { name: 'Wireless TKL RGB', specs: { layout: 'TKL', wireless: true, rgb: true } },
  { name: 'White Edition RGB', specs: { color: 'White', rgb: true } },
];
addVariants('KEYBOARD', keyboardModels.map(([brand, name]) => ({ brand, name })), keyboardVariants);

const mouseModels = [
  ['Logitech', 'G Pro X Superlight 2'], ['Logitech', 'G502 X Plus'], ['Razer', 'Viper V3 Pro'],
  ['Razer', 'DeathAdder V3 Pro'], ['SteelSeries', 'Aerox 5 Wireless'], ['Corsair', 'M75 Air'],
  ['Glorious', 'Model O 2 Wireless'], ['Pulsar', 'X2V2'], ['Endgame Gear', 'XM2we'],
  ['ASUS', 'ROG Harpe Ace'],
];
const mouseVariants = [
  { name: 'Black Wireless', specs: { connection: 'Wireless', color: 'Black' } },
  { name: 'White Wireless', specs: { connection: 'Wireless', color: 'White' } },
  { name: 'Black Wired', specs: { connection: 'Wired', color: 'Black' } },
  { name: 'White Wired', specs: { connection: 'Wired', color: 'White' } },
  { name: 'Wireless RGB Black', specs: { connection: 'Wireless', color: 'Black', rgb: true } },
  { name: 'Wireless RGB White', specs: { connection: 'Wireless', color: 'White', rgb: true } },
  { name: 'Lightweight Black Edition', specs: { connection: 'Wireless', color: 'Black', lightweight: true } },
  { name: 'Lightweight White Edition', specs: { connection: 'Wireless', color: 'White', lightweight: true } },
  { name: 'Bluetooth Multi-Device', specs: { connection: 'Bluetooth' } },
  { name: 'USB-C Rechargeable', specs: { connection: 'Wireless', charging: 'USB-C' } },
];
addVariants('MOUSE', mouseModels.map(([brand, name]) => ({ brand, name })), mouseVariants);

const headsetModels = [
  ['HyperX', 'Cloud III'], ['HyperX', 'Cloud Alpha Wireless'], ['SteelSeries', 'Arctis Nova 7'],
  ['SteelSeries', 'Arctis Nova Pro Wireless'], ['Logitech', 'G Pro X 2 Lightspeed'],
  ['Razer', 'BlackShark V2 Pro'], ['Corsair', 'Virtuoso RGB Wireless XT'],
  ['Sony', 'INZONE H9'], ['Beyerdynamic', 'MMX 300'], ['ASUS', 'ROG Delta S'],
];
const headsetVariants = [
  { name: 'Wired Black', specs: { connection: 'Wired', color: 'Black' } },
  { name: 'Wired White', specs: { connection: 'Wired', color: 'White' } },
  { name: 'Wireless 2.4GHz Black', specs: { connection: 'Wireless 2.4GHz', color: 'Black' } },
  { name: 'Wireless 2.4GHz White', specs: { connection: 'Wireless 2.4GHz', color: 'White' } },
  { name: 'Bluetooth Black', specs: { connection: 'Bluetooth', color: 'Black' } },
  { name: 'Bluetooth White', specs: { connection: 'Bluetooth', color: 'White' } },
  { name: 'USB-C Edition', specs: { connection: 'USB-C' } },
  { name: 'Surround Sound Edition', specs: { surroundSound: true } },
  { name: 'Detachable Microphone Edition', specs: { detachableMicrophone: true } },
  { name: 'RGB Edition', specs: { rgb: true } },
];
addVariants('HEADSET', headsetModels.map(([brand, name]) => ({ brand, name })), headsetVariants);

const peripheralModels = [
  ['Elgato', 'Stream Deck MK.2'], ['Elgato', 'Wave:3'], ['Elgato', 'Cam Link 4K'],
  ['Logitech', 'C920 HD Pro Webcam'], ['Logitech', 'Brio 4K Webcam'], ['Razer', 'Seiren V3 Mini'],
  ['Blue', 'Yeti USB Microphone'], ['TP-Link', 'Archer TXE75E Wi-Fi Adapter'],
  ['TP-Link', 'UB500 Bluetooth Adapter'], ['AVerMedia', 'Live Gamer Mini Capture Card'],
];
const peripheralVariants = [
  { name: 'Black Edition', specs: { color: 'Black' } }, { name: 'White Edition', specs: { color: 'White' } },
  { name: 'USB-A Edition', specs: { interface: 'USB-A' } }, { name: 'USB-C Edition', specs: { interface: 'USB-C' } },
  { name: 'Wireless Edition', specs: { connection: 'Wireless' } }, { name: 'RGB Edition', specs: { rgb: true } },
  { name: 'Creator Bundle', specs: { bundle: 'Creator' } }, { name: 'Gaming Bundle', specs: { bundle: 'Gaming' } },
  { name: 'Compact Edition', specs: { formFactor: 'Compact' } }, { name: 'Pro Edition', specs: { tier: 'Pro' } },
];
addVariants('PERIPHERAL', peripheralModels.map(([brand, name]) => ({ brand, name })), peripheralVariants);

const otherModels = [
  ['Thermal Grizzly', 'Kryonaut Thermal Paste'], ['Noctua', 'NA-SAV2 Anti-Vibration Mounts'],
  ['CableMod', 'ModFlex Cable Kit'], ['UGREEN', 'USB-C Hub'], ['Anker', 'PowerExpand USB Hub'],
  ['APC', 'Back-UPS Pro'], ['CyberPower', 'CP Series UPS'], ['Ergotron', 'LX Monitor Arm'],
  ['Secretlab', 'MAGNUS Desk Mat'], ['iFixit', 'Essential Electronics Toolkit'],
];
const otherVariants = [
  { name: 'Compact Edition', specs: { tier: 'Compact' } }, { name: 'Standard Edition', specs: { tier: 'Standard' } },
  { name: 'Premium Edition', specs: { tier: 'Premium' } }, { name: 'Black Edition', specs: { color: 'Black' } },
  { name: 'White Edition', specs: { color: 'White' } }, { name: 'USB-A Edition', specs: { interface: 'USB-A' } },
  { name: 'USB-C Edition', specs: { interface: 'USB-C' } }, { name: '2-Port Edition', specs: { ports: 2 } },
  { name: '4-Port Edition', specs: { ports: 4 } }, { name: 'Pro Bundle', specs: { bundle: 'Pro' } },
];
addVariants('OTHER', otherModels.map(([brand, name]) => ({ brand, name })), otherVariants);

// Preserve manually reviewed product images, sale metadata and source notes when regenerating deterministic demo variants.
const expandedPath = path.join(seedDir, 'expanded-products.json');
let previousBySlug = new Map();
if (fs.existsSync(expandedPath)) {
  try {
    const previous = JSON.parse(fs.readFileSync(expandedPath, 'utf8'));
    previousBySlug = new Map(previous.map(product => [product.slug, product]));
  } catch (error) {
    console.warn('Previous expanded catalog could not be read; image metadata will not be preserved:', error.message);
  }
}
const preserveFields = [
  'imageUrl', 'imageStatus', 'imageMatchType', 'imageAttribution', 'imageSourceUrl',
  'imageLicense', 'imageLicenseUrl', 'imageUsageNote', 'imageIsRepresentative',
  'regularPrice', 'oldPrice', 'discountPercent', 'isOnSale', 'promotionLabel',
  'promotionEndsAt', 'discountIsDemo', 'priceIsEstimate', 'stockIsDemo'
];
let preserved = 0;
for (const product of products) {
  const previous = previousBySlug.get(product.slug);
  if (!previous) continue;
  for (const field of preserveFields) {
    if (Object.hasOwn(previous, field)) product[field] = previous[field];
  }
  preserved++;
}
fs.writeFileSync(expandedPath, `${JSON.stringify(products, null, 2)}\n`);
console.log(`Preserved image and promotion metadata for ${preserved} existing products.`);
const counts = Object.groupBy ? Object.groupBy(products, product => product.category) : products.reduce((result, product) => {
  (result[product.category] ||= []).push(product);
  return result;
}, {});
console.log(`Generated ${products.length} unique demo products across ${Object.keys(counts).length} categories.`);
