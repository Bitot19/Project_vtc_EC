"use client";
import { useEffect, useState } from "react";
import ProductForm from "./ProductForm";
import {
  getProducts,
  createProduct,
  updateProduct,
  deleteProduct,
} from "@/lib/api";

export default function ProductsTable({ products }: any) {
  const [list, setList] = useState(products || []);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<any>(null);

  // Lấy token từ localStorage (nếu có)
  const token =
    typeof window !== "undefined" ? localStorage.getItem("token") || "" : "";

  // Load khi mount nếu chưa có props
  useEffect(() => {
    if (!products || products.length === 0) {
      getProducts()
        .then((data) => setList(data))
        .catch((err) => console.error(err));
    }
  }, [products]);

  // Thêm / sửa
  const handleSave = async (form: any, isEdit: boolean, id?: number) => {
    if (!token) {
      alert("Bạn chưa đăng nhập!");
      return;
    }

    try {
      if (isEdit && id) {
        const data = await updateProduct(id, form, token);
        setList((prev: any[]) =>
          prev.map((p) => (p.id === id ? data.product : p))
        );
      } else {
        const data = await createProduct(form, token);
        setList((prev: any[]) => [...prev, data.product]);
      }
      setShowForm(false);
      setEditing(null);
    } catch (err: any) {
      alert(err.message);
    }
  };

  // Xóa
  const handleDelete = async (id: number) => {
    if (!token) {
      alert("Bạn chưa đăng nhập!");
      return;
    }
    if (!confirm("Bạn có chắc muốn xóa sản phẩm này?")) return;

    try {
      await deleteProduct(id, token);
      setList((prev: any[]) => prev.filter((p) => p.id !== id));
    } catch (err: any) {
      alert(err.message);
    }
  };

  return (
    <div>
      <div className="flex justify-between items-center mb-4">
        <h1 className="text-2xl font-bold">📦 Quản lý sản phẩm</h1>
        <button
          onClick={() => {
            setEditing(null);
            setShowForm(true);
          }}
          className="px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700"
        >
          ➕ Thêm sản phẩm
        </button>
      </div>

      <table className="w-full border">
        <thead>
          <tr className="bg-gray-100">
            <th className="border px-3 py-2">ID</th>
            <th className="border px-3 py-2">Tên</th>
            <th className="border px-3 py-2">Mô tả</th>
            <th className="border px-3 py-2">Ảnh</th>
            <th className="border px-3 py-2">Category</th>
            <th className="border px-3 py-2">Hành động</th>
          </tr>
        </thead>
        <tbody>
          {list.map((p: any) => (
            <tr key={p.id}>
              <td className="border px-3 py-2">{p.id}</td>
              <td className="border px-3 py-2">{p.name}</td>
              <td className="border px-3 py-2">{p.description}</td>
              <td className="border px-3 py-2">
                {p.image && (
                  <img
                    src={p.image}
                    alt={p.name}
                    className="h-12 w-12 object-cover rounded"
                  />
                )}
              </td>
              <td className="border px-3 py-2">{p.category?.name || p.categoryId}</td>
              <td className="border px-3 py-2 flex gap-2">
                <button
                  onClick={() => {
                    setEditing(p);
                    setShowForm(true);
                  }}
                  className="px-3 py-1 bg-blue-500 text-white rounded hover:bg-blue-600"
                >
                  Sửa
                </button>
                <button
                  onClick={() => handleDelete(p.id)}
                  className="px-3 py-1 bg-red-500 text-white rounded hover:bg-red-600"
                >
                  Xóa
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {showForm && (
        <ProductForm
          product={editing}
          onClose={() => {
            setShowForm(false);
            setEditing(null);
          }}
          onSave={handleSave}
        />
      )}
    </div>
  );
}
