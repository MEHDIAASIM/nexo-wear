
import { useEffect, useState } from "react";
import { supabase } from "./supabase";
import "./Admin.css";

const emptyForm = {
  name: "",
  category: "Shirts",
  price: "",
  stock: "",
  image_url: "",
};

function ProductPhoto({ product }) {
  return product.image_url ? (
    <img
      className="admin-product-photo"
      src={product.image_url}
      alt={product.name}
    />
  ) : (
    <span className="admin-product-photo-placeholder">No photo</span>
  );
}

function getProductImages(product) {
  const gallery = Array.isArray(product.image_urls)
    ? product.image_urls.filter(url => typeof url === "string" && url)
    : [];

  return [...new Set([
    ...(product.image_url ? [product.image_url] : []),
    ...gallery,
  ])];
}

function Admin() {
  const [user, setUser] = useState(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loginError, setLoginError] = useState("");

  const [active, setActive] = useState("Overview");
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [ordersError, setOrdersError] = useState("");
  const [updatingOrder, setUpdatingOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [detailImageIndex, setDetailImageIndex] = useState(0);

  const [form, setForm] = useState(emptyForm);
  const [imageFiles, setImageFiles] = useState([]);
  const [imagePreviews, setImagePreviews] = useState([]);
  const [mainImageIndex, setMainImageIndex] = useState(0);
  const [existingImages, setExistingImages] = useState([]);

  useEffect(() => {
    if (!selectedProduct) return undefined;

    function handleKeyDown(event) {
      if (event.key === "Escape") {
        setSelectedProduct(null);
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [selectedProduct]);

  useEffect(() => () => {
    imagePreviews.forEach(url => URL.revokeObjectURL(url));
  }, [imagePreviews]);

  useEffect(() => {
    let mounted = true;

    async function checkSession() {
      const { data, error } = await supabase.auth.getSession();

      if (!mounted) return;

      if (error) {
        setError(error.message);
      }

      setUser(data.session?.user ?? null);
    }

    checkSession();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (mounted) {
        if (!session) {
          setOrders([]);
          setOrdersError("");
          setOrdersLoading(false);
        }
        setUser(session?.user ?? null);
      }
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (user) {
      loadProducts();
    } else {
      setProducts([]);
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (!user) return undefined;

    let active = true;
    loadOrders();

    const channel = supabase
      .channel(`admin-orders-${user.id}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "orders",
        },
        () => {
          if (active) loadOrders();
        }
      )
      .subscribe(status => {
        if (active && (status === "CHANNEL_ERROR" || status === "TIMED_OUT")) {
          setOrdersError(
            "Live order updates are unavailable. Check the orders Realtime publication and admin permissions."
          );
        }
      });

    return () => {
      active = false;
      supabase.removeChannel(channel);
    };
  }, [user]);

  async function loadProducts() {
    setLoading(true);
    setError("");

    const { data, error } = await supabase
      .from("products")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      setError(error.message);
      setLoading(false);
      return error.message;
    } else {
      setProducts(data || []);
    }

    setLoading(false);
    return null;
  }

  async function loadOrders() {
    setOrdersLoading(true);
    setOrdersError("");

    try {
      const { data, error } = await supabase
        .from("orders")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) {
        setOrders([]);
        setOrdersError(error.message);
        return error.message;
      }

      setOrders(data || []);
      return null;
    } catch (requestError) {
      const message = requestError instanceof Error
        ? requestError.message
        : "Unable to load orders.";
      setOrdersError(message);
      return message;
    } finally {
      setOrdersLoading(false);
    }
  }

  async function updateOrderStatus(orderId, newStatus) {
    setUpdatingOrder(orderId);
    setOrdersError("");

    try {
      const { error } = await supabase
        .from("orders")
        .update({ status: newStatus })
        .eq("id", orderId)
        .select("id")
        .single();

      if (error) {
        setOrdersError(error.message);
        return;
      }

      await loadOrders();
    } catch (requestError) {
      setOrdersError(
        requestError instanceof Error
          ? requestError.message
          : "Unable to update order status."
      );
    } finally {
      setUpdatingOrder(null);
    }
  }

  async function handleLogin(event) {
    event.preventDefault();
    setLoginError("");

    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      setLoginError(error.message);
    }
  }

  async function handleLogout() {
    const { error } = await supabase.auth.signOut();

    if (error) {
      setError(error.message);
    } else {
      setOrders([]);
    }
  }

  function resetForm() {
    setForm(emptyForm);
    setEditingId(null);
    setImageFiles([]);
    setImagePreviews([]);
    setExistingImages([]);
    setMainImageIndex(0);
    setShowForm(false);
    setError("");
  }

  function selectProductImages(event) {
    const files = Array.from(event.target.files || []);

    if (files.some(file => !file.type.startsWith("image/"))) {
      setError("Please select valid image files only.");
      event.target.value = "";
      return;
    }

    if (files.some(file => file.size > 5 * 1024 * 1024)) {
      setError("Each image must be smaller than 5 MB.");
      event.target.value = "";
      return;
    }

    setImageFiles(files);
    setImagePreviews(files.map(file => URL.createObjectURL(file)));
    setMainImageIndex(existingImages.length);
    setError("");
    event.target.value = "";
  }

  function removeProductImage(index) {
    const existingCount = existingImages.length;
    const totalImages = existingCount + imageFiles.length;

    if (index < 0 || index >= totalImages) return;

    if (index < existingCount) {
      setExistingImages(previous =>
        previous.filter((_, i) => i !== index)
      );
    } else {
      const newIndex = index - existingCount;

      setImageFiles(previous =>
        previous.filter((_, i) => i !== newIndex)
      );
      setImagePreviews(previous =>
        previous.filter((_, i) => i !== newIndex)
      );
    }

    const totalAfterRemoval = totalImages - 1;
    setMainImageIndex(current => {
      if (totalAfterRemoval === 0) return 0;
      if (index === current) return Math.min(index, totalAfterRemoval - 1);
      if (index < current) return current - 1;
      return current;
    });
  }

  async function uploadProductImages() {
    const uploadedUrls = [];

    for (const imageFile of imageFiles) {
      const safeName = imageFile.name.replace(/[^a-zA-Z0-9.-]/g, "-");
      const filePath = `${crypto.randomUUID()}-${safeName}`;

      const { error: uploadError } = await supabase.storage
        .from("product-images")
        .upload(filePath, imageFile, {
          contentType: imageFile.type,
          upsert: false,
        });

      if (uploadError) {
        throw uploadError;
      }

      const { data } = supabase.storage
        .from("product-images")
        .getPublicUrl(filePath);

      uploadedUrls.push(data.publicUrl);
    }

    return uploadedUrls;
  }

  async function saveProduct(event) {
    event.preventDefault();

    setSaving(true);
    setError("");
    setMessage("");

    try {
      const isEditing = editingId !== null;
      const uploadedUrls = await uploadProductImages();
      const allImages = [...existingImages, ...uploadedUrls];
      const selectedMainImage =
        allImages[mainImageIndex] || allImages[0] || null;

      const productData = {
        name: form.name.trim(),
        category: form.category,
        price: Number(form.price),
        stock: Number(form.stock),
        image_url: selectedMainImage,
        image_urls: allImages,
      };

      let result;

      if (isEditing) {
        result = await supabase
          .from("products")
          .update(productData)
          .eq("id", editingId);
      } else {
        result = await supabase
          .from("products")
          .insert([productData]);
      }

      if (result.error) {
        throw result.error;
      }

      const refreshError = await loadProducts();

      resetForm();
      if (refreshError) {
        setError(`Product saved, but the product list could not be refreshed: ${refreshError}`);
        return;
      }

      setMessage(
        isEditing
          ? "Product updated successfully!"
          : "Product added successfully!"
      );
    } catch (err) {
      setError(err.message || "Unable to save product.");
    } finally {
      setSaving(false);
    }
  }

  function editProduct(product) {
    const photos = Array.isArray(product.image_urls)
      ? product.image_urls.filter(url => typeof url === "string" && url)
      : [];
    const allPhotos = [...new Set([
      ...photos,
      ...(product.image_url ? [product.image_url] : []),
    ])];
    const mainIndex = allPhotos.indexOf(product.image_url);

    setForm({
      name: product.name,
      category: product.category,
      price: String(product.price),
      stock: String(product.stock),
      image_url: product.image_url || "",
    });

    setEditingId(product.id);
    setExistingImages(allPhotos);
    setImageFiles([]);
    setImagePreviews([]);
    setMainImageIndex(mainIndex >= 0 ? mainIndex : 0);
    setShowForm(true);
    setError("");
    setMessage("");
    setActive("Products");
  }

  async function deleteProduct(id) {
    if (!window.confirm("Delete this product permanently?")) {
      return;
    }

    setError("");
    setMessage("");

    const { error } = await supabase
      .from("products")
      .delete()
      .eq("id", id);

    if (error) {
      setError(error.message);
      return;
    }

    const refreshError = await loadProducts();
    if (refreshError) {
      setError(`Product deleted, but the product list could not be refreshed: ${refreshError}`);
      return;
    }

    setMessage("Product deleted successfully!");
  }

  const lowStock = products.filter(p => Number(p.stock) < 6).length;

  const menu = [
    { name: "Overview", icon: "▦" },
    { name: "Products", icon: "□" },
    { name: "Orders", icon: "▤" },
    { name: "Inventory", icon: "▣" },
    { name: "Discounts", icon: "%" },
  ];

  if (!user) {
    return (
      <div className="admin-login-page">
        <form className="admin-product-form" onSubmit={handleLogin}>
          <h2>NEXO WEAR</h2>
          <p>Administrator Login</p>

          <label>Email Address</label>
          <input
            type="email"
            required
            value={email}
            onChange={e => setEmail(e.target.value)}
            placeholder="Admin email"
          />

          <label>Password</label>
          <input
            type="password"
            required
            value={password}
            onChange={e => setPassword(e.target.value)}
            placeholder="Admin password"
          />

          {loginError && (
            <p className="admin-image-error">{loginError}</p>
          )}

          <button type="submit">Login</button>
        </form>
      </div>
    );
  }

  return (
    <div className="admin-layout">
      <aside className="admin-sidebar">
        <a href="/" className="admin-logo">
          NEXO<span>WEAR</span>
          <small>ADMIN PANEL</small>
        </a>

        <p className="admin-label">MAIN MENU</p>

        {menu.map(item => (
          <button
            key={item.name}
            className={
              active === item.name ? "admin-nav active" : "admin-nav"
            }
            onClick={() => {
              setActive(item.name);
              setShowForm(false);
            }}
          >
            <span>{item.icon}</span>
            {item.name}
            {item.name === "Orders" && orders.filter(
              order => order.status === "Pending"
            ).length > 0 && (
              <span className="order-notification-count">
                {orders.filter(order => order.status === "Pending").length}
              </span>
            )}
          </button>
        ))}

        <div className="sidebar-bottom">
          <a href="/">↗ View Customer Website</a>
          <button onClick={handleLogout}>Log Out</button>
          <p>NEXO WEAR © 2026</p>
        </div>
      </aside>

      <main className="admin-main">
        <header className="admin-header">
          <div>
            <p className="admin-label">NEXO WEAR / MANAGEMENT</p>
            <h1>{active}</h1>
          </div>

          <div className="admin-user">
            <span>NW</span>
            <div>
              <strong>Store Admin</strong>
              <small>{user.email}</small>
            </div>
          </div>
        </header>

        {error && (
          <p className="admin-image-error" role="alert">{error}</p>
        )}

        {message && (
          <p className="admin-success-message" role="status">{message}</p>
        )}

        {loading && <p>Loading products...</p>}

        {!loading && active === "Overview" && (
          <>
            <div className="admin-welcome">
              <p>WELCOME TO NEXO WEAR</p>
              <h2>Manage your store.</h2>
              <span>Everything you need to manage your boutique in one place.</span>
            </div>

            <div className="admin-stats">
              <div className="stat-card">
                <span>Total Products</span>
                <strong>{products.length}</strong>
                <small>Products in catalogue</small>
              </div>

              <div className="stat-card">
                <span>Total Stock</span>
                <strong>
                  {products.reduce((s, p) => s + Number(p.stock), 0)}
                </strong>
                <small>Items available</small>
              </div>

              <div className="stat-card">
                <span>Low Stock</span>
                <strong>{lowStock}</strong>
                <small>Products needing attention</small>
              </div>

              <div className="stat-card">
                <span>Categories</span>
                <strong>
                  {new Set(products.map(p => p.category)).size}
                </strong>
                <small>Active categories</small>
              </div>
            </div>

            <section className="admin-section">
              <div className="admin-section-heading">
                <h2>Recent Products</h2>
                <button onClick={() => setActive("Products")}>
                  View All →
                </button>
              </div>

              {products.slice(0, 5).map(product => (
                <button
                  className="admin-list-item admin-product-overview-item"
                  key={product.id}
                  onClick={() => {
                    setSelectedProduct(product);
                    setDetailImageIndex(0);
                  }}
                  aria-label={`View details for ${product.name}`}
                >
                  <div className="admin-product-cell">
                    <ProductPhoto product={product} />
                    <div>
                      <strong>{product.name}</strong>
                      <small>{product.category}</small>
                    </div>
                  </div>
                  <strong>
                    Rs. {Number(product.price).toLocaleString("en-PK")}
                  </strong>
                </button>
              ))}
            </section>
          </>
        )}

        {!loading && active === "Products" && (
          <section className="admin-section">
            <div className="admin-section-heading">
              <div>
                <h2>Product Management</h2>
                <p>Add and manage your boutique products.</p>
              </div>

              <button onClick={() => {
                resetForm();
                setShowForm(true);
              }}>
                + Add Product
              </button>
            </div>

            {showForm && (
              <form className="admin-product-form" onSubmit={saveProduct}>
                <h3>{editingId !== null ? "Edit Product" : "Add New Product"}</h3>

                <label>Product Name</label>
                <input
                  required
                  value={form.name}
                  onChange={e => setForm({ ...form, name: e.target.value })}
                  placeholder="Enter product name"
                />

                <label>Category</label>
                <select
                  value={form.category}
                  onChange={e => setForm({ ...form, category: e.target.value })}
                >
                  {["Shirts", "T-Shirts", "Jeans", "Jackets", "Hoodies", "Winter Wear"].map(c => (
                    <option key={c}>{c}</option>
                  ))}
                </select>

                <label>Price (PKR)</label>
                <input
                  type="number"
                  min="1"
                  required
                  value={form.price}
                  onChange={e => setForm({ ...form, price: e.target.value })}
                  placeholder="Enter price"
                />

                <label>Stock Quantity</label>
                <input
                  type="number"
                  min="0"
                  required
                  value={form.stock}
                  onChange={e => setForm({ ...form, stock: e.target.value })}
                  placeholder="Enter quantity"
                />

                <label htmlFor="product-images">Product Photos</label>
                <input
                  id="product-images"
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={selectProductImages}
                />

                <p>Select multiple photos. Choose one as the main photo.</p>

                <div className="admin-image-gallery">
                  {existingImages.map((url, index) => (
                    <div className="admin-image-item" key={`existing-${index}`}>
                      <img src={url} alt={`Product photo ${index + 1}`} />
                      <button
                        type="button"
                        className={mainImageIndex === index ? "main-photo-selected" : ""}
                        aria-pressed={mainImageIndex === index}
                        onClick={() => setMainImageIndex(index)}
                      >
                        {mainImageIndex === index ? "✓ MAIN PHOTO" : "Set as Main"}
                      </button>
                      <button
                        type="button"
                        className="remove-product-photo"
                        onClick={() => removeProductImage(index)}
                      >
                        Remove Photo
                      </button>
                    </div>
                  ))}

                  {imagePreviews.map((url, index) => {
                    const actualIndex = existingImages.length + index;

                    return (
                      <div className="admin-image-item" key={`new-${index}`}>
                        <img src={url} alt={`New product photo ${index + 1}`} />
                        <button
                          type="button"
                          className={mainImageIndex === actualIndex ? "main-photo-selected" : ""}
                          aria-pressed={mainImageIndex === actualIndex}
                          onClick={() => setMainImageIndex(actualIndex)}
                        >
                          {mainImageIndex === actualIndex ? "✓ MAIN PHOTO" : "Set as Main"}
                        </button>
                        <button
                          type="button"
                          className="remove-product-photo"
                          onClick={() => removeProductImage(actualIndex)}
                        >
                          Remove Photo
                        </button>
                      </div>
                    );
                  })}
                </div>

                <div className="form-actions">
                  <button type="submit" disabled={saving}>
                    {saving
                      ? "Saving..."
                      : editingId !== null
                        ? "Save Changes"
                        : "Add Product"}
                  </button>

                  <button type="button" onClick={resetForm}>
                    Cancel
                  </button>
                </div>
              </form>
            )}

            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Product</th>
                    <th>Category</th>
                    <th>Price</th>
                    <th>Stock</th>
                    <th>Actions</th>
                  </tr>
                </thead>

                <tbody>
                  {products.map(product => (
                    <tr key={product.id}>
                      <td>
                        <div className="admin-product-cell">
                          <ProductPhoto product={product} />
                          <span>{product.name}</span>
                        </div>
                      </td>
                      <td>{product.category}</td>
                      <td>Rs. {Number(product.price).toLocaleString("en-PK")}</td>
                      <td>{product.stock}</td>
                      <td>
                        <button onClick={() => editProduct(product)}>Edit</button>
                        <button onClick={() => deleteProduct(product.id)}>Delete</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {products.length === 0 && (
                <p>No products saved yet. Click Add Product to begin.</p>
              )}
            </div>
          </section>
        )}

        {!loading && active === "Inventory" && (
          <section className="admin-section">
            <h2>Inventory Management</h2>
            <p>Monitor available product quantities.</p>

            {products.map(product => (
              <div className="admin-list-item" key={product.id}>
                <div className="admin-product-cell">
                  <ProductPhoto product={product} />
                  <div>
                    <strong>{product.name}</strong>
                    <small>{product.category}</small>
                  </div>
                </div>
                <span className={Number(product.stock) < 6 ? "stock-low" : "stock-ok"}>
                  {product.stock} units
                  {Number(product.stock) < 6 ? " • Low stock" : " • In stock"}
                </span>
              </div>
            ))}
          </section>
        )}

        {active === "Orders" && (
          <section className="admin-section">
            <div className="admin-section-heading">
              <div>
                <h2>Customer Orders</h2>
                <p>Manage customer purchases and delivery status.</p>
              </div>
              <button onClick={loadOrders} disabled={ordersLoading}>
                {ordersLoading ? "Refreshing..." : "↻ Refresh Orders"}
              </button>
            </div>

            <div className="admin-order-summary">
              <div className="stat-card">
                <span>Total Orders</span>
                <strong>{orders.length}</strong>
              </div>
              <div className="stat-card">
                <span>Pending</span>
                <strong>{orders.filter(order => order.status === "Pending").length}</strong>
              </div>
              <div className="stat-card">
                <span>Delivered</span>
                <strong>{orders.filter(order => order.status === "Delivered").length}</strong>
              </div>
            </div>

            {ordersError && (
              <p className="admin-image-error" role="alert">{ordersError}</p>
            )}

            {ordersLoading && <p>Loading orders...</p>}

            {!ordersLoading && orders.length === 0 && (
              <div className="admin-empty">
                <span>▤</span>
                <h3>No orders yet</h3>
                <p>Customer orders will appear here.</p>
              </div>
            )}

            {!ordersLoading && orders.map(order => (
              <article className="admin-order-card" key={order.id}>
                <div className="admin-order-heading">
                  <div>
                    <h3>Order #{order.id}</h3>
                    <small>
                      {order.created_at
                        ? new Date(order.created_at).toLocaleString("en-PK")
                        : "Date unavailable"}
                    </small>
                  </div>
                  <strong>Rs. {Number(order.total || 0).toLocaleString("en-PK")}</strong>
                </div>

                <div className="admin-order-customer">
                  <p><strong>Customer:</strong> {order.customer_name || "—"}</p>
                  <p><strong>Phone:</strong> {order.phone || "—"}</p>
                  <p><strong>City:</strong> {order.city || "—"}</p>
                  <p><strong>Address:</strong> {order.address || "—"}</p>
                  <p><strong>Payment:</strong> {order.payment_method || "COD"}</p>
                </div>

                <h4>Ordered Products</h4>
                <div className="admin-order-items">
                  {Array.isArray(order.items) && order.items.length > 0
                    ? order.items.map((item, index) => (
                      <div key={`${order.id}-${index}`}>
                        <span>{item.name} × {item.quantity}</span>
                        <strong>
                          Rs. {(Number(item.price) * Number(item.quantity))
                            .toLocaleString("en-PK")}
                        </strong>
                      </div>
                    ))
                    : <p>Order item details are unavailable.</p>}
                </div>

                <div className="admin-order-status">
                  <label htmlFor={`order-status-${order.id}`}>Order Status</label>
                  <select
                    id={`order-status-${order.id}`}
                    value={order.status || "Pending"}
                    disabled={updatingOrder === order.id}
                    onChange={event =>
                      updateOrderStatus(order.id, event.target.value)
                    }
                  >
                    {["Pending", "Confirmed", "Shipped", "Delivered", "Cancelled"].map(status => (
                      <option key={status} value={status}>{status}</option>
                    ))}
                  </select>
                  {updatingOrder === order.id && <span>Updating...</span>}
                </div>
              </article>
            ))}
          </section>
        )}

        {active === "Discounts" && (
          <section className="admin-section">
            <h2>Discount Coupons</h2>
            <p>Coupon management will be connected to checkout later.</p>
            <div className="admin-empty">
              <span>%</span>
              <h3>No active coupons</h3>
            </div>
          </section>
        )}

        {selectedProduct && (
          <div
            className="admin-detail-backdrop"
            onMouseDown={event => {
              if (event.target === event.currentTarget) {
                setSelectedProduct(null);
              }
            }}
          >
            <section
              className="admin-product-details"
              role="dialog"
              aria-modal="true"
              aria-labelledby="product-details-title"
            >
              <button
                type="button"
                className="admin-detail-close"
                onClick={() => setSelectedProduct(null)}
                aria-label="Close product details"
              >
                ×
              </button>

              <h2 id="product-details-title">{selectedProduct.name}</h2>
              <div className="admin-detail-content">
                <div className="admin-detail-gallery">
                  {getProductImages(selectedProduct).length > 0 ? (
                    <>
                      <img
                        className="admin-detail-main-image"
                        src={getProductImages(selectedProduct)[detailImageIndex]}
                        alt={selectedProduct.name}
                      />
                      {getProductImages(selectedProduct).length > 1 && (
                        <div className="admin-detail-thumbnails">
                          {getProductImages(selectedProduct).map((url, index) => (
                            <button
                              type="button"
                              key={url}
                              className={index === detailImageIndex ? "active" : ""}
                              onClick={() => setDetailImageIndex(index)}
                              aria-label={`Show product photo ${index + 1}`}
                              aria-pressed={index === detailImageIndex}
                            >
                              <img src={url} alt="" />
                            </button>
                          ))}
                        </div>
                      )}
                    </>
                  ) : (
                    <div className="admin-detail-no-image">No product photo</div>
                  )}
                </div>

                <dl className="admin-detail-fields">
                  <div>
                    <dt>Category</dt>
                    <dd>{selectedProduct.category}</dd>
                  </div>
                  <div>
                    <dt>Price</dt>
                    <dd>Rs. {Number(selectedProduct.price).toLocaleString("en-PK")}</dd>
                  </div>
                  <div>
                    <dt>Stock</dt>
                    <dd>{selectedProduct.stock} units</dd>
                  </div>
                </dl>
              </div>

              <div className="admin-detail-actions">
                <button
                  type="button"
                  onClick={() => {
                    const product = selectedProduct;
                    setSelectedProduct(null);
                    editProduct(product);
                  }}
                >
                  Edit Product
                </button>
                <button type="button" onClick={() => setSelectedProduct(null)}>
                  Close
                </button>
              </div>
            </section>
          </div>
        )}
      </main>
    </div>
  );
}

export default Admin;
