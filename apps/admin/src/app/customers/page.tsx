"use client";

import { useEffect, useState } from "react";
import Cookies from "js-cookie"; // npm i js-cookie
import {
  getAllUsers,
  deleteUser,
  updateUserRole,
  toggleUserLock,
  createAdminUser,
} from "@/lib/api"; // đường dẫn api.ts

export default function UsersPage() {
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // form tạo admin
  const [newEmail, setNewEmail] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [newName, setNewName] = useState("");

  // lấy token từ cookie
  const token = Cookies.get("token") || "";

  // fetch users
  const fetchUsers = async () => {
    try {
      setLoading(true);
      const data = await getAllUsers(token);
      console.log("Fetched users:", data); // log dữ liệu để debug
      setUsers(data.users || []);
    } catch (err: any) {
      console.error("❌ Lỗi fetchUsers:", err);
      setError(err.message || "Lỗi không xác định");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (token) {
      fetchUsers();
    } else {
      setError("❌ Token không tồn tại. Vui lòng đăng nhập!");
    }
  }, [token]);

  // tạo admin
  const handleCreateAdmin = async () => {
    if (!newEmail || !newPassword || !newName) {
      setError("❌ Vui lòng điền đầy đủ thông tin");
      return;
    }
    try {
      await createAdminUser(
        { email: newEmail, password: newPassword, name: newName },
        token
      );
      setNewEmail("");
      setNewPassword("");
      setNewName("");
      fetchUsers();
    } catch (err: any) {
      console.error("❌ Lỗi tạo admin:", err);
      setError(err.message || "Lỗi tạo admin");
    }
  };

  // xóa user
  const handleDelete = async (id: number) => {
    if (!confirm("Bạn có chắc muốn xóa user này?")) return;
    try {
      await deleteUser(id, token);
      fetchUsers();
    } catch (err: any) {
      console.error("❌ Lỗi xóa user:", err);
      setError(err.message || "Lỗi xóa user");
    }
  };

  // cập nhật role
  const handleUpdateRole = async (id: number, role: string) => {
    try {
      await updateUserRole(id, role, token);
      fetchUsers();
    } catch (err: any) {
      console.error("❌ Lỗi cập nhật role:", err);
      setError(err.message || "Lỗi cập nhật role");
    }
  };

  // khóa/mở khóa
  const handleToggleLock = async (id: number, isActive: boolean) => {
    try {
      await toggleUserLock(id, isActive, token);
      fetchUsers();
    } catch (err: any) {
      console.error("❌ Lỗi khóa/mở khóa user:", err);
      setError(err.message || "Lỗi khóa/mở khóa user");
    }
  };

  if (loading) return <div>⏳ Đang tải...</div>;
  if (error) return <div className="text-red-600">{error}</div>;

  return (
    <div className="p-6">
      <h1 className="text-xl font-bold mb-4">Quản lý Users</h1>

      {/* Form tạo admin */}
      <div className="mb-6 border p-4 rounded">
        <h2 className="font-semibold mb-2">Tạo Admin</h2>
        <div className="flex gap-2 mb-2">
          <input
            type="text"
            placeholder="Tên"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            className="border rounded p-2 flex-1"
          />
          <input
            type="email"
            placeholder="Email"
            value={newEmail}
            onChange={(e) => setNewEmail(e.target.value)}
            className="border rounded p-2 flex-1"
          />
          <input
            type="password"
            placeholder="Mật khẩu"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            className="border rounded p-2 flex-1"
          />
          <button
            onClick={handleCreateAdmin}
            className="bg-blue-500 text-white px-4 py-2 rounded"
          >
            Tạo
          </button>
        </div>
      </div>

      {/* Danh sách user */}
      <table className="w-full border">
        <thead>
          <tr className="bg-gray-100">
            <th className="border p-2">ID</th>
            <th className="border p-2">Tên</th>
            <th className="border p-2">Email</th>
            <th className="border p-2">Role</th>
            <th className="border p-2">Trạng thái</th>
            <th className="border p-2">Hành động</th>
          </tr>
        </thead>
        <tbody>
          {users.map((u) => (
            <tr key={u.id}>
              <td className="border p-2">{u.id}</td>
              <td className="border p-2">{u.name}</td>
              <td className="border p-2">{u.email}</td>
              <td className="border p-2">
                <select
                  value={u.role}
                  onChange={(e) => handleUpdateRole(u.id, e.target.value)}
                  className="border rounded p-1"
                >
                  <option value="USER">USER</option>
                  <option value="STAFF">STAFF</option>
                  <option value="ADMIN">ADMIN</option>
                </select>
              </td>
              <td className="border p-2">{u.isActive ? "✅ Active" : "⛔ Locked"}</td>
              <td className="border p-2 flex gap-2">
                <button
                  onClick={() => handleToggleLock(u.id, !u.isActive)}
                  className={`px-3 py-1 rounded ${
                    u.isActive ? "bg-red-500" : "bg-green-500"
                  } text-white`}
                >
                  {u.isActive ? "Khóa" : "Mở"}
                </button>
                <button
                  onClick={() => handleDelete(u.id)}
                  className="bg-gray-600 text-white px-3 py-1 rounded"
                >
                  Xóa
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
