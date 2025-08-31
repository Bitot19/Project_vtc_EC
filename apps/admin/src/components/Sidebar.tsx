"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const menu = [
  { name: "Dashboard", path: "/dashboard" },
  { name: "Products", path: "/products" },
  { name: "Categories", path: "/categories" },
  { name: "Orders", path: "/orders" },
  { name: "Vouchers", path: "/vouchers" },
  { name: "Customers", path: "/customers" },
  { name: "Staff", path: "/staff" },
];

export default function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="w-64 bg-white shadow-md h-screen">
      <div className="p-4 font-bold text-xl border-b">Admin Panel</div>
      <nav className="mt-4">
        {menu.map((item) => (
          <Link
            key={item.path}
            href={item.path}
            className={`block px-4 py-2 hover:bg-gray-200 ${
              pathname === item.path ? "bg-gray-300 font-semibold" : ""
            }`}
          >
            {item.name}
          </Link>
        ))}
      </nav>
    </aside>
  );
}
