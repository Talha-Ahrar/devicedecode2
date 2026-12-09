'use client';

import { useState, useEffect, useRef } from 'react';
import { toast, Toaster } from 'react-hot-toast';
import { COUNTRIES } from '@/lib/countries';

const ITEMS_PER_PAGE = 8;
const MAX_IMAGE_SIZE = 250 * 1024; // 250KB

// Image dimensions
const MOBILE_DIMENSIONS = { width: 800, height: 600, aspect: 4/3 };
const DESKTOP_DIMENSIONS = { width: 1200, height: 600, aspect: 2/1 };

// Custom Image Cropper Component
function ImageCropper({ imageSrc, aspectRatio, onCrop, onCancel, targetDimensions }) {
  const canvasRef = useRef(null);
  const [crop, setCrop] = useState({ x: 0, y: 0, width: 300, height: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [isResizing, setIsResizing] = useState(false);
  const [resizeHandle, setResizeHandle] = useState(null);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [imageLoaded, setImageLoaded] = useState(false);
  const [scale, setScale] = useState(1);
  const imageRef = useRef(null);
  const containerRef = useRef(null);

  useEffect(() => {
    const img = new Image();
    img.onload = () => {
      imageRef.current = img;
      setImageLoaded(true);
      
      // Calculate initial crop centered in the image
      const cropWidth = Math.min(img.width * 0.7, 500);
      const cropHeight = cropWidth / aspectRatio;
      
      setCrop({
        x: (img.width - cropWidth) / 2,
        y: (img.height - cropHeight) / 2,
        width: cropWidth,
        height: cropHeight
      });
    };
    img.src = imageSrc;
  }, [imageSrc, aspectRatio]);

  useEffect(() => {
    if (!imageLoaded || !canvasRef.current) return;
    
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    const img = imageRef.current;
    
    // Clear canvas
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    // Calculate scale to fit image in canvas
    const maxWidth = canvas.width - 40;
    const maxHeight = canvas.height - 40;
    let displayScale = Math.min(maxWidth / img.width, maxHeight / img.height);
    setScale(displayScale);
    
    const displayWidth = img.width * displayScale;
    const displayHeight = img.height * displayScale;
    const offsetX = (canvas.width - displayWidth) / 2;
    const offsetY = (canvas.height - displayHeight) / 2;
    
    // Draw image
    ctx.drawImage(img, offsetX, offsetY, displayWidth, displayHeight);
    
    // Draw overlay (darken non-crop area)
    ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    // Clear crop area
    const cropX = offsetX + crop.x * displayScale;
    const cropY = offsetY + crop.y * displayScale;
    const cropWidth = crop.width * displayScale;
    const cropHeight = crop.height * displayScale;
    
    ctx.clearRect(cropX, cropY, cropWidth, cropHeight);
    ctx.drawImage(
      img,
      crop.x, crop.y, crop.width, crop.height,
      cropX, cropY, cropWidth, cropHeight
    );
    
    // Draw crop box border
    ctx.strokeStyle = '#3b82f6';
    ctx.lineWidth = 2;
    ctx.strokeRect(cropX, cropY, cropWidth, cropHeight);
    
    // Draw corner handles
    const handleSize = 12;
    ctx.fillStyle = '#3b82f6';
    
    // Top-left
    ctx.fillRect(cropX - handleSize/2, cropY - handleSize/2, handleSize, handleSize);
    // Top-right
    ctx.fillRect(cropX + cropWidth - handleSize/2, cropY - handleSize/2, handleSize, handleSize);
    // Bottom-left
    ctx.fillRect(cropX - handleSize/2, cropY + cropHeight - handleSize/2, handleSize, handleSize);
    // Bottom-right
    ctx.fillRect(cropX + cropWidth - handleSize/2, cropY + cropHeight - handleSize/2, handleSize, handleSize);
    
    // Draw grid lines
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
    ctx.lineWidth = 1;
    // Vertical lines
    ctx.beginPath();
    ctx.moveTo(cropX + cropWidth / 3, cropY);
    ctx.lineTo(cropX + cropWidth / 3, cropY + cropHeight);
    ctx.moveTo(cropX + (2 * cropWidth) / 3, cropY);
    ctx.lineTo(cropX + (2 * cropWidth) / 3, cropY + cropHeight);
    ctx.stroke();
    // Horizontal lines
    ctx.beginPath();
    ctx.moveTo(cropX, cropY + cropHeight / 3);
    ctx.lineTo(cropX + cropWidth, cropY + cropHeight / 3);
    ctx.moveTo(cropX, cropY + (2 * cropHeight) / 3);
    ctx.lineTo(cropX + cropWidth, cropY + (2 * cropHeight) / 3);
    ctx.stroke();
    
  }, [imageLoaded, crop, scale]);

  const getMousePos = (e) => {
    const canvas = canvasRef.current;
    const rect = canvas.getBoundingClientRect();
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top
    };
  };

  const getResizeHandle = (mouseX, mouseY) => {
    const img = imageRef.current;
    if (!img) return null;
    
    const displayWidth = img.width * scale;
    const displayHeight = img.height * scale;
    const offsetX = (canvasRef.current.width - displayWidth) / 2;
    const offsetY = (canvasRef.current.height - displayHeight) / 2;
    
    const cropX = offsetX + crop.x * scale;
    const cropY = offsetY + crop.y * scale;
    const cropWidth = crop.width * scale;
    const cropHeight = crop.height * scale;
    
    const handleSize = 12;
    const threshold = handleSize;
    
    // Check corners
    if (Math.abs(mouseX - cropX) < threshold && Math.abs(mouseY - cropY) < threshold) return 'tl';
    if (Math.abs(mouseX - (cropX + cropWidth)) < threshold && Math.abs(mouseY - cropY) < threshold) return 'tr';
    if (Math.abs(mouseX - cropX) < threshold && Math.abs(mouseY - (cropY + cropHeight)) < threshold) return 'bl';
    if (Math.abs(mouseX - (cropX + cropWidth)) < threshold && Math.abs(mouseY - (cropY + cropHeight)) < threshold) return 'br';
    
    return null;
  };

  const isInsideCrop = (mouseX, mouseY) => {
    const img = imageRef.current;
    if (!img) return false;
    
    const displayWidth = img.width * scale;
    const displayHeight = img.height * scale;
    const offsetX = (canvasRef.current.width - displayWidth) / 2;
    const offsetY = (canvasRef.current.height - displayHeight) / 2;
    
    const cropX = offsetX + crop.x * scale;
    const cropY = offsetY + crop.y * scale;
    const cropWidth = crop.width * scale;
    const cropHeight = crop.height * scale;
    
    return mouseX >= cropX && mouseX <= cropX + cropWidth &&
           mouseY >= cropY && mouseY <= cropY + cropHeight;
  };

  const handleMouseDown = (e) => {
    const pos = getMousePos(e);
    const handle = getResizeHandle(pos.x, pos.y);
    
    if (handle) {
      setIsResizing(true);
      setResizeHandle(handle);
      setDragStart({ x: pos.x, y: pos.y, crop: { ...crop } });
    } else if (isInsideCrop(pos.x, pos.y)) {
      setIsDragging(true);
      setDragStart({ x: pos.x, y: pos.y, crop: { ...crop } });
    }
  };

  const handleMouseMove = (e) => {
    const pos = getMousePos(e);
    const img = imageRef.current;
    if (!img) return;
    
    const displayWidth = img.width * scale;
    const displayHeight = img.height * scale;
    const offsetX = (canvasRef.current.width - displayWidth) / 2;
    const offsetY = (canvasRef.current.height - displayHeight) / 2;
    
    if (isResizing) {
      const dx = (pos.x - dragStart.x) / scale;
      const dy = (pos.y - dragStart.y) / scale;
      let newCrop = { ...dragStart.crop };
      
      switch (resizeHandle) {
        case 'tl':
          newCrop.width = Math.max(50, dragStart.crop.width - dx);
          newCrop.height = newCrop.width / aspectRatio;
          newCrop.x = dragStart.crop.x + dragStart.crop.width - newCrop.width;
          newCrop.y = dragStart.crop.y + dragStart.crop.height - newCrop.height;
          break;
        case 'tr':
          newCrop.width = Math.max(50, dragStart.crop.width + dx);
          newCrop.height = newCrop.width / aspectRatio;
          newCrop.y = dragStart.crop.y + dragStart.crop.height - newCrop.height;
          break;
        case 'bl':
          newCrop.width = Math.max(50, dragStart.crop.width - dx);
          newCrop.height = newCrop.width / aspectRatio;
          newCrop.x = dragStart.crop.x + dragStart.crop.width - newCrop.width;
          break;
        case 'br':
          newCrop.width = Math.max(50, dragStart.crop.width + dx);
          newCrop.height = newCrop.width / aspectRatio;
          break;
      }
      
      // Constrain to image bounds
      newCrop.x = Math.max(0, Math.min(newCrop.x, img.width - newCrop.width));
      newCrop.y = Math.max(0, Math.min(newCrop.y, img.height - newCrop.height));
      
      if (newCrop.x + newCrop.width > img.width) {
        newCrop.width = img.width - newCrop.x;
        newCrop.height = newCrop.width / aspectRatio;
      }
      if (newCrop.y + newCrop.height > img.height) {
        newCrop.height = img.height - newCrop.y;
        newCrop.width = newCrop.height * aspectRatio;
      }
      
      setCrop(newCrop);
    } else if (isDragging) {
      const dx = (pos.x - dragStart.x) / scale;
      const dy = (pos.y - dragStart.y) / scale;
      
      let newX = dragStart.crop.x + dx;
      let newY = dragStart.crop.y + dy;
      
      // Constrain to image bounds
      newX = Math.max(0, Math.min(newX, img.width - crop.width));
      newY = Math.max(0, Math.min(newY, img.height - crop.height));
      
      setCrop({ ...crop, x: newX, y: newY });
    } else {
      // Update cursor
      const handle = getResizeHandle(pos.x, pos.y);
      if (handle) {
        if (handle === 'tl' || handle === 'br') {
          canvasRef.current.style.cursor = 'nwse-resize';
        } else {
          canvasRef.current.style.cursor = 'nesw-resize';
        }
      } else if (isInsideCrop(pos.x, pos.y)) {
        canvasRef.current.style.cursor = 'move';
      } else {
        canvasRef.current.style.cursor = 'default';
      }
    }
  };

  const handleMouseUp = () => {
    setIsDragging(false);
    setIsResizing(false);
    setResizeHandle(null);
  };

  const handleCropClick = async () => {
    const img = imageRef.current;
    if (!img) return;
    
    // Create a temporary canvas to crop
    const tempCanvas = document.createElement('canvas');
    tempCanvas.width = targetDimensions.width;
    tempCanvas.height = targetDimensions.height;
    const tempCtx = tempCanvas.getContext('2d');
    
    // Draw the cropped area scaled to target dimensions
    tempCtx.drawImage(
      img,
      crop.x, crop.y, crop.width, crop.height,
      0, 0, targetDimensions.width, targetDimensions.height
    );
    
    // Compress to WebP
    let quality = 0.9;
    const attemptCompression = () => {
      tempCanvas.toBlob((blob) => {
        if (!blob) {
          toast.error('Failed to create image');
          return;
        }
        
        if (blob.size > MAX_IMAGE_SIZE && quality > 0.1) {
          quality -= 0.1;
          attemptCompression();
        } else if (blob.size <= MAX_IMAGE_SIZE) {
          const reader = new FileReader();
          reader.onload = (e) => {
            onCrop(e.target.result);
          };
          reader.readAsDataURL(blob);
        } else {
          toast.error('Image too large even after compression. Try a smaller area or lower quality image.');
        }
      }, 'image/webp', quality);
    };
    
    attemptCompression();
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl p-6 max-w-6xl w-full max-h-[95vh] overflow-y-auto admin-surface">
        <h3 className="text-lg font-semibold mb-4 text-gray-900">
          Crop Image for {targetDimensions.width === 800 ? 'Mobile (800×600 - 4:3)' : 'Desktop (1200×600 - 2:1)'}
        </h3>
        
        <div className="mb-4 bg-blue-50 border border-blue-200 rounded-lg p-3 admin-surface-2">
          <p className="text-sm text-blue-800 font-medium mb-2">Instructions:</p>
          <ul className="text-sm text-blue-700 space-y-1 list-disc list-inside">
            <li>Drag the crop box to move it around the image</li>
            <li>Drag the corner handles to resize the crop area</li>
            <li>The aspect ratio is locked to {targetDimensions.aspect.toFixed(2)}:1</li>
            <li>Final image will be {targetDimensions.width}×{targetDimensions.height} pixels</li>
          </ul>
        </div>

        <div className="flex justify-center mb-4">
          <canvas
            ref={canvasRef}
            width={900}
            height={600}
            onMouseDown={handleMouseDown}
            onMouseMove={handleMouseMove}
            onMouseUp={handleMouseUp}
            onMouseLeave={handleMouseUp}
            className="border-2 border-gray-300 rounded-lg"
            style={{ maxWidth: '100%', height: 'auto' }}
          />
        </div>

        <div className="flex gap-3">
          <button
            onClick={handleCropClick}
            disabled={!imageLoaded}
            className="flex-1 py-2.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Apply Crop & Resize to {targetDimensions.width}×{targetDimensions.height}
          </button>
          <button
            onClick={onCancel}
            className="px-6 py-2.5 border-2 border-gray-300 rounded-lg hover:bg-gray-50 font-medium transition-colors"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}

export default function HeaderPromotionManagement() {
  const [promotions, setPromotions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [showForm, setShowForm] = useState(false);
  const [editingPromo, setEditingPromo] = useState(null);
  const [selectedItems, setSelectedItems] = useState([]);
  const [filters, setFilters] = useState({ status: 'all', promotional: 'all' });
  const [countrySearch, setCountrySearch] = useState('');
  const [showAllCountries, setShowAllCountries] = useState(false);
  
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    link: '',
    imageBase64Mobile: '',
    imageBase64Desktop: '',
    startDate: '',
    endDate: '',
    isActive: true,
    isPromotional: false,
    companyName: '',
    companyEmail: '',
    targetCountries: [],
    customMessage: ''
  });

  const [cropState, setCropState] = useState({
    show: false,
    imageSrc: null,
    target: null, // 'mobile' or 'desktop'
  });

  const fileInputMobileRef = useRef(null);
  const fileInputDesktopRef = useRef(null);

  useEffect(() => {
    fetchPromotions();
  }, []);

  const fetchPromotions = async () => {
    setLoading(true);
    try {
      const response = await fetch('/api/dashboard/header-promotions?action=list');
      const data = await response.json();
      if (response.ok) {
        setPromotions(data.promotions);
      } else {
        toast.error(data.error);
      }
    } catch (error) {
      toast.error('Failed to fetch promotions');
    } finally {
      setLoading(false);
    }
  };

  const handleImageUpload = (e, target) => {
    const file = e.target.files[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) { // 5MB limit for input
      toast.error('Image must be less than 5MB');
      return;
    }

    const reader = new FileReader();
    reader.onload = (evt) => {
      setCropState({
        show: true,
        imageSrc: evt.target.result,
        target,
      });
    };
    reader.readAsDataURL(file);
  };

  const handleCrop = (croppedImage) => {
    if (cropState.target === 'mobile') {
      setFormData(prev => ({ ...prev, imageBase64Mobile: croppedImage }));
      toast.success('Mobile image cropped successfully!');
    } else {
      setFormData(prev => ({ ...prev, imageBase64Desktop: croppedImage }));
      toast.success('Desktop image cropped successfully!');
    }
    
    setCropState({
      show: false,
      imageSrc: null,
      target: null,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!formData.title || !formData.description || !formData.link || !formData.imageBase64Mobile || !formData.imageBase64Desktop) {
      toast.error('Please fill all required fields including both images');
      return;
    }

    if (formData.isPromotional && !formData.companyEmail) {
      toast.error('Company email is required for promotional items');
      return;
    }

    setLoading(true);
    try {
      const response = await fetch('/api/dashboard/header-promotions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...formData,
          action: editingPromo ? 'update' : 'create',
          promotionId: editingPromo?._id
        })
      });

      const data = await response.json();
      if (response.ok) {
        toast.success(editingPromo ? 'Promotion updated successfully!' : 'Promotion created successfully!');
        resetForm();
        fetchPromotions();
      } else {
        toast.error(data.error);
      }
    } catch (error) {
      toast.error('Failed to save promotion');
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setFormData({
      title: '', description: '', link: '', 
      imageBase64Mobile: '', imageBase64Desktop: '',
      startDate: '', endDate: '', isActive: true, isPromotional: false,
      companyName: '', companyEmail: '', targetCountries: [], customMessage: ''
    });
    setEditingPromo(null);
    setShowForm(false);
    if (fileInputMobileRef.current) fileInputMobileRef.current.value = '';
    if (fileInputDesktopRef.current) fileInputDesktopRef.current.value = '';
  };

  const handleEdit = (promo) => {
    setEditingPromo(promo);
    setFormData({
      title: promo.title,
      description: promo.description,
      link: promo.link,
      imageBase64Mobile: promo.imageBase64Mobile,
      imageBase64Desktop: promo.imageBase64Desktop,
      startDate: promo.startDate.split('T')[0],
      endDate: promo.endDate.split('T')[0],
      isActive: promo.isActive,
      isPromotional: promo.isPromotional,
      companyName: promo.companyName || '',
      companyEmail: promo.companyEmail || '',
      targetCountries: promo.targetCountries || [],
      customMessage: ''
    });
    setShowForm(true);
  };

  const handleToggleStatus = async (id, currentStatus) => {
    try {
      const response = await fetch('/api/dashboard/header-promotions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'updateStatus', promotionId: id, isActive: !currentStatus })
      });

      if (response.ok) {
        toast.success('Status updated successfully!');
        fetchPromotions();
      }
    } catch (error) {
      toast.error('Failed to update status');
    }
  };

  const handleDelete = async (id) => {
    if (!confirm('Are you sure you want to delete this promotion?')) return;
    
    try {
      const response = await fetch('/api/dashboard/header-promotions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'delete', promotionId: id })
      });

      if (response.ok) {
        toast.success('Promotion deleted successfully!');
        fetchPromotions();
      }
    } catch (error) {
      toast.error('Failed to delete promotion');
    }
  };

  const handleBulkDelete = async () => {
    if (selectedItems.length === 0) {
      toast.error('Please select items to delete');
      return;
    }
    
    if (!confirm(`Are you sure you want to delete ${selectedItems.length} promotion(s)?`)) return;

    try {
      const response = await fetch('/api/dashboard/header-promotions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'bulkDelete', promotionIds: selectedItems })
      });

      if (response.ok) {
        toast.success('Promotions deleted successfully!');
        setSelectedItems([]);
        fetchPromotions();
      }
    } catch (error) {
      toast.error('Bulk delete failed');
    }
  };

  const toggleCountry = (code) => {
    setFormData(prev => ({
      ...prev,
      targetCountries: prev.targetCountries.includes(code)
        ? prev.targetCountries.filter(c => c !== code)
        : [...prev.targetCountries, code]
    }));
  };

  const filteredCountries = COUNTRIES.filter(country =>
    country.name.toLowerCase().includes(countrySearch.toLowerCase()) ||
    country.code.toLowerCase().includes(countrySearch.toLowerCase()) ||
    country.currency.toLowerCase().includes(countrySearch.toLowerCase())
  );

  const displayedCountries = showAllCountries ? filteredCountries : filteredCountries.slice(0, 5);

  const filteredPromotions = promotions.filter(p => {
    const matchSearch = p.title.toLowerCase().includes(searchQuery.toLowerCase());
    const matchStatus = filters.status === 'all' || (filters.status === 'active' ? p.isActive : !p.isActive);
    const matchPromo = filters.promotional === 'all' || (filters.promotional === 'yes' ? p.isPromotional : !p.isPromotional);
    return matchSearch && matchStatus && matchPromo;
  });

  const totalPages = Math.ceil(filteredPromotions.length / ITEMS_PER_PAGE);
  const paginatedPromotions = filteredPromotions.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE
  );

  const truncateCountries = (countries, maxVisible = 2) => {
    if (!countries || countries.length === 0) return 'All';
    if (countries.length <= maxVisible) return countries.join(', ');
    return `${countries.slice(0, maxVisible).join(', ')} +${countries.length - maxVisible}`;
  };

  return (
    <div className="min-h-screen bg-gray-50 admin-theme">
      <Toaster position="top-left" />

      <div className="max-w-7xl mx-auto px-4 py-8">
        {/* Header */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6">
          <h1 className="text-2xl font-bold text-gray-900">
            Header Promotion Management
          </h1>
          
          <div className="flex gap-3 w-full md:w-auto">
            <input
              type="text"
              placeholder="Search promotions..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="flex-1 md:w-48 px-3 py-1.5 text-sm border rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
            />
            
            <button
              onClick={() => {
                if (!showForm) {
                  resetForm();
                  setShowForm(true);
                } else {
                  setShowForm(false);
                }
              }}
              className="px-3 py-1.5 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              {showForm ? '✕ Close' : '+ Create'}
            </button>
          </div>
        </div>

        {/* Filters & Bulk Actions */}
        <div className="bg-white p-3 rounded-lg shadow mb-4 flex flex-wrap gap-3 items-center text-sm admin-surface">
          <select
            value={filters.status}
            onChange={(e) => setFilters({ ...filters, status: e.target.value })}
            className="px-3 py-1.5 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
          >
            <option value="all">All Status</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>

          <select
            value={filters.promotional}
            onChange={(e) => setFilters({ ...filters, promotional: e.target.value })}
            className="px-3 py-1.5 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
          >
            <option value="all">All Types</option>
            <option value="yes">Promotional</option>
            <option value="no">Non-Promotional</option>
          </select>

          {selectedItems.length > 0 && (
            <>
              <span className="text-gray-600 font-medium">{selectedItems.length} selected</span>
              <button
                onClick={handleBulkDelete}
                className="px-3 py-1.5 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
              >
                Delete Selected
              </button>
            </>
          )}
        </div>

        <div className="grid md:grid-cols-5 gap-6">
          {/* Form */}
          {showForm && (
            <div className="md:col-span-2">
              <div className="bg-white rounded-xl shadow-lg p-5 admin-surface">
                <h2 className="text-lg font-semibold mb-4 text-gray-900">{editingPromo ? 'Edit' : 'Create'} Promotion</h2>
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div>
                    <label className="block text-xs font-medium mb-1">Title *</label>
                    <input
                      type="text"
                      value={formData.title}
                      onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                      maxLength={50}
                      className="w-full px-2 py-1.5 text-sm border rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
                      placeholder="Mobile Specs & Reviews"
                      required
                    />
                    <span className="text-xs text-gray-500">{formData.title.length}/50</span>
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">Description *</label>
                    <textarea
                      value={formData.description}
                      onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                      maxLength={100}
                      className="w-full px-2 py-1.5 text-sm border rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
                      rows="2"
                      placeholder="Stay updated with the newest mobile releases and reviews"
                      required
                    />
                    <span className="text-xs text-gray-500">{formData.description.length}/100</span>
                  </div>

                  <div>
                    <label className="block text-xs font-medium mb-1">Link *</label>
                    <input
                      type="url"
                      value={formData.link}
                      onChange={(e) => setFormData({ ...formData, link: e.target.value })}
                      className="w-full px-2 py-1.5 text-sm border rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
                      placeholder="https://example.com"
                      required
                    />
                  </div>

                  {/* Mobile Image */}
                  <div>
                    <label className="block text-xs font-medium mb-1">
                      Mobile Image * (800×600, WebP, Max 250KB)
                    </label>
                    <input
                      ref={fileInputMobileRef}
                      type="file"
                      accept="image/*"
                      onChange={(e) => handleImageUpload(e, 'mobile')}
                      className="w-full text-xs"
                    />
                    {formData.imageBase64Mobile && (
                      <div className="mt-2">
                        <img src={formData.imageBase64Mobile} alt="Mobile Preview" className="w-full rounded-lg border" />
                        <p className="text-xs text-gray-500 mt-1">Mobile Preview (800×600)</p>
                      </div>
                    )}
                  </div>

                  {/* Desktop Image */}
                  <div>
                    <label className="block text-xs font-medium mb-1">
                      Desktop Image * (1200×600, WebP, Max 250KB)
                    </label>
                    <input
                      ref={fileInputDesktopRef}
                      type="file"
                      accept="image/*"
                      onChange={(e) => handleImageUpload(e, 'desktop')}
                      className="w-full text-xs"
                    />
                    {formData.imageBase64Desktop && (
                      <div className="mt-2">
                        <img src={formData.imageBase64Desktop} alt="Desktop Preview" className="w-full rounded-lg border" />
                        <p className="text-xs text-gray-500 mt-1">Desktop Preview (1200×600)</p>
                      </div>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium mb-1">Start Date *</label>
                      <input
                        type="date"
                        value={formData.startDate}
                        onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
                        className="w-full px-2 py-1.5 text-sm border rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium mb-1">End Date *</label>
                      <input
                        type="date"
                        value={formData.endDate}
                        onChange={(e) => setFormData({ ...formData, endDate: e.target.value })}
                        className="w-full px-2 py-1.5 text-sm border rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
                        required
                      />
                    </div>
                  </div>

                  <div className="flex gap-4 text-sm">
                    <label className="flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={formData.isActive}
                        onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
                        className="mr-2"
                      />
                      Active
                    </label>
                    <label className="flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={formData.isPromotional}
                        onChange={(e) => setFormData({ ...formData, isPromotional: e.target.checked })}
                        className="mr-2"
                      />
                      Promotional
                    </label>
                  </div>

                  {formData.isPromotional && (
                    <>
                      <div>
                        <label className="block text-xs font-medium mb-1">Company Name</label>
                        <input
                          type="text"
                          value={formData.companyName}
                          onChange={(e) => setFormData({ ...formData, companyName: e.target.value })}
                          className="w-full px-2 py-1.5 text-sm border rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
                          placeholder="Company Name"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-medium mb-1">Company Email *</label>
                        <input
                          type="email"
                          value={formData.companyEmail}
                          onChange={(e) => setFormData({ ...formData, companyEmail: e.target.value })}
                          className="w-full px-2 py-1.5 text-sm border rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
                          placeholder="company@example.com"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-medium mb-1">Custom Message (Optional)</label>
                        <textarea
                          value={formData.customMessage}
                          onChange={(e) => setFormData({ ...formData, customMessage: e.target.value })}
                          className="w-full px-2 py-1.5 text-sm border rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
                          rows="2"
                          placeholder="Add a custom message for email notification"
                        />
                      </div>
                    </>
                  )}

                  <div>
                    <label className="block text-xs font-medium mb-2">Target Countries</label>
                    
                    <div className="relative mb-2">
                      <input
                        type="text"
                        placeholder="Search countries..."
                        value={countrySearch}
                        onChange={(e) => setCountrySearch(e.target.value)}
                        className="w-full px-2 py-1.5 text-xs border rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none pl-7"
                      />
                      <span className="absolute left-2 top-1.5 text-gray-400 text-xs">🔍</span>
                    </div>

                    <div className="text-xs text-gray-600 mb-2">
                      {formData.targetCountries.length} of {COUNTRIES.length} selected
                    </div>

                    <div className="border rounded-lg p-2 bg-gray-50">
                      <div className="space-y-1 max-h-48 overflow-y-auto">
                        {displayedCountries.length > 0 ? (
                          displayedCountries.map(country => (
                            <label key={country.code} className="flex items-start text-xs cursor-pointer hover:bg-blue-50 p-1.5 rounded transition-colors">
                              <input
                                type="checkbox"
                                checked={formData.targetCountries.includes(country.code)}
                                onChange={() => toggleCountry(country.code)}
                                className="mr-2 mt-0.5 flex-shrink-0"
                              />
                              <div className="flex-1">
                                <div className="font-medium text-gray-800">
                                  {country.code} - {country.name}
                                </div>
                                <div className="text-gray-500 text-xs">{country.currency}</div>
                              </div>
                            </label>
                          ))
                        ) : (
                          <div className="text-center text-gray-500 py-4 text-xs">
                            No countries found
                          </div>
                        )}
                      </div>

                      {filteredCountries.length > 5 && (
                        <button
                          type="button"
                          onClick={() => setShowAllCountries(!showAllCountries)}
                          className="w-full text-xs text-blue-600 hover:underline py-2 mt-2 border-t"
                        >
                          {showAllCountries ? '▲ Show Less' : `▼ Show More (${filteredCountries.length - 5} more)`}
                        </button>
                      )}
                    </div>

                    <div className="flex gap-2 mt-2">
                      <button
                        type="button"
                        onClick={() => setFormData({ ...formData, targetCountries: COUNTRIES.map(c => c.code) })}
                        className="flex-1 text-xs text-blue-600 hover:underline py-1"
                      >
                        Select All ({COUNTRIES.length})
                      </button>
                      <button
                        type="button"
                        onClick={() => setFormData({ ...formData, targetCountries: [] })}
                        className="flex-1 text-xs text-red-600 hover:underline py-1"
                      >
                        Deselect All
                      </button>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full py-2 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  >
                    {loading ? 'Saving...' : editingPromo ? 'Update Promotion' : 'Create Promotion'}
                  </button>
                </form>
              </div>
            </div>
          )}

          {/* List */}
          <div className={showForm ? "md:col-span-3" : "md:col-span-5"}>
            <div className="bg-white rounded-xl shadow-lg overflow-hidden admin-surface">
              <div className="overflow-x-auto">
                <table className="min-w-full text-xs">
                  <thead className="bg-gray-50 admin-surface-2">
                    <tr>
                      <th className="px-3 py-2 text-left">
                        <input
                          type="checkbox"
                          checked={selectedItems.length === paginatedPromotions.length && paginatedPromotions.length > 0}
                          onChange={(e) => setSelectedItems(e.target.checked ? paginatedPromotions.map(p => p._id) : [])}
                        />
                      </th>
                      <th className="px-3 py-2 text-left">#</th>
                      <th className="px-3 py-2 text-left">Mobile</th>
                      <th className="px-3 py-2 text-left">Desktop</th>
                      <th className="px-3 py-2 text-left">Title</th>
                      <th className="px-3 py-2 text-left">Duration</th>
                      <th className="px-3 py-2 text-left">Status</th>
                      <th className="px-3 py-2 text-left">Type</th>
                      <th className="px-3 py-2 text-left">Countries</th>
                      <th className="px-3 py-2 text-left">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {paginatedPromotions.map((promo, idx) => (
                      <tr key={promo._id} className="hover:bg-gray-50 transition-colors">
                        <td className="px-3 py-2">
                          <input
                            type="checkbox"
                            checked={selectedItems.includes(promo._id)}
                            onChange={(e) => setSelectedItems(e.target.checked 
                              ? [...selectedItems, promo._id]
                              : selectedItems.filter(id => id !== promo._id)
                            )}
                          />
                        </td>
                        <td className="px-3 py-2">{(currentPage - 1) * ITEMS_PER_PAGE + idx + 1}</td>
                        <td className="px-3 py-2">
                          <img src={promo.imageBase64Mobile} alt="Mobile" className="w-16 h-12 object-cover rounded border" />
                        </td>
                        <td className="px-3 py-2">
                          <img src={promo.imageBase64Desktop} alt="Desktop" className="w-24 h-12 object-cover rounded border" />
                        </td>
                        <td className="px-3 py-2 font-medium">{promo.title}</td>
                        <td className="px-3 py-2 text-gray-600">
                          {new Date(promo.startDate).toLocaleDateString()} - {new Date(promo.endDate).toLocaleDateString()}
                        </td>
                        <td className="px-3 py-2">
                          <span className={`px-2 py-1 text-xs rounded-full ${promo.isActive ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                            {promo.isActive ? 'Active' : 'Inactive'}
                          </span>
                        </td>
                        <td className="px-3 py-2">
                          {promo.isPromotional ? <span className="text-xs bg-yellow-100 text-yellow-700 px-2 py-1 rounded">Promo</span> : '-'}
                        </td>
                        <td className="px-3 py-2" title={promo.targetCountries?.join(', ') || 'All'}>
                          {truncateCountries(promo.targetCountries)}
                        </td>
                        <td className="px-3 py-2">
                          <div className="flex gap-2">
                            <button onClick={() => handleEdit(promo)} className="text-blue-600 hover:underline">Edit</button>
                            <button onClick={() => handleToggleStatus(promo._id, promo.isActive)} className="text-indigo-600 hover:underline">Toggle</button>
                            <button onClick={() => handleDelete(promo._id)} className="text-red-600 hover:underline">Delete</button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Pagination */}
              {totalPages > 0 && (
                <div className="flex justify-between items-center px-4 py-3 border-t text-xs">
                  <p>Showing {(currentPage - 1) * ITEMS_PER_PAGE + 1} - {Math.min(currentPage * ITEMS_PER_PAGE, filteredPromotions.length)} of {filteredPromotions.length}</p>
                  <div className="flex gap-2">
                    <button
                      onClick={() => setCurrentPage(p => Math.max(p - 1, 1))}
                      disabled={currentPage === 1}
                      className="px-3 py-1 border rounded disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50 transition-colors"
                    >
                      Prev
                    </button>
                    {[...Array(totalPages)].map((_, i) => (
                      <button
                        key={i}
                        onClick={() => setCurrentPage(i + 1)}
                        className={`px-3 py-1 rounded transition-colors ${currentPage === i + 1 ? 'bg-blue-600 text-white' : 'border hover:bg-gray-50'}`}
                      >
                        {i + 1}
                      </button>
                    ))}
                    <button
                      onClick={() => setCurrentPage(p => Math.min(p + 1, totalPages))}
                      disabled={currentPage === totalPages}
                      className="px-3 py-1 border rounded disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50 transition-colors"
                    >
                      Next
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Crop Modal */}
      {cropState.show && (
        <ImageCropper
          imageSrc={cropState.imageSrc}
          aspectRatio={cropState.target === 'mobile' ? MOBILE_DIMENSIONS.aspect : DESKTOP_DIMENSIONS.aspect}
          onCrop={handleCrop}
          onCancel={() => setCropState({ show: false, imageSrc: null, target: null })}
          targetDimensions={cropState.target === 'mobile' ? MOBILE_DIMENSIONS : DESKTOP_DIMENSIONS}
        />
      )}
    </div>
  );
}