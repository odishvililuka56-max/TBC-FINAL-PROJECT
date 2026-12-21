const BUILD_CATEGORIES = ['CPU', 'MOTHERBOARD', 'GPU', 'RAM', 'STORAGE', 'PSU', 'CASE'];

const CHIPSET_SOCKETS = [
  [/^(A520|B450|B550|X570)$/, 'AM4'],
  [/^(A620|B650E?|B850|X670E?|X870E?)$/, 'AM5'],
  [/^(H610|B660|B760|Z690|Z790)$/, 'LGA1700'],
  [/^Z890$/, 'LGA1851'],
];

const normalize = value => String(value || '').toLowerCase().replace(/[\s_-]/g, '');
const specsOf = product => product.specs && typeof product.specs === 'object' ? product.specs : {};
const normalizeFormFactor = value => {
  const normalized = normalize(value);
  if (normalized.includes('microatx') || normalized.includes('matx')) return 'matx';
  if (normalized.includes('miniitx') || normalized.includes('mitx') || normalized.includes('itx')) return 'itx';
  if (normalized.includes('atx')) return 'atx';
  return '';
};

function getCpuSocket(product) {
  const specs = specsOf(product);
  if (specs.socket) return normalize(specs.socket).toUpperCase();
  const name = product.name || '';
  if (/core\s+ultra\s+[579]\s*2\d{2}/i.test(name)) return 'LGA1851';
  if (/core\s+i[3579]-?(?:12|13|14)\d{3}/i.test(name)) return 'LGA1700';
  const ryzen = name.match(/ryzen\s+[3579]\s+(\d{4})/i);
  if (ryzen) return Number(ryzen[1]) >= 7000 ? 'AM5' : 'AM4';
  return '';
}

function getBoardSocket(product) {
  const specs = specsOf(product);
  if (specs.socket) return normalize(specs.socket).toUpperCase();
  const chipset = String(specs.chipset || product.name || '').match(/\b(A520|B450|B550|X570|A620|B650E?|B850|X670E?|X870E?|H610|B660|B760|Z690|Z790|Z890)\b/i)?.[1]?.toUpperCase();
  return CHIPSET_SOCKETS.find(([pattern]) => pattern.test(chipset || ''))?.[1] || '';
}

function getMemoryType(product, isBoard = false) {
  const specs = specsOf(product);
  if (specs.memoryType) return String(specs.memoryType).toUpperCase();
  const name = product.name || '';
  const namedType = name.match(/\bDDR[45]\b/i)?.[0]?.toUpperCase();
  if (namedType) return namedType;
  if (isBoard) {
    const chipset = String(specs.chipset || name).match(/\b(A520|B450|B550|X570|A620|B650E?|B850|X670E?|X870E?)\b/i)?.[1]?.toUpperCase();
    if (/^(A520|B450|B550|X570)$/.test(chipset || '')) return 'DDR4';
    if (/^(A620|B650E?|B850|X670E?|X870E?)$/.test(chipset || '')) return 'DDR5';
  }
  return '';
}

function getFormFactor(product, isBoard = false) {
  const specs = specsOf(product);
  const explicit = specs.formFactor;
  const supported = specs.supportedMotherboardFormFactors;
  if (!isBoard && Array.isArray(supported) && supported.length) return supported.map(normalizeFormFactor);
  return normalizeFormFactor(explicit || product.name);
}

function caseFitsBoard(caseProduct, board) {
  const boardSize = getFormFactor(board, true);
  const boardSizes = Array.isArray(specsOf(caseProduct).supportedMotherboardFormFactors)
    ? specsOf(caseProduct).supportedMotherboardFormFactors.map(normalizeFormFactor)
    : [];
  const caseSize = getFormFactor(caseProduct);

  if (!boardSize || (!boardSizes.length && !caseSize)) return { fits: true, verified: false };
  if (boardSizes.length) return { fits: boardSizes.includes(boardSize), verified: true };
  if (caseSize === 'atx') return { fits: ['atx', 'matx', 'itx'].includes(boardSize), verified: true };
  if (caseSize === 'matx') return { fits: ['matx', 'itx'].includes(boardSize), verified: true };
  if (caseSize === 'itx') return { fits: boardSize === 'itx', verified: true };
  return { fits: true, verified: false };
}

function caseFitsGpu(caseProduct, gpu) {
  const maximumLength = Number(specsOf(caseProduct).maxGpuLengthMm);
  const gpuLength = Number(specsOf(gpu).lengthMm);
  if (!Number.isFinite(maximumLength) || !Number.isFinite(gpuLength)) return { fits: true, verified: false };
  return { fits: gpuLength <= maximumLength, verified: true };
}

function caseFitsPsu(caseProduct, psu) {
  const supported = specsOf(caseProduct).supportedPsuFormFactors;
  const psuFormFactor = normalize(specsOf(psu).formFactor || psu.name?.match(/\b(ATX|SFX)\b/i)?.[1]);
  if (!Array.isArray(supported) || !supported.length || !psuFormFactor) return { fits: true, verified: false };
  return { fits: supported.map(normalize).includes(psuFormFactor), verified: true };
}

function psuFitsGpu(psu, gpu) {
  const required = specsOf(gpu).requiredPowerConnectors;
  const available = specsOf(psu).gpuConnectors;
  if (!Array.isArray(required) || !required.length || !Array.isArray(available)) {
    return { fits: true, verified: false };
  }
  return { fits: required.every(connector => available.includes(connector)), verified: true };
}

function getWatts(product, field = 'wattage') {
  const specs = specsOf(product);
  const value = Number(specs[field] ?? (field === 'wattage' ? String(product.name || '').match(/\b(\d{3,4})\s*W\b/i)?.[1] : undefined));
  return Number.isFinite(value) && value > 0 ? value : null;
}

function validProducts(products, category) {
  return products
    .filter(product => product.category === category && Number(product.stock) > 0 && Number.isFinite(Number(product.price)) && Number(product.price) >= 0)
    .sort((a, b) => Number(a.price) - Number(b.price));
}

function productQuality(product, category) {
  const specs = specsOf(product);
  if (category === 'CPU') return Number(specs.performanceScore) || (Number(specs.cores) || 0) * 2 + (Number(specs.threads) || 0) * 0.25;
  if (category === 'GPU') return Number(specs.performanceScore) || Number(specs.memoryGb) || 0;
  if (category === 'RAM') return Number(specs.capacityGb) || 0;
  if (category === 'STORAGE') return Number(specs.capacityGb) || 0;
  return 0;
}

function buildScore(parts, focus) {
  const score = category => productQuality(parts.find(part => part.category === category), category);
  const cpu = score('CPU');
  const gpu = score('GPU');
  const ram = score('RAM');
  const storage = score('STORAGE');
  if (focus === 'gaming') return gpu * 4 + cpu + ram * 0.2;
  if (focus === 'work') return cpu * 3 + ram + storage * 0.2;
  return gpu * 2 + cpu * 2 + ram * 0.4 + storage * 0.1;
}

function serializeProduct(product) {
  return {
    name: product.name,
    slug: product.slug,
    category: product.category,
    price: Number(product.price),
    stock: Number(product.stock),
    priceIsEstimate: Boolean(product.priceIsEstimate),
    stockIsDemo: Boolean(product.stockIsDemo),
  };
}

function serializeBuild(parts, label) {
  const total = parts.reduce((sum, product) => sum + Number(product.price), 0);
  const hasEstimatedPrices = parts.some(product => product.priceIsEstimate);
  const hasDemoStock = parts.some(product => product.stockIsDemo);
  return {
    label,
    total,
    parts: parts.map(serializeProduct),
    hasEstimatedPrices,
    hasDemoStock,
  };
}

export function createBuildRecommendations(products, budget, focus = 'balanced') {
  const active = products.filter(product => product.active !== false);
  const catalogWarnings = {
    hasEstimatedPrices: active.some(product => product.priceIsEstimate),
    hasDemoStock: active.some(product => product.stockIsDemo),
  };
  const availableByCategory = Object.fromEntries(
    BUILD_CATEGORIES.map(category => [category, validProducts(active, category)]),
  );
  const unavailableCategories = BUILD_CATEGORIES.filter(category => !availableByCategory[category].length);

  if (unavailableCategories.length) {
    const missingCategories = unavailableCategories.filter(category => !active.some(product => product.category === category));
    const outOfStockCategories = unavailableCategories.filter(category => !missingCategories.includes(category));
    return {
      status: outOfStockCategories.length ? 'out_of_stock' : 'catalog_incomplete',
      ...catalogWarnings,
      missingCategories,
      outOfStockCategories,
      builds: [],
    };
  }

  const pools = {
    cpu: availableByCategory.CPU,
    board: availableByCategory.MOTHERBOARD,
    gpu: availableByCategory.GPU,
    ram: availableByCategory.RAM,
    storage: availableByCategory.STORAGE.filter(product => !/external/i.test(product.name || '')),
    psu: availableByCategory.PSU.filter(product => getWatts(product) !== null),
    cases: availableByCategory.CASE,
  };
  if (!pools.storage.length) {
    return { status: 'catalog_incomplete', ...catalogWarnings, missingCategories: ['STORAGE'], outOfStockCategories: [], builds: [] };
  }
  if (!pools.psu.length) {
    return { status: 'compatibility_data_missing', ...catalogWarnings, missingCategories: [], outOfStockCategories: [], builds: [] };
  }

  const cheapestStorage = pools.storage[0];
  const caseCache = new Map();
  let cheapestBuild = null;
  let cheapestUnderBudget = null;
  let bestScoredUnderBudget = null;
  let compatibleCombinations = 0;
  let compatibilityDataIncomplete = false;

  for (const cpu of pools.cpu) {
    const cpuSocket = getCpuSocket(cpu);
    if (!cpuSocket) {
      compatibilityDataIncomplete = true;
      continue;
    }
    const cpuWatts = getWatts(cpu, 'tdpW');
    if (cpuWatts === null) {
      // Avoid guessing PSU requirements when the catalog has no CPU power data.
      compatibilityDataIncomplete = true;
      continue;
    }

    for (const board of pools.board) {
      const boardSocket = getBoardSocket(board);
      if (!boardSocket) {
        compatibilityDataIncomplete = true;
        continue;
      }
      if (cpuSocket !== boardSocket) continue;

      const boardMemory = getMemoryType(board, true);
      const ram = pools.ram.find(product => {
        const memoryType = getMemoryType(product);
        return !boardMemory || !memoryType || memoryType === boardMemory;
      });
      if (!ram) continue;

      const boardCases = pools.cases.filter(candidate => caseFitsBoard(candidate, board).fits);
      if (!boardCases.length) continue;

      for (const gpu of pools.gpu) {
        const gpuWatts = getWatts(gpu, 'tdpW');
        if (gpuWatts === null) {
          compatibilityDataIncomplete = true;
          continue;
        }
        const requiredPsuWatts = Math.max(450, Math.ceil((cpuWatts + gpuWatts) * 1.35 + 100));
        const adequatePsus = pools.psu.filter(candidate => getWatts(candidate) >= requiredPsuWatts);
        const psuOptions = adequatePsus
          .map(psu => ({ psu, fit: psuFitsGpu(psu, gpu) }))
          .filter(option => option.fit.fits)
          .sort((a, b) => Number(b.fit.verified) - Number(a.fit.verified) || Number(a.psu.price) - Number(b.psu.price));
        let selectedParts = null;
        for (const option of psuOptions) {
          const caseKey = [
            board._id || board.slug || board.name,
            gpu._id || gpu.slug || gpu.name,
            option.psu._id || option.psu.slug || option.psu.name,
          ].join('|');
          let caseProduct = caseCache.get(caseKey);
          if (caseProduct === undefined) {
            caseProduct = boardCases.find(candidate => caseFitsGpu(candidate, gpu).fits && caseFitsPsu(candidate, option.psu).fits) || null;
            caseCache.set(caseKey, caseProduct);
          }
          if (!caseProduct) continue;
          selectedParts = { psu: option.psu, psuFit: option.fit, caseProduct };
          break;
        }
        if (!selectedParts) continue;
        const { psu, psuFit, caseProduct } = selectedParts;
        const gpuFit = caseFitsGpu(caseProduct, gpu);

        const parts = [cpu, board, gpu, ram, cheapestStorage, psu, caseProduct];
        const total = parts.reduce((sum, product) => sum + Number(product.price), 0);
        compatibleCombinations++;
        const compatibilityUnverified = !boardMemory
          || !getMemoryType(ram)
          || !getFormFactor(board, true)
          || !caseFitsBoard(caseProduct, board).verified
          || !psuFit.verified
          || !gpuFit.verified
          || !caseFitsPsu(caseProduct, psu).verified;
        const candidate = { parts, total, score: buildScore(parts, focus), compatibilityUnverified };

        if (!cheapestBuild || total < cheapestBuild.total) cheapestBuild = candidate;
        if (total <= budget) {
          if (!cheapestUnderBudget || total < cheapestUnderBudget.total) cheapestUnderBudget = candidate;
          if (!bestScoredUnderBudget
            || candidate.score > bestScoredUnderBudget.score
            || (candidate.score === bestScoredUnderBudget.score && total > bestScoredUnderBudget.total)) {
            bestScoredUnderBudget = candidate;
          }
        }
      }
    }
  }

  if (!compatibleCombinations) {
    return {
      status: compatibilityDataIncomplete ? 'compatibility_data_missing' : 'no_compatible_build',
      ...catalogWarnings,
      missingCategories: [],
      outOfStockCategories: [],
      builds: [],
    };
  }

  if (!cheapestUnderBudget) {
    return {
      status: 'over_budget',
      hasEstimatedPrices: cheapestBuild.parts.some(product => product.priceIsEstimate),
      hasDemoStock: cheapestBuild.parts.some(product => product.stockIsDemo),
      minimumTotal: cheapestBuild.total,
      shortfall: Math.max(0, cheapestBuild.total - budget),
      missingCategories: [],
      outOfStockCategories: [],
      builds: [],
    };
  }

  const selections = [
    { candidate: cheapestUnderBudget, label: 'ყველაზე ეკონომიური Build' },
    { candidate: bestScoredUnderBudget, label: focus === 'gaming' ? 'Gaming-ზე ორიენტირებული Build' : focus === 'work' ? 'სამუშაოზე ორიენტირებული Build' : 'დაბალანსებული Build' },
  ];
  const seen = new Set();
  const builds = selections
    .filter(({ candidate }) => {
      const signature = candidate.parts.map(product => String(product._id || product.slug || product.name)).join('|');
      if (seen.has(signature)) return false;
      seen.add(signature);
      return true;
    })
    .map(({ candidate, label }) => ({
      ...serializeBuild(candidate.parts, label),
      compatibilityUnverified: candidate.compatibilityUnverified,
      remaining: Math.max(0, budget - candidate.total),
    }));

  return {
    status: 'ready',
    budget,
    builds,
    compatibilityDataIncomplete: builds.some(build => build.compatibilityUnverified),
    missingCategories: [],
    outOfStockCategories: [],
  };
}
