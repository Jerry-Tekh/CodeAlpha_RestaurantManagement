import { Router } from "express";
import { z } from "zod";
import { InventoryItem } from "./inventory.model.js";
import { MenuItem } from "../menu/menu.model.js";

const router = Router();

router.get("/", async (req, res, next) => {
  try {
    const items = await InventoryItem.find()
      .populate("menuItem", "name")
      .sort({ name: 1 })
      .lean();
    res.json({ success: true, data: items });
  } catch (error) {
    next(error);
  }
});

router.post("/", async (req, res, next) => {
  try {
    const body = z.object({
      name: z.string().trim().min(2),
      menuItemId: z.string().regex(/^[a-f\d]{24}$/i),
      quantity: z.number().finite().nonnegative()
    }).strict().parse(req.body);

    const menuItem = await MenuItem.findById(body.menuItemId).select("_id");
    if (!menuItem) {
      return res.status(404).json({
        success: false,
        error: { code: "MENU_ITEM_NOT_FOUND", message: "Menu item not found." }
      });
    }

    const item = await InventoryItem.create({
      name: body.name,
      menuItem: menuItem._id,
      quantity: body.quantity
    });
    res.status(201).json({ success: true, data: item });
  } catch (error) {
    next(error);
  }
});

router.patch("/:id", async (req, res, next) => {
  try {
    const body = z.object({
      quantity: z.number().finite().nonnegative()
    }).strict().parse(req.body);

    const item = await InventoryItem.findByIdAndUpdate(
      req.params.id,
      { $set: { quantity: body.quantity } },
      { new: true, runValidators: true }
    );

    if (!item) {
      return res.status(404).json({
        success: false,
        error: { code: "INVENTORY_ITEM_NOT_FOUND", message: "Inventory item not found." }
      });
    }

    res.json({ success: true, data: item });
  } catch (error) {
    next(error);
  }
});

export default router;
