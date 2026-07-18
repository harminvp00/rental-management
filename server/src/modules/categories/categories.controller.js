import * as categoriesService from './categories.service.js';
import { toCategoryDTO, toCategoryListDTO } from './categories.mapper.js';
import { sendSuccess } from '../../common/utils/response.js';

export const listCategories = async (req, res, next) => {
  try {
    const categories = await categoriesService.getCategoriesList();
    return sendSuccess(res, 200, 'Categories retrieved successfully', toCategoryListDTO(categories));
  } catch (error) {
    return next(error);
  }
};

export const getCategory = async (req, res, next) => {
  try {
    const category = await categoriesService.getCategoryById(req.params.id);
    return sendSuccess(res, 200, 'Category retrieved successfully', toCategoryDTO(category));
  } catch (error) {
    return next(error);
  }
};

export const createCategory = async (req, res, next) => {
  try {
    const creatorId = req.user.id;
    const category = await categoriesService.createCategory(req.body, creatorId);
    return sendSuccess(res, 201, 'Category created successfully', toCategoryDTO(category));
  } catch (error) {
    return next(error);
  }
};

export const updateCategory = async (req, res, next) => {
  try {
    const updaterId = req.user.id;
    const category = await categoriesService.updateCategory(req.params.id, req.body, updaterId);
    return sendSuccess(res, 200, 'Category updated successfully', toCategoryDTO(category));
  } catch (error) {
    return next(error);
  }
};

export const deleteCategory = async (req, res, next) => {
  try {
    const deleterId = req.user.id;
    await categoriesService.deleteCategory(req.params.id, deleterId);
    return sendSuccess(res, 200, 'Category deleted successfully', null);
  } catch (error) {
    return next(error);
  }
};
