// apps/admin/src/app/page.tsx
import { redirect } from "next/navigation";

export default function HomePage() {
  // Khi truy cập "/" → tự động redirect sang /login
  redirect("/login");
}
