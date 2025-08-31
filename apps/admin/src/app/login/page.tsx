"use client";
import { useState } from "react";
import axios from "axios";
import { LogIn } from "lucide-react";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const handleLogin = async () => {
    try {
      const res = await axios.post("http://localhost:5000/api/user/login", {
        email,
        password,
      });
      document.cookie = `token=${res.data.token}; path=/; max-age=${7 * 24 * 60 * 60}`;
      window.location.href = "/dashboard";
    } catch (err: any) {
      alert(err.response?.data?.error || "Đăng nhập thất bại");
    }
  };

  return (
  <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from">
    {/* Card login với border gradient */}
    <div
  className="w-full max-w-4xl rounded-3xl overflow-hidden flex shadow-2xl
  border-4 border-transparent bg-clip-padding
  [background:linear-gradient(white,white),linear-gradient(to_right,#1e3a8a,#0f172a,#334155)]
  [background-origin:border-box] [background-clip:padding-box,border-box]
  transform -translate-y-6 hover:-translate-y-2 hover:scale-105 hover:shadow-3xl transition-all duration-300 ease-in-out"
>

      {/* Left: Branding */}
      <div className="hidden md:flex w-1/2 bg-gradient-to-br from-indigo-600 to-blue-700 items-center justify-center relative p-10">
        <div className="text-center text-white">
          <h1 className="text-4xl font-extrabold mb-4 drop-shadow-lg">
            Admin Dashboard
          </h1>
          <p className="text-lg opacity-90 leading-relaxed">
            Hệ thống quản lý nội bộ <br /> Vui lòng đăng nhập để tiếp tục
          </p>
        </div>
        <div className="absolute bottom-4 text-xs opacity-70">
          © 2025 Your Company 11
        </div>
      </div>

      {/* Right: Form */}
      <div className="w-full md:w-1/2 p-10 flex items-center">
        <div className="w-full max-w-sm mx-auto">
          {/* Logo */}
          <div className="flex justify-center mb-8">
            <div className="w-16 h-16 bg-indigo-600 text-white flex items-center justify-center rounded-2xl shadow-xl text-2xl font-bold">
              LOGO
            </div>
          </div>

          <h2 className="text-2xl font-bold text-gray-800 mb-6 text-center">
            Đăng nhập hệ thống
          </h2>

          <div className="space-y-5">
            {/* Email */}
            <div>
              <label className="block text-gray-700 text-sm font-medium mb-1">
                Email
              </label>
              <input
                type="text"
                placeholder="Nhập email..."
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-4 py-2.5 border rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 shadow-sm"
              />
            </div>

            {/* Password */}
            <div>
              <label className="block text-gray-700 text-sm font-medium mb-1">
                Mật khẩu
              </label>
              <input
                type="password"
                placeholder="Nhập mật khẩu..."
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-4 py-2.5 border rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 shadow-sm"
              />
            </div>

            {/* Button */}
            <button
              onClick={handleLogin}
              className="w-full flex items-center justify-center gap-2 bg-indigo-600 text-white font-semibold py-3 rounded-xl shadow-md hover:bg-indigo-700 active:scale-95 transition-transform"
            >
              <LogIn size={18} /> Đăng nhập
            </button>
          </div>

          <p className="text-sm text-center text-gray-500 mt-6">
            Quên mật khẩu?{" "}
            <a
              href="#"
              className="text-indigo-600 font-medium hover:underline"
            >
              Liên hệ quản trị viên
            </a>
          </p>
        </div>
      </div>
    </div>
  </div>
);

}
