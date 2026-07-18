import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Navbar } from '../../../components/navigation/Navbar';
import { Button } from '../../../components/ui/Button';
import { Badge } from '../../../components/ui/Badge';
import { Spinner } from '../../../components/ui/Spinner';
import { axiosClient } from '../../../services/api/axiosClient';
import { getImageUrl, handleImageError } from '../../../utils/imageUtils';
import {
  SlidersHorizontal,
  Package,
  ChevronLeft,
  ChevronRight,
  Heart,
  ShoppingCart
} from 'lucide-react';

// Pricing resolver helper containing complete rate sheets for dynamic card rendering
const resolveCatalogPrice = (sku) => {
  const priceMap = {
    'SKU-SOFA-EMERALD-3S': { hourly: 99, daily: 499, weekly: 1999, monthly: 1499, defaultPeriod: 'monthly' },
    'SKU-CHAIR-EXEC-MESH': { hourly: 25, daily: 199, weekly: 899, monthly: 2999, defaultPeriod: 'daily' },
    'SKU-CAM-CANON-4K': { hourly: 99, daily: 899, weekly: 3999, monthly: 11999, defaultPeriod: 'daily' },
    'SKU-SPK-JBL-2000W': { hourly: 120, daily: 1200, weekly: 4900, monthly: 15999, defaultPeriod: 'daily' },
    'SKU-TV-SAM-55': { hourly: 50, daily: 499, weekly: 1999, monthly: 5999, defaultPeriod: 'daily' },
    'SKU-PS5-DUAL-BUNDLE': { hourly: 120, daily: 599, weekly: 2499, monthly: 7999, defaultPeriod: 'hourly' }
  };
  return priceMap[sku] || { hourly: 50, daily: 499, weekly: 1999, monthly: 5999, defaultPeriod: 'daily' };
};

export function ProductCatalogPage() {
  const navigate = useNavigate();
  const [products, setProducts] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedBrand, setSelectedBrand] = useState('ALL');
  const [selectedColor, setSelectedColor] = useState('ALL');
  
  // Rate limits filters
  const [selectedPeriod, setSelectedPeriod] = useState('ALL'); // ALL, HOURLY, DAILY, WEEKLY, MONTHLY
  const [priceRange, setPriceRange] = useState(5000);
  
  const [activeVariantMap, setActiveVariantMap] = useState({});

  const fetchProducts = async () => {
    try {
      setIsLoading(true);
      const res = await axiosClient.get('/products');
      const prodList = res.data || res || [];
      setProducts(prodList);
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

  // Get dynamic range slider parameters based on selected rate period
  const sliderConfig = useMemo(() => {
    switch (selectedPeriod) {
      case 'HOURLY':
        return { min: 10, max: 500, step: 5, defaultVal: 200, label: '/ hr' };
      case 'DAILY':
        return { min: 50, max: 2000, step: 25, defaultVal: 1000, label: '/ day' };
      case 'WEEKLY':
        return { min: 200, max: 8000, step: 100, defaultVal: 4000, label: '/ week' };
      case 'MONTHLY':
        return { min: 500, max: 20000, step: 250, defaultVal: 10000, label: '/ month' };
      default:
        return { min: 50, max: 15000, step: 100, defaultVal: 5000, label: ' (Any Unit)' };
    }
  }, [selectedPeriod]);

  // Adjust price range slider value if it falls outside the active configuration range
  useEffect(() => {
    setPriceRange(sliderConfig.defaultVal);
  }, [selectedPeriod, sliderConfig]);

  // Filter products matching search keyword, variant brand, variant color, and selected rate period
  const filteredProducts = useMemo(() => {
    return products.filter(item => {
      const activeVariant = activeVariantMap[item.id] || item.variants?.[0] || {};
      const rates = resolveCatalogPrice(activeVariant.sku);
      
      // Determine what rate to filter against
      let currentPrice = 0;
      if (selectedPeriod === 'HOURLY') currentPrice = rates.hourly;
      else if (selectedPeriod === 'DAILY') currentPrice = rates.daily;
      else if (selectedPeriod === 'WEEKLY') currentPrice = rates.weekly;
      else if (selectedPeriod === 'MONTHLY') currentPrice = rates.monthly;
      else {
        // Fallback to default period configured for the item
        const defCode = rates.defaultPeriod;
        if (defCode === 'hourly') currentPrice = rates.hourly;
        else if (defCode === 'weekly') currentPrice = rates.weekly;
        else if (defCode === 'monthly') currentPrice = rates.monthly;
        else currentPrice = rates.daily;
      }

      // 1. Search criteria
      const matchesSearch = item.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
                            (activeVariant.sku && activeVariant.sku.toLowerCase().includes(searchTerm.toLowerCase()));

      // 2. Brand criteria
      const matchesBrand = selectedBrand === 'ALL' || 
                           (activeVariant.brand && activeVariant.brand.toLowerCase() === selectedBrand.toLowerCase());

      // 3. Color criteria
      const matchesColor = selectedColor === 'ALL' || 
                           (activeVariant.color && activeVariant.color.toLowerCase().includes(selectedColor.toLowerCase()));

      // 4. Max price criteria
      const matchesPrice = currentPrice <= priceRange;

      return matchesSearch && matchesBrand && matchesColor && matchesPrice;
    });
  }, [products, searchTerm, selectedBrand, selectedColor, selectedPeriod, priceRange, activeVariantMap]);

  return (
    <div className="min-h-screen bg-neutral-50 text-neutral-900 font-medium">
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
                onClick={() => { setSelectedBrand('ALL'); setSelectedColor('ALL'); setSelectedPeriod('ALL'); }}
                className="text-[11px] text-neutral-500 hover:text-neutral-900 font-bold"
              >
                Reset All
              </button>
            </div>

            {/* Brand Filter */}
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-neutral-700">Brand</label>
              <select
                value={selectedBrand}
                onChange={(e) => setSelectedBrand(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-neutral-200 rounded-lg bg-white text-neutral-900 focus:outline-none focus:ring-2 focus:ring-neutral-900 font-semibold"
              >
                <option value="ALL">All Brands</option>
                <option value="IKEA">IKEA</option>
                <option value="Samsung">Samsung</option>
                <option value="DeWalt">DeWalt</option>
                <option value="Sony">Sony</option>
                <option value="Canon">Canon</option>
                <option value="JBL">JBL</option>
                <option value="Herman Miller">Herman Miller</option>
              </select>
            </div>

            {/* Color Swatch Selector */}
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-neutral-700">Color Swatch</label>
              <div className="flex flex-wrap gap-1.5 pt-0.5">
                {['ALL', 'Emerald Green', 'Black', 'White', 'Grey', 'Mustard'].map((colorName) => (
                  <button
                    key={colorName}
                    onClick={() => setSelectedColor(colorName)}
                    className={`px-2.5 py-1 rounded-md text-[10px] font-bold border transition-all ${
                      selectedColor === colorName
                        ? 'bg-neutral-900 text-white border-neutral-900'
                        : 'bg-neutral-50 border-neutral-200 text-neutral-600 hover:bg-neutral-100'
                    }`}
                  >
                    {colorName}
                  </button>
                ))}
              </div>
            </div>

            {/* Rate Unit Duration Selector */}
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-neutral-700">Rental Rate Unit</label>
              <select
                value={selectedPeriod}
                onChange={(e) => setSelectedPeriod(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-neutral-200 rounded-lg bg-white text-neutral-900 focus:outline-none focus:ring-2 focus:ring-neutral-900 font-semibold"
              >
                <option value="ALL">All Price Units (Default)</option>
                <option value="HOURLY">Hourly Pricing</option>
                <option value="DAILY">Daily Pricing</option>
                <option value="WEEKLY">Weekly Pricing</option>
                <option value="MONTHLY">Monthly Pricing</option>
              </select>
            </div>

            {/* Price Range */}
            <div className="space-y-1.5 pt-1">
              <div className="flex justify-between text-xs text-neutral-600 font-medium">
                <span>Max Rate Limit</span>
                <span className="font-extrabold text-neutral-950">₹{priceRange}{sliderConfig.label}</span>
              </div>
              <input
                type="range"
                min={sliderConfig.min}
                max={sliderConfig.max}
                step={sliderConfig.step}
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
                <p className="text-xs text-neutral-500">There are no matching products in the database. Try adjusting your filter settings.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {filteredProducts.map((product) => {
                  const activeVariant = activeVariantMap[product.id] || product.variants?.[0] || {};
                  
                  // Image resolution
                  const rawImgUrl = activeVariant.images?.[0]?.imageUrl || product.primaryImageUrl;
                  const displayImgUrl = getImageUrl(rawImgUrl);
                  
                  // Rate resolution
                  const rates = resolveCatalogPrice(activeVariant.sku);
                  
                  let displayPrice = 0;
                  let displayPeriod = '';
                  
                  if (selectedPeriod === 'HOURLY') {
                    displayPrice = rates.hourly;
                    displayPeriod = 'hour';
                  } else if (selectedPeriod === 'DAILY') {
                    displayPrice = rates.daily;
                    displayPeriod = 'day';
                  } else if (selectedPeriod === 'WEEKLY') {
                    displayPrice = rates.weekly;
                    displayPeriod = 'week';
                  } else if (selectedPeriod === 'MONTHLY') {
                    displayPrice = rates.monthly;
                    displayPeriod = 'month';
                  } else {
                    // Default view based on seeded values
                    const defCode = rates.defaultPeriod;
                    if (defCode === 'hourly') {
                      displayPrice = rates.hourly;
                      displayPeriod = 'hour';
                    } else if (defCode === 'weekly') {
                      displayPrice = rates.weekly;
                      displayPeriod = 'week';
                    } else if (defCode === 'monthly') {
                      displayPrice = rates.monthly;
                      displayPeriod = 'month';
                    } else {
                      displayPrice = rates.daily;
                      displayPeriod = 'day';
                    }
                  }

                  return (
                    <div
                      key={product.id}
                      onClick={() => navigate(`/products/${product.id}`)}
                      className="bg-white border border-neutral-200 rounded-xl overflow-hidden cursor-pointer group flex flex-col justify-between hover:shadow-md transition-all"
                    >
                      {/* Image Area */}
                      <div className="relative aspect-video bg-neutral-100 overflow-hidden">
                        <img
                          src={displayImgUrl}
                          onError={handleImageError}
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
                          <div className="flex items-center justify-between text-[11px] text-neutral-500 font-bold mb-1">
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
                            <span className="text-sm font-black text-neutral-900">₹{displayPrice}</span>
                            <span className="text-[10px] text-neutral-500 font-bold"> / per {displayPeriod}</span>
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
