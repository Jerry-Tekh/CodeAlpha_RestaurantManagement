import { Router } from "express";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import { Order } from "./order.model.js";
import { MenuItem } from "../menu/menu.model.js";
import { RestaurantTable } from "../tables/table.model.js";
import { InventoryItem } from "../inventory/inventory.model.js";

const router = Router();

router.get("/", async (req, res, next) => {
  try {
    const orders = await Order.find()
      .populate("table", "number")
      .sort({ createdAt: -1 })
      .lean();
    res.json({ success: true, data: orders });
  } catch (error) {
    next(error);
  }
});

router.post("/", async (req, res, next) => {
  const changed = [];

  try {
    const body = z.object({
      tableId: z.string().regex(/^[a-f\d]{24}$/i).optional(),
      items: z.array(z.object({
        menuItemId: z.string().regex(/^[a-f\d]{24}$/i),
        quantity: z.number().int().min(1)
      }).strict()).min(1)
    }).strict().parse(req.body);

    let table = null;
    if (body.tableId) {
      table = await RestaurantTable.findById(body.tableId);
      if (!table || table.status !== "occupied") {
        return res.status(409).json({
          success: false,
          error: { code: "TABLE_NOT_AVAILABLE", message: "Table must be occupied before an order is placed." }
        });
      }
    }

    // Combine repeated menu item IDs so stock is checked and deducted once
    // using the total requested quantity.
    const quantities = new Map();
    for (const item of body.items) {
      quantities.set(item.menuItemId, (quantities.get(item.menuItemId) || 0) + item.quantity);
    }

    const menuIds = [...quantities.keys()];
    const menuItems = await MenuItem.find({
      _id: { $in: menuIds },
      available: true
    }).lean();

    if (menuItems.length !== menuIds.length) {
      return res.status(400).json({
        success: false,
        error: { code: "MENU_ITEM_UNAVAILABLE", message: "A menu item is unavailable." }
      });
    }

    const menuById = new Map(menuItems.map(item => [String(item._id), item]));
    const lines = menuIds.map(menuItemId => {
      const menuItem = menuById.get(menuItemId);
      const quantity = quantities.get(menuItemId);
      const unitPrice = Number(menuItem.price.toFixed(2));
      return {
        menuItem: menuItem._id,
        name: menuItem.name,
        quantity,
        unitPrice,
        lineTotal: Number((unitPrice * quantity).toFixed(2))
      };
    });

    const total = Number(lines.reduce((sum, line) => sum + line.lineTotal, 0).toFixed(2));

    for (const line of lines) {
      const stock = await InventoryItem.findOneAndUpdate(
        { menuItem: line.menuItem, quantity: { $gte: line.quantity } },
        { $inc: { quantity: -line.quantity } },
        { new: true }
      );

      if (!stock) {
        for (const entry of changed) {
          await InventoryItem.updateOne(
            { _id: entry.id },
            { $inc: { quantity: entry.quantity } }
          );
        }
        changed.length = 0;
        return res.status(409).json({
          success: false,
          error: {
            code: "INSUFFICIENT_INVENTORY",
            message: `Insufficient inventory for ${line.name}; order was not placed.`
          }
        });
      }

      changed.push({ id: stock._id, quantity: line.quantity });
    }

    const order = await Order.create({
      orderNumber: `ORD-${randomUUID().slice(0, 8).toUpperCase()}`,
      table: table ? table._id : null,
      items: lines,
      total
    });

    res.status(201).json({ success: true, data: order });
  } catch (error) {
    for (const entry of changed) {
      await InventoryItem.updateOne(
        { _id: entry.id },
        { $inc: { quantity: entry.quantity } }
      ).catch(() => {});
    }
    next(error);
  }
});

router.patch("/:id/status", async (req, res, next) => {
  try {
    const body = z.object({
      status: z.enum(["preparing", "ready", "served", "cancelled"])
    }).strict().parse(req.body);

    const order = await Order.findById(req.params.id);
    if (!order) {
      return res.status(404).json({
        success: false,
        error: { code: "ORDER_NOT_FOUND", message: "Order not found." }
      });
    }

    const allowedTransitions = {
      placed: ["preparing", "cancelled"],
      preparing: ["ready", "cancelled"],
      ready: ["served", "cancelled"],
      served: [],
      cancelled: []
    };

    if (!allowedTransitions[order.status].includes(body.status)) {
      return res.status(409).json({
        success: false,
        error: { code: "INVALID_STATUS_TRANSITION", message: "Invalid order status transition." }
      });
    }

    order.status = body.status;
    await order.save();
    res.json({ success: true, data: order });
  } catch (error) {
    next(error);
  }
});

export default router;
