import {firestore, isFirebaseConfigured} from './firebase';
import {
  CATEGORY_ID_TO_NAME,
  getCategoryFallbackPhoto,
} from '../data/menuData';

export const DEFAULT_DIETARY_FILTERS = [
  {id: 'veg', label: 'Vegetarian', field: 'isVeg', enabled: true},
  {
    id: 'dairyFree',
    label: 'Dairy-Free',
    excludeAllergen: 'Dairy',
    excludeField: 'isDairy',
    enabled: true,
  },
  {
    id: 'nutFree',
    label: 'Nut-Free',
    excludeAllergen: 'Nuts',
    excludeField: 'hasNuts',
    enabled: true,
  },
  {
    id: 'glutenFree',
    label: 'Gluten-Free',
    excludeAllergen: 'Gluten',
    enabled: true,
  },
  {id: 'hot', label: 'Hot & Spicy', field: 'isHot', enabled: true},
  {id: 'mild', label: 'Mild', excludeField: 'isHot', enabled: true},
  {id: 'halal', label: '100% Halal', field: 'isHalal', enabled: true},
  {id: 'featured', label: 'Best Sellers', field: 'isFeatured', enabled: true},
];

export function matchesDietaryFilter(item, filter) {
  if (!filter) {
    return true;
  }
  const hasTag =
    Array.isArray(item.dietaryTags) && item.dietaryTags.includes(filter.id);
  if (hasTag) {
    return true;
  }
  if (filter.field && !item[filter.field]) {
    return false;
  }
  if (filter.excludeField && item[filter.excludeField]) {
    return false;
  }
  if (filter.excludeAllergen) {
    const allergens = Array.isArray(item.allergens) ? item.allergens : [];
    const target = filter.excludeAllergen.toLowerCase();
    if (allergens.some(a => String(a).toLowerCase() === target)) {
      return false;
    }
  }
  return Boolean(filter.field || filter.excludeField || filter.excludeAllergen);
}

/**
 * Subscribes to admin-controlled dietary filter plans (`config/dietary`) and
 * per-dish dietary/allergen overrides (`menu` collection) in Firestore.
 * Falls back cleanly to local defaults in preview/offline mode.
 */
export function subscribeAdminDietaryAndMenu(onFilters, onMenuOverrides) {
  if (!isFirebaseConfigured()) {
    return () => {};
  }

  const unsubConfig = firestore()
    .collection('config')
    .doc('dietary')
    .onSnapshot(
      snap => {
        const exists =
          typeof snap.exists === 'function' ? snap.exists() : snap.exists;
        if (exists) {
          const data = snap.data() || {};
          const list = Array.isArray(data.filters)
            ? data.filters.filter(f => f && f.enabled !== false)
            : DEFAULT_DIETARY_FILTERS;
          onFilters(list);
        }
      },
      () => {},
    );

  const unsubMenu = firestore()
    .collection('menu')
    .onSnapshot(
      snapshot => {
        const overrides = {};
        snapshot.forEach(doc => {
          overrides[doc.id] = doc.data();
        });
        onMenuOverrides(overrides);
      },
      () => {},
    );

  return () => {
    unsubConfig();
    unsubMenu();
  };
}

function normalizeModifiers(groups) {
  if (!Array.isArray(groups) || groups.length === 0) {
    return null;
  }
  return groups.map(g => ({
    ...g,
    title: g.title || g.label || 'Options',
    label: g.label || g.title || 'Options',
    options: Array.isArray(g.options)
      ? g.options.map(o => ({
          ...o,
          priceDeltaPence:
            typeof o.priceDeltaPence === 'number'
              ? o.priceDeltaPence
              : typeof o.extraPrice === 'number'
              ? o.extraPrice
              : 0,
          extraPrice:
            typeof o.extraPrice === 'number'
              ? o.extraPrice
              : typeof o.priceDeltaPence === 'number'
              ? o.priceDeltaPence
              : 0,
        }))
      : [],
  }));
}

function isRemoteImage(url) {
  return typeof url === 'string' && /^https?:\/\//i.test(url);
}

export function applyAdminMenuOverrides(baseMenu, overrides) {
  if (!overrides || Object.keys(overrides).length === 0) {
    return baseMenu;
  }

  const seenIds = new Set();
  const merged = baseMenu.map(item => {
    seenIds.add(item.id);
    const patch = overrides[item.id];
    if (!patch) {
      return item;
    }
    const categoryId =
      typeof patch.categoryId === 'string' ? patch.categoryId : item.categoryId;
    const pricePence =
      typeof patch.pricePence === 'number'
        ? patch.pricePence
        : typeof patch.price === 'number'
        ? patch.price
        : item.pricePence;

    return {
      ...item,
      ...(typeof patch.name === 'string' ? {name: patch.name} : {}),
      ...(typeof patch.description === 'string'
        ? {description: patch.description}
        : {}),
      categoryId,
      category:
        typeof patch.category === 'string'
          ? patch.category
          : CATEGORY_ID_TO_NAME[categoryId] || item.category,
      image: isRemoteImage(patch.image) ? patch.image : item.image,
      ...(typeof patch.isVeg === 'boolean' ? {isVeg: patch.isVeg} : {}),
      ...(typeof patch.isHot === 'boolean' ? {isHot: patch.isHot} : {}),
      ...(typeof patch.isMild === 'boolean' ? {isMild: patch.isMild} : {}),
      ...(typeof patch.isFeatured === 'boolean'
        ? {isFeatured: patch.isFeatured}
        : {}),
      ...(typeof patch.isHalal === 'boolean' ? {isHalal: patch.isHalal} : {}),
      ...(typeof patch.isDairy === 'boolean' ? {isDairy: patch.isDairy} : {}),
      ...(typeof patch.hasNuts === 'boolean' ? {hasNuts: patch.hasNuts} : {}),
      ...(Array.isArray(patch.allergens) ? {allergens: patch.allergens} : {}),
      ...(Array.isArray(patch.dietaryTags)
        ? {dietaryTags: patch.dietaryTags}
        : {}),
      ...(Array.isArray(patch.modifierGroups)
        ? {modifierGroups: normalizeModifiers(patch.modifierGroups)}
        : {}),
      ...(typeof patch.prepTimeMins === 'number'
        ? {prepTimeMins: patch.prepTimeMins}
        : {}),
      pricePence,
      price: pricePence,
      ...(typeof patch.available === 'boolean'
        ? {available: patch.available}
        : {}),
    };
  });

  // Also append any NEW items added from Web Admin / Firestore not in local baseMenu
  Object.entries(overrides).forEach(([id, patch]) => {
    if (seenIds.has(id) || !patch || typeof patch.name !== 'string') {
      return;
    }
    const categoryId =
      typeof patch.categoryId === 'string' ? patch.categoryId : 'curries';
    const pricePence =
      typeof patch.pricePence === 'number'
        ? patch.pricePence
        : typeof patch.price === 'number'
        ? patch.price
        : 0;
    merged.push({
      id,
      eposItemId: patch.eposItemId || id,
      name: patch.name,
      description: patch.description || '',
      categoryId,
      category:
        typeof patch.category === 'string'
          ? patch.category
          : CATEGORY_ID_TO_NAME[categoryId] || categoryId,
      image: isRemoteImage(patch.image)
        ? patch.image
        : getCategoryFallbackPhoto(categoryId),
      pricePence,
      price: pricePence,
      isVeg: Boolean(patch.isVeg ?? patch.isVegetarian),
      isHot: Boolean(patch.isHot ?? patch.spiceLevel === 'hot'),
      isMild: Boolean(patch.isMild ?? patch.spiceLevel === 'mild'),
      isFeatured: Boolean(patch.isFeatured ?? patch.featured),
      isHalal: patch.isHalal !== false,
      isDairy: Boolean(patch.isDairy),
      hasNuts: Boolean(patch.hasNuts),
      allergens: Array.isArray(patch.allergens) ? patch.allergens : [],
      dietaryTags: Array.isArray(patch.dietaryTags) ? patch.dietaryTags : [],
      modifierGroups: normalizeModifiers(patch.modifierGroups),
      prepTimeMins:
        typeof patch.prepTimeMins === 'number' ? patch.prepTimeMins : 20,
      available: patch.available !== false,
      branches: Array.isArray(patch.branches)
        ? patch.branches
        : ['southall', 'ilford', 'tooting', 'wood-green'],
    });
  });

  return merged.filter(item => item.available !== false);
}

/**
 * Subscribes to live branch overrides (`locations/{locId}`) in Firestore so
 * hours, collectionEnabled/deliveryEnabled, fees, and postcodes sync live.
 */
export function subscribeLiveLocations(onLocationOverrides) {
  if (!isFirebaseConfigured()) {
    return () => {};
  }

  return firestore()
    .collection('locations')
    .onSnapshot(
      snapshot => {
        const overrides = {};
        snapshot.forEach(doc => {
          overrides[doc.id] = doc.data();
        });
        onLocationOverrides(overrides);
      },
      () => {},
    );
}

export function applyAdminLocationOverrides(baseBranch, overrides) {
  const patch = overrides?.[baseBranch.id];
  if (!patch) {
    return baseBranch;
  }
  return {
    ...baseBranch,
    ...(typeof patch.name === 'string' ? {name: patch.name} : {}),
    ...(typeof patch.address === 'string' ? {address: patch.address} : {}),
    ...(typeof patch.postcode === 'string' ? {postcode: patch.postcode} : {}),
    ...(typeof patch.phone === 'string' ? {phone: patch.phone} : {}),
    ...(typeof patch.prepTimeMins === 'number'
      ? {collectionMins: patch.prepTimeMins}
      : {}),
    ...(typeof patch.deliveryTimeMins === 'number'
      ? {deliveryMins: patch.deliveryTimeMins}
      : {}),
    ...(typeof patch.minDeliveryOrderPence === 'number'
      ? {minOrderPence: patch.minDeliveryOrderPence}
      : {}),
    ...(typeof patch.deliveryFeePence === 'number'
      ? {deliveryFeePence: patch.deliveryFeePence}
      : {}),
    ...(typeof patch.freeDeliveryThresholdPence === 'number'
      ? {freeDeliveryThresholdPence: patch.freeDeliveryThresholdPence}
      : {}),
    ...(Array.isArray(patch.deliveryPostcodePrefixes)
      ? {deliveryPostcodePrefixes: patch.deliveryPostcodePrefixes}
      : {}),
    ...(typeof patch.collectionEnabled === 'boolean'
      ? {collectionEnabled: patch.collectionEnabled}
      : {}),
    ...(typeof patch.deliveryEnabled === 'boolean'
      ? {deliveryEnabled: patch.deliveryEnabled}
      : {}),
    ...(typeof patch.maxOrdersPerSlot === 'number'
      ? {maxOrdersPerSlot: patch.maxOrdersPerSlot}
      : {}),
    ...(patch.hours ? {hours: patch.hours} : {}),
    ...(typeof patch.isOpen === 'boolean' ? {isOpen: patch.isOpen} : {}),
    ...(typeof patch.active === 'boolean' ? {active: patch.active} : {}),
    ...(typeof patch.enabled === 'boolean' ? {enabled: patch.enabled} : {}),
    ...(typeof patch.isClosedOverride === 'boolean'
      ? {isClosedOverride: patch.isClosedOverride}
      : {}),
    ...(typeof patch.subtitle === 'string' ? {subtitle: patch.subtitle} : {}),
    ...(typeof patch.shortName === 'string'
      ? {shortName: patch.shortName}
      : {}),
    ...(typeof patch.email === 'string' ? {email: patch.email} : {}),
    ...(typeof patch.hoursLabel === 'string'
      ? {hoursLabel: patch.hoursLabel}
      : {}),
  };
}

export function buildLiveLocationsList(baseLocations = [], overrides = {}) {
  const seenIds = new Set();
  const merged = baseLocations.map(b => {
    seenIds.add(b.id);
    return applyAdminLocationOverrides(b, overrides);
  });

  Object.entries(overrides || {}).forEach(([id, patch]) => {
    if (seenIds.has(id) || !patch || typeof patch.name !== 'string') {
      return;
    }
    merged.push({
      id,
      name: patch.name,
      shortName: patch.shortName || patch.name,
      subtitle: patch.subtitle || '',
      address: patch.address || '',
      postcode: patch.postcode || '',
      phone: patch.phone || '',
      email: patch.email || '',
      openHour: typeof patch.openHour === 'number' ? patch.openHour : 12,
      closeHour: typeof patch.closeHour === 'number' ? patch.closeHour : 24,
      collectionMins:
        typeof patch.prepTimeMins === 'number' ? patch.prepTimeMins : 25,
      deliveryMins:
        typeof patch.deliveryTimeMins === 'number'
          ? patch.deliveryTimeMins
          : 50,
      minOrderPence:
        typeof patch.minDeliveryOrderPence === 'number'
          ? patch.minDeliveryOrderPence
          : 1500,
      deliveryFeePence:
        typeof patch.deliveryFeePence === 'number'
          ? patch.deliveryFeePence
          : 350,
      freeDeliveryThresholdPence:
        typeof patch.freeDeliveryThresholdPence === 'number'
          ? patch.freeDeliveryThresholdPence
          : 4000,
      deliveryPostcodePrefixes: Array.isArray(patch.deliveryPostcodePrefixes)
        ? patch.deliveryPostcodePrefixes
        : [],
      collectionEnabled: patch.collectionEnabled !== false,
      deliveryEnabled: patch.deliveryEnabled !== false,
      active: patch.active !== false,
      enabled: patch.enabled !== false,
      isClosedOverride: Boolean(patch.isClosedOverride),
      hoursLabel: patch.hoursLabel || '12:00 – midnight',
    });
  });

  return merged.filter(b => b.active !== false && b.enabled !== false);
}
