import { PRODUCT_CATEGORIES } from '../models/Product.js';

export const ASSISTANT_USE_CASES = [
  'gaming',
  'office',
  'programming',
  'video-editing',
  'streaming',
  'workstation',
  'general',
];

export const ASSISTANT_PRIORITIES = ['balanced', 'price', 'performance'];

export const ASSISTANT_SUGGESTIONS = [
  { label: 'Gaming PC კონფიგურაცია', message: 'Find me a gaming PC configuration.' },
  { label: 'ვიდეობარათი 1500 ₾-მდე', message: 'Recommend a GPU under 1500 GEL for gaming.' },
  { label: 'საუკეთესო CPU gaming-ისთვის', message: 'Find the best CPU for gaming.' },
  { label: 'ვიდეომონტაჟის კომპიუტერი', message: 'Recommend a PC for video editing.' },
  { label: 'ხელმისაწვდომი კომპონენტები', message: 'Find budget-friendly components.' },
  { label: 'შეადარე ვიდეოკარტები', action: 'compare', message: 'Compare two graphics cards.' },
];

const CATEGORY_TERMS = [
  ['GPU', /(?:\bgpu\b|\bgraphics card\b|\bvideo card\b|ვიდეობარათ|გრაფიკ|rtx|radeon|geforce)/i],
  ['CPU', /(?:\bcpu\b|\bprocessor\b|პროცესორ|ryzen|core\s+i[3579])/i],
  ['MOTHERBOARD', /(?:\bmotherboard\b|\bmainboard\b|დედაპლატ)/i],
  ['RAM', /(?:\bram\b|\bmemory\b|ოპერატიულ|მეხსიერ)/i],
  ['STORAGE', /(?:\bssd\b|\bhdd\b|\bstorage\b|საცავ|დისკ)/i],
  ['PSU', /(?:\bpsu\b|\bpower supply\b|კვების ბლოკ)/i],
  ['CASE', /(?:\bcase\b|კორპუს)/i],
  ['COOLER', /(?:\bcooler\b|\bcooling\b|ქულერ|გაგრილებ)/i],
  ['MONITOR', /(?:\bmonitor\b|მონიტორ)/i],
  ['KEYBOARD', /(?:\bkeyboard\b|კლავიატურ)/i],
  ['MOUSE', /(?:\bmouse\b|მაუს)/i],
  ['HEADSET', /(?:\bheadset\b|\bheadphones\b|ყურსასმენ)/i],
  ['FAN', /(?:\bfan\b|ვენტილატორ)/i],
  ['PERIPHERAL', /(?:\bperipheral\b|პერიფერი)/i],
];

const USE_CASE_TERMS = [
  ['video-editing', /(?:\bvideo editing\b|\bvideo edit\b|ვიდეომონტაჟ|ვიდეო მონტაჟ)/i],
  ['streaming', /(?:\bstreaming\b|სტრიმინგ|სტრიმ)/i],
  ['workstation', /(?:\bworkstation\b|სამუშაო სადგურ)/i],
  ['programming', /(?:\bprogramming\b|\bdeveloper\b|\bcoding\b|პროგრამირებ|დეველოპ)/i],
  ['office', /(?:\boffice\b|\beveryday\b|ყოველდღიურ|საოფისე|ოფის)/i],
  ['gaming', /(?:\bgaming\b|\bgame\b|გეიმინგ|თამაშ)/i],
];

const USE_CASE_CATEGORY_WEIGHTS = {
  gaming: { GPU: 8, CPU: 6, RAM: 4, COOLER: 2, PSU: 2, CASE: 1 },
  office: { CPU: 6, RAM: 5, STORAGE: 4, MONITOR: 3, KEYBOARD: 2, MOUSE: 2 },
  programming: { CPU: 7, RAM: 6, STORAGE: 5, MONITOR: 2 },
  'video-editing': { RAM: 7, CPU: 7, GPU: 6, STORAGE: 5, MONITOR: 2 },
  streaming: { CPU: 7, GPU: 7, RAM: 5, HEADSET: 3, STORAGE: 2 },
  workstation: { CPU: 8, RAM: 8, STORAGE: 5, GPU: 5, PSU: 2 },
  general: {},
};

const SPEC_LABELS = {
  cores: 'ბირთვი',
  threads: 'ნაკადი',
  memoryGb: 'GB ვიდეომეხსიერება',
  capacityGb: 'GB მოცულობა',
  memoryType: 'მეხსიერების ტიპი',
  speedMhz: 'MHz სიჩქარე',
  speedMTs: 'MT/s სიჩქარე',
  wattage: 'W სიმძლავრე',
  tdpW: 'W TDP',
  socket: 'socket',
  interface: 'ინტერფეისი',
  formFactor: 'ფორმ-ფაქტორი',
};

const REQUIRED_BUILD_CATEGORIES = ['CPU', 'MOTHERBOARD', 'RAM', 'GPU', 'STORAGE', 'PSU', 'CASE'];

const normalize = value => String(value ?? '').trim().toLowerCase();
const normalizeComparable = value => normalize(value).replace(/[\s_-]/g, '');
const specsOf = product => product?.specs && typeof product.specs === 'object' && !Array.isArray(product.specs) ? product.specs : {};
const money = value => `${new Intl.NumberFormat('ka-GE', { maximumFractionDigits: 2 }).format(Number(value))} ₾`;

function readBudget(value) {
  if (!Number.isFinite(Number(value))) return null;
  const budget = Number(value);
  return budget > 0 ? budget : null;
}

export function extractAssistantBudget(message) {
  const text = String(message || '');
  const amount = text.match(/(\d[\d\s,]*(?:\.\d+)?)\s*(?:₾|GEL|ლარ(?:ი|ის|ამდე)?)/i)
    || text.match(/(?:budget|ბიუჯეტ(?:ი|ით|ში)?)[^\d]{0,20}(\d[\d\s,]*(?:\.\d+)?)/i);
  if (!amount) return null;
  const parsed = Number(amount[1].replace(/[,\s]/g, ''));
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
}

function inferCategory(message) {
  return CATEGORY_TERMS.find(([, pattern]) => pattern.test(message))?.[0] || '';
}

function inferUseCase(message) {
  return USE_CASE_TERMS.find(([, pattern]) => pattern.test(message))?.[0] || 'general';
}

function inferPriority(message) {
  if (/(?:\bbudget-friendly\b|\bcheapest\b|\blowest price\b|\bcheap\b|იაფ|ხელმისაწვდომ|ბიუჯეტურ)/i.test(message)) return 'price';
  if (/(?:\bbest\b|\bfastest\b|\bhigh performance\b|\bpowerful\b|ძლიერ|საუკეთესო|მაქსიმალურ წარმად)/i.test(message)) return 'performance';
  return 'balanced';
}

function inferBrand(message, products) {
  const uniqueBrands = [...new Set(products.map(product => String(product.brand || '').trim()).filter(Boolean))]
    .sort((a, b) => b.length - a.length);
  const query = normalize(message);
  return uniqueBrands.find(brand => query.includes(normalize(brand))) || '';
}

function inferExactProduct(message, products) {
  const query = normalize(message).replace(/[^a-z0-9ა-ჰ]/g, '');
  if (query.length < 8) return null;
  return products
    .filter(isActive)
    .filter(product => {
      const name = normalize(product.name).replace(/[^a-z0-9ა-ჰ]/g, '');
      return name.length >= 8 && query.includes(name);
    })
    .sort((a, b) => b.name.length - a.name.length)[0] || null;
}

function cleanRequirements(value) {
  const entries = Array.isArray(value) ? value : typeof value === 'string' ? value.split(',') : [];
  return entries
    .filter(entry => typeof entry === 'string')
    .map(entry => entry.replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 80))
    .filter(Boolean)
    .slice(0, 10);
}

export function parseAssistantPreferences(input = {}, products = []) {
  const message = typeof input.message === 'string' ? input.message.trim().slice(0, 1000) : '';
  const requestedCategory = String(input.category || '').toUpperCase();
  const category = requestedCategory && requestedCategory !== 'ALL'
    ? requestedCategory
    : inferCategory(message);
  const requestedUseCase = String(input.useCase || '');
  const useCase = ASSISTANT_USE_CASES.includes(requestedUseCase) ? requestedUseCase : inferUseCase(message);
  const requestedPriority = String(input.priority || '');
  const priority = ASSISTANT_PRIORITIES.includes(requestedPriority) ? requestedPriority : inferPriority(message);
  const explicitBudget = input.budget === undefined || input.budget === null || input.budget === ''
    ? null
    : readBudget(input.budget);
  const exactProduct = inferExactProduct(message, products);

  return {
    message,
    budget: explicitBudget ?? extractAssistantBudget(message),
    category: PRODUCT_CATEGORIES.includes(category) ? category : '',
    brand: typeof input.brand === 'string' && input.brand.trim()
      ? input.brand.replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 80)
      : inferBrand(message, products),
    useCase,
    priority,
    requirements: cleanRequirements(input.requirements),
    requestedProductId: exactProduct ? String(exactProduct._id) : '',
  };
}

function isActive(product) {
  return product?.active !== false;
}

function isInStock(product) {
  return Number(product?.stock) > 0;
}

function validPrice(product) {
  return finiteNonNegative(product?.price);
}

function finiteNonNegative(value) {
  return Number.isFinite(Number(value)) && Number(value) >= 0;
}

export function toAssistantProduct(product) {
  const stock = Number(product.stock) || 0;
  return {
    _id: product._id,
    name: product.name,
    brand: product.brand,
    category: product.category,
    price: Number(product.price),
    regularPrice: product.regularPrice,
    oldPrice: product.oldPrice,
    discountPercent: product.discountPercent,
    isOnSale: Boolean(product.isOnSale),
    imageUrl: product.imageUrl || '',
    imageStatus: product.imageStatus,
    summary: product.summary || '',
    description: product.description || '',
    specs: specsOf(product),
    slug: product.slug,
    stock,
    stockStatus: stock > 0 ? 'in-stock' : 'out-of-stock',
    priceIsEstimate: Boolean(product.priceIsEstimate),
    stockIsDemo: Boolean(product.stockIsDemo),
  };
}

function numericSpecs(product) {
  return Object.entries(specsOf(product))
    .filter(([, value]) => typeof value === 'number' && Number.isFinite(value));
}

function technicalScore(product) {
  const specs = specsOf(product);
  const category = product.category;
  if (category === 'CPU') return (Number(specs.cores) || 0) * 2 + (Number(specs.threads) || 0) * 0.5;
  if (category === 'GPU') return (Number(specs.performanceScore) || 0) + (Number(specs.memoryGb) || 0);
  if (category === 'RAM') return (Number(specs.capacityGb) || 0) + (Number(specs.speedMhz || specs.speedMTs) || 0) / 1000;
  if (category === 'STORAGE') return (Number(specs.capacityGb) || 0) / 1000;
  if (category === 'PSU') return Number(specs.wattage) || 0;
  return numericSpecs(product).reduce((sum, [, value]) => sum + Math.max(0, value), 0);
}

function specHighlights(product) {
  const specs = specsOf(product);
  const highlights = [];
  const keys = product.category === 'CPU' ? ['cores', 'threads', 'socket', 'tdpW']
    : product.category === 'GPU' ? ['memoryGb', 'memoryType', 'tdpW']
      : product.category === 'RAM' ? ['capacityGb', 'memoryType', 'speedMhz', 'speedMTs']
        : product.category === 'STORAGE' ? ['capacityGb', 'interface']
          : product.category === 'PSU' ? ['wattage', 'efficiency']
            : ['formFactor', 'coolingType'];
  for (const key of keys) {
    const value = specs[key];
    if (value === undefined || value === null || value === '') continue;
    highlights.push(`${value}${SPEC_LABELS[key] ? ` ${SPEC_LABELS[key]}` : ''}`);
  }
  return highlights;
}

function matchesRequirements(product, requirements) {
  if (!requirements.length) return true;
  const text = normalize([
    product.name,
    product.brand,
    product.summary,
    JSON.stringify(specsOf(product)),
  ].join(' '));
  return requirements.every(requirement => text.includes(normalize(requirement)));
}

function categoryRelevance(product, useCase, categoryWasSelected) {
  if (categoryWasSelected) return 1;
  const weights = USE_CASE_CATEGORY_WEIGHTS[useCase] || {};
  return weights[product.category] || (useCase === 'general' ? 1 : 0.25);
}

function buildReasons(product, preferences, cheapestPrice, maxCategoryWeight) {
  const reasons = [];
  if (preferences.budget !== null) reasons.push(`ფასი ბიუჯეტშია (${money(product.price)} / ${money(preferences.budget)})`);
  if (preferences.category) reasons.push('შეესაბამება მოთხოვნილ კატეგორიას');
  else if (preferences.useCase !== 'general') reasons.push(`კატეგორია შეესაბამება ${preferences.useCase} გამოყენებას`);
  if (preferences.brand) reasons.push(`ბრენდი ემთხვევა: ${product.brand}`);
  if (preferences.priority === 'price' && Number(product.price) === cheapestPrice) reasons.push('ფასით ერთ-ერთი ყველაზე ხელმისაწვდომია');
  const highlights = specHighlights(product);
  if (highlights.length) reasons.push(`კატალოგის მახასიათებლები: ${highlights.slice(0, 3).join(', ')}`);
  else reasons.push('ამ პროდუქტისთვის კატალოგში ტექნიკური მახასიათებლები შეზღუდულია');
  if (Number(product.stock) > 0) reasons.push(`მარაგშია: ${product.stock} ცალი`);
  if (maxCategoryWeight > 0 && categoryRelevance(product, preferences.useCase, false) === maxCategoryWeight) {
    reasons.push('კატეგორია პრიორიტეტულია ამ გამოყენებისთვის');
  }
  return reasons;
}

function rankProducts(products, preferences) {
  if (!products.length) return [];
  const prices = products.map(product => Number(product.price));
  const minPrice = Math.min(...prices);
  const maxPrice = Math.max(...prices);
  const scores = products.map(product => technicalScore(product));
  const maxQuality = Math.max(...scores, 0);
  const categoryWeights = products.map(product => categoryRelevance(product, preferences.useCase, Boolean(preferences.category)));
  const maxCategoryWeight = Math.max(...categoryWeights, 0);

  return products.map((product, index) => {
    const priceValue = maxPrice === minPrice ? 1 : (maxPrice - Number(product.price)) / (maxPrice - minPrice);
    const qualityValue = maxQuality > 0 ? scores[index] / maxQuality : 0;
    const relevanceValue = maxCategoryWeight > 0 ? categoryWeights[index] / maxCategoryWeight : 0;
    const score = preferences.priority === 'price'
      ? priceValue * 0.65 + relevanceValue * 0.25 + qualityValue * 0.1
      : preferences.priority === 'performance'
        ? qualityValue * 0.65 + relevanceValue * 0.25 + priceValue * 0.1
        : qualityValue * 0.4 + relevanceValue * 0.35 + priceValue * 0.25;
    return {
      product: toAssistantProduct(product),
      reasons: buildReasons(product, preferences, minPrice, maxCategoryWeight),
      limitedData: specHighlights(product).length === 0,
      score,
    };
  }).sort((a, b) => b.score - a.score || a.product.price - b.product.price);
}

export function recommendCatalogProducts(products, input = {}) {
  const preferences = parseAssistantPreferences(input, products);
  const active = products.filter(isActive).filter(validPrice);
  const inStock = active.filter(isInStock);
  let candidates = inStock;
  const categoryProducts = preferences.category ? active.filter(product => product.category === preferences.category) : active;
  const categoryInStock = preferences.category ? inStock.filter(product => product.category === preferences.category) : inStock;

  const requestedProduct = preferences.requestedProductId
    ? active.find(product => String(product._id) === preferences.requestedProductId)
    : null;
  if (requestedProduct
    && (!preferences.category || requestedProduct.category === preferences.category)
    && (!preferences.brand || normalize(requestedProduct.brand) === normalize(preferences.brand))
    && !isInStock(requestedProduct)) {
    const alternatives = preferences.category ? categoryInStock : inStock;
    return {
      status: 'out_of_stock',
      message: `${requestedProduct.name} ამჟამად მარაგში არ არის.`,
      preferences,
      products: [],
      alternatives: alternatives.length
        ? rankProducts(alternatives, { ...preferences, brand: '' }).slice(0, 3)
        : [],
    };
  }

  if (preferences.category && !categoryInStock.length) {
    return {
      status: categoryProducts.length ? 'out_of_stock' : 'category_empty',
      message: categoryProducts.length
        ? `${preferences.category} კატეგორიაში აქტიური პროდუქტებია, მაგრამ მარაგში ხელმისაწვდომი ამჟამად ვერ მოიძებნა.`
        : `${preferences.category} კატეგორიის აქტიური პროდუქტი კატალოგში ვერ მოიძებნა.`,
      preferences,
      products: [],
    };
  }

  if (preferences.category) candidates = categoryInStock;
  if (requestedProduct
    && (!preferences.category || requestedProduct.category === preferences.category)
    && (!preferences.brand || normalize(requestedProduct.brand) === normalize(preferences.brand))
    && isInStock(requestedProduct)) {
    candidates = [requestedProduct];
  }
  if (!candidates.length) {
    return { status: 'no_products', message: 'კატალოგში აქტიური, მარაგში არსებული პროდუქტები ვერ მოიძებნა.', preferences, products: [] };
  }

  if (preferences.brand) {
    const brandCandidates = candidates.filter(product => normalize(product.brand) === normalize(preferences.brand));
    if (!brandCandidates.length) {
      const brandInCatalog = active.some(product => normalize(product.brand) === normalize(preferences.brand));
      return {
        status: brandInCatalog ? 'brand_out_of_stock' : 'brand_not_found',
        message: brandInCatalog
          ? `${preferences.brand} ბრენდის აქტიური პროდუქტები ამჟამად მარაგში არ არის.`
          : `${preferences.brand} ბრენდის პროდუქტი მოთხოვნილ კატეგორიაში ვერ მოიძებნა.`,
        preferences,
        products: [],
        alternatives: preferences.category ? rankProducts(categoryInStock, { ...preferences, brand: '' }).slice(0, 3) : [],
      };
    }
    candidates = brandCandidates;
  }

  const requirementMatches = candidates.filter(product => matchesRequirements(product, preferences.requirements));
  if (!requirementMatches.length) {
    return {
      status: 'requirements_not_found',
      message: 'მარაგში არსებული პროდუქტებიდან მითითებული տեխնიკური მოთხოვნები ვერ შესრულდა. სცადე მოთხოვნების შემცირება.',
      preferences,
      products: [],
    };
  }
  candidates = requirementMatches;

  if (preferences.budget !== null) {
    const withinBudget = candidates.filter(product => Number(product.price) <= preferences.budget);
    if (!withinBudget.length) {
      const cheapest = [...candidates].sort((a, b) => Number(a.price) - Number(b.price))[0];
      return {
        status: 'over_budget',
        message: `${preferences.budget.toLocaleString('ka-GE')} ₾-მდე შესაფერისი პროდუქტი მარაგში ვერ მოიძებნა. ყველაზე იაფი შესაფერისი ვარიანტი ${money(cheapest.price)} ღირს.`,
        preferences,
        products: [],
        alternatives: rankProducts(candidates, preferences).slice(0, 3),
      };
    }
    candidates = withinBudget;
  }

  const ranked = rankProducts(candidates, preferences).slice(0, 6);
  const estimatedPrices = ranked.some(item => item.product.priceIsEstimate);
  const demoStock = ranked.some(item => item.product.stockIsDemo);
  return {
    status: 'ready',
    message: `შევარჩიე ${ranked.length} პროდუქტი აქტიური კატალოგიდან. შეფასება ეფუძნება ფასს, მარაგს და მხოლოდ მონაცემთა ბაზაში არსებულ ტექნიკურ მახასიათებლებს; benchmark-ები არ გამომიყენებია.`,
    preferences,
    limitedData: ranked.some(item => item.limitedData),
    dataWarnings: [
      ...(estimatedPrices ? ['ზოგ პროდუქტზე ფასი სავარაუდოა.'] : []),
      ...(demoStock ? ['ზოგ პროდუქტზე მარაგი სატესტოა.'] : []),
    ],
    products: ranked.map(({ score, ...item }) => item),
  };
}

function specNumber(product, key) {
  const value = Number(specsOf(product)[key]);
  return Number.isFinite(value) && value > 0 ? value : null;
}

function specString(product, key) {
  const value = specsOf(product)[key];
  return typeof value === 'string' && value.trim() ? value.trim() : '';
}

function specArray(product, key) {
  const value = specsOf(product)[key];
  return Array.isArray(value) ? value.filter(item => typeof item === 'string').map(item => item.trim()).filter(Boolean) : [];
}

function getRamCapacity(product) {
  return specNumber(product, 'capacityGb') || Number(product.name?.match(/\b(\d+)\s*GB\b/i)?.[1]) || null;
}

function getStorageCapacity(product) {
  const explicit = specNumber(product, 'capacityGb');
  if (explicit) return explicit;
  const match = String(product.name || '').match(/\b(\d+(?:\.\d+)?)\s*(TB|GB)\b/i);
  if (!match) return null;
  return Number(match[1]) * (match[2].toUpperCase() === 'TB' ? 1000 : 1);
}

function getMemoryType(product) {
  const value = specString(product, 'memoryType') || product.name?.match(/\bDDR[345]\b/i)?.[0] || '';
  return value.match(/\bDDR[345]\b/i)?.[0].toUpperCase() || '';
}

function getFormFactor(product) {
  const value = normalizeComparable(specString(product, 'formFactor'));
  if (value.includes('microatx') || value === 'matx') return 'matx';
  if (value.includes('miniitx') || value === 'mitx' || value === 'itx') return 'itx';
  if (value.includes('atx')) return 'atx';
  return value;
}

function caseFitsMotherboard(caseProduct, board) {
  const supported = specArray(caseProduct, 'supportedMotherboardFormFactors');
  const boardFactor = getFormFactor(board);
  if (!supported.length || !boardFactor) return { fits: true, verified: false };
  return {
    fits: supported.map(value => normalizeComparable(value)).map(value => value.includes('microatx') ? 'matx' : value.includes('miniitx') ? 'itx' : value).includes(boardFactor),
    verified: true,
  };
}

function caseFitsGpu(caseProduct, gpu) {
  const maxLength = specNumber(caseProduct, 'maxGpuLengthMm');
  const gpuLength = specNumber(gpu, 'lengthMm');
  if (!maxLength || !gpuLength) return { fits: true, verified: false };
  return { fits: gpuLength <= maxLength, verified: true };
}

function caseFitsPsu(caseProduct, psu) {
  const supported = specArray(caseProduct, 'supportedPsuFormFactors');
  const psuFactor = normalizeComparable(specString(psu, 'formFactor'));
  if (!supported.length || !psuFactor) return { fits: true, verified: false };
  return { fits: supported.map(normalizeComparable).includes(psuFactor), verified: true };
}

function gpuFitsPsu(gpu, psu) {
  const required = specArray(gpu, 'requiredPowerConnectors');
  const available = specArray(psu, 'gpuConnectors');
  if (!required.length || !available.length) return { fits: true, verified: false };
  return { fits: required.every(connector => available.includes(connector)), verified: true };
}

function storageFitsBoard(storage, board) {
  const supported = specArray(board, 'storageInterfaces');
  const storageInterface = normalizeComparable(specString(storage, 'interface'));
  if (!supported.length || !storageInterface) return { fits: true, verified: false };
  const fits = supported.some(item => {
    const normalized = normalizeComparable(item);
    return storageInterface.includes(normalized) || normalized.includes(storageInterface);
  });
  return { fits, verified: true };
}

function coolerFitsCpuAndCase(cooler, cpu, caseProduct) {
  const cpuSocket = normalizeComparable(specString(cpu, 'socket'));
  const supportedSockets = specArray(cooler, 'supportedSockets').map(normalizeComparable);
  const coolerSocket = normalizeComparable(specString(cooler, 'socket'));
  const socketVerified = Boolean(cpuSocket && (supportedSockets.length ? supportedSockets.includes(cpuSocket) : coolerSocket === cpuSocket));
  if (!socketVerified) return { fits: false, verified: false };
  const coolerHeight = specNumber(cooler, 'heightMm');
  const maxHeight = specNumber(caseProduct, 'maxCoolerHeightMm');
  if (coolerHeight && maxHeight) return { fits: coolerHeight <= maxHeight, verified: true };
  return { fits: true, verified: false };
}

function unique(values) {
  return [...new Set(values.filter(Boolean))];
}

function buildCompatibilityWarnings(parts, compatibility) {
  const warnings = [];
  if (!compatibility.ram.verified) warnings.push('დედაპლატის RAM მხარდაჭერა ან RAM-ის თაობა სრულად ვერ დადასტურდა.');
  if (!compatibility.storage.verified) warnings.push('დედაპლატისა და საცავის ინტერფეისის თავსებადობა სრულად ვერ დადასტურდა.');
  if (!compatibility.caseBoard.verified) warnings.push('დედაპლატისა და კორპუსის ფორმ-ფაქტორის თავსებადობა ვერ დადასტურდა.');
  if (!compatibility.caseGpu.verified) warnings.push('ვიდეობარათის სიგრძე ან კორპუსის clearance მონაცემი აკლია.');
  if (!compatibility.psuConnectors.verified) warnings.push('ვიდეობარათისა და კვების ბლოკის კონექტორები სრულად ვერ დადასტურდა.');
  if (!compatibility.casePsu.verified) warnings.push('კორპუსისა და კვების ბლოკის ფორმ-ფაქტორი სრულად ვერ დადასტურდა.');
  if (compatibility.estimatedPowerW === null) warnings.push('CPU/GPU TDP მონაცემები არასრულია; სისტემის მოხმარება და PSU-ის შესაბამისობა ზუსტად ვერ შეფასდა.');
  if (!parts.some(part => part.category === 'COOLER') && !compatibility.cpuCoolerIncluded) {
    warnings.push('თავსებადი ქულერი კონფიგურაციაში ვერ დაემატა; გადაამოწმე, მოყვება თუ არა ქულერი პროცესორს.');
  }
  return unique(warnings);
}

function configScore(parts, useCase, priority, total, budget) {
  const scores = Object.fromEntries(parts.map(product => [product.category, technicalScore(product)]));
  const weights = USE_CASE_CATEGORY_WEIGHTS[useCase] || {};
  const weighted = parts.reduce((sum, product) => sum + (scores[product.category] || 0) * (weights[product.category] || 1), 0);
  const priceScore = budget > 0 ? Math.max(0, 1 - total / budget) : 0;
  const qualityScore = weighted / Math.max(1, parts.length);
  if (priority === 'price') return priceScore * 0.7 - total * 0.00001 + qualityScore * 0.3;
  if (priority === 'performance') return qualityScore * 0.75 + (1 - priceScore) * 0.25;
  return qualityScore * 0.55 + (1 - priceScore) * 0.45;
}

function shortlistBuildProducts(products, limit = 12) {
  const byPrice = [...products].sort((a, b) => Number(a.price) - Number(b.price));
  const byQuality = [...products].sort((a, b) => technicalScore(b) - technicalScore(a) || Number(a.price) - Number(b.price));
  const byValue = [...products].sort((a, b) => {
    const valueA = technicalScore(a) / Math.max(1, Number(a.price));
    const valueB = technicalScore(b) / Math.max(1, Number(b.price));
    return valueB - valueA || Number(a.price) - Number(b.price);
  });
  const candidates = unique([
    ...byPrice.slice(0, Math.ceil(limit / 2)),
    ...byQuality.slice(0, Math.ceil(limit / 2)),
    ...byValue.slice(0, limit),
  ]);
  return candidates.slice(0, limit);
}

function shortlistCpuProducts(products) {
  const sockets = new Map();
  for (const product of products) {
    const socket = normalizeComparable(specString(product, 'socket')) || 'unknown';
    sockets.set(socket, [...(sockets.get(socket) || []), product]);
  }
  return [...sockets.values()].flatMap(group => shortlistBuildProducts(group, 6));
}

export function buildPcConfiguration(products, input = {}) {
  const budget = Number(input.budget);
  const useCase = ASSISTANT_USE_CASES.includes(input.useCase) ? input.useCase : 'gaming';
  const priority = ASSISTANT_PRIORITIES.includes(input.priority) ? input.priority : 'balanced';
  const active = products.filter(isActive).filter(validPrice);
  const inStock = active.filter(isInStock);
  const available = category => inStock.filter(product => product.category === category);
  const unavailable = REQUIRED_BUILD_CATEGORIES.filter(category => !available(category).length);
  if (unavailable.length) {
    const outOfStockCategories = unavailable.filter(category => active.some(product => product.category === category));
    const missingCategories = unavailable.filter(category => !outOfStockCategories.includes(category));
    return {
      status: outOfStockCategories.length ? 'out_of_stock' : 'catalog_incomplete',
      outOfStockCategories,
      missingCategories,
      message: outOfStockCategories.length
        ? `სრულ კონფიგურაციაში საჭიროა: ${outOfStockCategories.join(', ')} — ეს კატეგორიები ამჟამად მარაგში არ არის.`
        : `კატალოგში კონფიგურაციისთვის საჭირო კატეგორიები აკლია: ${missingCategories.join(', ')}.`,
    };
  }

  const preferredCpu = normalize(input.preferredCpu);
  const preferredGpu = normalize(input.preferredGpu);
  let cpus = available('CPU');
  let gpus = available('GPU');
  if (preferredCpu) cpus = cpus.filter(product => normalize(`${product.brand} ${product.name}`).includes(preferredCpu));
  if (preferredGpu) gpus = gpus.filter(product => normalize(`${product.brand} ${product.name}`).includes(preferredGpu));
  if (!cpus.length || !gpus.length) {
    return {
      status: 'preference_unavailable',
      message: !cpus.length ? 'მითითებულ CPU-ს მარაგში ვერ ვპოულობ.' : 'მითითებულ GPU-ს მარაგში ვერ ვპოულობ.',
    };
  }
  cpus = shortlistCpuProducts(cpus);
  gpus = shortlistBuildProducts(gpus);

  const requestedRamGb = Number(input.ramGb) || (['video-editing', 'workstation'].includes(useCase) ? 32 : 16);
  const requestedStorageGb = Number(input.storageGb) || 500;
  const ramOptions = available('RAM').filter(product => {
    const capacity = getRamCapacity(product);
    return capacity !== null && capacity >= requestedRamGb;
  }).sort((a, b) => Number(a.price) - Number(b.price));
  const storageOptions = available('STORAGE').filter(product => {
    if (/external/i.test(product.name || '')) return false;
    const capacity = getStorageCapacity(product);
    return capacity !== null && capacity >= requestedStorageGb;
  }).sort((a, b) => Number(a.price) - Number(b.price));
  const boardOptions = available('MOTHERBOARD');
  const psuOptions = available('PSU').filter(product => specNumber(product, 'wattage') !== null)
    .sort((a, b) => Number(a.price) - Number(b.price));
  const caseOptions = available('CASE').sort((a, b) => Number(a.price) - Number(b.price));
  const coolerOptions = available('COOLER').sort((a, b) => Number(a.price) - Number(b.price));
  if (!ramOptions.length || !storageOptions.length || !psuOptions.length || !caseOptions.length) {
    return {
      status: 'compatibility_data_missing',
      message: 'მარაგში არსებული პროდუქტების RAM, საცავის, კვების ან კორპუსის ტექნიკური მონაცემები კონფიგურაციის შესარჩევად არასაკმარისია.',
    };
  }

  let best = null;
  let cheapest = null;
  let sawSocketDataGap = false;
  for (const cpu of cpus) {
    const cpuSocket = normalizeComparable(specString(cpu, 'socket'));
    if (!cpuSocket) {
      sawSocketDataGap = true;
      continue;
    }
    const compatibleBoards = boardOptions.filter(candidate => {
      const socket = normalizeComparable(specString(candidate, 'socket'));
      if (!socket) sawSocketDataGap = true;
      return socket === cpuSocket;
    });
    for (const board of shortlistBuildProducts(compatibleBoards)) {
      const boardSocket = normalizeComparable(specString(board, 'socket'));

      const boardMemoryValue = specString(board, 'memoryType') || specArray(board, 'supportedMemoryTypes')[0] || '';
      const boardMemory = normalizeComparable(boardMemoryValue.match(/\bDDR[345]\b/i)?.[0] || boardMemoryValue);
      const compatibleRam = ramOptions.find(ram => {
        const ramMemory = normalizeComparable(getMemoryType(ram));
        return !boardMemory || !ramMemory || boardMemory === ramMemory;
      });
      if (!compatibleRam) continue;
      const ramMemory = normalizeComparable(getMemoryType(compatibleRam));
      const ramCompatibility = { fits: true, verified: Boolean(boardMemory && ramMemory) };

      const compatibleStorage = storageOptions.find(storage => storageFitsBoard(storage, board).fits);
      if (!compatibleStorage) continue;
      const storageCompatibility = storageFitsBoard(compatibleStorage, board);
      const cpuTdp = specNumber(cpu, 'tdpW');
      for (const gpu of gpus) {
        const gpuTdp = specNumber(gpu, 'tdpW');
        const estimatedPowerW = cpuTdp !== null && gpuTdp !== null ? cpuTdp + gpuTdp + 100 : null;
        const recommendedPsuW = estimatedPowerW === null
          ? 650
          : Math.ceil((estimatedPowerW * 1.3) / 50) * 50;
        const compatibleCases = caseOptions
          .filter(caseProduct => caseFitsMotherboard(caseProduct, board).fits && caseFitsGpu(caseProduct, gpu).fits)
          .slice(0, 4);
        for (const caseProduct of compatibleCases) {
          const caseBoard = caseFitsMotherboard(caseProduct, board);
          const caseGpu = caseFitsGpu(caseProduct, gpu);
          const selectedPsu = psuOptions.find(psu => {
            const wattage = specNumber(psu, 'wattage');
            const powerConnectors = gpuFitsPsu(gpu, psu);
            const casePsu = caseFitsPsu(caseProduct, psu);
            return wattage >= recommendedPsuW && powerConnectors.fits && casePsu.fits;
          });
          if (!selectedPsu) continue;
          const psuConnectors = gpuFitsPsu(gpu, selectedPsu);
          const casePsu = caseFitsPsu(caseProduct, selectedPsu);
          const cpuCoolerIncluded = specsOf(cpu).coolerIncluded === true || specsOf(cpu).includesCooler === true;
          const selectedCooler = cpuCoolerIncluded ? null : coolerOptions.find(cooler => coolerFitsCpuAndCase(cooler, cpu, caseProduct).fits) || null;
          const coolerCompatibility = selectedCooler
            ? coolerFitsCpuAndCase(selectedCooler, cpu, caseProduct)
            : { fits: false, verified: cpuCoolerIncluded };
          const parts = [cpu, board, compatibleRam, gpu, compatibleStorage, selectedPsu, caseProduct, ...(selectedCooler ? [selectedCooler] : [])];
          const total = parts.reduce((sum, product) => sum + Number(product.price), 0);
          const compatibility = {
            ram: ramCompatibility,
            storage: storageCompatibility,
            caseBoard,
            caseGpu,
            psuConnectors,
            casePsu,
            estimatedPowerW,
            cpuCoolerIncluded,
          };
          const compatibilityWarnings = buildCompatibilityWarnings(parts, compatibility);
          if (selectedCooler && !coolerCompatibility.verified) {
            compatibilityWarnings.push('ქულერის socket დადასტურდა, თუმცა სიმაღლის clearance მონაცემი აკლია.');
          }
          const candidate = {
            parts,
            total,
            estimatedPowerW,
            recommendedPsuW,
            compatibilityWarnings: unique(compatibilityWarnings),
            compatibilityVerified: compatibilityWarnings.length === 0,
            score: configScore(parts, useCase, priority, total, budget),
          };
          if (!cheapest || total < cheapest.total) cheapest = candidate;
          if (total <= budget && (!best || candidate.score > best.score)) best = candidate;
        }
      }
    }
  }

  if (!best) {
    if (cheapest) {
      return {
        status: 'over_budget',
        minimumTotal: cheapest.total,
        shortfall: Math.max(0, cheapest.total - budget),
        message: `სრული კონფიგურაციის ყველაზე იაფი ვარიანტი ${money(cheapest.total)} ღირს — ბიუჯეტს ${money(Math.max(0, cheapest.total - budget))} აკლია.`,
        alternative: serializeConfiguration(cheapest, budget),
      };
    }
    return {
      status: sawSocketDataGap ? 'compatibility_data_missing' : 'no_compatible_build',
      message: sawSocketDataGap
        ? 'CPU/Motherboard socket მონაცემები არასრულია; თავსებადობას ვერ დავადასტურებ.'
        : 'მარაგში არსებული ნაწილებიდან მოთხოვნილ პირობებთან თავსებადი კონფიგურაცია ვერ შეირჩა.',
    };
  }

  return {
    status: 'ready',
    message: best.compatibilityWarnings.length
      ? 'კონფიგურაცია ბიუჯეტში ეტევა, თუმცა თავსებადობის ზოგი მახასიათებელი მონაცემთა ბაზაში ვერ დადასტურდა.'
      : 'კონფიგურაციის თავსებადობა ხელმისაწვდომი ტექნიკური მახასიათებლებით შემოწმდა.',
    configuration: serializeConfiguration(best, budget),
  };
}

function serializeConfiguration(candidate, budget) {
  const parts = candidate.parts.map(product => ({
    role: product.category,
    product: toAssistantProduct(product),
  }));
  const hasEstimatedPrices = candidate.parts.some(product => product.priceIsEstimate);
  const hasDemoStock = candidate.parts.some(product => product.stockIsDemo);
  const dataWarnings = [
    ...(hasEstimatedPrices ? ['კონფიგურაციაში სავარაუდო ფასის მქონე პროდუქტებია.'] : []),
    ...(hasDemoStock ? ['კონფიგურაციაში სატესტო მარაგის მქონე პროდუქტებია.'] : []),
  ];
  return {
    parts,
    total: candidate.total,
    budget,
    remainingBudget: Math.max(0, budget - candidate.total),
    estimatedPowerW: candidate.estimatedPowerW,
    recommendedPsuW: candidate.recommendedPsuW,
    compatibilityWarnings: candidate.compatibilityWarnings,
    compatibilityVerified: candidate.compatibilityVerified,
    dataWarnings,
  };
}

const COMPARISON_ADVANTAGE_KEYS = {
  CPU: ['cores', 'threads'],
  GPU: ['memoryGb'],
  RAM: ['capacityGb', 'speedMhz', 'speedMTs'],
  STORAGE: ['capacityGb'],
  PSU: ['wattage'],
  MONITOR: ['sizeInches', 'resolution'],
};

const INTENDED_USE = {
  CPU: 'პროცესორის მონაცემები სასარგებლოა პროგრამირებისა და ზოგადი დატვირთვის შესაფასებლად; benchmark არ არის მოწოდებული.',
  GPU: 'ვიდეომეხსიერების მონაცემი ეხმარება gaming/video editing მოთხოვნების შედარებას; FPS არ შეფასებულა.',
  RAM: 'მეხსიერების მოცულობა და სიჩქარე შეიძლება მნიშვნელოვანი იყოს multitasking-ისთვის.',
  STORAGE: 'მოცულობა და ინტერფეისი ჩანს მონაცემთა ბაზაში; რეალური სიჩქარის ტესტი არ ჩატარებულა.',
};

export function compareCatalogProducts(products) {
  const productsWithValidPrice = products.filter(isActive).filter(validPrice);
  if (productsWithValidPrice.length < 2) {
    return { status: 'not_enough_products', message: 'შედარებისთვის მინიმუმ ორი აქტიური პროდუქტი უნდა იყოს.' };
  }
  const lowestPrice = Math.min(...productsWithValidPrice.map(product => Number(product.price)));
  const compared = productsWithValidPrice.map(product => {
    const advantages = [];
    const disadvantages = [];
    if (Number(product.price) === lowestPrice) advantages.push('შედარებულ პროდუქტებს შორის ყველაზე დაბალი ფასია.');
    if (Number(product.stock) > 0) advantages.push(`მარაგშია: ${product.stock} ცალი.`);
    else disadvantages.push('ამჟამად მარაგში არ არის.');

    for (const key of COMPARISON_ADVANTAGE_KEYS[product.category] || []) {
      const value = specsOf(product)[key];
      if (typeof value !== 'number' || !Number.isFinite(value)) continue;
      const max = Math.max(...productsWithValidPrice
        .filter(item => item.category === product.category)
        .map(item => Number(specsOf(item)[key]))
        .filter(Number.isFinite));
      if (value === max && productsWithValidPrice.some(item => item !== product && item.category === product.category && Number(specsOf(item)[key]) < value)) {
        advantages.push(`შედარებულ პროდუქტებში მეტი ${SPEC_LABELS[key] || key} აქვს (${value}).`);
      }
    }

    const specEntries = Object.entries(specsOf(product))
      .filter(([, value]) => ['string', 'number', 'boolean'].includes(typeof value) || (Array.isArray(value) && value.every(item => ['string', 'number'].includes(typeof item))))
      .map(([key, value]) => ({ key, value }));

    return {
      product: toAssistantProduct(product),
      specs: specEntries,
      advantages,
      disadvantages,
      intendedUse: INTENDED_USE[product.category] || 'გამოყენება კატეგორიისა და მონაცემთა ბაზაში არსებული მახასიათებლების მიხედვით ფასდება.',
      limitedData: specEntries.length === 0,
    };
  });
  return {
    status: 'ready',
    message: 'შედარება ეფუძნება მონაცემთა ბაზაში არსებული ფასის, მარაგისა და მახასიათებლების განსხვავებებს. Benchmark ან performance percentage არ არის გამოგონილი.',
    items: compared,
  };
}
