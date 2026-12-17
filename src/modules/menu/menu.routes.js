import { Router } from "express";
import { z } from "zod";
import { MenuItem } from "./menu.model.js";

const router = Router();

const menuItemInput = z.object({
  name: z.string().trim().min(2),
  description: z.string().trim().optional(),
  category: z.string().trim().min(2),
  price: z.number().finite().nonnegative(),
  available: z.boolean().optional()
}).strict();

router.get("/", async (req, res, next) => {
  try {
    const items = await MenuItem.find().sort({ category: 1, name: 1 }).lean();
    res.json({ success: true, data: items });
  } catch (error) {
    next(error);
  }
});

router.post("/", async (req, res, next) => {
  try {
    const input = menuItemInput.parse(req.body);
    const item = await MenuItem.create(input);
    res.status(201).json({ success: true, data: item });
  } catch (error) {
    next(error);
  }
});

router.patch("/:id", async (req, res, next) => {
  try {
    const input = menuItemInput.partial().parse(req.body);
    if (Object.keys(input).length === 0) {
      return res.status(400).json({
        success: false,
        error: { code: "EMPTY_UPDATE", message: "Provide at least one field to update." }
      });
    }

    const item = await MenuItem.findByIdAndUpdate(req.params.id, input, {
      new: true,
      runValidators: true
    });

    if (!item) {
      return res.status(404).json({
        success: false,
        error: { code: "MENU_ITEM_NOT_FOUND", message: "Menu item not found." }
      });
    }

    res.json({ success: true, data: item });
  } catch (error) {
    next(error);
  }
});

router.delete("/:id", async (req, res, next) => {
  try {
    const item = await MenuItem.findByIdAndDelete(req.params.id);
    if (!item) {
      return res.status(404).json({
        success: false,
        error: { code: "MENU_ITEM_NOT_FOUND", message: "Menu item not found." }
      });
    }
    res.status(204).end();
  } catch (error) {
    next(error);
  }
});

export default router;
