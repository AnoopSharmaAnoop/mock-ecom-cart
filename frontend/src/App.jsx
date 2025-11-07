import React, { useEffect, useState } from "react";
import axios from "axios";

const API = import.meta.env.VITE_API_URL || "http://localhost:4000";

export default function App() {
  const [products, setProducts] = useState([]);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [cart, setCart] = useState({ items: [], total: 0 });
  const [receipt, setReceipt] = useState(null);
  const [showCheckout, setShowCheckout] = useState(false);
  const [view, setView] = useState("products");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");

  useEffect(() => {
    fetchProducts();
    fetchCart();
  }, []);

  useEffect(() => {
    if (products.length > 0 && !selectedProduct) {
      setSelectedProduct(products[0]);
    }
  }, [products]);

  async function fetchProducts() {
    const res = await axios.get(`${API}/api/products`);
    setProducts(res.data);
  }

  async function fetchCart() {
    const res = await axios.get(`${API}/api/cart`);
    setCart(res.data);
  }

  async function addToCart(productId, qty = 1) {
    await axios.post(`${API}/api/cart`, { productId, qty });
    fetchCart();
  }

  async function removeFromCart(id) {
    await axios.delete(`${API}/api/cart/${id}`);
    fetchCart();
  }

  async function updateQty(id, qty) {
    if (qty < 1) return;
    await axios.put(`${API}/api/cart/${id}`, { qty });
    fetchCart();
  }

  async function checkoutSubmit() {
    const payload = {
      cartItems: cart.items.map((i) => ({
        productId: i.productId,
        qty: i.qty,
      })),
      name,
      email,
    };
    const res = await axios.post(`${API}/api/checkout`, payload);
    setReceipt(res.data.receipt);
    setShowCheckout(false);
    fetchCart();
    setName("");
    setEmail("");
  }

  return (
    <div className="dashboard">
      {/* Sidebar */}
      <aside className="sidebar">
        <h2 className="logo">🛍️ Vibe Dashboard</h2>
        <nav className="nav-menu">
          <button
            className={view === "products" ? "nav-btn active" : "nav-btn"}
            onClick={() => setView("products")}
          >
            🛒 Products
          </button>
          <button
            className={view === "cart" ? "nav-btn active" : "nav-btn"}
            onClick={() => setView("cart")}
          >
            🧺 Cart
          </button>
          <button
            className={view === "receipts" ? "nav-btn active" : "nav-btn"}
            onClick={() => setView("receipts")}
          >
            🧾 Receipts History
          </button>
        </nav>
      </aside>

      {/* Main */}
      <main className="main">
       <header className="topbar">
  <h1>
    {view === "products" && "Products"}
    {view === "cart" && "Your Cart"}
    {view === "receipts" && "Receipts"}
  </h1>

  <div className="topbar-right">
    <div className="cart-icon-wrapper" onClick={() => setView("cart")}>
      <span className="cart-icon">🛒</span>
      {cart.items.length > 0 && (
        <span className="cart-count">{cart.items.length}</span>
      )}
    </div>
    <div className="user-info">👤 Guest</div>
  </div>
</header>


        <div className="content">
          {/* Products */}
          {view === "products" && (
            <div className="product-grid">
              {products.map((p) => (
                <div key={p.id} className="product-card">
                  <h3>{p.name}</h3>
                  <p>{p.description}</p>
                  <div className="price">₹{p.price}</div>
                  <button
                    className="primary full"
                    onClick={() => addToCart(p.id)}
                  >
                    Add to Cart
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* Cart */}
          {view === "cart" && (
            <section className="cart-section card">
              {cart.items.length === 0 ? (
                <p>Your cart is empty.</p>
              ) : (
                <table className="cart-table">
                  <thead>
                    <tr>
                      <th>Item</th>
                      <th>Qty</th>
                      <th>Price</th>
                      <th></th>
                    </tr>
                  </thead>
                  <tbody>
                    {cart.items.map((it) => (
                      <tr key={it.id}>
                        <td>{it.name}</td>
                        <td>
                          <input
                            type="number"
                            min="1"
                            value={it.qty}
                            onChange={(e) =>
                              updateQty(it.id, Number(e.target.value))
                            }
                          />
                        </td>
                        <td>₹{(it.price * it.qty).toFixed(2)}</td>
                        <td>
                          <button
                            className="danger"
                            onClick={() => removeFromCart(it.id)}
                          >
                            Remove
                          </button>
                        </td>
                      </tr>
                    ))}

                    <tr><td></td><td  style={{ textAlign: "right", fontWeight: "bold" }}>
      Total: 
    </td><td style={{ fontSize:14, fontWeight: "bold" }} > <strong> ₹{cart.total.toFixed(2)}</strong></td></tr>
                  </tbody>
                </table>
              )}
             
              <button
                className="primary full"
                onClick={() => setShowCheckout(true)}
              >
                Proceed to Checkout
              </button>
            </section>
          )}

          {/* Receipts */}
          {view === "receipts" && (
            <ReceiptsPanel api={API} />
          )}
        </div>
      </main>

      {/* Checkout Modal */}
      {showCheckout && (
        <div className="modal-overlay">
          <div className="checkout-modal">
            <h2>💳 Checkout</h2>
            <p>Please enter your details to complete the order</p>

            <div className="form-group">
              <label>Name</label>
              <input
                placeholder="Your Name"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>

            <div className="form-group">
              <label>Email</label>
              <input
                placeholder="Your Email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>

            <div className="form-group">
              <label>Total Amount</label>
              <div className="total-display">₹{cart.total.toFixed(2)}</div>
            </div>

            <div className="modal-buttons">
              <button className="primary full" onClick={checkoutSubmit}>
                Confirm & Pay
              </button>
              <button
                className="muted full"
                onClick={() => setShowCheckout(false)}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Receipt Modal */}
      {receipt && (
        <div className="modal-overlay">
          <div className="receipt-card">
            <h2>🧾 Payment Receipt</h2>
            <p><b>Customer:</b> {receipt.name}</p>
            <p><b>Total:</b> ₹{receipt.total}</p>
            <p><b>Date:</b> {new Date(receipt.timestamp).toLocaleString()}</p>
            <button className="primary full" onClick={() => setReceipt(null)}>
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

// ================= RECEIPTS PANEL (Professional Order Summary) ===================
function ReceiptsPanel({ api = import.meta.env.VITE_API_URL || "http://localhost:4000" }) {
  const [receipts, setReceipts] = useState([]);
  const [expanded, setExpanded] = useState(null);
  const [products, setProducts] = useState([]);

  useEffect(() => {
    loadReceipts();
    loadProducts();
  }, []);

  async function loadReceipts() {
    try {
      const res = await axios.get(`${api}/api/receipts`);
      setReceipts(res.data);
    } catch (e) {
      console.error("Failed to fetch receipts:", e);
    }
  }

  async function loadProducts() {
    try {
      const res = await axios.get(`${api}/api/products`);
      setProducts(res.data);
    } catch (e) {
      console.error("Failed to fetch products:", e);
    }
  }

  function getProductDetails(id) {
    return products.find((p) => p.id === id);
  }

  if (!receipts.length)
    return (
      <div className="no-data">
        <h3>No Receipts Yet</h3>
        <p>Make a checkout payment to generate your first receipt.</p>
      </div>
    );

  return (
    <div className="receipts-table card">
      <h2>🧾 Receipts History</h2>
      <table className="styled-table">
        <thead>
          <tr>
            <th>Receipt ID</th>
            <th>Customer</th>
            <th>Total Amount</th>
            <th>Date</th>
            <th>Action</th>
          </tr>
        </thead>
        <tbody>
          {receipts.map((r, idx) => {
            const isExpanded = expanded === idx;
            let data;
if (typeof r.data === "string") {
  try {
    data = JSON.parse(r.data);
  } catch {
    data = r.data;
  }
} else if (typeof r.data === "object" && r.data !== null) {
  data = r.data;
} else {
  data = r;
}

            return (
              <React.Fragment key={r.id}>
                <tr className="receipt-row">
                  <td>{r.id}</td>
                  <td>{data.name || "—"}</td>
                  <td>₹{r.total.toFixed(2)}</td>
                  <td>{new Date(r.createdAt).toLocaleString()}</td>
                  <td>
                    <button
                      className="muted small"
                      onClick={() => setExpanded(isExpanded ? null : idx)}
                    >
                      {isExpanded ? "Hide" : "View"}
                    </button>
                  </td>
                </tr>

                {isExpanded && (
                  <tr className="expanded-row">
                    <td colSpan={5}>
                      <div className="expanded-card">
                        <div className="receipt-header">
                          <h4>Order Details</h4>
                          <div className="order-info">
                            <div><b>Customer:</b> {data.name || "—"}</div>
                            <div><b>Email:</b> {data.email || "—"}</div>
                            <div><b>Date:</b> {new Date(r.createdAt).toLocaleString()}</div>
                          </div>
                        </div>

                        <table className="mini-table">
                          <thead>
                            <tr>
                              <th>Product</th>
                              <th>Price</th>
                              <th>Quantity</th>
                              <th>Subtotal</th>
                            </tr>
                          </thead>
                          <tbody>
                            {data.items.map((it, i) => {
                              const p = getProductDetails(it.productId);
                              return (
                                <tr key={i}>
                                  <td>{p ? p.name : it.productId}</td>
                                  <td>{p ? `₹${p.price.toFixed(2)}` : "—"}</td>
                                  <td>{it.qty}</td>
                                  <td>{p ? `₹${(p.price * it.qty).toFixed(2)}` : "—"}</td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>

                        <div className="total-bar">
                          <span><b>Total:</b></span>
                          <span className="total-value">₹{data.total.toFixed(2)}</span>
                        </div>
                      </div>
                    </td>
                  </tr>
                )}
              </React.Fragment>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}




