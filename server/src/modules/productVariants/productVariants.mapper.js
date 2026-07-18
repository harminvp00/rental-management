export const toVariantDTO = (variant) => {
  if (!variant) return null;
  return {
    id: variant.id,
    productId: variant.productId,
    sku: variant.sku,
    brand: variant.brand,
    manufacturer: variant.manufacturer,
    color: variant.color,
    size: variant.size,
    isActive: variant.isActive,
    createdAt: variant.createdAt,
    updatedAt: variant.updatedAt,
    images: variant.images || []
  };
};

export const toVariantListDTO = (variants) => {
  if (!variants) return [];
  return variants.map(toVariantDTO);
};
