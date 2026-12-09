'use client';
import { useState, useEffect } from 'react';
import MobileSearch from './components/MobileSearch';

const MobileImageUploadForm = () => {
  const [selectedMobile, setSelectedMobile] = useState('');
  const [images, setImages] = useState([{ 
    imageUrl: '', 
    imageTitle: '', 
    isPrimaryImage: false 
  }]);
  const [existingImages, setExistingImages] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isFetching, setIsFetching] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });

  // Fetch existing images when mobile is selected
  useEffect(() => {
    if (selectedMobile) {
      fetchExistingImages(selectedMobile);
    } else {
      setExistingImages([]);
    }
  }, [selectedMobile]);

  const fetchExistingImages = async (mobileId) => {
    setIsFetching(true);
    try {
      console.log('Fetching images for mobile ID:', mobileId);
      
      const response = await fetch(`/api/userapi/mobile-images?mobileId=${mobileId}`);
      const data = await response.json();
      
      console.log('Fetch images response:', data);
      
      if (data.status === 'success') {
        // Ensure images is an array and each item has an _id property
        const processedImages = Array.isArray(data.images) ? data.images.map(img => ({
          ...img,
          _id: img._id ? img._id : String(img._id) // Ensure _id exists and is a string
        })) : [];
        
        setExistingImages(processedImages);
        console.log('Processed images:', processedImages);
      } else {
        console.error('Error in response:', data);
        setExistingImages([]);
      }
    } catch (error) {
      console.error('Error fetching existing images:', error);
      setExistingImages([]);
    } finally {
      setIsFetching(false);
    }
  };

  // Add a new empty image field
  const addImageField = () => {
    setImages([...images, { imageUrl: '', imageTitle: '', isPrimaryImage: false }]);
  };

  // Remove an image field
  const removeImageField = (index) => {
    const updatedImages = [...images];
    updatedImages.splice(index, 1);
    setImages(updatedImages);
  };

  // Handle image field changes
  const handleImageChange = (index, field, value) => {
    const updatedImages = [...images];
    updatedImages[index] = { ...updatedImages[index], [field]: value };
    
    // If setting as primary, unset other images
    if (field === 'isPrimaryImage' && value === true) {
      updatedImages.forEach((img, i) => {
        if (i !== index) img.isPrimaryImage = false;
      });
    }
    
    setImages(updatedImages);
  };

  // Handle form submission
  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!selectedMobile) {
      setMessage({ type: 'error', text: 'Please select a mobile' });
      return;
    }
    
    // Validate images
    const validImages = images.filter(img => img.imageUrl.trim() !== '');
    if (validImages.length === 0) {
      setMessage({ type: 'error', text: 'At least one image URL is required' });
      return;
    }
    
    setIsLoading(true);
    setMessage({ type: '', text: '' });
    
    try {
      const results = [];
      
      // Upload each image individually
      for (const image of validImages) {
        console.log('Uploading image:', image);
        
        const response = await fetch('/api/userapi/mobile-images', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            mobileId: selectedMobile,
            imageUrl: image.imageUrl,
            imageTitle: image.imageTitle,
            isPrimaryImage: image.isPrimaryImage
          }),
        });
        
        const result = await response.json();
        console.log('Upload result:', result);
        results.push(result);
      }
      
      // Check if all uploads were successful
      const allSuccessful = results.every(result => result.status === 'success');
      
      if (allSuccessful) {
        setMessage({ 
          type: 'success', 
          text: `Successfully uploaded ${validImages.length} image${validImages.length > 1 ? 's' : ''}` 
        });
        
        // Reset form
        setImages([{ imageUrl: '', imageTitle: '', isPrimaryImage: false }]);
        
        // Refresh existing images
        fetchExistingImages(selectedMobile);
      } else {
        const failedCount = results.filter(result => result.status !== 'success').length;
        setMessage({ 
          type: 'error', 
          text: `Failed to upload ${failedCount} out of ${validImages.length} images` 
        });
      }
    } catch (error) {
      console.error('Error uploading images:', error);
      setMessage({ type: 'error', text: 'Failed to upload images' });
    } finally {
      setIsLoading(false);
    }
  };

  // Handle updating an existing image
  const handleUpdateImage = async (imageId, updatedData) => {
    try {
      // Make sure imageId is a string
      const id = String(imageId);
      
      console.log('Updating image with ID:', id);
      console.log('Update data:', updatedData);
      
      const response = await fetch(`/api/userapi/mobile-images/${id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(updatedData),
      });
      
      const result = await response.json();
      console.log('Update result:', result);
      
      if (result.status === 'success') {
        // Refresh existing images
        fetchExistingImages(selectedMobile);
        setMessage({ type: 'success', text: 'Image updated successfully' });
      } else {
        setMessage({ type: 'error', text: result.message || 'Failed to update image' });
      }
    } catch (error) {
      console.error('Error updating image:', error);
      setMessage({ type: 'error', text: 'Failed to update image' });
    }
  };

  // Handle deleting an existing image
  const handleDeleteImage = async (imageId) => {
    if (!window.confirm('Are you sure you want to delete this image?')) {
      return;
    }
    
    try {
      // Make sure imageId is a string
      const id = String(imageId);
      
      console.log('Deleting image with ID:', id);
      
      const response = await fetch(`/api/userapi/mobile-images/${id}`, {
        method: 'DELETE',
      });
      
      const result = await response.json();
      console.log('Delete result:', result);
      
      if (result.status === 'success') {
        // Refresh existing images
        fetchExistingImages(selectedMobile);
        setMessage({ type: 'success', text: 'Image deleted successfully' });
      } else {
        setMessage({ type: 'error', text: result.message || 'Failed to delete image' });
      }
    } catch (error) {
      console.error('Error deleting image:', error);
      setMessage({ type: 'error', text: 'Failed to delete image' });
    }
  };

  // Set an image as primary
  const handleSetPrimary = async (imageId) => {
    try {
      // Make sure imageId is a string
      const id = String(imageId);
      
      console.log('Setting image as primary:', id);
      
      // First, set all other images as non-primary
      for (const image of existingImages) {
        if (String(image._id) !== id && image.isPrimaryImage) {
          await handleUpdateImage(image._id, { isPrimaryImage: false });
        }
      }
      
      // Then set the selected image as primary
      await handleUpdateImage(id, { isPrimaryImage: true });
    } catch (error) {
      console.error('Error setting primary image:', error);
      setMessage({ type: 'error', text: 'Failed to set primary image' });
    }
  };

  return (
    <div className="max-w-3xl mx-auto p-6 bg-white rounded-lg shadow">
      <h1 className="text-2xl font-bold mb-6">Mobile Images Management</h1>
      
      {message.text && (
        <div className={`p-4 mb-6 rounded ${message.type === 'success' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
          {message.text}
        </div>
      )}
      
      <form onSubmit={handleSubmit}>
        {/* Mobile Search Component */}
        <MobileSearch 
          selectedMobile={selectedMobile} 
          setSelectedMobile={setSelectedMobile} 
        />
        
        {/* Existing Images Section */}
        {selectedMobile && (
          <div className="mb-8">
            <h2 className="text-lg font-semibold mb-3">Existing Images</h2>
            
            {isFetching ? (
              <div className="flex justify-center p-4">
                <svg className="animate-spin h-6 w-6 text-blue-500" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
              </div>
            ) : existingImages.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {existingImages.map((image) => (
                  <div key={String(image._id)} className="border rounded-md p-3 bg-gray-50">
                    <div className="flex justify-between items-start mb-2">
                      <div>
                        <p className="font-medium">{image.imageTitle || 'Untitled Image'}</p>
                        <p className="text-xs text-gray-500">ID: {image._id}</p>
                      </div>
                      <div className="flex space-x-2">
                        <button 
                          type="button"
                          onClick={() => handleDeleteImage(image._id)}
                          className="text-sm text-red-600 hover:text-red-800"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                    
                    <div className="relative overflow-hidden rounded-md mb-2 h-36">
                      <img 
                        src={image.imageUrl} 
                        alt={image.imageTitle || 'Mobile image'} 
                        className="w-full h-full object-cover"
                        onError={(e) => {
                          e.target.src = 'https://via.placeholder.com/300x200?text=Image+Error';
                        }}
                      />
                      {image.isPrimaryImage && (
                        <div className="absolute top-0 right-0 bg-green-500 text-white text-xs px-2 py-1">
                          Primary
                        </div>
                      )}
                    </div>
                    
                    <div className="flex items-center justify-between">
                      <input
                        type="text"
                        placeholder="Image title"
                        value={image.imageTitle || ''}
                        onChange={(e) => handleUpdateImage(image._id, { imageTitle: e.target.value })}
                        className="flex-1 p-1 text-sm border rounded mr-2"
                      />
                      
                      {!image.isPrimaryImage && (
                        <button
                          type="button"
                          onClick={() => handleSetPrimary(image._id)}
                          className="text-xs bg-blue-600 text-white py-1 px-2 rounded hover:bg-blue-700"
                        >
                          Set as Primary
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-gray-500 italic">No images found for this mobile</p>
            )}
          </div>
        )}
        
        {/* Upload New Images Section */}
        <div className="mb-8">
          <h2 className="text-lg font-semibold mb-3">Upload New Images</h2>
          
          {images.map((image, index) => (
            <div key={index} className="mb-4 p-4 border rounded-md bg-gray-50">
              <div className="flex justify-between items-center mb-2">
                <h3 className="font-medium">Image #{index + 1}</h3>
                {images.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removeImageField(index)}
                    className="text-sm text-red-600 hover:text-red-800"
                  >
                    Remove
                  </button>
                )}
              </div>
              
              {/* Image URL */}
              <div className="mb-3">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Image URL *
                </label>
                <input
                  type="text"
                  placeholder="Enter image URL"
                  value={image.imageUrl}
                  onChange={(e) => handleImageChange(index, 'imageUrl', e.target.value)}
                  className="w-full p-2 border rounded focus:ring-2 focus:ring-blue-500"
                  required
                />
              </div>
              
              {/* Image Title */}
              <div className="mb-3">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Image Title (Optional)
                </label>
                <input
                  type="text"
                  placeholder="Enter image title"
                  value={image.imageTitle}
                  onChange={(e) => handleImageChange(index, 'imageTitle', e.target.value)}
                  className="w-full p-2 border rounded focus:ring-2 focus:ring-blue-500"
                />
              </div>
              
              {/* Primary Image Toggle */}
              <div>
                <label className="flex items-center">
                  <input
                    type="checkbox"
                    checked={image.isPrimaryImage}
                    onChange={(e) => handleImageChange(index, 'isPrimaryImage', e.target.checked)}
                    className="mr-2 rounded text-blue-600 focus:ring-blue-500"
                  />
                  <span className="text-sm font-medium text-gray-700">Set as primary image</span>
                </label>
              </div>
            </div>
          ))}
          
          <button
            type="button"
            onClick={addImageField}
            className="w-full p-2 border-dashed border-2 rounded-md text-gray-600 hover:bg-gray-50 mb-4"
          >
            + Add Another Image
          </button>
        </div>
        
        {/* Submit Button */}
        <button
          type="submit"
          disabled={isLoading || !selectedMobile}
          className={`w-full p-3 rounded-md text-white font-medium ${
            isLoading || !selectedMobile ? 'bg-blue-300' : 'bg-blue-600 hover:bg-blue-700'
          }`}
        >
          {isLoading ? 'Uploading...' : 'Upload Images'}
        </button>
      </form>
    </div>
  );
};

export default MobileImageUploadForm; 