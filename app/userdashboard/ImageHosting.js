import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Copy, Eye, Upload, Plus, Check, Search, X, AlertCircle, ExternalLink } from 'lucide-react';

const MinimalImageGallery = () => {
  const [images, setImages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [page, setPage] = useState(1);
  const [error, setError] = useState(null);
  const [copiedId, setCopiedId] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [dragActive, setDragActive] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const observerTarget = useRef(null);
  const fileInputRef = useRef(null);
  const searchTimeoutRef = useRef(null);

  // Get production URL
  const getProductionUrl = (image) => {
    if (image.fileUrl) {
      return image.fileUrl.replace('http://localhost:3000', 'https://devicedecode.com');
    }
    return `https://devicedecode.com/api/userapi/images/${image._id}/file`;
  };

  // Auto-generate better titles
  const generateTitle = (filename) => {
    const name = filename.split('.')[0];
    const words = name.replace(/[-_]/g, ' ').split(' ');
    return words.map(word => 
      word.charAt(0).toUpperCase() + word.slice(1).toLowerCase()
    ).join(' ');
  };

  // Handle file upload
  const handleFileUpload = async (files) => {
    const fileArray = Array.from(files);
    
    // Check file sizes
    const invalidFiles = fileArray.filter(file => file.size > 500 * 1024); // 500KB check
    if (invalidFiles.length > 0) {
      const proceed = window.confirm(`Warning: ${invalidFiles.length} image(s) are larger than 500KB. Large images slow down the website. Do you still want to upload?`);
      if (!proceed) return;
    }

    setIsUploading(true);
    setUploadProgress(0);
    
    try {
      const uploadedImages = [];
      
      for (let i = 0; i < fileArray.length; i++) {
        const file = fileArray[i];
        const formData = new FormData();
        formData.append('file', file);
        formData.append('title', generateTitle(file.name));
        formData.append('tags', 'devicedecode,image,upload');
        
        setUploadProgress(Math.round(((i + 0.5) / fileArray.length) * 100));
        
        const response = await fetch('/api/userapi/images', {
          method: 'POST',
          body: formData
        });
        
        const result = await response.json();
        
        if (result.status === 'success') {
          uploadedImages.push(result.image);
        } else {
          throw new Error(result.message || 'Upload failed');
        }
        
        setUploadProgress(Math.round(((i + 1) / fileArray.length) * 100));
      }
      
      // Add uploaded images at the beginning, avoid duplicates
      setImages(prev => {
        const existingIds = new Set(prev.map(img => img._id));
        const newImages = uploadedImages.filter(img => !existingIds.has(img._id));
        return [...newImages, ...prev];
      });
      
    } catch (error) {
      console.error('Upload error:', error);
      setError('Upload failed: ' + error.message);
    } finally {
      setIsUploading(false);
      setUploadProgress(0);
    }
  };

  // Drag and drop handlers
  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleFileUpload(e.dataTransfer.files);
    }
  };

  // Fetch images from API
  const fetchImages = useCallback(async (pageNum, search = '') => {
    if (loading) return;
    
    setLoading(true);
    setError(null);
    
    try {
      const url = search 
        ? `/api/userapi/images?page=${pageNum}&limit=20&search=${encodeURIComponent(search)}`
        : `/api/userapi/images?page=${pageNum}&limit=20`;
        
      const response = await fetch(url);
      const data = await response.json();
      
      if (data.status === 'success') {
        if (pageNum === 1) {
          setImages(data.images);
        } else {
          // Filter out duplicates before adding new images
          setImages(prev => {
            const existingIds = new Set(prev.map(img => img._id));
            const newImages = data.images.filter(img => !existingIds.has(img._id));
            return [...prev, ...newImages];
          });
        }
        
        setHasMore(data.pagination.page < data.pagination.pages);
      } else {
        // If 401, they might need to login, but usually page handles auth
        setError(data.message || 'Failed to fetch images');
      }
    } catch (err) {
      setError('Failed to load images');
      console.error('Error fetching images:', err);
    } finally {
      setLoading(false);
      setIsSearching(false);
    }
  }, [loading]);

  // Handle search with debounce
  const handleSearch = useCallback((query) => {
    setSearchQuery(query);
    setIsSearching(true);
    
    // Clear existing timeout
    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current);
    }
    
    // Set new timeout for search
    searchTimeoutRef.current = setTimeout(() => {
      setPage(1);
      setHasMore(true);
      fetchImages(1, query);
    }, 300); // 300ms debounce
  }, [fetchImages]);

  // Clear search
  const clearSearch = () => {
    setSearchQuery('');
    setPage(1);
    setHasMore(true);
    fetchImages(1, '');
  };

  // Initial load
  useEffect(() => {
    fetchImages(1);
  }, []);

  // Intersection Observer for infinite scroll
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && hasMore && !loading && !isSearching) {
          setPage(prev => {
            const nextPage = prev + 1;
            fetchImages(nextPage, searchQuery);
            return nextPage;
          });
        }
      },
      { threshold: 0.1 }
    );

    if (observerTarget.current) {
      observer.observe(observerTarget.current);
    }

    return () => {
      if (observerTarget.current) {
        observer.unobserve(observerTarget.current);
      }
    };
  }, [hasMore, loading, isSearching, fetchImages, searchQuery]);

  // Copy image URL to clipboard
  const copyImageUrl = async (image) => {
    try {
      const productionUrl = getProductionUrl(image);
      await navigator.clipboard.writeText(productionUrl);
      setCopiedId(image._id);
      setTimeout(() => setCopiedId(''), 2000);
    } catch (err) {
      console.error('Failed to copy URL:', err);
    }
  };

  // Preview image in new tab
  const previewImage = (image) => {
    const productionUrl = getProductionUrl(image);
    window.open(productionUrl, '_blank');
  };

  return (
    <div className="min-h-screen bg-white">
      {/* Fixed Header Section */}
      <div className="sticky top-[6.6rem] z-20 bg-white shadow-sm">
        {/* Search Bar */}
        <div className="border-b">
          <div className="max-w-7xl mx-auto px-4 py-3">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={18} />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => handleSearch(e.target.value)}
                placeholder="Search images by name, filename..."
                className="w-full pl-10 pr-10 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
              />
              {searchQuery && (
                <button
                  onClick={clearSearch}
                  className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
                >
                  <X size={18} />
                </button>
              )}
              {isSearching && (
                <div className="absolute right-10 top-1/2 transform -translate-y-1/2">
                  <div className="animate-spin rounded-full h-4 w-4 border-2 border-blue-600 border-t-transparent"></div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Optimization Warning Banner */}
        <div className="bg-blue-50 border-b border-blue-100">
          <div className="max-w-7xl mx-auto px-4 py-2">
            <div className="flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
              <div className="text-sm text-blue-800 flex-1">
                <p className="font-medium mb-1">Optimization Required For Fast Loading</p>
                <div className="flex flex-wrap items-center gap-x-1 text-blue-700">
                  Please upload images lower than <span className="font-bold">500KB</span> and use <span className="font-bold">WebP</span> extension.
                  <span className="hidden sm:inline mx-1">-</span>
                  <a 
                    href="https://imagesizecompress.com/" 
                    target="_blank" 
                    rel="noopener"
                    className="inline-flex items-center gap-1 font-semibold text-blue-700 underline hover:text-blue-900"
                  >
                    Use Image Compressor Tool <ExternalLink size={12} />
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Fixed Upload Button - Bottom Right */}
      <div className="fixed bottom-6 right-6 z-50">
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept="image/*"
          onChange={(e) => handleFileUpload(e.target.files)}
          className="absolute inset-0 opacity-0 cursor-pointer"
          disabled={isUploading}
        />
        <button
          onClick={() => fileInputRef.current?.click()}
          disabled={isUploading}
          className="bg-blue-600 hover:bg-blue-700 text-white p-4 rounded-full shadow-lg transition-all duration-200 disabled:opacity-50"
          title={isUploading ? `Uploading... ${uploadProgress}%` : 'Upload Images'}
        >
          {isUploading ? (
            <div className="flex items-center justify-center">
              <div className="animate-spin rounded-full h-6 w-6 border-2 border-white border-t-transparent"></div>
            </div>
          ) : (
            <Plus size={24} />
          )}
        </button>
        
        {/* Upload Progress Text */}
        {isUploading && (
          <div className="absolute -top-12 right-0 bg-black text-white px-3 py-1 rounded text-sm whitespace-nowrap">
            Uploading {uploadProgress}%
          </div>
        )}
      </div>

      {/* Drag & Drop Overlay */}
      {dragActive && (
        <div className="fixed inset-0 bg-blue-600 bg-opacity-90 z-40 flex items-center justify-center">
          <div className="text-center text-white">
            <Upload size={48} className="mx-auto mb-4" />
            <p className="text-xl font-medium">Drop images here to upload</p>
            <p className="text-sm mt-2 opacity-80">Make sure images are under 500KB (WebP preferred)</p>
          </div>
        </div>
      )}

      {/* Main container with drag handlers */}
      <div
        className="w-full"
        onDragEnter={handleDrag}
        onDragLeave={handleDrag}
        onDragOver={handleDrag}
        onDrop={handleDrop}
      >
        {/* Search Results Count */}
        {searchQuery && !isSearching && (
          <div className="max-w-7xl mx-auto px-4 py-2">
            <p className="text-sm text-gray-600">
              Found {images.length} image{images.length !== 1 ? 's' : ''} for "{searchQuery}"
            </p>
          </div>
        )}

        {/* Images Grid - No spacing */}
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 2xl:grid-cols-8">
          {images.map((image, index) => {
            const productionUrl = getProductionUrl(image);
            
            return (
              <div
                key={image._id || index}
                className="relative aspect-square overflow-hidden group cursor-pointer border-r border-b border-gray-100"
              >
                {/* Image - Full coverage, no padding */}
                <img
                  src={productionUrl}
                  alt={image.title || ""}
                  className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-110"
                  loading="lazy"
                  onError={(e) => {
                    e.target.src = 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjAwIiBoZWlnaHQ9IjIwMCIgdmlld0JveD0iMCAwIDIwMCAyMDAiIGZpbGw9Im5vbmUiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+PHJlY3Qgd2lkdGg9IjIwMCIgaGVpZ2h0PSIyMDAiIGZpbGw9IiNGM0Y0RjYiLz48L3N2Zz4=';
                  }}
                />
                
                {/* Guest Post Badge (Optional - if you want to see distinct ownership visually) */}
                {/* <div className="absolute top-1 right-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <span className="text-[10px] bg-black bg-opacity-50 text-white px-1 rounded">
                      {image.mimeType?.split('/')[1]?.toUpperCase()}
                    </span>
                </div> */}

                {/* Hover Overlay - Only buttons, no text */}
                <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-60 transition-all duration-300 flex items-center justify-center opacity-0 group-hover:opacity-100">
                  <div className="flex items-center space-x-3">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        copyImageUrl(image);
                      }}
                      className="p-3 bg-white bg-opacity-20 backdrop-blur-sm rounded-full hover:bg-opacity-30 transition-all duration-200"
                      title="Copy Link"
                    >
                      {copiedId === image._id ? (
                        <Check size={18} className="text-green-300" />
                      ) : (
                        <Copy size={18} className="text-white" />
                      )}
                    </button>
                    
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        previewImage(image);
                      }}
                      className="p-3 bg-white bg-opacity-20 backdrop-blur-sm rounded-full hover:bg-opacity-30 transition-all duration-200"
                      title="Preview"
                    >
                      <Eye size={18} className="text-white" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Loading Indicator */}
        {loading && (
          <div className="flex justify-center py-8">
            <div className="flex items-center space-x-2 text-gray-600">
              <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-blue-600"></div>
              <span className="text-sm">Loading more images...</span>
            </div>
          </div>
        )}

        {/* Error Message */}
        {error && (
          <div className="fixed bottom-6 left-6 bg-red-500 text-white px-4 py-2 rounded-lg shadow-lg z-40">
            <p className="text-sm">{error}</p>
          </div>
        )}

        {/* Empty State */}
        {!loading && images.length === 0 && !error && (
          <div className="flex items-center justify-center min-h-[60vh]">
            <div className="text-center text-gray-400">
              <Upload size={48} className="mx-auto mb-4" />
              <p className="text-lg">{searchQuery ? 'No images found' : 'No images yet'}</p>
              <p className="text-sm">{searchQuery ? 'Try a different search term' : 'Click the + button to upload'}</p>
            </div>
          </div>
        )}

        {/* Infinite Scroll Target */}
        <div ref={observerTarget} className="h-10" />
      </div>
    </div>
  );
};

export default MinimalImageGallery;