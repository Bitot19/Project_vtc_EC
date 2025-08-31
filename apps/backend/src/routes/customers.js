// routes/customers.js
import { Router } from "express";
import { PrismaClient } from "@prisma/client";
import { authMiddleware } from "../middleware/authMiddleware.js";
import { adminMiddleware } from "../middleware/adminMiddleware.js";

const router = Router();
const prisma = new PrismaClient();

router.get("/", authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;   // trang hiện tại
    const limit = parseInt(req.query.limit) || 10; // số khách hàng/trang
    const skip = (page - 1) * limit;

    const totalCustomers = await prisma.user.count({ where: { role: "USER" } });

    const customers = await prisma.user.findMany({
      where: { role: "USER" },
      skip,
      take: limit,
      select: {
        id: true,
        email: true,
        name: true,
        createdAt: true,
        isActive: true,
        orders: {
          select: {
            id: true,
            totalPrice: true,
            status: true,
            createdAt: true,
            orderItems: {
              select: {
                id: true,
                quantity: true,
                price: true,
                variant: {
                  select: {
                    id: true,
                    size: true,
                    color: true,
                    price: true,
                    product: { select: { id: true, name: true } }
                  }
                }
              }
            },
            voucher: { select: { code: true, discount: true } },
          },
          orderBy: { createdAt: "desc" },
        },
      },
    });

    // map tổng tiền, số đơn, lastOrderDate như trước
    const result = customers.map(customer => {
      const totalSpent = customer.orders.reduce((sum, order) => sum + order.totalPrice, 0);
      const totalOrders = customer.orders.length;
      const lastOrderDate = totalOrders > 0 ? customer.orders[0].createdAt : null;

      const orders = customer.orders.map(order => ({
        id: order.id,
        status: order.status,
        totalPrice: order.totalPrice,
        createdAt: order.createdAt,
        orderItems: order.orderItems.map(item => ({
          id: item.id,
          variantId: item.variant.id,
          size: item.variant.size,
          color: item.variant.color,
          variantPrice: item.variant.price,
          productId: item.variant.product.id,
          productName: item.variant.product.name,
          quantity: item.quantity,
          subtotal: item.price * item.quantity
        })),
        voucher: order.voucher ? { code: order.voucher.code, discount: order.voucher.discount } : null,
      }));

      return {
        id: customer.id,
        email: customer.email,
        name: customer.name,
        createdAt: customer.createdAt,
        isActive: customer.isActive,
        totalSpent,
        totalOrders,
        lastOrderDate,
        orders
      };
    });

    res.json({
      totalCustomers,
      page,
      limit,
      totalPages: Math.ceil(totalCustomers / limit),
      customers: result
    });
  } catch (err) {
    console.error("Lỗi lấy danh sách khách hàng:", err);
    res.status(500).json({ error: "Lỗi server" });
  }
});
// =======================
// 1. Lấy customers có phân trang
// =======================
router.get("/paginate", authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    const totalCustomers = await prisma.user.count({
      where: { NOT: { role: "ADMIN" } }, // loại admin
    });

    const customers = await prisma.user.findMany({
      where: { NOT: { role: "ADMIN" } },
      skip,
      take: limit,
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        createdAt: true,
        isActive: true,
        orders: {
          select: {
            id: true,
            totalPrice: true,
            status: true,
            createdAt: true,
            orderItems: {
              select: {
                id: true,
                quantity: true,
                price: true,
                variant: {
                  select: {
                    id: true,
                    size: true,
                    color: true,
                    price: true,
                    product: { select: { id: true, name: true } },
                  },
                },
              },
            },
            voucher: { select: { code: true, discount: true } },
          },
          orderBy: { createdAt: "desc" },
        },
      },
    });

    res.json({
      totalCustomers,
      page,
      limit,
      totalPages: Math.ceil(totalCustomers / limit),
      customers,
    });
  } catch (err) {
    console.error("Lỗi lấy danh sách khách hàng (phân trang):", err);
    res.status(500).json({ error: "Lỗi server" });
  }
});


// =======================
// 2. Lấy tất cả customers (không phân trang)
// =======================
router.get("/all", authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const customers = await prisma.user.findMany({
      where: { NOT: { role: "ADMIN" } },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        createdAt: true,
        isActive: true,
        orders: {
          select: {
            id: true,
            totalPrice: true,
            status: true,
            createdAt: true,
            orderItems: {
              select: {
                id: true,
                quantity: true,
                price: true,
                variant: {
                  select: {
                    id: true,
                    size: true,
                    color: true,
                    price: true,
                    product: { select: { id: true, name: true } },
                  },
                },
              },
            },
            voucher: { select: { code: true, discount: true } },
          },
          orderBy: { createdAt: "desc" },
        },
      },
    });

    res.json({
      totalCustomers: customers.length,
      customers,
    });
  } catch (err) {
    console.error("Lỗi lấy toàn bộ khách hàng:", err);
    res.status(500).json({ error: "Lỗi server" });
  }
});


// =======================
// 4. Lấy thông tin của chính user đăng nhập (profile)
// =======================
router.get("/me", authMiddleware, async (req, res) => {
  try {
    const customer = await prisma.user.findUnique({
      where: { id: req.user.id },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        createdAt: true,
        isActive: true,
        orders: {
          select: {
            id: true,
            totalPrice: true,
            status: true,
            createdAt: true,
            orderItems: {
              select: {
                id: true,
                quantity: true,
                price: true,
                variant: {
                  select: {
                    id: true,
                    size: true,
                    color: true,
                    price: true,
                    product: { select: { id: true, name: true } },
                  },
                },
              },
            },
            voucher: { select: { code: true, discount: true } },
          },
          orderBy: { createdAt: "desc" },
        },
      },
    });

    if (!customer) {
      return res.status(404).json({ error: "Không tìm thấy user" });
    }

    res.json(customer);
  } catch (err) {
    console.error("Lỗi lấy profile:", err);
    res.status(500).json({ error: "Lỗi server" });
  }
});
// =======================
// 3. Lấy chi tiết 1 customer theo id
// =======================
router.get("/:id", authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const { id } = req.params;
    const customer = await prisma.user.findUnique({
      where: { id: parseInt(id) },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        createdAt: true,
        isActive: true,
        orders: {
          select: {
            id: true,
            totalPrice: true,
            status: true,
            createdAt: true,
            orderItems: {
              select: {
                id: true,
                quantity: true,
                price: true,
                variant: {
                  select: {
                    id: true,
                    size: true,
                    color: true,
                    price: true,
                    product: { select: { id: true, name: true } },
                  },
                },
              },
            },
            voucher: { select: { code: true, discount: true } },
          },
          orderBy: { createdAt: "desc" },
        },
      },
    });

    if (!customer) {
      return res.status(404).json({ error: "Không tìm thấy khách hàng" });
    }

    res.json(customer);
  } catch (err) {
    console.error("Lỗi lấy chi tiết khách hàng:", err);
    res.status(500).json({ error: "Lỗi server" });
  }
});


export default router;
