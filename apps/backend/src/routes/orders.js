import { Router } from "express";
import { PrismaClient } from "@prisma/client";
import { authMiddleware } from "../middleware/authMiddleware.js";
import { staffMiddleware } from "../middleware/staffMiddleware.js";
import { adminMiddleware } from "../middleware/adminMiddleware.js";
import ExcelJS from "exceljs";

const router = Router();
const prisma = new PrismaClient();

/* ===== Tạo đơn hàng ===== */
router.post("/", authMiddleware, async (req, res) => {
  try {
    const { customerName, phone, address, note, orderItems, voucherCode } = req.body;

    if (!orderItems || orderItems.length === 0) {
      return res.status(400).json({ error: "Đơn hàng trống" });
    }

    // Lấy thông tin variant
    const variantIds = orderItems.map((item) => item.variantId);
    const variants = await prisma.productVariant.findMany({
      where: { id: { in: variantIds } },
    });

    if (variants.length !== orderItems.length) {
      return res.status(400).json({ error: "Một số biến thể không tồn tại" });
    }

    // Kiểm tra tồn kho
    for (const item of orderItems) {
      const variant = variants.find((v) => v.id === item.variantId);
      if (!variant || variant.quantity < item.quantity) {
        return res.status(400).json({
          error: `Biến thể ${variant?.id} không đủ hàng (còn ${variant?.quantity || 0})`,
        });
      }
    }

    // Tính tổng tiền
    let total = orderItems.reduce((sum, item) => {
      const variant = variants.find((v) => v.id === item.variantId);
      return sum + variant.price * item.quantity;
    }, 0);

    let voucher = null;
    if (voucherCode) {
      voucher = await prisma.voucher.findUnique({ where: { code: voucherCode } });
      if (voucher && voucher.isActive) {
        if (voucher.discountType === "PERCENT") {
          total -= (total * voucher.discountValue) / 100;
        } else {
          total -= voucher.discountValue;
        }
        if (total < 0) total = 0;
      }
    }

    // Tạo order
    const order = await prisma.order.create({
  data: {
    customerName,
    phone,
    address,
    note,
    userId: req.user.id,
    totalPrice: total, // ✅ đổi thành totalPrice
    voucherId: voucher ? voucher.id : null,
    orderItems: {
      create: orderItems.map((item) => {
        const variant = variants.find((v) => v.id === item.variantId);
        return {
          variantId: variant.id,
          quantity: item.quantity,
          price: variant.price,
        };
      }),
    },
  },
  include: {
    orderItems: { include: { variant: { include: { product: true } } } },
    voucher: true,
  },
});


    res.status(201).json({ order });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Lỗi server" });
  }
});

/* ===== Lấy danh sách đơn hàng của user ===== */
router.get("/my", authMiddleware, async (req, res) => {
  try {
    const orders = await prisma.order.findMany({
      where: { userId: req.user.id },
      include: {
        orderItems: { include: { variant: { include: { product: true } } } },
        voucher: true,
      },
      orderBy: { createdAt: "desc" },
    });
    res.json({ orders });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Lỗi server" });
  }
});

/* ===== Lấy tất cả đơn hàng (staff/admin) ===== */
router.get("/", authMiddleware, staffMiddleware, async (req, res) => {
  try {
    const orders = await prisma.order.findMany({
      include: {
        user: true,
        orderItems: { include: { variant: { include: { product: true } } } },
        voucher: true,
      },
      orderBy: { createdAt: "desc" },
    });
    res.json({ orders });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Lỗi server" });
  }
});

/* ===== Lấy chi tiết 1 đơn hàng ===== */
router.get("/:id", authMiddleware, async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const order = await prisma.order.findUnique({
      where: { id },
      include: {
        user: true,
        orderItems: { include: { variant: { include: { product: true } } } },
        voucher: true,
      },
    });
    if (!order) return res.status(404).json({ error: "Không tìm thấy đơn hàng" });

    // Chỉ cho phép xem nếu là chủ đơn hoặc staff/admin
    if (order.userId !== req.user.id && req.user.role === "USER") {
      return res.status(403).json({ error: "Không có quyền truy cập" });
    }

    res.json({ order });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Lỗi server" });
  }
});

/* ===== Cập nhật trạng thái đơn hàng ===== */
router.put("/:id/status", authMiddleware, staffMiddleware, async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const { status } = req.body;

    const order = await prisma.order.findUnique({
      where: { id },
      include: { orderItems: true },
    });
    if (!order) return res.status(404).json({ error: "Không tìm thấy đơn hàng" });

    if (status === "PAID") {
      // Trừ tồn kho
      for (const item of order.orderItems) {
        await prisma.productVariant.update({
          where: { id: item.variantId },
          data: { quantity: { decrement: item.quantity } },
        });
      }
    }

    if (status === "CANCELLED" && order.status === "PAID") {
      // Hoàn kho
      for (const item of order.orderItems) {
        await prisma.productVariant.update({
          where: { id: item.variantId },
          data: { quantity: { increment: item.quantity } },
        });
      }
    }

    const updated = await prisma.order.update({
      where: { id },
      data: { status },
    });

    res.json({ order: updated });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Lỗi server" });
  }
});

/* ===== Update 1 item trong đơn ===== */
router.put("/:orderId/items/:itemId", authMiddleware, async (req, res) => {
  try {
    const orderId = parseInt(req.params.orderId);
    const itemId = parseInt(req.params.itemId);
    const { quantity } = req.body;

    const item = await prisma.orderItem.update({
      where: { id: itemId },
      data: { quantity },
      include: { variant: true },
    });

    res.json({ item });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Lỗi server" });
  }
});

/* ===== Thêm item mới vào đơn ===== */
router.post("/:orderId/items", authMiddleware, async (req, res) => {
  try {
    const orderId = parseInt(req.params.orderId);
    const { variantId, quantity } = req.body;

    const variant = await prisma.productVariant.findUnique({ where: { id: variantId } });
    if (!variant) return res.status(400).json({ error: "Biến thể không tồn tại" });

    const item = await prisma.orderItem.create({
      data: {
        orderId,
        variantId,
        quantity,
        price: variant.price,
      },
      include: { variant: true },
    });

    res.status(201).json({ item });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Lỗi server" });
  }
});

/* ===== Xóa item khỏi đơn ===== */
router.delete("/:orderId/items/:itemId", authMiddleware, async (req, res) => {
  try {
    const itemId = parseInt(req.params.itemId);

    await prisma.orderItem.delete({ where: { id: itemId } });

    res.json({ message: "Xóa item thành công" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Lỗi server" });
  }
});

/* ===== Xuất Excel danh sách đơn hàng ===== */
router.get("/export/excel", authMiddleware, staffMiddleware, async (req, res) => {
  try {
    const orders = await prisma.order.findMany({
      include: {
        user: true,
        orderItems: { include: { variant: { include: { product: true } } } },
        voucher: true,
      },
    });

    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet("Orders");

    sheet.columns = [
      { header: "Order ID", key: "id", width: 10 },
      { header: "Customer", key: "customer", width: 25 },
      { header: "Phone", key: "phone", width: 15 },
      { header: "Address", key: "address", width: 30 },
      { header: "Total", key: "total", width: 15 },
      { header: "Status", key: "status", width: 15 },
      { header: "Created At", key: "createdAt", width: 20 },
    ];

    orders.forEach((order) => {
      sheet.addRow({
        id: order.id,
        customer: order.customerName,
        phone: order.phone,
        address: order.address,
        total: order.total,
        status: order.status,
        createdAt: order.createdAt,
      });
    });

    res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
    res.setHeader("Content-Disposition", "attachment; filename=orders.xlsx");

    await workbook.xlsx.write(res);
    res.end();
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Lỗi server" });
  }
});

export default router;








/*
// routes/orders.js
import { Router } from "express";
import { PrismaClient } from "@prisma/client";
import { authMiddleware } from "../middleware/authMiddleware.js";
import { adminMiddleware } from "../middleware/adminMiddleware.js";

const router = Router();
const prisma = new PrismaClient();

// ===== Tạo đơn hàng =====
router.post("/", authMiddleware, async (req, res) => {
  try {
    const { orderItems } = req.body; // [{ productId, quantity }]

    if (!orderItems || orderItems.length === 0) {
      return res.status(400).json({ error: "Đơn hàng trống" });
    }

    // Lấy thông tin sản phẩm từ DB
    const productIds = orderItems.map((i) => i.productId);
    const products = await prisma.product.findMany({
      where: { id: { in: productIds } },
    });

    if (products.length !== orderItems.length) {
      return res.status(400).json({ error: "Một số sản phẩm không tồn tại" });
    }

    // Tính tổng tiền
    let totalPrice = 0;//Tổng tiền
    const orderItemsData = orderItems.map((i) => {
      const product = products.find((p) => p.id === i.productId);
      totalPrice += product.price * i.quantity;
      return {
        productId: product.id,
        quantity: i.quantity,
        price: product.price,
      };
    });

    // Tạo order + orderItems
    const order = await prisma.order.create({
      data: {
        userId: req.user.id,
        totalPrice,
        status: "pending",
        orderItems: { create: orderItemsData },
      },
      include: { orderItems: true },
    });

    res.status(201).json({ message: "Tạo đơn hàng thành công", order });
  } catch (err) {
    console.error("Lỗi tạo order:", err);
    res.status(500).json({ error: err.message }); // thay vì chỉ "Lỗi server"
  }
});

// ===== Lấy danh sách đơn hàng của user =====
router.get("/my", authMiddleware, async (req, res) => {
  try {
    const orders = await prisma.order.findMany({
      where: { userId: req.user.id },
      include: { orderItems: { include: { product: true } } },
    });
    res.json({ orders });
  } catch (err) {
    console.error("Lỗi lấy đơn của user:", err);
    res.status(500).json({ error: "Lỗi server" });
  }
});

// ===== ADMIN: Lấy tất cả đơn hàng =====
router.get("/", authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const orders = await prisma.order.findMany({
      include: {
        user: { select: { id: true, email: true, name: true } },
        orderItems: { include: { product: true } },
      },
    });

    res.json({ orders });
  } catch (err) {
    console.error("Lỗi khi lấy orders:", err);
    res.status(500).json({ error: "Lỗi server" });
  }
});

// ===== ADMIN: Cập nhật trạng thái đơn hàng =====
router.put("/:id/status", authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const { status } = req.body; // pending, paid, shipped, cancelled
    const order = await prisma.order.update({
      where: { id: Number(req.params.id) },
      data: { status },
    });

    res.json({ message: "Cập nhật trạng thái thành công", order });
  } catch (err) {
    console.error("Lỗi cập nhật status:", err);
    res.status(500).json({ error: "Lỗi server" });
  }
});

// ===== Xoá đơn hàng =====
router.delete("/:id", authMiddleware, async (req, res) => {
  try {
    const orderId = Number(req.params.id);

    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: { orderItems: true },
    });

    if (!order) return res.status(404).json({ error: "Không tìm thấy đơn hàng" });

    // Quyền xoá: ADMIN hoặc chủ đơn hàng khi còn pending
    const isOwner = order.userId === req.user.id;
    const isPending = order.status === "pending";

    if (!(req.user.role === "ADMIN" || (isOwner && isPending))) {
      return res.status(403).json({ error: "Bạn không có quyền xoá đơn này" });
    }

    await prisma.orderItem.deleteMany({ where: { orderId } });
    await prisma.order.delete({ where: { id: orderId } });

    res.json({ message: "Xoá đơn hàng thành công" });
  } catch (err) {
    console.error("Lỗi xoá order:", err);
    res.status(500).json({ error: "Lỗi server" });
  }
});

// ===== Update chi tiết item trong đơn hàng =====
router.put("/:orderId/orderItems/:itemId", authMiddleware, async (req, res) => {
  try {
    const orderId = Number(req.params.orderId);
    const itemId = Number(req.params.itemId);
    const { productId, quantity } = req.body;

    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: { orderItems: true },
    });

    if (!order) return res.status(404).json({ error: "Không tìm thấy đơn hàng" });

    // Quyền sửa: ADMIN hoặc chủ đơn hàng khi pending
    const isOwner = order.userId === req.user.id;
    const isPending = order.status === "pending";

    if (!(req.user.role === "ADMIN" || (isOwner && isPending))) {
      return res.status(403).json({ error: "Bạn không có quyền sửa đơn này" });
    }

    const orderItem = order.orderItems.find((i) => i.id === itemId);
    if (!orderItem) return res.status(404).json({ error: "Không tìm thấy item trong đơn hàng" });

    if (productId) {
      const product = await prisma.product.findUnique({ where: { id: productId } });
      if (!product) return res.status(400).json({ error: "Sản phẩm không tồn tại" });
    }

    const updatedItem = await prisma.orderItem.update({
      where: { id: itemId },
      data: {
        productId: productId ?? orderItem.productId,
        quantity: quantity ?? orderItem.quantity,
      },
    });

    // Tính lại totalPrice
    const orderItems = await prisma.orderItem.findMany({
      where: { orderId },
      include: { product: true },
    });

    const newtotalPrice = orderItems.reduce((sum, i) => sum + i.product.price * i.quantity, 0);

    await prisma.order.update({
      where: { id: orderId },
      data: { totalPrice: newtotalPrice },
    });

    res.json({ message: "Cập nhật item thành công", item: updatedItem, newtotalPrice });
  } catch (err) {
    console.error("Lỗi update item:", err);
    res.status(500).json({ error: "Lỗi server" });
  }
});

export default router;

*/


/*
import { Router } from "express";
import { PrismaClient } from "@prisma/client";
import { authMiddleware } from "../middleware/authMiddleware.js";

const router = Router();
const prisma = new PrismaClient();

// ===== Tạo đơn hàng =====
router.post("/", authMiddleware, async (req, res) => {
  try {
    const { orderItems } = req.body; 
    // orderItems = [{ productId, quantity }]

    if (!orderItems || orderItems.length === 0) {
      return res.status(400).json({ error: "Đơn hàng trống" });
    }

    // Lấy thông tin sản phẩm từ DB
    const productIds = orderItems.map((i) => i.productId);
    const products = await prisma.product.findMany({
      where: { id: { in: productIds } },
    });

    if (products.length !== orderItems.length) {
      return res.status(400).json({ error: "Một số sản phẩm không tồn tại" });
    }

    // Tính tổng tiền
    let total = 0;
    const orderorderItems = orderItems.map((i) => {
      const product = products.find((p) => p.id === i.productId);
      total += product.price * i.quantity;
      return {
        productId: product.id,
        quantity: i.quantity,
        price: product.price,
      };
    });

    // Tạo order + orderorderItems
    const order = await prisma.order.create({
      data: {
        userId: req.user.id,
        total,
        orderItems: { create: orderorderItems },
      },
      include: { orderItems: true },
    });

    res.status(201).json({ message: "Tạo đơn hàng thành công", order });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Lỗi server" });
  }
});

// ===== Lấy danh sách đơn hàng của user =====
router.get("/my", authMiddleware, async (req, res) => {
  try {
    const orders = await prisma.order.findMany({
      where: { userId: req.user.id },
      include: { orderItems: { include: { product: true } } },
    });
    res.json({ orders });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Lỗi server" });
  }
});

// ===== role: Lấy tất cả đơn hàng =====
router.get("/", authMiddleware, async (req, res) => {
  try {
    if (!req.user.role) {
      return res.status(403).json({ error: "Bạn không có quyền" });
    }

    const orders = await prisma.order.findMany({
      include: {
        user: { select: { id: true, email: true, name: true } },
        orderItems: { include: { product: true } },
      },
    });

    res.json({ orders });
  } catch (err) {
    console.error(err);
       console.error("Lỗi khi lấy orders:", err); // In ra log
    res.status(500).json({ error: err.message }); // Log chi tiết phần lỗi
  }
});

// ===== role: Cập nhật trạng thái đơn hàng =====
router.put("/:id/status", authMiddleware, async (req, res) => {
  try {
    if (!req.user.role) {
      return res.status(403).json({ error: "Bạn không có quyền" });
    }

    const { status } = req.body; // pending, paid, shipped, cancelled
    const order = await prisma.order.update({
      where: { id: Number(req.params.id) },
      data: { status },
    });

    res.json({ message: "Cập nhật trạng thái thành công", order });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Lỗi server" });
  }
});
// ===== Xoá đơn hàng =====
router.delete("/:id", authMiddleware, async (req, res) => {
  try {
    const orderId = Number(req.params.id);

    // Kiểm tra đơn hàng tồn tại
    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: { orderItems: true },
    });

    if (!order) return res.status(404).json({ error: "Không tìm thấy đơn hàng" });

    // Quyền xoá: role hoặc chủ đơn hàng khi đơn còn pending
    if (!req.user.role && (order.userId !== req.user.id || order.status !== "pending")) {
      return res.status(403).json({ error: "Bạn không có quyền xoá đơn này" });
    }

    // Xoá các orderItem trước
    await prisma.orderItem.deleteMany({ where: { orderId } });
    // Xoá đơn
    await prisma.order.delete({ where: { id: orderId } });

    res.json({ message: "Xoá đơn hàng thành công" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Lỗi server" });
  }
});

// ===== Update chi tiết item trong đơn hàng =====
router.put("/:orderId/orderItems/:itemId", authMiddleware, async (req, res) => {
  try {
    const orderId = Number(req.params.orderId);
    const itemId = Number(req.params.itemId);
    const { productId, quantity } = req.body;

    // Kiểm tra đơn hàng
    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: { orderItems: true },
    });

    if (!order) return res.status(404).json({ error: "Không tìm thấy đơn hàng" });

    // Quyền sửa: role hoặc chủ đơn hàng khi còn pending
    if (!req.user.role && (order.userId !== req.user.id || order.status !== "pending")) {
      return res.status(403).json({ error: "Bạn không có quyền sửa đơn này" });
    }

    // Kiểm tra item có thuộc order này không
    const orderItem = order.orderItems.find((i) => i.id === itemId);
    if (!orderItem) {
      return res.status(404).json({ error: "Không tìm thấy item trong đơn hàng" });
    }

    // Nếu đổi sản phẩm thì kiểm tra productId có tồn tại không
    if (productId) {
      const product = await prisma.product.findUnique({ where: { id: productId } });
      if (!product) return res.status(400).json({ error: "Sản phẩm không tồn tại" });
    }

    // Update item
    const updatedItem = await prisma.orderItem.update({
      where: { id: itemId },
      data: {
        productId: productId ?? orderItem.productId,
        quantity: quantity ?? orderItem.quantity,
      },
    });

    // Re-calc total
    const orderItems = await prisma.orderItem.findMany({
      where: { orderId },
      include: { product: true },
    });

    const newTotal = orderItems.reduce((sum, i) => sum + i.product.price * i.quantity, 0);

    await prisma.order.update({
      where: { id: orderId },
      data: { total: newTotal },
    });

    res.json({ message: "Cập nhật item thành công", item: updatedItem, newTotal });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Lỗi server" });
  }
});


export default router;
*/