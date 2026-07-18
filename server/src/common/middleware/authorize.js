import { ForbiddenError, UnauthorizedError } from '../errors/AppError.js';
import { prisma } from '../../config/database.js';

export const requireRole = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      return next(new UnauthorizedError());
    }

    if (!allowedRoles.includes(req.user.role)) {
      return next(new ForbiddenError(`Role '${req.user.role}' is not authorized to access this resource`));
    }

    return next();
  };
};

export const requireFeaturePermission = (featureCode) => {
  return async (req, res, next) => {
    if (!req.user) {
      return next(new UnauthorizedError());
    }

    // ADMIN has full access across all features
    if (req.user.role === 'ADMIN') {
      return next();
    }

    if (req.user.role === 'EMPLOYEE') {
      const permission = await prisma.employeeFeaturePermission.findFirst({
        where: {
          employeeId: req.user.id,
          feature: {
            code: featureCode
          },
          isAllowed: true
        }
      });

      if (!permission) {
        return next(new ForbiddenError(`Employee lacks required feature permission: ${featureCode}`));
      }

      return next();
    }

    return next(new ForbiddenError('Access denied for this feature'));
  };
};
