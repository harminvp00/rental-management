import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Navbar } from '../../../components/navigation/Navbar';
import { Button } from '../../../components/ui/Button';
import { Badge } from '../../../components/ui/Badge';
import { Spinner } from '../../../components/ui/Spinner';
import { axiosClient } from '../../../services/api/axiosClient';
import {
  SlidersHorizontal,
  Package,
  ChevronLeft,
  ChevronRight,
  Heart,
  ShoppingCart
} from 'lucide-react';

export function ProductCatalogPage() {
  const navigate = useNavigate();
  const [products, setProducts] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedBrand, setSelectedBrand] = useState('ALL');
  const [selectedDuration, setSelectedDuration] = useState('ALL');
  const [selectedColor, setSelectedColor] = useState('ALL');
  const [priceRange, setPriceRange] = useState(10000);
  const [activeVariantMap, setActiveVariantMap] = useState({});

  const fetchProducts = async () => {
    try {
      setIsLoading(true);
      const res = await axiosClient.get('/products');
      if (res.data && res.data.length > 0) {
        setProducts(res.data);
      } else {
        setProducts([]);
      }
    } catch (err) {
      setProducts([]);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchProducts();
  }, []);

  const handleSelectVariant = (productId, variant) => {
    setActiveVariantMap(prev => ({
      ...prev,
      [productId]: variant
    }));
  };

  const filteredProducts = products.filter(item => {
    const matchesSearch = item.name.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesBrand = selectedBrand === 'ALL' || item.brand === selectedBrand;
    return matchesSearch && matchesBrand;
  });

  return (
    <div className="min-h-screen bg-neutral-50 text-neutral-900">
      <Navbar onSearchChange={setSearchTerm} searchTerm={searchTerm} />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        
        {/* Title */}
        <div>
          <h1 className="text-2xl font-bold text-neutral-900 tracking-tight">Products & Equipment Catalog</h1>
          <p className="text-xs text-neutral-500">Rent high-quality furniture, electronics, and office equipment online</p>
        </div>

        {/* Catalog Main Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 items-start">
          
          {/* Sidebar Filters */}
          <aside className="bg-white border border-neutral-200 rounded-xl p-5 space-y-5 shadow-xs lg:sticky lg:top-20">
            <div className="flex items-center justify-between pb-3 border-b border-neutral-200">
              <span className="text-xs font-bold text-neutral-900 uppercase tracking-wider flex items-center gap-1.5">
                <SlidersHorizontal size={14} /> Filter Options
              </span>
              <button
                onClick={() => { setSelectedBrand('ALL'); setSelectedDuration('ALL'); setSelectedColor('ALL'); setPriceRange(10000); }}
                className="text-[11px] text-neutral-500 hover:text-neutral-900 font-semibold"
              >
                Reset
              </button>
            </div>

            {/* Brand Filter */}
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-neutral-700">Brand</label>
              <select
                value={selectedBrand}
                onChange={(e) => setSelectedBrand(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-neutral-200 rounded-lg bg-white text-neutral-900 focus:outline-none focus:ring-2 focus:ring-neutral-900"
              >
                <option value="ALL">All Brands</option>
                <option value="IKEA">IKEA</option>
                <option value="Samsung">Samsung</option>
                <option value="DeWalt">DeWalt</option>
                <option value="Sony">Sony</option>
              </select>
            </div>

            {/* Color Swatch */}
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-neutral-700">Color Swatch</label>
              <div className="flex items-center gap-2 flex-wrap pt-0.5">
                {['#1e40af', '#d97706', '#059669', '#e11d48', '#475569', '#f8fafc'].map((hex) => (
                  <button
                    key={hex}
                    onClick={() => setSelectedColor(selectedColor === hex ? 'ALL' : hex)}
                    style={{ backgroundColor: hex }}
                    className={`w-5 h-5 rounded-full border border-neutral-300 transition-all ${
                      selectedColor === hex ? 'ring-2 ring-neutral-900 scale-110' : 'hover:scale-105'
                    }`}
                  />
                ))}
              </div>
            </div>

            {/* Duration */}
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-neutral-700">Duration Plan</label>
              <select
                value={selectedDuration}
                onChange={(e) => setSelectedDuration(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-neutral-200 rounded-lg bg-white text-neutral-900 focus:outline-none focus:ring-2 focus:ring-neutral-900"
              >
                <option value="ALL">All Durations</option>
                <option value="1 Month">1 Month</option>
                <option value="6 Month">6 Month</option>
                <option value="1 Year">1 Year</option>
              </select>
            </div>

            {/* Price Range */}
            <div className="space-y-1.5 pt-1">
              <div className="flex justify-between text-xs text-neutral-600 font-medium">
                <span>Max Rate</span>
                <span className="font-bold text-neutral-900">₹{priceRange}</span>
              </div>
              <input
                type="range"
                min="50"
                max="10000"
                value={priceRange}
                onChange={(e) => setPriceRange(Number(e.target.value))}
                className="w-full accent-neutral-900 h-1.5 bg-neutral-200 rounded-lg cursor-pointer"
              />
            </div>
          </aside>

          {/* Product Cards Grid */}
          <div className="lg:col-span-3 space-y-6">
            
            {isLoading ? (
              <Spinner size="lg" />
            ) : filteredProducts.length === 0 ? (
              <div className="bg-white border border-neutral-200 rounded-xl p-12 text-center text-neutral-500 space-y-2">
                <Package size={36} className="mx-auto text-neutral-400" />
                <p className="text-sm font-bold text-neutral-900">No Rental Products Found</p>
                <p className="text-xs text-neutral-500">There are no matching products in the database. Please try another search term or filter.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {filteredProducts.map((product) => {
                  const activeVariant = activeVariantMap[product.id] || product.variants?.[0] || {};
                  const currentImage = activeVariant.images?.[0]?.imageUrl || activeVariant.image || product.primaryImageUrl || 'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?w=600&auto=format&fit=crop';
                  const currentPrice = activeVariant.priceListItems?.[0]?.price || activeVariant.price || 499;
                  const currentPeriod = activeVariant.priceListItems?.[0]?.rentalPeriod?.code?.toLowerCase() || activeVariant.period || 'day';

                  return (
                    <div
                      key={product.id}
                      onClick={() => navigate(`/products/${product.id}`)}
                      className="bg-white border border-neutral-200 rounded-xl overflow-hidden cursor-pointer group flex flex-col justify-between hover:shadow-md transition-all"
                    >
                      {/* Image Area */}
                      <div className="relative aspect-video bg-neutral-100 overflow-hidden">
                        <img
                          src={currentImage}
                          alt={product.name}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                        />
                        <button
                          onClick={(e) => { e.stopPropagation(); }}
                          className="absolute top-2 right-2 p-1.5 rounded-lg bg-white/90 backdrop-blur-md text-neutral-600 hover:text-red-600 shadow-xs"
                        >
                          <Heart size={16} />
                        </button>
                      </div>

                      {/* Info */}
                      <div className="p-4 space-y-3 flex-1 flex flex-col justify-between">
                        <div>
                          <div className="flex items-center justify-between text-[11px] text-neutral-500 font-semibold mb-1">
                            <span>{activeVariant.brand || 'Enterprise'}</span>
                            <Badge variant="neutral">{product.categoryName || 'Product'}</Badge>
                          </div>
                          <h3 className="text-xs font-bold text-neutral-900 line-clamp-2 group-hover:text-neutral-700">
                            {product.name}
                          </h3>
                        </div>

                        {/* Variant Swatches */}
                        {product.variants && product.variants.length > 1 && (
                          <div className="flex items-center gap-1 pt-1" onClick={(e) => e.stopPropagation()}>
                            {product.variants.map((v) => (
                              <button
                                key={v.id}
                                onClick={() => handleSelectVariant(product.id, v)}
                                style={{ backgroundColor: v.color || '#e5e5e5' }}
                                className={`w-3.5 h-3.5 rounded-sm border border-neutral-300 ${
                                  activeVariant.id === v.id ? 'ring-2 ring-neutral-900' : ''
                                }`}
                              />
                            ))}
                          </div>
                        )}

                        {/* Price & Action */}
                        <div className="flex items-center justify-between pt-3 border-t border-neutral-100">
                          <div>
                            <span className="text-base font-extrabold text-neutral-900">₹{currentPrice}</span>
                            <span className="text-[11px] text-neutral-500 font-medium"> / per {currentPeriod}</span>
                          </div>
                          <Button size="sm" variant="secondary" icon={ShoppingCart} onClick={(e) => { e.stopPropagation(); navigate(`/products/${product.id}`); }}>
                            Rent
                          </Button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Pagination */}
            {filteredProducts.length > 0 && (
              <div className="flex items-center justify-center gap-2 pt-4">
                <Button size="sm" variant="secondary" icon={ChevronLeft} disabled>Prev</Button>
                <span className="px-3 py-1 rounded-lg bg-neutral-900 text-white font-bold text-xs">1</span>
                <Button size="sm" variant="secondary" icon={ChevronRight} disabled>Next</Button>
              </div>
            )}

          </div>

        </div>
      </main>
    </div>
  );
}
