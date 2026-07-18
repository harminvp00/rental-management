export const toAddressDTO = (address) => {
  if (!address) return null;
  return {
    id: address.id,
    userId: address.userId,
    addressType: address.addressType,
    line1: address.line1,
    line2: address.line2 || null,
    city: address.city,
    state: address.state,
    country: address.country,
    postalCode: address.postalCode,
    isDefault: address.isDefault,
    createdAt: address.createdAt ? address.createdAt.toISOString() : null,
    updatedAt: address.updatedAt ? address.updatedAt.toISOString() : null
  };
};
