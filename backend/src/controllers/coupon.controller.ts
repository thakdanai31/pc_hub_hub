import { Request, Response, NextFunction } from "express";
import { errors } from "../lib/errors.js";
import * as couponService from "../services/coupon.service.js";

export async function findAll(req: Request, res: Response, next: NextFunction) {
  try {
    const coupons = await couponService.findAll();
    res.json({ success: true, data: coupons });
  } catch (err) {
    next(err);
  }
}

export async function create(req: Request, res: Response, next: NextFunction) {
  try {
    const coupon = await couponService.create(req.body);
    res.status(201).json({ success: true, data: coupon });
  } catch (err: any) {
    if (err.name === 'PrismaClientValidationError' || err.name === 'PrismaClientKnownRequestError') {
      next(errors.badRequest("ข้อมูลที่ส่งมาไม่ถูกต้อง หรือเซิร์ฟเวอร์ฐานข้อมูลมีปัญหา"));
    } else {
      next(err);
    }
  }
}

export async function toggleStatus(req: Request, res: Response, next: NextFunction) {
  try {
    const coupon = await couponService.toggleStatus(req.params.id as string, req.body.isActive);
    res.json({ success: true, data: coupon });
  } catch (err) {
    next(err);
  }
}

export async function remove(req: Request, res: Response, next: NextFunction) {
  try {
    await couponService.remove(req.params.id as string);
    res.json({ success: true, data: { message: "Coupon deleted" } });
  } catch (err) {
    next(err);
  }
}

export async function validate(req: Request, res: Response, next: NextFunction) {
  try {
    const code = req.query.code;
    if (typeof code !== "string" || !code) throw errors.badRequest("Code is required");
    const result = await couponService.validate(code);
    res.json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}
