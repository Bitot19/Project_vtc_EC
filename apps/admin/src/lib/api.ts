// lib/api.ts

// ====== Cấu hình BASE_URL dùng chung ======
const BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";

/* ================== PRODUCTS ================== */

// Lấy danh sách sản phẩm
export async function getProducts() {
  const res = await fetch(`${BASE_URL}/products`, {
    method: "GET",
    cache: "no-store",
  });
  if (!res.ok) throw new Error("Lỗi lấy sản phẩm");
  return res.json();
}

// Lấy sản phẩm theo ID
export async function getProduct(id: number) {
  const res = await fetch(`${BASE_URL}/products/${id}`);
  if (!res.ok) throw new Error("Không tìm thấy sản phẩm");
  return res.json();
}

// Tạo sản phẩm
export async function createProduct(data: any, token: string) {
  const res = await fetch(`${BASE_URL}/products`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error("Lỗi tạo sản phẩm");
  return res.json();
}

// Cập nhật sản phẩm
export async function updateProduct(id: number, data: any, token: string) {
  const res = await fetch(`${BASE_URL}/products/${id}`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error("Lỗi cập nhật sản phẩm");
  return res.json();
}

// Xóa sản phẩm
export async function deleteProduct(id: number, token: string) {
  const res = await fetch(`${BASE_URL}/products/${id}`, {
    method: "DELETE",
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
  if (!res.ok) throw new Error("Lỗi xóa sản phẩm");
  return res.json();
}


/* ================== CATEGORIES ================== */

// Lấy danh mục public
export async function getCategoryPublic() {
  const res = await fetch(`${BASE_URL}/category/`, {
    cache: "no-store",
  });
  if (!res.ok) throw new Error("Lỗi lấy danh mục");
  return res.json();
}

// Lấy danh mục cho admin/staff
export async function getCategoryAdmin(token: string) {
  const res = await fetch(`${BASE_URL}/category/admin_category`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
  if (!res.ok) throw new Error("Lỗi lấy danh mục admin");
  return res.json();
}

// Thêm danh mục
export async function createCategory(data: any, token: string) {
  const res = await fetch(`${BASE_URL}/category`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error("Lỗi tạo danh mục");
  return res.json();
}

// Sửa danh mục
export async function updateCategory(id: number, data: any, token: string) {
  const res = await fetch(`${BASE_URL}/category/${id}`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error("Lỗi cập nhật danh mục");
  return res.json();
}

// Xóa danh mục
export async function deleteCategory(id: number, token: string) {
  const res = await fetch(`${BASE_URL}/category/${id}`, {
    method: "DELETE",
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
  if (!res.ok) throw new Error("Lỗi xóa danh mục");
  return res.json();
}
/* ================== USERS ================== */

// ===== Admin tạo user admin =====
export async function createAdminUser(data: any, token: string) {
  const res = await fetch(`${BASE_URL}/user/admin`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(data),
  });
  const text = await res.text(); // log response backend
  console.log("Response tạo admin:", text);
  if (!res.ok) throw new Error("❌ Lỗi tạo admin: " + text);
  return JSON.parse(text);
}


// ===== Admin: lấy danh sách tất cả user =====
export async function getAllUsers(token: string) {
  const res = await fetch(`${BASE_URL}/user`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
    cache: "no-store",
  });
  if (!res.ok) throw new Error("❌ Lỗi lấy danh sách user");
  return res.json();
}

// ===== Admin: lấy thông tin 1 user theo id =====
export async function getUserById(id: number, token: string) {
  const res = await fetch(`${BASE_URL}/user/${id}`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
  if (!res.ok) throw new Error("❌ Không tìm thấy user");
  return res.json();
}

// ===== Admin: xóa user =====
export async function deleteUser(id: number, token: string) {
  const res = await fetch(`${BASE_URL}/user/${id}`, {
    method: "DELETE",
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
  if (!res.ok) throw new Error("❌ Lỗi xóa user");
  return res.json();
}

// ===== Admin: cập nhật role user =====
export async function updateUserRole(id: number, role: string, token: string) {
  const res = await fetch(`${BASE_URL}/user/${id}/role`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ role }),
  });
  if (!res.ok) throw new Error("❌ Lỗi cập nhật role");
  return res.json();
}

// ===== User tự sửa thông tin của mình =====
export async function updateMe(data: any, token: string) {
  const res = await fetch(`${BASE_URL}/user/me`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error("❌ Lỗi cập nhật thông tin cá nhân");
  return res.json();
}

// ===== Admin sửa thông tin user bất kỳ =====
export async function updateUser(id: number, data: any, token: string) {
  const res = await fetch(`${BASE_URL}/user/${id}`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error("❌ Lỗi admin cập nhật user");
  return res.json();
}

// ===== Admin khóa / mở khóa tài khoản =====
export async function toggleUserLock(id: number, isActive: boolean, token: string) {
  const res = await fetch(`${BASE_URL}/user/${id}/lock`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ isActive }),
  });
  if (!res.ok) throw new Error("❌ Lỗi khóa/mở khóa user");
  return res.json();
}
