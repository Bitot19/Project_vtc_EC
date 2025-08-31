"use client";

import { useState } from "react";
import { usePathname } from "next/navigation";
import Sidebar from "../components/Sidebar";

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false); // mobile -> ẩn mặc định
  const pathname = usePathname();
  const isLoginPage = pathname === "/login";

  return (
    <html lang="en">
      <body className="flex h-screen bg-gray-100">
        {/* Sidebar */}
        {!isLoginPage && (
          <>
            {/* Desktop sidebar */}
            <div className="hidden md:block">
              <Sidebar />
            </div>

            {/* Mobile sidebar overlay */}
            {open && (
              <div className="fixed inset-0 z-50 flex">
                {/* Overlay */}
                <div
                  className="fixed inset-0 bg-black bg-opacity-50"
                  onClick={() => setOpen(false)}
                />
                {/* Sidebar drawer */}
                <div className="relative z-50 w-64 bg-white shadow-lg">
                  <Sidebar />
                </div>
              </div>
            )}
          </>
        )}

        {/* Main content */}
        <div className="flex-1 flex flex-col">
          {/* Topbar */}
          {!isLoginPage && (
            <header className="bg-white shadow px-4 py-2 flex items-center justify-between md:justify-start">
              <button
                onClick={() => setOpen(!open)}
                className="px-3 py-1 bg-gray-200 rounded hover:bg-gray-300 md:hidden"
              >
                {open ? "Đóng" : "Menu"}
              </button>
              <h1 className="ml-2 font-semibold hidden md:block">Dashboard</h1>
            </header>
          )}

          {/* Nội dung chính */}
          <main
            className={`p-4 transition-all duration-300 flex-1 overflow-y-auto ${
              isLoginPage ? "flex items-center justify-center w-full" : ""
            }`}
          >
            {children}
          </main>
        </div>
      </body>
    </html>
  );
}
