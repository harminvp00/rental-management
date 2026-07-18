import * as productsService from './products.service.js';
import { toProductDTO, toProductListDTO } from './products.mapper.js';
import { sendSuccess, sendPaginated } from '../../common/utils/response.js';

export const getProductsList = async (req, res, next) => {
  try {
    const { page, limit, search, categoryId, sort } = req.query;
    const { products, totalRecords } = await productsService.listProducts({
      page,
      limit,
      search,
      categoryId,
      sort
    });

    return sendPaginated(
      res,
      'Products retrieved successfully',
      toProductListDTO(products),
      page,
      limit,
      totalRecords
    );
  } catch (error) {
    return next(error);
  }
};

export const getProduct = async (req, res, next) => {
  try {
    const product = await productsService.getProductDetails(req.params.idOrSlug);
    return sendSuccess(res, 200, 'Product details retrieved successfully', toProductDTO(product));
  } catch (error) {
    return next(error);
  }
};

export const createProduct = async (req, res, next) => {
  try {
    const creatorId = req.user.id;
    const product = await productsService.createProduct(req.body, creatorId);
    return sendSuccess(res, 201, 'Product created successfully', toProductDTO(product));
  } catch (error) {
    return next(error);
  }
};

export const updateProduct = async (req, res, next) => {
  try {
    const updaterId = req.user.id;
    const product = await productsService.updateProduct(req.params.id, req.body, updaterId);
    return sendSuccess(res, 200, 'Product updated successfully', toProductDTO(product));
  } catch (error) {
    return next(error);
  }
};

export const deleteProduct = async (req, res, next) => {
  try {
    const deleterId = req.user.id;
    await productsService.deleteProduct(req.params.id, deleterId);
    return sendSuccess(res, 200, 'Product soft-deleted successfully', null);
  } catch (error) {
    return next(error);
  }
};
