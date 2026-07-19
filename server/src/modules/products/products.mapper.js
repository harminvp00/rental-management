export const toProductDTO = (product) => {
  if (!product) return null;

  let primaryImageUrl = null;
  if (product.variants && product.variants.length > 0) {
    for (const variant of product.variants) {
      if (variant.images && variant.images.length > 0) {
        const primaryImg = variant.images.find(img => img.isPrimary) || variant.images[0];
        if (primaryImg) {
          primaryImageUrl = primaryImg.imageUrl;
          break;
        }
      }
    }
  }

  return {
    id: product.id,
    name: product.name,
    slug: product.slug,
    description: product.description,
    categoryId: product.categoryId,
    categoryName: product.category ? product.category.name : null,
    primaryImageUrl,
    isActive: product.isActive,
    createdAt: product.createdAt,
    updatedAt: product.updatedAt,
    variants: product.variants ? product.variants.map(v => ({
      id: v.id,
      sku: v.sku,
      brand: v.brand,
      manufacturer: v.manufacturer,
      color: v.color,
      size: v.size,
      isActive: v.isActive,
      images: v.images || [],
      inventoryItems: v.inventoryItems || [],
      availableQuantity: v.inventoryItems ? v.inventoryItems.filter(item => item.status === 'AVAILABLE').length : 0
    })) : []
  };
};

export const toProductListDTO = (products) => {
  if (!products) return [];
  return products.map(toProductDTO);
};
