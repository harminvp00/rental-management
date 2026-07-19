

import * as authService from './auth.service.js';
import { sendSuccess } from '../../common/utils/response.js';
import { jwtConfig } from '../../config/jwt.js';
import { AUTH_MESSAGES } from './auth.constants.js';


export const register = async (req, res, next) => {
  try {
    const result = await authService.registerCustomer(req.body);

    res.cookie('refreshToken', result.refreshToken, jwtConfig.cookieOptions);
    return sendSuccess(res, 201, AUTH_MESSAGES.REGISTER_SUCCESS, {
      user: result.user,
      accessToken: result.accessToken
    });
  } catch (error) {
    return next(error);
  }
};

export const login = async (req, res, next) => {
  try {
    const result = await authService.loginUser(req.body);

    res.cookie('refreshToken', result.refreshToken, jwtConfig.cookieOptions);
    return sendSuccess(res, 200, AUTH_MESSAGES.LOGIN_SUCCESS, {
      user: result.user,
      accessToken: result.accessToken
    });
  } catch (error) {
    return next(error);
  }
};

export const refresh = async (req, res, next) => {
  try {
    const refreshToken = req.cookies?.refreshToken;
    const result = await authService.refreshAccessToken(refreshToken);

    return sendSuccess(res, 200, AUTH_MESSAGES.REFRESH_SUCCESS, {
      user: result.user,
      accessToken: result.accessToken
    });
  } catch (error) {
    return next(error);
  }
};

export const logout = async (req, res, next) => {
  try {
    res.clearCookie('refreshToken', jwtConfig.cookieOptions);
    return sendSuccess(res, 200, AUTH_MESSAGES.LOGOUT_SUCCESS, null);
  } catch (error) {
    return next(error);
  }
};
