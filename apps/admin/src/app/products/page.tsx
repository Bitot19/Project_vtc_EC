import { getProducts } from "@/lib/api";
import ProductsTable from "./ProductsTable";

export default async function ProductsPage() {
  const products = await getProducts();

  return (
    <div className="p-6">
      <ProductsTable products={products} />
    </div>
  );
}
