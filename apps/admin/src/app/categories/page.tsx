"use client";

import { useEffect, useState } from "react";
import {
  getCategoryPublic,
  getCategoryAdmin,
  createCategory,
  updateCategory,
  deleteCategory,
} from "@/lib/api";

export default function CategoriesPage() {
  const [categories, setCategories] = useState<any[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [newCategory, setNewCategory] = useState("");
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editingName, setEditingName] = useState("");

  // ⚡ TODO: thay token này bằng token login thực tế của bạn
  const token = "JWT_TOKEN_TEST";

  // Lấy danh mục public khi load page
  useEffect(() => {
    loadCategories();
  }, []);

  async function loadCategories() {
    try {
      const data = await getCategoryPublic();
      setCategories(Array.isArray(data) ? data : data.categories || []);
    } catch (err: any) {
      setError(err.message);
    }
  }

  // ====== Tạo mới ======
  async function handleCreate() {
    if (!newCategory.trim()) return;
    try {
      await createCategory({ name: newCategory }, token);
      setNewCategory("");
      loadCategories();
    } catch (err: any) {
      setError(err.message);
    }
  }

  // ====== Sửa danh mục ======
  async function handleUpdate() {
    if (!editingId || !editingName.trim()) return;
    try {
      await updateCategory(editingId, { name: editingName }, token);
      setEditingId(null);
      setEditingName("");
      loadCategories();
    } catch (err: any) {
      setError(err.message);
    }
  }

  // ====== Xóa danh mục ======
  async function handleDelete(id: number) {
    if (!confirm("Bạn có chắc muốn xóa?")) return;
    try {
      await deleteCategory(id, token);
      loadCategories();
    } catch (err: any) {
      setError(err.message);
    }
  }

  if (error) return <div>❌ {error}</div>;
  if (!categories.length) return <div>⏳ Đang tải danh mục...</div>;

  return (
    <div className="p-4">
      <h1 className="text-xl font-bold mb-4">Danh mục Public</h1>

      {/* Form thêm mới */}
      <div className="mb-4 flex gap-2">
        <input
          type="text"
          placeholder="Tên danh mục mới..."
          className="border p-2 rounded flex-1"
          value={newCategory}
          onChange={(e) => setNewCategory(e.target.value)}
        />
        <button
          onClick={handleCreate}
          className="bg-blue-500 text-white px-4 py-2 rounded"
        >
          Thêm
        </button>
      </div>

      {/* Danh sách danh mục */}
      <ul>
        {categories.map((cat: any) => (
          <li
            key={cat.id}
            className="border p-2 rounded mb-2 flex justify-between items-center"
          >
            {editingId === cat.id ? (
              <>
                <input
                  type="text"
                  className="border p-1 rounded flex-1"
                  value={editingName}
                  onChange={(e) => setEditingName(e.target.value)}
                />
                <button
                  onClick={handleUpdate}
                  className="ml-2 bg-green-500 text-white px-3 py-1 rounded"
                >
                  Lưu
                </button>
                <button
                  onClick={() => setEditingId(null)}
                  className="ml-2 bg-gray-400 text-white px-3 py-1 rounded"
                >
                  Hủy
                </button>
              </>
            ) : (
              <>
                <span>{cat.name}</span>
                <div className="flex gap-2">
                  <button
                    onClick={() => {
                      setEditingId(cat.id);
                      setEditingName(cat.name);
                    }}
                    className="bg-yellow-500 text-white px-3 py-1 rounded"
                  >
                    Sửa
                  </button>
                  <button
                    onClick={() => handleDelete(cat.id)}
                    className="bg-red-500 text-white px-3 py-1 rounded"
                  >
                    Xóa
                  </button>
                </div>
              </>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
