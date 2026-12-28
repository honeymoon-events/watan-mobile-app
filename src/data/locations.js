export const locations = [
  {
    id: 'southall',
    name: 'Watan Southall',
    subtitle: 'Head Branch',
    area: 'Southall',
    address: '161-163 The Broadway, Southall UB1 1LR',
    postcode: 'UB1 1LR',
    phone: '020 8571 0001',
    phoneHref: 'tel:+442085710001',
    hoursLabel: '12:00 – midnight',
    openHour: 12,
    closeHour: 24,
    collectionMins: 25,
    deliveryMins: 50,
    minOrderPence: 1500,
    deliveryFeePence: 350,
    freeDeliveryThresholdPence: 4000,
    deliveryPostcodePrefixes: [
      'UB1',
      'UB2',
      'UB3',
      'UB4',
      'UB5',
      'UB6',
      'W7',
      'W5',
      'TW5',
      'TW3',
    ],
  },
  {
    id: 'ilford',
    name: 'Watan Ilford',
    subtitle: 'East London',
    area: 'Ilford',
    address: '144 Cranbrook Road, Ilford IG1 4LZ',
    postcode: 'IG1 4LZ',
    phone: '020 8554 0002',
    phoneHref: 'tel:+442085540002',
    hoursLabel: '12:00 – midnight',
    openHour: 12,
    closeHour: 24,
    collectionMins: 25,
    deliveryMins: 50,
    minOrderPence: 1500,
    deliveryFeePence: 350,
    freeDeliveryThresholdPence: 4000,
    deliveryPostcodePrefixes: [
      'IG1',
      'IG2',
      'IG3',
      'IG4',
      'IG5',
      'IG6',
      'E7',
      'E12',
      'E11',
      'RM6',
    ],
  },
  {
    id: 'tooting',
    name: 'Watan Tooting',
    subtitle: 'South London',
    area: 'Tooting',
    address: '185 Upper Tooting Road, Tooting SW17 7TG',
    postcode: 'SW17 7TG',
    phone: '020 8672 0003',
    phoneHref: 'tel:+442086720003',
    hoursLabel: '12:00 – midnight',
    openHour: 12,
    closeHour: 24,
    collectionMins: 25,
    deliveryMins: 50,
    minOrderPence: 1500,
    deliveryFeePence: 350,
    freeDeliveryThresholdPence: 4000,
    deliveryPostcodePrefixes: [
      'SW17',
      'SW16',
      'SW18',
      'SW19',
      'SW12',
      'CR4',
      'SM4',
    ],
  },
  {
    id: 'wood-green',
    name: 'Watan Wood Green',
    subtitle: 'North London',
    area: 'Wood Green',
    address: '57 High Road, Wood Green N22 6BH',
    postcode: 'N22 6BH',
    phone: '020 8889 0004',
    phoneHref: 'tel:+442088890004',
    hoursLabel: '12:00 – midnight',
    openHour: 12,
    closeHour: 24,
    collectionMins: 25,
    deliveryMins: 50,
    minOrderPence: 1500,
    deliveryFeePence: 350,
    freeDeliveryThresholdPence: 4000,
    deliveryPostcodePrefixes: ['N22', 'N8', 'N15', 'N17', 'N11', 'N13', 'N4'],
  },
];

export function isBranchOpenNow(branch, now = new Date()) {
  if (!branch) {
    return false;
  }
  const hour = now.getHours();
  return hour >= branch.openHour && hour < branch.closeHour;
}

export function isPostcodeValidForBranch(postcode, branch) {
  if (!postcode || !branch) {
    return false;
  }
  const normalized = postcode.trim().toUpperCase().replace(/\s+/g, '');
  if (normalized.length < 3) {
    return false;
  }
  return branch.deliveryPostcodePrefixes.some(prefix =>
    normalized.startsWith(prefix),
  );
}

export function getBranchById(branchId) {
  return locations.find(b => b.id === branchId) || locations[0];
}

export default locations;
