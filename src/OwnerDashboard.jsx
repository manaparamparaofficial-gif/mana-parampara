
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { supabase } from "./lib/supabaseClient";
import "./OwnerDashboard.css";

const categories = ["Snacks", "Sweets", "Spices", "Pickles", "Groceries"];

const emptyForm = {
  name: "",
  telugu: "",
  category: "Snacks",
  description: "",
  detailedDescription: "",
  ingredients: "",
  storage: "",
  emoji: "🥨",
  image: "",
  available: true,
  sizes: [{ label: "250 g", price: "" }],
};

export default function OwnerDashboard() {
  const navigate = useNavigate();

  const [products, setProducts] = useState([]);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  useEffect(() => {
    loadProducts();
  }, []);

  async function loadProducts() {
    setLoading(true);
    setMessage("");

    const { data, error } = await supabase
      .from("products")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Product loading error:", error);
      setMessage("Could not load products. Please refresh and try again.");
    } else {
      setProducts(data || []);
    }

    setLoading(false);
  }

  async function handleLogout() {
    setLoggingOut(true);

    const { error } = await supabase.auth.signOut();

    if (error) {
      console.error("Logout error:", error);
      setMessage("Could not log out. Please try again.");
      setLoggingOut(false);
      return;
    }

    navigate("/login", { replace: true });
  }

  function updateForm(field, value) {
    setForm((current) => ({
      ...current,
      [field]: value,
    }));
  }

  function addSize() {
    setForm((current) => ({
      ...current,
      sizes: [...current.sizes, { label: "", price: "" }],
    }));
  }

  function updateSize(index, field, value) {
    setForm((current) => ({
      ...current,
      sizes: current.sizes.map((size, i) =>
        i === index ? { ...size, [field]: value } : size
      ),
    }));
  }

  function removeSize(index) {
    setForm((current) => ({
      ...current,
      sizes: current.sizes.filter((_, i) => i !== index),
    }));
  }

  // UPLOAD IMAGE TO SUPABASE STORAGE
  async function uploadImage(event) {
    const file = event.target.files?.[0];

    if (!file) return;

    if (!file.type.startsWith("image/")) {
      alert("Please select an image file.");
      event.target.value = "";
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      alert("Please choose an image smaller than 2 MB.");
      event.target.value = "";
      return;
    }

    setUploading(true);
    setMessage("");

    try {
      const extension = file.name.split(".").pop()?.toLowerCase() || "jpg";
      const safeExtension = extension.replace(/[^a-z0-9]/g, "") || "jpg";
      const filePath = `${Date.now()}-${Math.random()
        .toString(36)
        .slice(2)}.${safeExtension}`;

      const { error: uploadError } = await supabase.storage
        .from("product-images")
        .upload(filePath, file, {
          cacheControl: "3600",
          upsert: false,
          contentType: file.type,
        });

      if (uploadError) {
        throw uploadError;
      }

      const { data } = supabase.storage
        .from("product-images")
        .getPublicUrl(filePath);

      updateForm("image", data.publicUrl);
      setMessage("Product photo uploaded successfully!");
    } catch (error) {
      console.error("Image upload error:", error);
      alert(error.message || "Could not upload image. Please try again.");
    } finally {
      setUploading(false);
      event.target.value = "";
    }
  }

  function startNewProduct() {
    setEditingId(null);
    setForm({
      ...emptyForm,
      sizes: [{ label: "250 g", price: "" }],
    });
    setMessage("");
  }

  function editProduct(product) {
    setEditingId(product.id);

    setForm({
      ...emptyForm,
      ...product,
      sizes: (product.sizes || []).map((size) => ({
        label: size.label || "",
        price: size.price ?? "",
      })),
    });

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  }

  // SAVE PRODUCT TO SUPABASE
  async function saveProduct(event) {
    event.preventDefault();

    if (saving || uploading) return;

    const validSizes = form.sizes.filter(
      (size) =>
        size.label.trim() !== "" &&
        size.price !== "" &&
        Number.isFinite(Number(size.price)) &&
        Number(size.price) >= 0
    );

    if (!form.name.trim()) {
      alert("Please enter a product name.");
      return;
    }

    if (validSizes.length === 0) {
      alert("Please add at least one valid pack size and price.");
      return;
    }

    const productData = {
      name: form.name.trim(),
      telugu: form.telugu,
      category: form.category,
      description: form.description,
      detailedDescription: form.detailedDescription,
      ingredients: form.ingredients,
      storage: form.storage,
      emoji: form.emoji,
      image: form.image,
      available: form.available,
      sizes: validSizes.map((size) => ({
        label: size.label.trim(),
        price: Number(size.price),
      })),
    };

    setSaving(true);
    setMessage("");

    let error;

    if (editingId !== null) {
      const result = await supabase
        .from("products")
        .update(productData)
        .eq("id", editingId);

      error = result.error;
    } else {
      const result = await supabase
        .from("products")
        .insert([productData]);

      error = result.error;
    }

    if (error) {
      console.error("Product saving error:", error);
      setMessage("Could not save the product. Please try again.");
      setSaving(false);
      return;
    }

    await loadProducts();

    setForm({
      ...emptyForm,
      sizes: [{ label: "250 g", price: "" }],
    });

    setEditingId(null);

    setMessage(
      editingId !== null
        ? "Product updated successfully!"
        : "New product added successfully!"
    );

    setSaving(false);
  }

  // DELETE PRODUCT
  async function deleteProduct(id) {
    const confirmed = window.confirm(
      "Are you sure you want to delete this product?"
    );

    if (!confirmed) return;

    setMessage("");

    const { error } = await supabase
      .from("products")
      .delete()
      .eq("id", id);

    if (error) {
      console.error("Product deletion error:", error);
      setMessage("Could not delete the product. Please try again.");
      return;
    }

    setProducts((current) =>
      current.filter((product) => product.id !== id)
    );

    if (editingId === id) {
      startNewProduct();
    }

    setMessage("Product deleted successfully.");
  }

  async function toggleAvailability(product) {
    const newAvailability = product.available === false;

    const { error } = await supabase
      .from("products")
      .update({ available: newAvailability })
      .eq("id", product.id);

    if (error) {
      console.error("Availability update error:", error);
      setMessage("Could not update product availability.");
      return;
    }

    setProducts((current) =>
      current.map((item) =>
        item.id === product.id
          ? { ...item, available: newAvailability }
          : item
      )
    );

    setMessage(
      newAvailability
        ? "Product is now available."
        : "Product marked as out of stock."
    );
  }

  const availableCount = products.filter(
    (product) => product.available !== false
  ).length;

  const categoryCount = new Set(
    products.map((product) => product.category)
  ).size;

  return (
    <div className="owner-dashboard">
      <header className="owner-header">
        <div>
          <h1>MANA PARAMPARA</h1>
          <p>Owner Dashboard</p>
        </div>

        <div className="owner-header-actions">
          <Link to="/">← View Customer Shop</Link>

          <button
            className="owner-logout-button"
            onClick={handleLogout}
            disabled={loggingOut}
          >
            {loggingOut ? "Logging out..." : "Logout"}
          </button>
        </div>
      </header>

      <main className="owner-content">
        <div className="owner-heading">
          <div>
            <span className="eyebrow">STORE MANAGEMENT</span>
            <h2>Dashboard Overview</h2>
            <p>Manage your traditional products and collection.</p>
          </div>
        </div>

        <div className="owner-stats">
          <div className="owner-stat">
            <span>Total products</span>
            <strong>{products.length}</strong>
          </div>

          <div className="owner-stat">
            <span>Available products</span>
            <strong>{availableCount}</strong>
          </div>

          <div className="owner-stat">
            <span>Categories</span>
            <strong>{categoryCount}</strong>
          </div>
        </div>

        <div className="owner-layout">
          <section className="owner-form-card">
            <div className="owner-card-heading">
              <div>
                <span className="eyebrow">PRODUCT DETAILS</span>
                <h2>
                  {editingId !== null ? "Edit Product" : "Add New Product"}
                </h2>
              </div>

              {editingId !== null && (
                <button
                  type="button"
                  className="text-button"
                  onClick={startNewProduct}
                >
                  + New product
                </button>
              )}
            </div>

            <form onSubmit={saveProduct} className="owner-form">
              <label>
                Product name *
                <input
                  value={form.name}
                  onChange={(e) => updateForm("name", e.target.value)}
                  placeholder="e.g. Andhra Chekkalu"
                  required
                />
              </label>

              <label>
                Telugu product name
                <input
                  value={form.telugu}
                  onChange={(e) => updateForm("telugu", e.target.value)}
                  placeholder="ఉత్పత్తి పేరు"
                />
              </label>

              <label>
                Category
                <select
                  value={form.category}
                  onChange={(e) => updateForm("category", e.target.value)}
                >
                  {categories.map((category) => (
                    <option key={category} value={category}>
                      {category}
                    </option>
                  ))}
                </select>
              </label>

              <label>
                Short description
                <textarea
                  rows="2"
                  value={form.description}
                  onChange={(e) => updateForm("description", e.target.value)}
                  placeholder="Short product description"
                />
              </label>

              <label>
                Full product description
                <textarea
                  rows="4"
                  value={form.detailedDescription}
                  onChange={(e) =>
                    updateForm("detailedDescription", e.target.value)
                  }
                  placeholder="Tell customers about this product..."
                />
              </label>

              <label>
                Ingredients
                <textarea
                  rows="3"
                  value={form.ingredients}
                  onChange={(e) => updateForm("ingredients", e.target.value)}
                  placeholder="Enter ingredients"
                />
              </label>

              <label>
                Storage instructions
                <textarea
                  rows="2"
                  value={form.storage}
                  onChange={(e) => updateForm("storage", e.target.value)}
                  placeholder="Storage instructions"
                />
              </label>

              {/* PRODUCT IMAGE */}
              <div className="owner-field">
                <span>Product photo</span>

                <label className="upload-box">
                  {form.image ? (
                    <img src={form.image} alt="Product preview" />
                  ) : (
                    <>
                      <span>＋</span>
                      <small>Choose product image</small>
                    </>
                  )}

                  <input
                    type="file"
                    accept="image/*"
                    onChange={uploadImage}
                    disabled={uploading}
                  />
                </label>

                {uploading && <small>Uploading photo...</small>}

                {form.image && (
                  <button
                    type="button"
                    className="text-button"
                    onClick={() => updateForm("image", "")}
                  >
                    Remove photo
                  </button>
                )}

                <small>Choose an image smaller than 2 MB.</small>
              </div>

              {/* PACK SIZES */}
              <div className="owner-field">
                <div className="owner-card-heading">
                  <div>
                    <strong>PACK SIZES &amp; PRICES</strong>
                    <small>Add as many options as you need.</small>
                  </div>

                  <button
                    type="button"
                    className="add-size-button"
                    onClick={addSize}
                  >
                    + Add size
                  </button>
                </div>

                {form.sizes.map((size, index) => (
                  <div className="size-edit-row" key={index}>
                    <input
                      value={size.label}
                      onChange={(e) =>
                        updateSize(index, "label", e.target.value)
                      }
                      placeholder="e.g. 250 g"
                      aria-label="Pack size"
                    />

                    <div className="price-input">
                      <span>₹</span>
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        value={size.price}
                        onChange={(e) =>
                          updateSize(index, "price", e.target.value)
                        }
                        placeholder="Price"
                        aria-label="Price in rupees"
                      />
                    </div>

                    {form.sizes.length > 1 && (
                      <button
                        type="button"
                        className="remove-size"
                        onClick={() => removeSize(index)}
                      >
                        ✕
                      </button>
                    )}
                  </div>
                ))}
              </div>

              {/* AVAILABILITY */}
              <label className="availability-check">
                <input
                  type="checkbox"
                  checked={form.available}
                  onChange={(e) =>
                    updateForm("available", e.target.checked)
                  }
                />
                Product is available for customers
              </label>

              <div className="owner-form-actions">
                <button
                  className="save-product-button"
                  type="submit"
                  disabled={saving || uploading}
                >
                  {uploading
                    ? "Uploading photo..."
                    : saving
                      ? "Saving..."
                      : editingId !== null
                        ? "Save Changes"
                        : "+ Add Product"}
                </button>

                <button
                  className="cancel-button"
                  type="button"
                  onClick={startNewProduct}
                  disabled={saving || uploading}
                >
                  Clear Form
                </button>
              </div>
            </form>
          </section>

          {/* PRODUCT COLLECTION */}
          <section className="owner-products-card">
            <div className="owner-card-heading">
              <div>
                <span className="eyebrow">YOUR STORE COLLECTION</span>
                <h2>Manage Products</h2>
              </div>
            </div>

            <div className="owner-product-list">
              {loading ? (
                <p>Loading products...</p>
              ) : products.length === 0 ? (
                <p>No products yet. Add your first product.</p>
              ) : (
                products.map((product) => (
                  <article className="owner-product-row" key={product.id}>
                    <div className="owner-product-picture">
                      {product.image ? (
                        <img src={product.image} alt={product.name} />
                      ) : (
                        product.emoji || "🥨"
                      )}
                    </div>

                    <div className="owner-product-details">
                      <strong>{product.name}</strong>
                      <small>{product.category}</small>

                      <small>
                        {(product.sizes || [])
                          .map((size) => `${size.label}: ₹${size.price}`)
                          .join(" · ")}
                      </small>

                      <span
                        className={
                          product.available === false
                            ? "stock-unavailable"
                            : "stock-available"
                        }
                      >
                        {product.available === false
                          ? "● Out of stock"
                          : "● Available"}
                      </span>
                    </div>

                    <div className="owner-product-actions">
                      <button onClick={() => editProduct(product)}>
                        Edit
                      </button>

                      <button onClick={() => toggleAvailability(product)}>
                        {product.available === false
                          ? "Available"
                          : "Out of stock"}
                      </button>

                      <button
                        className="delete-button"
                        onClick={() => deleteProduct(product.id)}
                      >
                        Delete
                      </button>
                    </div>
                  </article>
                ))
              )}
            </div>
          </section>
        </div>

        {message && (
          <p className="owner-message" role="status">
            {message}
          </p>
        )}

        <p className="owner-note">
          Products and photos are saved using Supabase.
        </p>
      </main>
    </div>
  );
}




