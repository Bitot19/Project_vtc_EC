"use client";
import { useState } from "react";

export default function ProductForm({ product, onClose, onSave }: any) {
  const [form, setForm] = useState(
    product
      ? { ...product, categoryId: product.categoryId ?? "" }
      : { name: "", description: "", image: "", categoryId: "", variants: [] }
  );

  const handleChange = (e: any) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = () => {
    const payload = {
      ...form,
      categoryId: Number(form.categoryId) || null, // ép về number
    };

    // 👇 Truyền cả id khi edit
    onSave(payload, !!product, product?.id);
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-30 flex items-center justify-center">
      <div className="bg-white p-6 rounded-lg w-96">
        <h2 className="text-xl font-bold mb-4">
          {product ? "✏️ Sửa sản phẩm" : "➕ Thêm sản phẩm"}
        </h2>

        <input
          type="text"
          name="name"
          value={form.name ?? ""}
          onChange={handleChange}
          placeholder="Tên sản phẩm"
          className="w-full border p-2 mb-2 rounded"
        />
        <input
          type="text"
          name="description"
          value={form.description ?? ""}
          onChange={handleChange}
          placeholder="Mô tả"
          className="w-full border p-2 mb-2 rounded"
        />
        <input
          type="text"
          name="image"
          value={form.image ?? ""}
          onChange={handleChange}
          placeholder="Ảnh URL"
          className="w-full border p-2 mb-2 rounded"
        />
        <input
          type="number"
          name="categoryId"
          value={form.categoryId ?? ""}
          onChange={handleChange}
          placeholder="Category ID"
          className="w-full border p-2 mb-4 rounded"
        />

        <div className="flex justify-end gap-2">
          <button
            onClick={onClose}
            className="px-3 py-1 bg-gray-300 rounded hover:bg-gray-400"
          >
            Hủy
          </button>
          <button
            onClick={handleSubmit}
            className="px-3 py-1 bg-blue-600 text-white rounded hover:bg-blue-700"
          >
            Lưu
          </button>
        </div>
      </div>
    </div>
  );
}
