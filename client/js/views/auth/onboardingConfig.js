export const STEP_CATALOG = {
  profile: {
    id: 'profile',
    title: 'Basic Profile',
    subtitle: 'Share your core identity details.',
  },
  farm: {
    id: 'farm',
    title: 'Farm Details',
    subtitle: 'Tell us about your farm and produce mix.',
  },
  delivery: {
    id: 'delivery',
    title: 'Delivery Details',
    subtitle: 'Add vehicle and license information.',
  },
  credentials: {
    id: 'credentials',
    title: 'Secure Credentials',
    subtitle: 'Set a password to secure your account.',
  },
};

export const ONBOARDING_ROLE_CONFIG = {
  farmer: {
    role: 'farmer',
    label: 'Register as a Farmer',
    description: 'Sell produce directly to consumers',
    icon: 'box',
    steps: ['profile', 'farm', 'credentials'],
  },
  consumer: {
    role: 'consumer',
    label: 'Register as a Consumer',
    description: 'Buy fresh farm products daily',
    icon: 'cart',
    steps: ['profile', 'credentials'],
  },
  delivery: {
    role: 'delivery',
    label: 'Register as a Delivery Partner',
    description: 'Fulfill orders and deliver quickly',
    icon: 'mapPin',
    steps: ['profile', 'delivery', 'credentials'],
  },
};

export function getAvailableRoles(authMode) {
  if (authMode === 'consumer') return ['consumer'];
  return ['farmer', 'delivery'];
}

export function getRoleStepDefinitions(role) {
  const roleConfig = ONBOARDING_ROLE_CONFIG[role];
  if (!roleConfig) return [];
  return roleConfig.steps.map((stepKey) => STEP_CATALOG[stepKey]);
}

export function getRoleSpecificPayload(role, readValue) {
  if (role === 'farmer') {
    return {
      farmName: readValue('#reg-farm-name'),
      crops: readValue('#reg-crops'),
    };
  }

  if (role === 'delivery') {
    return {
      vehicleType: readValue('#reg-vehicle'),
      licenseNo: readValue('#reg-license'),
    };
  }

  return {};
}
