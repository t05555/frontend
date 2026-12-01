import React, { useEffect, useState } from 'react';
import { Search, ShoppingCart, Menu, X, ChevronRight, ChevronLeft, Star, Truck, ShieldCheck, Phone, Mail, MapPin } from 'lucide-react';
import SiteLogo from './SiteLogo.jsx';
import ReviewsSection from './ReviewsSection.jsx';
import '../contact.css';
import { apiUrl } from '../api.js';

const formatPrice = (price) => `$${Number(price || 0).toFixed(2)}`;
const bowlingBallWeights = ['10', '11', '12', '13', '14', '15', '16'];
const defaultAboutText = "BowlersX is a pro shop for bowlers looking for quality equipment and accessories. We offer bowling balls, shoes, bags, and more, with a commitment to 100% factory-first quality - no seconds or blems.\n\nWhether you're getting started or refining your game, our goal is to help you shop with confidence.";
const defaultFooterText = '© 2026 BOWLER X PRO SHOP, LLC · ALL RIGHTS RESERVED';

export function sortProducts(products, sortBy) {
  const sorted = [...(Array.isArray(products) ? products : [])];
  const priceOf = (product) => {
    const price = Number(product.price);
    return Number.isFinite(price) ? price : 0;
  };
  const brandOf = (product) => {
    if (product.brandName) return String(product.brandName).trim();
    if (typeof product.brand === 'string') return product.brand.trim();
    return String(product.brand?.name || '').trim();
  };
  if (sortBy === 'price-asc') return sorted.sort((a, b) => priceOf(a) - priceOf(b));
  if (sortBy === 'price-desc') return sorted.sort((a, b) => priceOf(b) - priceOf(a));
  if (sortBy === 'name-asc') return sorted.sort((a, b) => String(a.name || '').localeCompare(String(b.name || ''), undefined, { sensitivity: 'base' }));
  if (sortBy === 'name-desc') return sorted.sort((a, b) => String(b.name || '').localeCompare(String(a.name || ''), undefined, { sensitivity: 'base' }));
  if (sortBy === 'brand-asc' || sortBy === 'brand-desc') {
    const direction = sortBy === 'brand-asc' ? 1 : -1;
    return sorted.sort((a, b) => {
      const brandA = brandOf(a);
      const brandB = brandOf(b);
      if (!brandA && brandB) return 1;
      if (brandA && !brandB) return -1;
      return brandA.localeCompare(brandB, undefined, { sensitivity: 'base' }) * direction;
    });
  }
  return sorted;
}

export function ProductSort({ value, onChange }) {
  return <label className="product-sort-control">Sort by
    <select aria-label="Sort products" value={value} onChange={(event) => onChange(event.target.value)}>
      <option value="featured">Featured</option>
      <option value="price-asc">Price: Low to High</option>
      <option value="price-desc">Price: High to Low</option>
      <option value="name-asc">Name: A to Z</option>
      <option value="name-desc">Name: Z to A</option>
      <option value="brand-asc">Brand: A to Z</option>
      <option value="brand-desc">Brand: Z to A</option>
    </select>
  </label>;
}

export function ProductGrid({ products, sourceProducts, sortKey, className = '', renderProduct }) {
  const [visibleCount, setVisibleCount] = useState(10);

  useEffect(() => {
    setVisibleCount(10);
  }, [sourceProducts, sortKey]);

  const visibleProducts = products.slice(0, visibleCount);
  return <>
    <div className={`product-grid ${className}`}>{visibleProducts.map(renderProduct)}</div>
    {products.length > visibleProducts.length && <div className="product-show-more">
      <button type="button" onClick={() => setVisibleCount((count) => Math.min(count + 10, products.length))}>SHOW MORE</button>
    </div>}
  </>;
}

export function isBowlingBall(product) {
  return [product.categoryName, product.subcategoryName, product.category?.name, product.subcategory?.name]
    .some((name) => String(name || '').toLowerCase().includes('ball'));
}

export function productWeightOptions(product) {
  return isBowlingBall(product) ? bowlingBallWeights : product.weightOptions || [];
}

function Header({ cart, onSearch, search, categories }) {
  const [open, setOpen] = useState(false);
  const topCategories = categories.filter((category) => !category.parent);
  function navigateToCategory(category) {
    location.hash = `#category/${encodeURIComponent(category.name)}`;
    setOpen(false);
  }

  return <div className="site-header-sticky">
    <header className="bowling-nav">
      <button className="brand" onClick={() => { location.hash = ''; }}><SiteLogo className="header-logo" /></button>
      <button className="menu-trigger" onClick={() => setOpen(!open)}>{open ? <X/> : <Menu/>}<span>MENU</span></button>
      <form className="search navbar-search" onSubmit={(event) => event.preventDefault()}><Search/><input aria-label="Search" value={search} onChange={(event) => onSearch(event.target.value)} placeholder="Search bowling balls, shoes, bags and accessories"/><button type="submit" aria-label="Submit search"><Search/></button></form>
      <div className="actions"><button className="icon cart" aria-label="Cart" onClick={() => { location.hash = '#checkout'; }}><ShoppingCart/><b>{cart}</b></button></div>
    </header>
    <nav className={open ? 'open bowling-nav-menu' : 'bowling-nav-menu'} aria-label="Shop categories">
      {topCategories.map((category) => <button type="button" key={category._id} onClick={() => navigateToCategory(category)}>{category.name}</button>)}
    </nav>
  </div>;
}

export function ProductCard({ product, add, sale, quickBuyItem, onQuickBuyToggle, onQuickBuyWeightChange, onMoreInfo }) {
  const [localWeight, setLocalWeight] = useState(isBowlingBall(product) ? '' : product.weightOptions?.[0] || '');
  const selectedWeight = quickBuyItem?.weight ?? localWeight;
  const weightOptions = productWeightOptions(product);
  const image = product.imageUrl || product.images?.[0]?.url;
  const selectedPrice = product.weightPrices?.find((item) => String(item.weight) === String(selectedWeight))?.price ?? product.price;
  function changeWeight(weight) {
    setLocalWeight(weight);
    onQuickBuyWeightChange?.(product, weight);
  }
  const comparePrice = Number(product.compareAtPrice || 0);
  const hasPromo = (sale || product.sale) && comparePrice > Number(selectedPrice || 0);
  const openInfo = () => onMoreInfo ? onMoreInfo(product) : (location.hash = `#product/${product._id}`);
  return <article className="product-card">{hasPromo && <span className="sale">PROMO</span>}<label className="quick-buy-option"><input type="checkbox" checked={!!quickBuyItem} disabled={product.availability === 'out_of_stock'} onChange={(event) => onQuickBuyToggle?.(product, selectedWeight, event.target.checked)} /><span>Select for Quick Buy</span></label>{image ? <button type="button" className="product-image product-image-button" onClick={openInfo}><img src={image} alt={product.name} loading="lazy" /></button> : <button type="button" className={`ball product-image-button ${product.color || 'blue'}`} onClick={openInfo}><div className="holes"><i/><i/><i/></div></button>}<div className="product-info"><button className="product-name-button" onClick={openInfo}>{product.name}</button><div className="price-row"><strong className="current-price">{formatPrice(selectedPrice)}</strong>{hasPromo && <del className="original-price">{formatPrice(comparePrice)}</del>}</div><div className="product-status">{product.availability === 'out_of_stock' ? 'Out of stock' : product.availability === 'low_stock' ? 'Low stock' : 'In stock'}</div>{weightOptions.length > 0 && <label className="weight-selector"><span>Weight:</span><select aria-label={`Choose weight for ${product.name}`} value={selectedWeight} onChange={(event) => changeWeight(event.target.value)}><option value="" disabled>Select weight</option>{weightOptions.map((weight) => <option key={weight} value={weight}>{weight} lbs</option>)}</select></label>}<div className="product-card-actions"><button type="button" className="more-info-button" onClick={openInfo}>MORE INFO</button><button className="add-button" disabled={product.availability === 'out_of_stock' || (weightOptions.length > 0 && !selectedWeight)} onClick={() => {
      if (weightOptions.length > 0 && !selectedWeight) return;
      window.dispatchEvent(new CustomEvent('bowlerx-cart-add', { detail: { productId: product._id, name: product.name, price: selectedPrice, weight: selectedWeight || '', quantity: 1 } }));
      add(selectedWeight || '');
    }}>{product.availability === 'out_of_stock' ? 'OUT OF STOCK' : 'ADD TO CART'}</button></div></div></article>;
}

export function QuickBuyBar({ selection, onBuy, onClear }) {
  const items = Object.values(selection);
  if (!items.length) return null;
  const needsWeight = items.some(({ product, weight }) => productWeightOptions(product).length > 0 && !weight);
  return <aside className="quick-buy-bar" aria-live="polite"><div><strong>{items.length} {items.length === 1 ? 'item' : 'items'} selected</strong>{needsWeight && <small>Choose a weight for each bowling ball.</small>}</div><button type="button" className="quick-buy-clear" onClick={onClear}>CLEAR</button><button type="button" className="quick-buy-submit" disabled={needsWeight} onClick={onBuy}>QUICK BUY SELECTED</button></aside>;
}

export function ProductInfoModal({ productId, onClose }) {
  const [product, setProduct] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    fetch(apiUrl(`/api/products/${productId}`))
      .then(async (response) => {
        if (!response.ok) throw new Error('Product not found');
        return response.json();
      })
      .then((data) => { if (active) setProduct(data); })
      .catch((err) => { if (active) setError(err.message || 'Unable to load product details'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [productId]);

  useEffect(() => {
    const onKeyDown = (event) => { if (event.key === 'Escape') onClose?.(); };
    window.addEventListener('keydown', onKeyDown);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [onClose]);

  const images = product?.images?.length ? product.images : (product?.imageUrl ? [{ url: product.imageUrl }] : []);
  const weightOptions = product ? productWeightOptions(product) : [];
  const priceOptions = Array.isArray(product?.weightPrices) ? product.weightPrices : [];
  const availability = product?.availability === 'out_of_stock' ? 'Out of stock' : product?.availability === 'low_stock' ? 'Low stock' : 'In stock';
  const hasPromo = !!(product?.sale && Number(product?.compareAtPrice || 0) > Number(product?.price || 0));

  const labelize = (key) => String(key).replace(/([A-Z])/g, ' $1').replace(/[_-]+/g, ' ').replace(/\s+/g, ' ').trim().replace(/^./, (char) => char.toUpperCase());
  const formatValue = (value) => {
    if (value == null || value === '') return '';
    if (Array.isArray(value)) return value.map(formatValue).filter(Boolean).join(', ');
    if (typeof value === 'boolean') return value ? 'Yes' : 'No';
    if (typeof value === 'object') return '';
    if (/At$/.test(String(value)) && typeof value === 'string' && !Number.isNaN(Date.parse(value))) return new Date(value).toLocaleString();
    return String(value);
  };
  const shownKeys = new Set(['_id','__v','id','name','description','price','compareAtPrice','sale','availability','stock','brandName','categoryName','subcategoryName','sku','color','material','coverstock','core','finish','rg','differential','flarePotential','hookPotential','lengthRating','condition','images','imageUrl','weightOptions','weightPrices','weights','brand','category','subcategory','createdAt','updatedAt','uploadedAt','modifiedAt','publishedAt','created_at','updated_at','uploadDate','dateUploaded','dateUpdated','lastUpdated']);
  const extraDetails = product ? Object.entries(product)
    .filter(([key, value]) => !shownKeys.has(key) && !/(created|updated|uploaded|modified)/i.test(key) && value !== '' && value != null && value !== false)
    .map(([key, value]) => [labelize(key), formatValue(value)])
    .filter(([, value]) => value) : [];

  return <div className="product-info-backdrop" role="dialog" aria-modal="true" aria-label="Product details" onClick={onClose}>
    <div className="product-info-modal" onClick={(event) => event.stopPropagation()}>
      <button type="button" className="product-info-close" aria-label="Close product details" onClick={onClose}><X /></button>
      {loading && <div className="product-info-state">Loading product details…</div>}
      {!loading && error && <div className="product-info-state error">{error}</div>}
      {!loading && !error && product && <>
        <div className="product-info-modal-gallery">
          {images.length ? images.map((image, index) => <img key={image.url || index} src={image.url} alt={`${product.name} ${index + 1}`} loading="lazy" />) : <div className="product-info-placeholder">No image available</div>}
        </div>
        <div className="product-info-modal-body">
          <div className="product-info-badges">
            {product.brandName && <span className="product-info-brand">{product.brandName}</span>}
            {hasPromo && <span className="product-info-promo">PROMO</span>}
            <span className={`product-info-availability ${product.availability || 'in_stock'}`}>{availability}</span>
          </div>
          <h2>{product.name}</h2>
          <div className="product-info-pricing">
            <strong className="product-info-price">{formatPrice(product.price)}</strong>
            {hasPromo && <del className="product-info-compare">{formatPrice(product.compareAtPrice)}</del>}
          </div>
          {product.description ? <p className="product-info-description">{product.description}</p> : <p className="product-info-description muted">No description available.</p>}
          <dl className="product-info-details">
            {product.categoryName && <><dt>Category</dt><dd>{product.categoryName}{product.subcategoryName ? ` / ${product.subcategoryName}` : ''}</dd></>}
            {product.sku && <><dt>SKU</dt><dd>{product.sku}</dd></>}
            {typeof product.stock === 'number' && <><dt>Stock</dt><dd>{product.stock}</dd></>}
            {product.color && <><dt>Color</dt><dd>{product.color}</dd></>}
            {weightOptions.length > 0 && <><dt>Available weights</dt><dd>{weightOptions.join(', ')} lb</dd></>}
            {product.material && <><dt>Material</dt><dd>{product.material}</dd></>}
            {product.coverstock && <><dt>Coverstock</dt><dd>{product.coverstock}</dd></>}
            {product.core && <><dt>Core</dt><dd>{product.core}</dd></>}
            {product.finish && <><dt>Finish</dt><dd>{product.finish}</dd></>}
            {product.rg && <><dt>RG</dt><dd>{String(product.rg)}</dd></>}
            {product.differential && <><dt>Differential</dt><dd>{String(product.differential)}</dd></>}
            {product.flarePotential && <><dt>Flare potential</dt><dd>{product.flarePotential}</dd></>}
            {product.hookPotential && <><dt>Hook potential</dt><dd>{product.hookPotential}</dd></>}
            {product.lengthRating && <><dt>Length</dt><dd>{product.lengthRating}</dd></>}
            {product.condition && <><dt>Lane condition</dt><dd>{product.condition}</dd></>}
            {extraDetails.map(([label, value]) => <React.Fragment key={label}><dt>{label}</dt><dd>{value}</dd></React.Fragment>)}
          </dl>
          {priceOptions.length > 0 && <div className="product-info-weight-prices"><h3>Price by weight</h3><ul>{priceOptions.map((item) => <li key={String(item.weight)}><span>{item.weight} lb</span><strong>{formatPrice(item.price)}</strong></li>)}</ul></div>}
        </div>
      </>}
    </div>
  </div>;
}

function CatalogSection({ title, eyebrow, products, setCart, sale, showViewAll = true, showSort = false, quickBuySelection, onQuickBuyToggle, onQuickBuyWeightChange, onMoreInfo }) {
  const [sortBy, setSortBy] = useState('featured');
  if (!products?.length) return null;
  const sortedProducts = sortProducts(products, sortBy);
  return <section className="catalog"><div className="section-title"><div><span>{eyebrow}</span><h2>{title}</h2></div><div className="catalog-heading-actions">{showSort && <ProductSort value={sortBy} onChange={setSortBy} />}{showViewAll && <button>VIEW ALL <ChevronRight/></button>}</div></div><ProductGrid products={sortedProducts} sourceProducts={products} sortKey={sortBy} renderProduct={(product) => <ProductCard key={product._id} product={product} sale={sale} add={() => setCart((value) => value + 1)} quickBuyItem={quickBuySelection[product._id]} onQuickBuyToggle={onQuickBuyToggle} onQuickBuyWeightChange={onQuickBuyWeightChange} onMoreInfo={onMoreInfo} />} /></section>;
}

export default function Storefront({ setCart, cartCount, quickBuySelection, onQuickBuyToggle, onQuickBuyWeightChange, onQuickBuy, onClearQuickBuy }) {
  const [slide, setSlide] = useState(0);
  const [search, setSearch] = useState('');
  const [data, setData] = useState({ homepage: [], newArrivals: [], featured: [], bestSellers: [], accessories: [], balls: [], shoes: [], bags: [], brands: [], categories: [] });
  const [catalog, setCatalog] = useState([]);
  const [searchResults, setSearchResults] = useState([]);
  const [settings, setSettings] = useState({ phone: '', email: '', address: '', aboutText: defaultAboutText, footerText: '' });
  const [infoProductId, setInfoProductId] = useState('');

  useEffect(() => {
    Promise.all([fetch(apiUrl('/api/public/homepage')), fetch(apiUrl('/api/catalog')), fetch(apiUrl('/api/public/settings'))]).then(async ([homeResponse, catalogResponse, settingsResponse]) => {
      if (homeResponse.ok) setData(await homeResponse.json());
      if (catalogResponse.ok) setCatalog(await catalogResponse.json());
      if (settingsResponse.ok) setSettings(await settingsResponse.json());
    }).catch(() => {});
  }, []);

  useEffect(() => {
    if (!search) {
      setSearchResults([]);
      return;
    }
    const timeout = setTimeout(() => fetch(apiUrl(`/api/catalog?search=${encodeURIComponent(search)}`)).then((response) => response.ok ? response.json() : []).then(setSearchResults).catch(() => {}), 250);
    return () => clearTimeout(timeout);
  }, [search]);

  const homeSection = (key) => data.homepage.find((section) => section.key === key);
  const promotionSection = homeSection('promotions');
  const promotionUrl = String(promotionSection?.buttonUrl || '').trim();
  const externalPromotionUrl = /^https?:\/\//i.test(promotionUrl);
  const promotionHref = promotionUrl
    ? (externalPromotionUrl || promotionUrl.startsWith('#') ? promotionUrl : `#${promotionUrl}`)
    : '';
  const slides = [
    homeSection('hero') || { title: 'EVERYTHING BOWLERS NEED.', subtitle: 'Shop the latest bowling balls, shoes and bags.', buttonText: 'SHOP NOW', imageUrl: '' },
    { title: 'DOMINATE THE LANES.', subtitle: 'Premium performance gear for every style.', buttonText: 'SHOP BALLS', imageUrl: '' },
  ];
  const heroEnabled = homeSection('hero')?.enabled !== false;

  return <><Header cart={cartCount} onSearch={setSearch} search={search} categories={data.categories} /><main>
    {heroEnabled && <section className="hero"><div className="hero-copy"><span>NEW SEASON COLLECTION</span><h1>{slides[slide].title}</h1><p>{slides[slide].subtitle}</p><button onClick={() => { if (slides[slide].buttonUrl) location.hash = slides[slide].buttonUrl; }}>{slides[slide].buttonText || 'SHOP NOW'} <ChevronRight/></button></div>{slides[slide].imageUrl ? <div className="hero-orbit"><img className="hero-banner-image" src={slides[slide].imageUrl} alt={slides[slide].title}/></div> : <div className="hero-orbit"><div className="giant-ball"><div className="ball-holes"><i/><i/><i/></div></div></div>}<button className="slider prev" onClick={() => setSlide(slide ? 0 : 1)}><ChevronLeft/></button><button className="slider next" onClick={() => setSlide(slide ? 0 : 1)}><ChevronRight/></button></section>}
    <section className="trust"><span><Truck/> FAST, INSURED SHIPPING</span><span><ShieldCheck/> 100% FACTORY FIRST QUALITY</span><span><Star/> PBA & PWBA TRUSTED</span></section>
    {search && <CatalogSection title="Search results" eyebrow="STORE SEARCH" products={searchResults} setCart={setCart} showViewAll={false} showSort quickBuySelection={quickBuySelection} onQuickBuyToggle={onQuickBuyToggle} onQuickBuyWeightChange={onQuickBuyWeightChange} onMoreInfo={(product) => setInfoProductId(product._id)} />}
    {!search && <CatalogSection title="SHOP ALL PRODUCTS" eyebrow="ALL PUBLISHED PRODUCTS" products={catalog} setCart={setCart} showViewAll={false} showSort quickBuySelection={quickBuySelection} onQuickBuyToggle={onQuickBuyToggle} onQuickBuyWeightChange={onQuickBuyWeightChange} onMoreInfo={(product) => setInfoProductId(product._id)} />}
    {homeSection('categories')?.enabled !== false && data.categories.length > 0 && <section className="catalog category-section"><div className="section-title"><div><span>{homeSection('categories')?.subtitle || 'EXPLORE THE PRO SHOP'}</span><h2>{homeSection('categories')?.title || 'SHOP BY CATEGORY'}</h2></div></div><div className="category-grid">{data.categories.filter((category) => !category.parent).map((category) => <button key={category._id} onClick={() => { location.hash = `#category/${encodeURIComponent(category.name)}`; }}><div>{category.imageUrl ? <img src={category.imageUrl} alt=""/> : <span>{category.name.slice(0,1)}</span>}</div><strong>{category.name}</strong></button>)}</div></section>}
    {homeSection('newArrivals')?.enabled !== false && <CatalogSection title={homeSection('newArrivals')?.title || 'NEW ARRIVALS'} eyebrow={homeSection('newArrivals')?.subtitle || 'JUST LANDED'} products={data.newArrivals} setCart={setCart} quickBuySelection={quickBuySelection} onQuickBuyToggle={onQuickBuyToggle} onQuickBuyWeightChange={onQuickBuyWeightChange} onMoreInfo={(product) => setInfoProductId(product._id)} />}
    {homeSection('featured')?.enabled !== false && <CatalogSection title={homeSection('featured')?.title || 'FEATURED BOWLING BALLS'} eyebrow="PRO SHOP PICKS" products={data.featured.length ? data.featured : data.balls} setCart={setCart} quickBuySelection={quickBuySelection} onQuickBuyToggle={onQuickBuyToggle} onQuickBuyWeightChange={onQuickBuyWeightChange} onMoreInfo={(product) => setInfoProductId(product._id)} />}
    {homeSection('brands')?.enabled !== false && data.brands.length > 0 && <section className="catalog brand-section"><div className="section-title"><div><span>TOP MANUFACTURERS</span><h2>{homeSection('brands')?.title || 'SHOP BY BRAND'}</h2></div></div><div className="brand-grid">{data.brands.map((brand) => <button key={brand._id} onClick={() => { location.hash = `#brand/${encodeURIComponent(brand.name)}`; }}><span className="taxonomy-mark">{brand.logoUrl ? <img src={brand.logoUrl} alt=""/> : <span>{brand.name.slice(0,1)}</span>}</span><strong>{brand.name}</strong></button>)}</div></section>}
    {homeSection('accessories')?.enabled !== false && <CatalogSection title={homeSection('accessories')?.title || 'BOWLING ACCESSORIES'} eyebrow="COMPLETE YOUR GAME" products={data.accessories} setCart={setCart} quickBuySelection={quickBuySelection} onQuickBuyToggle={onQuickBuyToggle} onQuickBuyWeightChange={onQuickBuyWeightChange} onMoreInfo={(product) => setInfoProductId(product._id)} />}
    {promotionSection?.enabled !== false && <section className="promo">
      <div className="promo-content">
        <span>{promotionSection?.subtitle || 'MEMBER EXCLUSIVE'}</span>
        <h2>{promotionSection?.title || <>ENJOY ADDED SAVINGS<br />AND FREE SHIPPING</>}</h2>
        {promotionHref && <a className="promo-button" href={promotionHref} target={externalPromotionUrl ? '_blank' : undefined} rel={externalPromotionUrl ? 'noopener noreferrer' : undefined}>{promotionSection?.buttonText || 'EXPLORE MEMBERSHIP'}</a>}
      </div>
      {promotionSection?.imageUrl
        ? <img className="promo-image promo-art" src={promotionSection.imageUrl} alt={promotionSection.title || 'Promotion'} />
        : <div className="lane-art promo-art" aria-hidden="true">🎳</div>}
    </section>}
    {homeSection('bestSellers')?.enabled !== false && <CatalogSection title={homeSection('bestSellers')?.title || 'BEST SELLERS'} eyebrow="MOST POPULAR" products={data.bestSellers} setCart={setCart} sale quickBuySelection={quickBuySelection} onQuickBuyToggle={onQuickBuyToggle} onQuickBuyWeightChange={onQuickBuyWeightChange} onMoreInfo={(product) => setInfoProductId(product._id)} />}
    {homeSection('bowlingShoes')?.enabled !== false && <CatalogSection title={homeSection('bowlingShoes')?.title || 'BOWLING SHOES'} eyebrow={homeSection('bowlingShoes')?.subtitle || 'FOOTWEAR'} products={data.shoes} setCart={setCart} quickBuySelection={quickBuySelection} onQuickBuyToggle={onQuickBuyToggle} onQuickBuyWeightChange={onQuickBuyWeightChange} onMoreInfo={(product) => setInfoProductId(product._id)} />}
    {homeSection('bowlingBags')?.enabled !== false && <CatalogSection title={homeSection('bowlingBags')?.title || 'BOWLING BAGS'} eyebrow={homeSection('bowlingBags')?.subtitle || 'GEAR STORAGE'} products={data.bags} setCart={setCart} quickBuySelection={quickBuySelection} onQuickBuyToggle={onQuickBuyToggle} onQuickBuyWeightChange={onQuickBuyWeightChange} onMoreInfo={(product) => setInfoProductId(product._id)} />}
    <AboutSection text={settings.aboutText || defaultAboutText} />
    <ReviewsSection />
  </main><Footer settings={settings} /><QuickBuyBar selection={quickBuySelection} onBuy={onQuickBuy} onClear={onClearQuickBuy} />{infoProductId && <ProductInfoModal productId={infoProductId} onClose={() => setInfoProductId('')} />}</>;
}

function Footer({ settings }) {
  return <footer>
    <div className="footer-brand"><SiteLogo className="footer-logo" /><h3>FOR THE LOVE OF BOWLING</h3><p>100% Factory First Quality Products. No Seconds or Blems.</p></div>
    <div>
      <h4>SHOP</h4>
      <p>Bowling Balls</p>
      <p>Bowling Shoes</p>
      <p>Bowling Bags</p>
      <p>Accessories</p>
    </div>
    <div>
      <h4>HELP</h4>
      <a href="#help/shipping">Shipping Information</a>
      <a href="#help/returns">Returns &amp; Exchanges</a>
      <a href="#help/protection">Protection Plans</a>
    </div>
    <div>
      <h4>CONTACT US</h4>
      {settings.phone && <a className="footer-contact-link" href={`tel:${settings.phone.replace(/[^\d+]/g, '')}`}><Phone/> {settings.phone}</a>}
      {settings.email && <a className="footer-contact-link" href={`mailto:${settings.email}`}><Mail/> {settings.email}</a>}
      {settings.address && <p className="footer-contact-address"><MapPin/> {settings.address}</p>}
      {!settings.phone && !settings.email && !settings.address && <p className="footer-contact-address">Contact information will be available soon.</p>}
      <h4 className="footer-subhead">SHIPPING</h4>
      <p className="footer-shipping-note"><Truck /> Free shipping in USA</p>
      <div className="social"><a href="https://www.facebook.com" target="_blank" rel="noreferrer">FB</a><a href="https://www.instagram.com" target="_blank" rel="noreferrer">IG</a><a href="https://www.youtube.com" target="_blank" rel="noreferrer">YT</a></div>
    </div>
    <div className="copyright">{settings.footerText || defaultFooterText}</div>
  </footer>;
}

function AboutSection({ text }) {
  const paragraphs = String(text || defaultAboutText).split(/\n\s*\n/).map((paragraph) => paragraph.trim()).filter(Boolean);
  return <section className="about-section" id="about-us" aria-labelledby="about-us-heading">
    <div className="about-section-inner">
      <span>ABOUT BOWLERX</span>
      <h2 id="about-us-heading">ABOUT US</h2>
      <div className="about-section-copy">{paragraphs.map((paragraph, index) => <p key={index}>{paragraph}</p>)}</div>
    </div>
  </section>;
}

export function HelpPage({ topic }) {
  const [settings, setSettings] = useState({ phone: '', email: '', address: '' });
  useEffect(() => {
    fetch(apiUrl('/api/homepage')).then((response) => response.ok ? response.json() : null).then((data) => {
      const next = data?.settings || {};
      setSettings({ phone: next.phone || '', email: next.email || '', address: next.address || '' });
    }).catch(() => {});
  }, []);

  const pages = {
    shipping: {
      title: 'Shipping Information',
      intro: 'We work to get your bowling gear to you quickly and safely.',
      items: [
        'Free shipping in USA on all eligible orders.',
        'For orders outside the United States, shipping fees are calculated after you complete your shipping address at checkout.',
        'Delivery times may vary by destination, product availability, and carrier schedules.',
        'After placing your order, copy your order code and keep it handy so our team can assist you quickly with shipping or payment questions.',
      ],
    },
    returns: {
      title: 'Returns & Exchanges',
      intro: 'We want you to be confident in every purchase from BowlersX.',
      items: [
        'If you need help with a return or exchange, contact our team with your order code and details about the item.',
        'Products should be in their original condition unless there is a defect or fulfillment issue.',
        'Return and exchange eligibility may vary by product type and condition; our team will guide you through the best next steps.',
        'For the fastest support, include photos or a short description of the issue when you reach out.',
      ],
    },
    contact: {
      title: 'Contact Us',
      intro: 'Need help with an order, shipping, or product information? We are here to help.',
      items: [
        'When contacting us about an order, please include your copied order code so we can locate it quickly.',
        settings.phone ? `Phone: ${settings.phone}` : 'Phone support details will appear here when available.',
        settings.email ? `Email: ${settings.email}` : 'Email support details will appear here when available.',
        settings.address ? `Address: ${settings.address}` : 'Store address details will appear here when available.',
      ],
    },
    protection: {
      title: 'Protection Plans',
      intro: 'Protect your bowling equipment and shop with confidence.',
      items: [
        'Protection plan availability and coverage details may vary by product.',
        'If a protection plan is offered for your item, review the plan terms shown with the product or ask our team before placing your order.',
        'For questions about coverage, claims, or eligibility, contact us with your product details and order code.',
        'We can help you choose the right option for your bowling ball, shoes, bag, or accessories.',
      ],
    },
  };

  const page = pages[topic] || pages.shipping;
  return (
    <main className="help-page">
      <div className="help-page-shell">
        <button className="back-button" onClick={() => { location.hash = ''; }}>← Back to store</button>
        <span className="help-page-eyebrow">BOWLERSX HELP</span>
        <h1>{page.title}</h1>
        <p className="help-page-intro">{page.intro}</p>
        <div className="help-page-card">
          <ul>
            {page.items.map((item) => <li key={item}>{item}</li>)}
          </ul>
        </div>
        {topic === 'shipping' && <p className="help-page-highlight"><Truck /> Free shipping in USA. Shipping fees for other countries are calculated after you complete your shipping address.</p>}
        <div className="help-page-links">
          <a href="#help/shipping">Shipping Information</a>
          <a href="#help/returns">Returns &amp; Exchanges</a>
          <a href="#help/contact">Contact Us</a>
          <a href="#help/protection">Protection Plans</a>
        </div>
      </div>
    </main>
  );
}
