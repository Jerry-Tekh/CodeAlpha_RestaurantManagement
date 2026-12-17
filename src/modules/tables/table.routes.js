import { Router } from "express";
import { z } from "zod";
import { RestaurantTable } from "./table.model.js";

const router = Router();

router.get("/", async (req, res, next) => {
  try {
    const tables = await RestaurantTable.find().sort({ number: 1 }).lean();
    res.json({ success: true, data: tables });
  } catch (error) {
    next(error);
  }
});

router.post("/", async (req, res, next) => {
  try {
    const body = z.object({
      number: z.string().trim().min(1),
      capacity: z.number().int().positive()
    }).strict().parse(req.body);

    const table = await RestaurantTable.create(body);
    res.status(201).json({ success: true, data: table });
  } catch (error) {
    next(error);
  }
});

router.patch("/:id/status", async (req, res, next) => {
  try {
    const body = z.object({
      status: z.enum(["available", "occupied", "maintenance"])
    }).strict().parse(req.body);

    const table = await RestaurantTable.findByIdAndUpdate(req.params.id, body, {
      new: true,
      runValidators: true
    });

    if (!table) {
      return res.status(404).json({
        success: false,
        error: { code: "TABLE_NOT_FOUND", message: "Table not found." }
      });
    }

    res.json({ success: true, data: table });
  } catch (error) {
    next(error);
  }
});

export default router;
