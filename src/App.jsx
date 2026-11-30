
import { supabase } from "./supabase";
import { useEffect, useMemo, useState } from "react";
import "./App.css";

const demoProducts = [
  {
    id: 1,
    name: "Premium Black Denim Shirt",
    category: "Shirts",
    price: 3490,
    oldPrice: 3990,
    tag: "BESTSELLER",
    image: "https://images.unsplash.com/photo-1598033129183-c4f50c736f10?w=900",
    images: ["https://images.unsplash.com/photo-1598033129183-c4f50c736f10?w=1200"]
  },
  {
    id: 2,
    name: "Classic Oversized T-Shirt",
    category: "T-Shirts",
    price: 1990,
    oldPrice: null,
    tag: "NEW",
    image: "https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=900",
    images: ["https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=1200"]
  },
  {
    id: 3,
    name: "Premium Blue Denim Jeans",
    category: "Jeans",
    price: 3290,
    oldPrice: null,
    tag: "POPULAR",
    image: "https://images.unsplash.com/photo-1542272604-787c3835535d?w=900",
    images: ["https://images.unsplash.com/photo-1542272604-787c3835535d?w=1200"]
  },
  {
    id: 4,
    name: "Olive Utility Jacket",
    category: "Jackets",
    price: 5490,
    oldPrice: 5990,
    tag: "NEW",
    image: "https://images.unsplash.com/photo-1551028719-00167b16eac5?w=900",
    images: ["https://images.unsplash.com/photo-1551028719-00167b16eac5?w=1200"]
  },
  {
    id: 5,
    name: "Essential Black Hoodie",
    category: "Hoodies",
    price: 2990,
    oldPrice: null,
    tag: "",
    image: "https://images.unsplash.com/photo-1556821840-3a63f95609a7?w=900",
    images: ["https://images.unsplash.com/photo-1556821840-3a63f95609a7?w=1200"]
  },
  {
    id: 6,
    name: "Premium Winter Puffer",
    category: "Winter Wear",
    price: 6990,
    oldPrice: null,
    tag: "FEATURED",
    image: "https://images.unsplash.com/photo-1544923246-77307dd654cb?w=900",
    images: ["https://images.unsplash.com/photo-1544923246-77307dd654cb?w=1200"]
  }
];

const categories = [
  "All",
  "Shirts",
  "T-Shirts",
  "Jeans",
  "Jackets",
  "Hoodies",
  "Winter Wear"
];

const categoryImages = [
  {
    name: "Shirts",
    image: "https://images.unsplash.com/photo-1598033129183-c4f50c736f10?w=600"
  },
  {
    name: "T-Shirts",
    image: "https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=600"
  },
  {
    name: "Jeans",
    image: "https://images.unsplash.com/photo-1542272604-787c3835535d?w=600"
  },
  {
    name: "Jackets",
    image: "https://images.unsplash.com/photo-1551028719-00167b16eac5?w=600"
  }
];

function App() {
  const [products, setProducts] = useState([]);
  const [productsLoading, setProductsLoading] = useState(true);
  const [productError, setProductError] = useState("");
  const [usingDemoProducts, setUsingDemoProducts] = useState(false);

  const [category, setCategory] = useState("All");
  const [wishlist, setWishlist] = useState([]);
  const [cart, setCart] = useState([]);
  const [search, setSearch] = useState("");
  const [cartOpen, setCartOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [notice, setNotice] = useState("");
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [checkoutLoading, setCheckoutLoading] = useState(false);
  const [checkoutError, setCheckoutError] = useState("");
  const [customer, setCustomer] = useState({
    name: "",
    phone: "",
    address: "",
    city: ""
  });

  // Product gallery
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [galleryIndex, setGalleryIndex] = useState(0);

  useEffect(() => {
    let isMounted = true;

    async function loadProducts() {
      const { data, error } = await supabase
        .from("products")
        .select("*");

      if (!isMounted) return;

      if (error) {
        console.error("Could not load products:", error.message);
        setProductError("Products could not be loaded. Showing sample products.");
        setProducts(demoProducts);
        setUsingDemoProducts(true);
      } else if (!data?.length) {
        setProducts(demoProducts);
        setUsingDemoProducts(true);
      } else {
        setProducts(
          data.map(product => {
            const mainImage = product.image_url || product.image || "";

            const gallery = Array.isArray(product.image_urls)
              ? product.image_urls
              : [];

            const allImages = [...new Set([
              ...(mainImage ? [mainImage] : []),
              ...gallery
            ])];

            return {
              id: product.id,
              name: product.name,
              category: product.category,
              price: Number(product.price),
              oldPrice: product.old_price ?? product.oldPrice ?? null,
              tag: product.tag ?? "",
              image: mainImage || allImages[0] || "",
              images: allImages
            };
          })
        );

        setUsingDemoProducts(false);
      }

      setProductsLoading(false);
    }

    loadProducts();

    return () => {
      isMounted = false;
    };
  }, []);

  // Gallery keyboard controls
  useEffect(() => {
    if (!selectedProduct) return;

    function handleKeyDown(event) {
      if (event.key === "Escape") {
        setSelectedProduct(null);
      }

      if (event.key === "ArrowRight") {
        setGalleryIndex(index =>
          (index + 1) % selectedProduct.images.length
        );
      }

      if (event.key === "ArrowLeft") {
        setGalleryIndex(index =>
          (index - 1 + selectedProduct.images.length) %
          selectedProduct.images.length
        );
      }
    }

    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [selectedProduct]);

  function showNotice(message) {
    setNotice(message);
    setTimeout(() => setNotice(""), 2500);
  }

  const formatPrice = price =>
    "Rs. " + Number(price).toLocaleString("en-PK");

  const visibleProducts = useMemo(() => {
    return products.filter(product => {
      const matchesCategory =
        category === "All" || product.category === category;

      const matchesSearch =
        product.name.toLowerCase().includes(search.toLowerCase());

      return matchesCategory && matchesSearch;
    });
  }, [products, category, search]);

  const cartCount = cart.reduce(
    (sum, item) => sum + item.quantity,
    0
  );

  const cartTotal = cart.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  );

  function openProduct(product) {
    const images = product.images?.length
      ? product.images
      : product.image
        ? [product.image]
        : [];

    setSelectedProduct({
      ...product,
      images
    });

    setGalleryIndex(0);
  }

  function closeProduct() {
    setSelectedProduct(null);
    setGalleryIndex(0);
  }

  function nextImage() {
    if (!selectedProduct || selectedProduct.images.length < 2) return;

    setGalleryIndex(index =>
      (index + 1) % selectedProduct.images.length
    );
  }

  function previousImage() {
    if (!selectedProduct || selectedProduct.images.length < 2) return;

    setGalleryIndex(index =>
      (index - 1 + selectedProduct.images.length) %
      selectedProduct.images.length
    );
  }

  function toggleWishlist(id) {
    setWishlist(previous =>
      previous.includes(id)
        ? previous.filter(item => item !== id)
        : [...previous, id]
    );

    showNotice(
      wishlist.includes(id)
        ? "Removed from wishlist"
        : "Added to wishlist"
    );
  }

  function addToCart(product) {
    setCart(previous => {
      const existing = previous.find(
        item => item.id === product.id
      );

      if (existing) {
        return previous.map(item =>
          item.id === product.id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      }

      return [
        ...previous,
        { ...product, quantity: 1 }
      ];
    });

    showNotice("Added to your shopping bag");
  }

  function changeQuantity(id, amount) {
    setCart(previous =>
      previous
        .map(item =>
          item.id === id
            ? { ...item, quantity: item.quantity + amount }
            : item
        )
        .filter(item => item.quantity > 0)
    );
  }

  async function placeOrder(event) {
    event.preventDefault();

    if (cart.length === 0) {
      setCheckoutError("Your shopping bag is empty.");
      return;
    }

    setCheckoutLoading(true);
    setCheckoutError("");

    const orderItems = cart.map(item => ({
      product_id: item.id,
      name: item.name,
      price: Number(item.price),
      quantity: item.quantity,
      image: item.image || ""
    }));

    const orderData = {
      customer_name: customer.name.trim(),
      phone: customer.phone.trim(),
      address: customer.address.trim(),
      city: customer.city.trim(),
      items: orderItems,
      total: Number(cartTotal),
      payment_method: "COD",
      status: "Pending"
    };

    try {
      const { error } = await supabase
        .from("orders")
        .insert([orderData]);

      if (error) {
        throw error;
      }

      setCart([]);
      setCustomer({
        name: "",
        phone: "",
        address: "",
        city: ""
      });

      setCheckoutOpen(false);
      setCartOpen(false);
      showNotice("Order placed successfully! Thank you for shopping with NEXO WEAR.");
    } catch (error) {
      console.error("Order submission failed:", error);
      setCheckoutError(
        "Your order could not be placed. Please try again."
      );
    } finally {
      setCheckoutLoading(false);
    }
  }

  function selectCategory(name) {
    setCategory(name);

    document.getElementById("shop")?.scrollIntoView({
      behavior: "smooth"
    });
  }

  return (
    <div className="app">

      <div className="announcement">
        NEXO WEAR — PREMIUM IMPORTED MEN'S FASHION |
        DELIVERY ACROSS PAKISTAN
      </div>

      <header className="header">

        <button
          className="menu-button"
          onClick={() => setMenuOpen(!menuOpen)}
          aria-label="Toggle navigation"
        >
          ☰
        </button>

        <a className="logo" href="#home">
          NEXO<span>WEAR</span>
          <small>STYLE THAT SPEAKS</small>
        </a>

        <nav className={menuOpen ? "navigation open" : "navigation"}>
          <a href="#home" onClick={() => setMenuOpen(false)}>HOME</a>
          <a href="#shop" onClick={() => setMenuOpen(false)}>SHOP</a>
          <a href="#collections" onClick={() => setMenuOpen(false)}>COLLECTIONS</a>
          <a href="#about" onClick={() => setMenuOpen(false)}>ABOUT</a>
          <a href="#contact" onClick={() => setMenuOpen(false)}>CONTACT</a>
        </nav>

        <div className="header-actions">

          <input
            className="search-input"
            placeholder="Search products..."
            value={search}
            onChange={event => {
              setSearch(event.target.value);
              document.getElementById("shop")?.scrollIntoView({
                behavior: "smooth"
              });
            }}
          />

          <button
            className="icon-button"
            onClick={() =>
              showNotice(`${wishlist.length} items in wishlist`)
            }
            aria-label="Wishlist"
          >
            ♡ <span>{wishlist.length}</span>
          </button>

          <button
            className="icon-button"
            onClick={() => setCartOpen(true)}
            aria-label="Shopping bag"
          >
            ♧ <span>{cartCount}</span>
          </button>

        </div>
      </header>

      <main>

        <section className="hero" id="home">

          <div className="hero-content">

            <p className="eyebrow">
              PREMIUM IMPORTED MEN'S WEAR
            </p>

            <h1>
              OWN YOUR<br />
              <span>STYLE.</span>
            </h1>

            <p className="hero-description">
              Premium imported men's wear. Discover standout
              styles, everyday essentials and exclusive collections
              made for those who dress differently.
            </p>

            <a href="#shop" className="primary-button">
              EXPLORE COLLECTION <span>→</span>
            </a>

            <div className="hero-note">
              NEW SEASON / 2026
            </div>

          </div>

          <div className="hero-image">
            <img
              src="https://images.unsplash.com/photo-1516257984-b1b4d707412e?w=1200"
              alt="NEXO WEAR men's fashion collection"
            />

            <div className="image-label">
              THE ART OF EVERYDAY STYLE
            </div>
          </div>

        </section>

        <section className="benefits">
          <div>✧ &nbsp; CURATED COLLECTIONS</div>
          <div>✧ &nbsp; QUALITY ESSENTIALS</div>
          <div>✧ &nbsp; SECURE SHOPPING</div>
          <div>✧ &nbsp; DELIVERY ACROSS PAKISTAN</div>
        </section>

        <section className="categories-section" id="collections">

          <div className="section-heading">
            <div>
              <p className="eyebrow">PREMIUM IMPORTED MEN'S WEAR</p>
              <h2>SHOP BY CATEGORY</h2>
            </div>

            <p>Pieces you'll reach for, again and again.</p>
          </div>

          <div className="category-grid">
            {categoryImages.map(item => (
              <button
                className="category-card"
                key={item.name}
                onClick={() => selectCategory(item.name)}
              >
                <img src={item.image} alt={item.name} />
                <span>{item.name.toUpperCase()} ↗</span>
              </button>
            ))}
          </div>

        </section>

        <section className="shop-section" id="shop">

          <div className="section-heading">
            <div>
              <p className="eyebrow">HANDPICKED FOR YOU</p>
              <h2>EXPLORE MENSWEAR</h2>
            </div>

            <p>Modern essentials. Effortless style.</p>
          </div>

          <div className="filters">
            {categories.map(item => (
              <button
                key={item}
                className={category === item ? "filter active" : "filter"}
                onClick={() => setCategory(item)}
              >
                {item}
              </button>
            ))}
          </div>

          {usingDemoProducts && (
            <p className="catalog-notice" role={productError ? "alert" : "status"}>
              {productError || "No Supabase products found. Showing sample products."}
            </p>
          )}

          <div className="product-grid">

            {visibleProducts.map(product => (
              <article className="product-card" key={product.id}>

                <div className="product-image">

                  {product.image ? (
                    <img
                      src={product.image}
                      alt={product.name}
                      loading="lazy"
                      onClick={() => openProduct(product)}
                      className="product-card-clickable"
                    />
                  ) : (
                    <button
                      className="product-image-placeholder"
                      onClick={() => openProduct(product)}
                    >
                      NO IMAGE
                    </button>
                  )}

                  {product.tag && (
                    <span className="product-tag">
                      {product.tag}
                    </span>
                  )}

                  <button
                    className={
                      wishlist.includes(product.id)
                        ? "wishlist-button selected"
                        : "wishlist-button"
                    }
                    onClick={() => toggleWishlist(product.id)}
                    aria-label="Toggle wishlist"
                  >
                    {wishlist.includes(product.id) ? "♥" : "♡"}
                  </button>

                  <button
                    className="quick-add"
                    onClick={() => addToCart(product)}
                  >
                    ADD TO BAG +
                  </button>

                </div>

                <div className="product-info">

                  <div>
                    <button
                      className="product-title-button"
                      onClick={() => openProduct(product)}
                    >
                      {product.name}
                    </button>
                    <p>{product.category}</p>
                  </div>

                  <div className="price">
                    <strong>{formatPrice(product.price)}</strong>

                    {product.oldPrice && (
                      <del>{formatPrice(product.oldPrice)}</del>
                    )}
                  </div>

                </div>

              </article>
            ))}

          </div>

          {productsLoading && (
            <p className="empty-message">Loading products...</p>
          )}

          {!productsLoading && !productError && visibleProducts.length === 0 && (
            <p className="empty-message">
              {products.length === 0
                ? "No products are available yet."
                : "No matching products found."}
            </p>
          )}

        </section>

        <section className="story" id="about">

          <div className="story-image">
            <img
              src="https://images.unsplash.com/photo-1529139574466-a303027c1d8b?w=1000"
              alt="NEXO WEAR fashion"
              loading="lazy"
            />
          </div>

          <div className="story-content">
            <p className="eyebrow">OUR PHILOSOPHY</p>

            <h2>
              DRESS<br />
              DIFFERENT.<br />
              <span>STAND OUT.</span>
            </h2>

            <p>
              NEXO WEAR brings you premium imported men's
              fashion. From everyday essentials to statement
              pieces, discover clothing that reflects your
              individuality and confidence.
            </p>

            <a href="#shop" className="text-link">
              DISCOVER OUR COLLECTION →
            </a>
          </div>

        </section>

        <section className="newsletter">
          <p className="eyebrow">STAY IN THE LOOP</p>

          <h2>
            A LITTLE MORE STYLE<br />
            IN YOUR INBOX.
          </h2>

          <p>
            Be the first to hear about new arrivals and exclusive offers.
          </p>

          <form
            onSubmit={event => {
              event.preventDefault();
              showNotice("Thank you for subscribing!");
              event.target.reset();
            }}
          >
            <input
              type="email"
              placeholder="Your email address"
              required
            />

            <button type="submit">SUBSCRIBE →</button>
          </form>
        </section>

      </main>

      <footer className="footer" id="contact">

        <div>
          <a className="logo footer-logo" href="#home">
            NEXO<span>WEAR</span>
          </a>

          <p>Modern essentials for everyday confidence.</p>
          <p>Kallar Syedan | Delivery across Pakistan</p>

          <a
            href="https://wa.me/923208068078"
            target="_blank"
            rel="noreferrer"
          >
            WhatsApp: Contact Us ↗
          </a>
        </div>

        <div>
          <h4>EXPLORE</h4>
          <a href="#shop">Shop</a>
          <a href="#collections">Collections</a>
          <a href="#about">About us</a>
        </div>

        <div>
          <h4>HELP</h4>
          <a href="#contact">Contact</a>
          <a href="#contact">Shipping & Returns</a>
          <a href="#contact">Privacy Policy</a>
        </div>

        <div>
          <h4>FOLLOW US</h4>

          <a href="https://instagram.com" target="_blank" rel="noreferrer">
            Instagram ↗
          </a>

          <a href="https://facebook.com" target="_blank" rel="noreferrer">
            Facebook ↗
          </a>

          <a
            href="https://www.tiktok.com/@nexowear.pk"
            target="_blank"
            rel="noreferrer"
          >
            TikTok ↗
          </a>
        </div>

        <div className="copyright">
          © 2026 NEXO WEAR. ALL RIGHTS RESERVED.
        </div>

      </footer>

      {notice && <div className="toast">{notice}</div>}

      {/* LARGE PRODUCT GALLERY */}

      {selectedProduct && (
        <div
          className="product-modal-overlay"
          onClick={closeProduct}
        >
          <section
            className="product-modal"
            role="dialog"
            aria-modal="true"
            aria-label={`${selectedProduct.name} product gallery`}
            onClick={event => event.stopPropagation()}
          >

            <button
              className="product-modal-close"
              onClick={closeProduct}
              aria-label="Close product gallery"
            >
              ✕
            </button>

            <div className="product-modal-gallery">

              <div className="product-modal-main-image">

                {selectedProduct.images.length > 0 ? (
                  <img
                    src={selectedProduct.images[galleryIndex]}
                    alt={`${selectedProduct.name} view ${galleryIndex + 1}`}
                  />
                ) : (
                  <div className="product-image-placeholder">
                    NO IMAGE AVAILABLE
                  </div>
                )}

                {selectedProduct.images.length > 1 && (
                  <>
                    <button
                      className="gallery-arrow gallery-prev"
                      onClick={previousImage}
                      aria-label="Previous image"
                    >
                      ‹
                    </button>

                    <button
                      className="gallery-arrow gallery-next"
                      onClick={nextImage}
                      aria-label="Next image"
                    >
                      ›
                    </button>

                    <span className="gallery-counter">
                      {galleryIndex + 1} / {selectedProduct.images.length}
                    </span>
                  </>
                )}

              </div>

              {selectedProduct.images.length > 1 && (
                <div className="product-modal-thumbnails">
                  {selectedProduct.images.map((image, index) => (
                    <button
                      key={`${image}-${index}`}
                      className={
                        galleryIndex === index
                          ? "gallery-thumbnail active"
                          : "gallery-thumbnail"
                      }
                      onClick={() => setGalleryIndex(index)}
                      aria-label={`View product photo ${index + 1}`}
                    >
                      <img src={image} alt={`Thumbnail ${index + 1}`} />
                    </button>
                  ))}
                </div>
              )}

            </div>

            <div className="product-modal-details">

              <p className="eyebrow">NEXO WEAR COLLECTION</p>

              <h2>{selectedProduct.name}</h2>

              <p className="product-modal-category">
                {selectedProduct.category}
              </p>

              <div className="product-modal-price">
                <strong>{formatPrice(selectedProduct.price)}</strong>

                {selectedProduct.oldPrice && (
                  <del>{formatPrice(selectedProduct.oldPrice)}</del>
                )}
              </div>

              <p className="product-modal-description">
                Discover this piece from the NEXO WEAR collection.
                Select the photos to view the product from different angles.
              </p>

              <button
                className="primary-button product-modal-add"
                onClick={() => {
                  addToCart(selectedProduct);
                  closeProduct();
                }}
              >
                ADD TO BAG +
              </button>

              <button
                className="product-modal-wishlist"
                onClick={() => toggleWishlist(selectedProduct.id)}
              >
                {wishlist.includes(selectedProduct.id)
                  ? "♥ REMOVE FROM WISHLIST"
                  : "♡ ADD TO WISHLIST"}
              </button>

              <p className="product-modal-delivery">
                DELIVERY ACROSS PAKISTAN
              </p>

            </div>

          </section>
        </div>
      )}

      {/* SHOPPING CART DRAWER */}

      {cartOpen && (
        <div
          className="drawer-overlay"
          onClick={() => setCartOpen(false)}
        >
          <aside
            className="cart-drawer"
            onClick={event => event.stopPropagation()}
          >

            <div className="drawer-heading">
              <h2>YOUR BAG ({cartCount})</h2>

              <button onClick={() => setCartOpen(false)}>
                ✕
              </button>
            </div>

            {cart.length === 0 ? (
              <p className="empty-message">
                Your shopping bag is empty.
              </p>
            ) : (
              <>
                <div className="cart-items">
                  {cart.map(item => (
                    <div className="cart-item" key={item.id}>

                      <img src={item.image} alt={item.name} />

                      <div>
                        <h3>{item.name}</h3>
                        <p>{formatPrice(item.price)}</p>

                        <div className="quantity">
                          <button onClick={() => changeQuantity(item.id, -1)}>
                            −
                          </button>

                          <span>{item.quantity}</span>

                          <button onClick={() => changeQuantity(item.id, 1)}>
                            +
                          </button>
                        </div>
                      </div>

                    </div>
                  ))}
                </div>

                <div className="cart-total">
                  <span>Subtotal</span>
                  <strong>{formatPrice(cartTotal)}</strong>
                </div>

                <p className="cart-note">
                  Delivery charges are calculated at checkout.
                </p>

                <button
                  className="primary-button checkout-button"
                  onClick={() => {
                    setCheckoutOpen(true);
                    setCheckoutError("");
                  }}
                >
                  PROCEED TO CHECKOUT →
                </button>

                {checkoutOpen && (
                  <form className="checkout-form" onSubmit={placeOrder}>
                    <h3>DELIVERY DETAILS</h3>
                    <p>Complete your details to place your order.</p>

                    <label htmlFor="customer-name">Full Name</label>
                    <input
                      id="customer-name"
                      type="text"
                      placeholder="Enter your full name"
                      value={customer.name}
                      onChange={event =>
                        setCustomer({ ...customer, name: event.target.value })
                      }
                      required
                    />

                    <label htmlFor="customer-phone">Phone Number</label>
                    <input
                      id="customer-phone"
                      type="tel"
                      placeholder="03XXXXXXXXX"
                      pattern="03[0-9]{9}"
                      title="Enter a Pakistani mobile number, e.g. 03001234567"
                      value={customer.phone}
                      onChange={event =>
                        setCustomer({ ...customer, phone: event.target.value })
                      }
                      required
                    />

                    <label htmlFor="customer-city">City</label>
                    <input
                      id="customer-city"
                      type="text"
                      placeholder="Your city"
                      value={customer.city}
                      onChange={event =>
                        setCustomer({ ...customer, city: event.target.value })
                      }
                      required
                    />

                    <label htmlFor="customer-address">Complete Delivery Address</label>
                    <textarea
                      id="customer-address"
                      placeholder="House number, street, area and nearby landmark"
                      rows="3"
                      value={customer.address}
                      onChange={event =>
                        setCustomer({ ...customer, address: event.target.value })
                      }
                      required
                    />

                    <div className="checkout-payment">
                      <strong>Payment Method</strong>
                      <span>Cash on Delivery (COD)</span>
                    </div>

                    <div className="checkout-final-total">
                      <span>Order Total</span>
                      <strong>{formatPrice(cartTotal)}</strong>
                    </div>

                    {checkoutError && (
                      <p className="checkout-error" role="alert">
                        {checkoutError}
                      </p>
                    )}

                    <button
                      type="submit"
                      className="primary-button checkout-button"
                      disabled={checkoutLoading}
                    >
                      {checkoutLoading ? "PLACING ORDER..." : "CONFIRM ORDER →"}
                    </button>

                    <button
                      type="button"
                      className="checkout-cancel"
                      onClick={() => {
                        setCheckoutOpen(false);
                        setCheckoutError("");
                      }}
                    >
                      BACK TO BAG
                    </button>
                  </form>
                )}
              </>
            )}

          </aside>
        </div>
      )}

    </div>
  );
}

export default App;
