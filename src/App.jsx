
import { useEffect, useState } from "react";
import { supabase } from "./lib/supabaseClient";
import Cart from "./Cart.jsx";
import "./App.css";

const categories = ["Snacks", "Sweets", "Spices", "Pickles", "Groceries"];

const emptyDeliveryForm = {
  customer_name: "",
  phone: "",
  email: "",
  address: "",
  city: "",
  state: "",
  postal_code: "",
  delivery_notes: "",
};

function App() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);

  const [selectedCategory, setSelectedCategory] = useState("All");
  const [search, setSearch] = useState("");
  const [cart, setCart] = useState([]);
  const [selectedSizes, setSelectedSizes] = useState({});
  const [message, setMessage] = useState("");

  const [view, setView] = useState("shop");

  const [deliveryForm, setDeliveryForm] = useState(emptyDeliveryForm);
  const [placingOrder, setPlacingOrder] = useState(false);
  const [orderMessage, setOrderMessage] = useState("");

  // LOAD PRODUCTS FROM SUPABASE
  useEffect(() => {
    let active = true;

    async function fetchProducts() {
      setLoading(true);
      setLoadError("");

      const { data, error } = await supabase
        .from("products")
        .select("*")
        .order("created_at", { ascending: false });

      if (!active) return;

      if (error) {
        console.error("Product loading error:", error);
        setLoadError("We couldn't load our products. Please try again.");
        setProducts([]);
      } else {
        setProducts(
          (data || []).filter(
            (product) => product.available !== false
          )
        );
      }

      setLoading(false);
    }

    fetchProducts();

    return () => {
      active = false;
    };
  }, [refreshKey]);

  // FILTER PRODUCTS
  const filteredProducts = products.filter((product) => {
    const categoryMatch =
      selectedCategory === "All" ||
      product.category === selectedCategory;

    const searchText = search.toLowerCase();

    const searchMatch =
      (product.name || "").toLowerCase().includes(searchText) ||
      (product.telugu || "").includes(search);

    return categoryMatch && searchMatch;
  });

  // CART TOTALS
  const cartCount = cart.reduce(
    (total, item) => total + item.quantity,
    0
  );

  const cartTotal = cart.reduce(
    (total, item) => total + item.price * item.quantity,
    0
  );

  // ADD PRODUCT TO CART
  function addToCart(product) {
    const sizes = product.sizes || [];
    const sizeIndex = selectedSizes[product.id] || 0;
    const size = sizes[sizeIndex] || sizes[0];

    if (!size) {
      setMessage("This product has no pack sizes available.");
      return;
    }

    const cartId = `${product.id}-${size.label}`;

    setCart((current) => {
      const existing = current.find(
        (item) => item.cartId === cartId
      );

      if (existing) {
        return current.map((item) =>
          item.cartId === cartId
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      }

      return [
        ...current,
        {
          cartId,
          id: product.id,
          name: product.name,
          size: size.label,
          price: Number(size.price),
          emoji: product.emoji,
          image: product.image,
          quantity: 1,
        },
      ];
    });

    setMessage(`${product.name} added to your cart.`);

    setTimeout(() => {
      setMessage("");
    }, 2500);
  }

  // REMOVE FROM CART
  function removeFromCart(cartId) {
    setCart((current) =>
      current.filter((item) => item.cartId !== cartId)
    );
  }

  // UPDATE CART QUANTITY
  function updateQuantity(cartId, quantity) {
    if (quantity < 1) {
      removeFromCart(cartId);
      return;
    }

    setCart((current) =>
      current.map((item) =>
        item.cartId === cartId
          ? { ...item, quantity }
          : item
      )
    );
  }

  // UPDATE DELIVERY FORM
  function updateDeliveryForm(field, value) {
    setDeliveryForm((current) => ({
      ...current,
      [field]: value,
    }));
  }

  // PLACE CUSTOMER ORDER
  async function placeOrder(event) {
    event.preventDefault();

    if (placingOrder) return;

    if (cart.length === 0) {
      setOrderMessage("Your cart is empty.");
      return;
    }

    setPlacingOrder(true);
    setOrderMessage("");

    const orderItems = cart.map((item) => ({
      product_id: item.id,
      name: item.name,
      size: item.size,
      price: item.price,
      quantity: item.quantity,
      line_total: Number(
        (item.price * item.quantity).toFixed(2)
      ),
    }));

    const orderData = {
      ...deliveryForm,
      customer_name: deliveryForm.customer_name.trim(),
      phone: deliveryForm.phone.trim(),
      email: deliveryForm.email.trim(),
      address: deliveryForm.address.trim(),
      city: deliveryForm.city.trim(),
      state: deliveryForm.state.trim(),
      postal_code: deliveryForm.postal_code.trim(),
      delivery_notes: deliveryForm.delivery_notes.trim(),
      items: orderItems,
      total: Number(cartTotal.toFixed(2)),
      status: "pending",
      payment_status: "pending",
    };

    try {
      const { error } = await supabase
        .from("orders")
        .insert([orderData]);

      if (error) {
        throw error;
      }

      setCart([]);
      setDeliveryForm({ ...emptyDeliveryForm });
      setView("shop");

      setOrderMessage(
        "Your order has been submitted successfully! Our team will contact you about delivery and payment."
      );
    } catch (error) {
      console.error("Order submission error:", error);

      setOrderMessage(
        error.message ||
          "We couldn't submit your order. Please try again."
      );
    } finally {
      setPlacingOrder(false);
    }
  }

  return (
    <div className="website">
      <header className="site-header">
        <button
          type="button"
          className="brand"
          onClick={() => setView("shop")}
          style={{
            background: "none",
            border: "none",
            cursor: "pointer",
            textAlign: "left",
          }}
        >
          <span className="brand-name">MANA PARAMPARA</span>
          <span className="brand-telugu">మన పరంపర</span>
          <span className="brand-tagline">
            Taste of Our Traditions
          </span>
        </button>

        <div className="header-heritage-title">
          <span>✦</span> THE TASTE OF TRADITION <span>✦</span>
        </div>

        <div className="header-actions">
          <button
            type="button"
            className="cart-button"
            onClick={() => setView("cart")}
          >
            🛒 Cart ({cartCount})
          </button>
        </div>
      </header>

      <main>
        {view === "shop" && (
          <>
            {/* HERO SECTION */}
            <section className="hero" id="home">
              <div className="hero-icons">
                <a href="#home" className="hero-icon-item">
                  <span className="mini-product-icon honey-icon">🍯</span>
                  <span>HOME</span>
                </a>

                <a href="#story" className="hero-icon-item">
                  <span className="mini-product-icon pickle-icon">🥭</span>
                  <span>OUR STORY</span>
                </a>

                <a href="#products" className="hero-icon-item">
                  <span className="mini-product-icon snack-icon">🥨</span>
                  <span>SHOP</span>
                </a>

                <a href="#contact" className="hero-icon-item">
                  <span className="mini-product-icon spice-icon">🫙</span>
                  <span>CONTACT</span>
                </a>
              </div>

              <div className="hero-content">
                <span className="eyebrow">
                  ✦ A TASTE OF OUR TRADITION ✦
                </span>

                <h1>
                  The Taste of <span>Tradition</span>
                </h1>

                <p className="hero-telugu">
                  అమ్మమ్మ చేతి రుచి… మన ఇంటి పాత జ్ఞాపకం…
                </p>

                <p className="hero-description">
                  Traditional Andhra snacks, sweets, pickles and natural
                  honey, bringing the flavours of our heritage to your home.
                </p>

                <div className="hero-buttons">
                  <a href="#products" className="primary-button">
                    Explore Our Store →
                  </a>

                  <a href="#story" className="secondary-button">
                    Our Heritage
                  </a>
                </div>

                <div className="hero-note">
                  ✦ Traditional flavours. Timeless memories.
                </div>
              </div>
            </section>

            {/* HERITAGE STRIP */}
            <section className="heritage-strip">
              <div>✦ Authentic Andhra Flavours</div>
              <span>•</span>
              <div>✦ Inspired by Generations</div>
              <span>•</span>
              <div>✦ Made with Tradition</div>
            </section>

            {/* OUR STORY */}
            <section className="story-section" id="story">
              <div className="section-heading">
                <span className="eyebrow">OUR ROOTS, OUR FLAVOURS</span>

                <h2>
                  More Than Food, It's <span>Our Heritage</span>
                </h2>

                <p>
                  Every flavour has a story. Every recipe carries a memory.
                  We bring traditional Andhra tastes closer to your home.
                </p>
              </div>

              <div className="tradition-grid">
                <article className="tradition-card">
                  <div className="tradition-art snack-art">
                    <span>🥨</span>
                  </div>

                  <span>01 / CRUNCHY TRADITIONS</span>
                  <h3>Andhra Snacks</h3>
                  <p>Little bites filled with big childhood memories.</p>
                </article>

                <article className="tradition-card">
                  <div className="tradition-art pickle-art">
                    <span>🥭</span>
                  </div>

                  <span>02 / HOMEMADE GOODNESS</span>
                  <h3>Traditional Pickles</h3>
                  <p>
                    The bold and unforgettable taste of Andhra avakaya.
                  </p>
                </article>

                <article className="tradition-card">
                  <div className="tradition-art sweets-art">
                    <span>🍘</span>
                  </div>

                  <span>03 / SWEET MEMORIES</span>
                  <h3>Andhra Sweets</h3>
                  <p>
                    Traditional treats made for celebrations and family.
                  </p>
                </article>
              </div>
            </section>

            {/* SHOP */}
            <section className="shop-section" id="products">
              <div className="section-heading">
                <span className="eyebrow">
                  FROM OUR TRADITIONAL KITCHEN
                </span>

                <h2>
                  Explore Our <span>Collection</span>
                </h2>

                <p>
                  Find your favourite tastes from the heart of Andhra.
                </p>
              </div>

              {message && (
                <p className="cart-message" role="status">
                  {message}
                </p>
              )}

              <div className="shop-controls">
                <div className="category-list">
                  {["All", ...categories].map((category) => (
                    <button
                      key={category}
                      className={
                        selectedCategory === category
                          ? "category-button active"
                          : "category-button"
                      }
                      onClick={() => setSelectedCategory(category)}
                    >
                      {category}
                    </button>
                  ))}
                </div>

                <input
                  className="search-input"
                  type="search"
                  placeholder="Search our products..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>

              <div className="product-grid">
                {loading ? (
                  <p className="empty-products">
                    Loading our traditional collection...
                  </p>
                ) : loadError ? (
                  <div className="empty-products">
                    <p>{loadError}</p>

                    <button
                      className="primary-button"
                      onClick={() => setRefreshKey((key) => key + 1)}
                    >
                      Try Again
                    </button>
                  </div>
                ) : filteredProducts.length > 0 ? (
                  filteredProducts.map((product) => {
                    const sizes = product.sizes || [];
                    const selectedIndex =
                      selectedSizes[product.id] || 0;

                    const selectedSize =
                      sizes[selectedIndex] || sizes[0];

                    return (
                      <article className="product-card" key={product.id}>
                        <div className="product-image">
                          {product.image ? (
                            <img
                              src={product.image}
                              alt={product.name}
                            />
                          ) : (
                            <span>{product.emoji || "🥨"}</span>
                          )}
                        </div>

                        <div className="product-info">
                          <span className="product-category">
                            {product.category}
                          </span>

                          <h3>{product.name}</h3>

                          <p className="product-telugu">
                            {product.telugu}
                          </p>

                          <p>{product.description}</p>

                          {sizes.length > 0 ? (
                            <>
                              <label className="size-selector">
                                Choose pack size

                                <select
                                  value={selectedSize?.label || ""}
                                  onChange={(e) => {
                                    const index = sizes.findIndex(
                                      (size) =>
                                        size.label === e.target.value
                                    );

                                    setSelectedSizes((current) => ({
                                      ...current,
                                      [product.id]: index,
                                    }));
                                  }}
                                >
                                  {sizes.map((size, index) => (
                                    <option
                                      value={size.label}
                                      key={index}
                                    >
                                      {size.label} — ₹{size.price}
                                    </option>
                                  ))}
                                </select>
                              </label>

                              <div className="product-bottom">
                                <strong>₹{selectedSize?.price}</strong>

                                <button onClick={() => addToCart(product)}>
                                  Add to Cart +
                                </button>
                              </div>
                            </>
                          ) : (
                            <p className="out-of-stock">
                              Pack sizes not available
                            </p>
                          )}
                        </div>
                      </article>
                    );
                  })
                ) : (
                  <p className="empty-products">
                    {products.length === 0
                      ? "Our collection is being prepared. Please check back soon."
                      : "No products found. Try another search."}
                  </p>
                )}
              </div>
            </section>
          </>
        )}

        {/* SEPARATE CART PAGE */}
        {view === "cart" && (
          <Cart
            cart={cart}
            cartTotal={cartTotal}
            removeFromCart={removeFromCart}
            updateQuantity={updateQuantity}
            onCheckout={() => {
              setOrderMessage("");
              setView("checkout");
            }}
            onContinueShopping={() => setView("shop")}
          />
        )}

        {/* DELIVERY CHECKOUT PAGE */}
        {view === "checkout" && (
          <section
            className="cart-section"
            style={{
              maxWidth: "900px",
              margin: "40px auto",
              padding: "20px",
            }}
          >
            <button
              type="button"
              onClick={() => setView("cart")}
              style={{
                marginBottom: "20px",
                padding: "10px 16px",
                cursor: "pointer",
              }}
            >
              ← Back to Cart
            </button>

            <div className="section-heading">
              <span className="eyebrow">ALMOST THERE</span>

              <h2>
                Delivery <span>Checkout</span>
              </h2>

              <p>Please enter your delivery details below.</p>
            </div>

            {/* AMAZON-STYLE SMALL PRODUCT SUMMARY */}
            <div
              style={{
                background: "#fff",
                border: "1px solid #eadbc5",
                borderRadius: "10px",
                padding: "20px",
                marginTop: "20px",
              }}
            >
              <h3 style={{ marginTop: 0, marginBottom: "18px" }}>
                Order Summary
              </h3>

              {cart.map((item) => (
                <div
                  key={item.cartId}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "16px",
                    padding: "15px 0",
                    borderTop: "1px solid #eee5da",
                  }}
                >
                  <div
                    style={{
                      width: "75px",
                      height: "75px",
                      minWidth: "75px",
                      background: "#faf7f2",
                      borderRadius: "8px",
                      overflow: "hidden",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    {item.image ? (
                      <img
                        src={item.image}
                        alt={item.name}
                        style={{
                          width: "100%",
                          height: "100%",
                          objectFit: "contain",
                          display: "block",
                        }}
                      />
                    ) : (
                      <span style={{ fontSize: "32px" }}>
                        {item.emoji || "🥨"}
                      </span>
                    )}
                  </div>

                  <div style={{ flex: 1, minWidth: 0 }}>
                    <strong style={{ fontSize: "16px" }}>
                      {item.name}
                    </strong>

                    <p
                      style={{
                        margin: "5px 0",
                        color: "#777",
                        fontSize: "13px",
                      }}
                    >
                      Pack size: {item.size}
                    </p>

                    <p
                      style={{
                        margin: 0,
                        color: "#777",
                        fontSize: "13px",
                      }}
                    >
                      Quantity: {item.quantity}
                    </p>
                  </div>

                  <strong
                    style={{
                      whiteSpace: "nowrap",
                      fontSize: "15px",
                    }}
                  >
                    ₹{(item.price * item.quantity).toFixed(2)}
                  </strong>
                </div>
              ))}

              <div
                style={{
                  borderTop: "1px solid #eadbc5",
                  paddingTop: "16px",
                  marginTop: "8px",
                  textAlign: "right",
                  fontSize: "18px",
                  fontWeight: "bold",
                }}
              >
                Total: ₹{cartTotal.toFixed(2)}
              </div>
            </div>

            {/* DELIVERY DETAILS FORM */}
            <div
              style={{
                marginTop: "25px",
                padding: "24px",
                background: "#fffaf2",
                borderRadius: "12px",
                border: "1px solid #eadbc5",
              }}
            >
              <h3 style={{ marginTop: 0 }}>Delivery Details</h3>

              {orderMessage && (
                <p
                  role="status"
                  style={{
                    padding: "12px",
                    background: "#f1eadb",
                    borderRadius: "8px",
                    lineHeight: 1.6,
                  }}
                >
                  {orderMessage}
                </p>
              )}

              <form
                onSubmit={placeOrder}
                style={{
                  display: "grid",
                  gap: "14px",
                }}
              >
                <label style={{ display: "grid", gap: "6px" }}>
                  Full name *
                  <input
                    type="text"
                    value={deliveryForm.customer_name}
                    onChange={(e) =>
                      updateDeliveryForm("customer_name", e.target.value)
                    }
                    placeholder="Enter your full name"
                    autoComplete="name"
                    required
                    maxLength={100}
                    style={{ padding: "12px", width: "100%" }}
                  />
                </label>

                <label style={{ display: "grid", gap: "6px" }}>
                  Mobile number *
                  <input
                    type="tel"
                    value={deliveryForm.phone}
                    onChange={(e) =>
                      updateDeliveryForm("phone", e.target.value)
                    }
                    placeholder="Enter your mobile number"
                    autoComplete="tel"
                    required
                    maxLength={20}
                    style={{ padding: "12px", width: "100%" }}
                  />
                </label>

                <label style={{ display: "grid", gap: "6px" }}>
                  Email address (optional)
                  <input
                    type="email"
                    value={deliveryForm.email}
                    onChange={(e) =>
                      updateDeliveryForm("email", e.target.value)
                    }
                    placeholder="Enter your email"
                    autoComplete="email"
                    style={{ padding: "12px", width: "100%" }}
                  />
                </label>

                <label style={{ display: "grid", gap: "6px" }}>
                  House number and street address *
                  <textarea
                    rows="3"
                    value={deliveryForm.address}
                    onChange={(e) =>
                      updateDeliveryForm("address", e.target.value)
                    }
                    placeholder="House number, street, area"
                    autoComplete="street-address"
                    required
                    maxLength={500}
                    style={{ padding: "12px", width: "100%" }}
                  />
                </label>

                <label style={{ display: "grid", gap: "6px" }}>
                  City / Town *
                  <input
                    type="text"
                    value={deliveryForm.city}
                    onChange={(e) =>
                      updateDeliveryForm("city", e.target.value)
                    }
                    placeholder="Enter city or town"
                    autoComplete="address-level2"
                    required
                    maxLength={100}
                    style={{ padding: "12px", width: "100%" }}
                  />
                </label>

                <label style={{ display: "grid", gap: "6px" }}>
                  State *
                  <input
                    type="text"
                    value={deliveryForm.state}
                    onChange={(e) =>
                      updateDeliveryForm("state", e.target.value)
                    }
                    placeholder="Enter state"
                    autoComplete="address-level1"
                    required
                    maxLength={100}
                    style={{ padding: "12px", width: "100%" }}
                  />
                </label>

                <label style={{ display: "grid", gap: "6px" }}>
                  PIN code *
                  <input
                    type="text"
                    value={deliveryForm.postal_code}
                    onChange={(e) =>
                      updateDeliveryForm("postal_code", e.target.value)
                    }
                    placeholder="Enter PIN code"
                    autoComplete="postal-code"
                    required
                    maxLength={15}
                    style={{ padding: "12px", width: "100%" }}
                  />
                </label>

                <label style={{ display: "grid", gap: "6px" }}>
                  Delivery instructions (optional)
                  <textarea
                    rows="2"
                    value={deliveryForm.delivery_notes}
                    onChange={(e) =>
                      updateDeliveryForm("delivery_notes", e.target.value)
                    }
                    placeholder="Any directions for delivery?"
                    maxLength={500}
                    style={{ padding: "12px", width: "100%" }}
                  />
                </label>

                <button
                  type="submit"
                  disabled={placingOrder || cart.length === 0}
                  style={{
                    padding: "15px",
                    border: "none",
                    borderRadius: "8px",
                    cursor: placingOrder ? "wait" : "pointer",
                    opacity: placingOrder ? 0.7 : 1,
                  }}
                >
                  {placingOrder
                    ? "Submitting your order..."
                    : "Place Order"}
                </button>
              </form>
            </div>
          </section>
        )}
      </main>

      {/* FOOTER */}
      <footer className="site-footer" id="contact">
        <div>
          <span className="footer-brand">MANA PARAMPARA</span>
          <span className="footer-telugu">మన పరంపర</span>

          <p>
            Bringing the taste of our traditions back to your home.
          </p>
        </div>

        <div className="footer-right">
          <p>Made with ❤️ and a little taste of Andhra.</p>

          <small>
            © 2026 MANA PARAMPARA. All rights reserved.
          </small>
        </div>
      </footer>
    </div>
  );
}

export default App;




