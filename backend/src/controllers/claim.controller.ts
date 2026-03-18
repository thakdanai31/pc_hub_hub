import { sendSuccess } from "../lib/response.js";
import type { TypedHandler } from "../lib/typed-request.js";
import * as claimService from "../services/claim.service.js";
import type {
  CreateClaimInput,
  UpdateClaimStatusInput,
  ClaimIdParam,
} from "../schemas/claim.schema.js";

// Customer
export const createClaim: TypedHandler<
  Record<string, string>,
  CreateClaimInput
> = async (req, res, next) => {
  try {
    sendSuccess(
      res,
      await claimService.createClaim(req.user!.userId, req.body),
      201,
    );
  } catch (e) {
    next(e);
  }
};

export const getMyClaims: TypedHandler = async (req, res, next) => {
  try {
    sendSuccess(res, await claimService.getMyClaims(req.user!.userId));
  } catch (e) {
    next(e);
  }
};

// Admin
export const getAllClaims: TypedHandler = async (req, res, next) => {
  try {
    sendSuccess(res, await claimService.getAllClaims());
  } catch (e) {
    next(e);
  }
};

export const updateClaimStatus: TypedHandler<
  ClaimIdParam,
  UpdateClaimStatusInput
> = async (req, res, next) => {
  try {
    sendSuccess(
      res,
      await claimService.updateClaimStatus(req.params.id, req.body),
    );
  } catch (e) {
    next(e);
  }
};
