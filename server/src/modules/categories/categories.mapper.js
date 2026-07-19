

export const toCategoryDTO = (category) => {
  if (!category) return null;
  return {
    id: category.id,
    name: category.name,
    slug: category.slug,
    description: category.description,
    parentCategoryId: category.parentCategoryId,
    isActive: category.isActive,
    createdAt: category.createdAt,
    updatedAt: category.updatedAt
  };
};

export const toCategoryListDTO = (categories) => {
  if (!categories) return [];
  return categories.map(toCategoryDTO);
};
