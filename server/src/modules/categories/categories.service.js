import * as categoriesRepo from './categories.repository.js';
import { makeUniqueSlug } from '../../common/utils/slug.js';
import { prisma } from '../../config/database.js';
import { NotFoundError, BadRequestError } from '../../common/errors/AppError.js';

export const getCategoriesList = async () => {
  return await categoriesRepo.findManyActive();
};

export const getCategoryById = async (id) => {
  const category = await categoriesRepo.findById(id);
  if (!category) {
    throw new NotFoundError('Category not found');
  }
  return category;
};

export const createCategory = async (data, creatorId) => {
  if (data.parentCategoryId) {
    const parent = await categoriesRepo.findById(data.parentCategoryId);
    if (!parent) {
      throw new BadRequestError('Parent category does not exist');
    }
  }

  const slug = await makeUniqueSlug(data.name, 'category', prisma);
  
  return await categoriesRepo.create({
    name: data.name,
    parentCategoryId: data.parentCategoryId || null,
    description: data.description || null,
    isActive: data.isActive !== undefined ? data.isActive : true,
    slug,
    createdBy: creatorId
  });
};

export const updateCategory = async (id, data, updaterId) => {
  const category = await categoriesRepo.findById(id);
  if (!category) {
    throw new NotFoundError('Category not found');
  }

  if (data.parentCategoryId) {
    if (data.parentCategoryId === id) {
      throw new BadRequestError('Category cannot be its own parent');
    }
    const parent = await categoriesRepo.findById(data.parentCategoryId);
    if (!parent) {
      throw new BadRequestError('Parent category does not exist');
    }
  }

  const updateData = {
    ...data,
    updatedBy: updaterId
  };

  if (data.name && data.name !== category.name) {
    updateData.slug = await makeUniqueSlug(data.name, 'category', prisma);
  }

  return await categoriesRepo.update(id, updateData);
};

export const deleteCategory = async (id, deleterId) => {
  const category = await categoriesRepo.findById(id);
  if (!category) {
    throw new NotFoundError('Category not found');
  }

  const products = await prisma.product.findFirst({
    where: { categoryId: id, isDeleted: false }
  });
  if (products) {
    throw new BadRequestError('Cannot delete category because it has associated active products');
  }

  return await categoriesRepo.softDelete(id, deleterId);
};
