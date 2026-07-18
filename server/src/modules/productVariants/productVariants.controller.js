import * as variantsService from './productVariants.service.js';
import { toVariantDTO, toVariantListDTO } from './productVariants.mapper.js';
import { sendSuccess } from '../../common/utils/response.js';

export const listProductVariants = async (req, res, next) => {
  try {
    const variants = await variantsService.listVariantsByProduct(req.params.productId);
    return sendSuccess(res, 200, 'Variants retrieved successfully', toVariantListDTO(variants));
  } catch (error) {
    return next(error);
  }
};

export const getVariant = async (req, res, next) => {
  try {
    const variant = await variantsService.getVariantById(req.params.id);
    return sendSuccess(res, 200, 'Variant details retrieved successfully', toVariantDTO(variant));
  } catch (error) {
    return next(error);
  }
};

export const createVariant = async (req, res, next) => {
  try {
    const creatorId = req.user.id;
    const variant = await variantsService.addVariant(req.params.productId, req.body, creatorId);
    return sendSuccess(res, 201, 'Variant added successfully', toVariantDTO(variant));
  } catch (error) {
    return next(error);
  }
};

export const updateVariant = async (req, res, next) => {
  try {
    const updaterId = req.user.id;
    const variant = await variantsService.updateVariant(req.params.id, req.body, updaterId);
    return sendSuccess(res, 200, 'Variant updated successfully', toVariantDTO(variant));
  } catch (error) {
    return next(error);
  }
};

export const deleteVariant = async (req, res, next) => {
  try {
    const deleterId = req.user.id;
    await variantsService.deleteVariant(req.params.id, deleterId);
    return sendSuccess(res, 200, 'Variant soft-deleted successfully', null);
  } catch (error) {
    return next(error);
  }
};

export const uploadVariantImage = async (req, res, next) => {
  try {
    const { isPrimary, sortOrder } = req.body;
    const image = await variantsService.addVariantImage(req.params.id, req.file, isPrimary, sortOrder);
    return sendSuccess(res, 201, 'Image uploaded and linked successfully', image);
  } catch (error) {
    return next(error);
  }
};
