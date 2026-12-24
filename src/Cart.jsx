function Cart({
  cart,
  cartTotal,
  removeFromCart,
  updateQuantity,
  onCheckout,
  onContinueShopping,
}) {
  return (
    <main
      className="cart-page"
      style={{
        maxWidth: "1100px",
        margin: "40px auto",
        padding: "20px",
        minHeight: "55vh",
      }}
    >
      <div className="section-heading">
        <span className="eyebrow">YOUR SHOPPING BAG</span>
        <h1>
          Your <span>Cart</span>
        </h1>
      </div>

      {cart.length === 0 ? (
        <div className="empty-cart">
          <p>
            Your cart is empty. Explore our collection and add
            something delicious!
          </p>

          <button
            type="button"
            onClick={onContinueShopping}
          >
            Continue Shopping
          </button>
        </div>
      ) : (
        <>
          <div className="cart-content">
            {cart.map((item) => (
              <div
                className="cart-item"
                key={item.cartId}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "18px",
                  flexWrap: "wrap",
                  padding: "20px 0",
                  borderBottom: "1px solid #eadbc5",
                }}
              >
                <div
                  style={{
                    width: "100px",
                    height: "100px",
                    flexShrink: 0,
                  }}
                >
                  {item.image ? (
                    <img
                      src={item.image}
                      alt={item.name}
                      style={{
                        width: "100%",
                        height: "100%",
                        objectFit: "cover",
                        borderRadius: "8px",
                      }}
                    />
                  ) : (
                    <span style={{ fontSize: "48px" }}>
                      {item.emoji || "🥨"}
                    </span>
                  )}
                </div>

                <div style={{ flex: 1, minWidth: "150px" }}>
                  <strong>{item.name}</strong>

                  <p style={{ margin: "6px 0" }}>
                    Pack size: {item.size}
                  </p>

                  <strong>
                    ₹{Number(item.price).toFixed(2)}
                  </strong>

                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "12px",
                      marginTop: "12px",
                    }}
                  >
                    <button
                      type="button"
                      aria-label={`Decrease quantity of ${item.name}`}
                      onClick={() =>
                        updateQuantity(
                          item.cartId,
                          item.quantity - 1
                        )
                      }
                    >
                      −
                    </button>

                    <span>{item.quantity}</span>

                    <button
                      type="button"
                      aria-label={`Increase quantity of ${item.name}`}
                      onClick={() =>
                        updateQuantity(
                          item.cartId,
                          item.quantity + 1
                        )
                      }
                    >
                      +
                    </button>
                  </div>
                </div>

                <div>
                  <strong>
                    ₹{(
                      item.price * item.quantity
                    ).toFixed(2)}
                  </strong>

                  <br />

                  <button
                    type="button"
                    onClick={() =>
                      removeFromCart(item.cartId)
                    }
                    style={{ marginTop: "12px" }}
                  >
                    Remove
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div
            className="cart-total"
            style={{
              textAlign: "right",
              marginTop: "28px",
            }}
          >
            <h2>
              Total: ₹{cartTotal.toFixed(2)}
            </h2>
          </div>

          <div
            style={{
              display: "flex",
              justifyContent: "flex-end",
              gap: "12px",
              flexWrap: "wrap",
              marginTop: "20px",
            }}
          >
            <button
              type="button"
              onClick={onContinueShopping}
            >
              Continue Shopping
            </button>

            <button
              type="button"
              onClick={onCheckout}
              style={{
                padding: "14px 24px",
                background: "#75451f",
                color: "#fff",
                border: "none",
                borderRadius: "8px",
                cursor: "pointer",
              }}
            >
              Proceed to Checkout
            </button>
          </div>
        </>
      )}
    </main>
  );
}

export default Cart;