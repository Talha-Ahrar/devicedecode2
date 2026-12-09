import React, { useState, useEffect, useRef } from "react";
import { toast } from "react-hot-toast";

const Mobiles = ({ mobileId, onClose }) => {
  // Initial form state
  const initialFormState = {
    brand: "",
    model: "",
    headerImage: "",
    seoTitle: "",
    metaDescription: "",
    releaseDate: "",
    isActive: true,
    slug: "",
    tags: [],
    expectedReleaseDate: "",
    ramStorage: [{ ram: null, storage: null }],
    sections: {},
    Price: [{ price: "", description: "", link: "" }],
    createdBy: "",
    views: { default: 0 },
    favorites: { default: 0 },
  };

  // Local storage key
  const LOCAL_STORAGE_KEY = `mobileFormData_${mobileId || 'new'}`;

  // State initialization with local storage check
  const [formData, setFormData] = useState(() => {
    // Try to get data from local storage
    if (typeof window !== 'undefined') {
      const savedData = localStorage.getItem(LOCAL_STORAGE_KEY);
      if (savedData) {
        try {
          return JSON.parse(savedData);
        } catch (e) {
          console.error("Error parsing saved form data:", e);
        }
      }
    }
    return initialFormState;
  });

  const [releaseDateType, setReleaseDateType] = useState('date');
  const [brands, setBrands] = useState([]);
  const [tag, setTag] = useState("");
  const [showSectionNameInput, setShowSectionNameInput] = useState(false);
  const inputRefs = useRef([]);
  const [mobileSpecs, setMobileSpecs] = useState([]);
  const [selectedSpec, setSelectedSpec] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [unsavedChanges, setUnsavedChanges] = useState(false);

  // Effect to initialize release date type based on formData
  useEffect(() => {
    if (formData.releaseDate === "Coming Soon") {
      setReleaseDateType('coming-soon');
    } else {
      setReleaseDateType('date');
    }
  }, [formData.releaseDate]);

  // Save to local storage whenever formData changes
  useEffect(() => {
    // Don't save to local storage during initial loading
    if (!isLoading && typeof window !== 'undefined') {
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(formData));
      setUnsavedChanges(true);
    }
  }, [formData, isLoading, LOCAL_STORAGE_KEY]);

  // Handle window/tab close with unsaved changes
  useEffect(() => {
    const handleBeforeUnload = (e) => {
      if (unsavedChanges) {
        // Standard for most browsers
        e.preventDefault();
        // For older browsers
        const message = "You have unsaved changes. Are you sure you want to leave?";
        e.returnValue = message;
        return message;
      }
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    
    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
    };
  }, [unsavedChanges]);

  useEffect(() => {
    fetchBrands();
    fetchMobileSpecs();
  }, []);

  // For mobile data fetching (only when editing)
  useEffect(() => {
    if (mobileId) {
      fetchMobileData();
    } else {
      setIsLoading(false);
    }
  }, [mobileId]);

  const fetchMobileData = async () => {
    try {
      setIsLoading(true);
      const response = await fetch(`/api/userapi/mobiles/${mobileId}`, {
        credentials: 'include'
      });

      if (!response.ok) throw new Error('Failed to fetch mobile data');

      const data = await response.json();

      // Check if we should use local storage data or fresh data
      const savedData = localStorage.getItem(LOCAL_STORAGE_KEY);
      
      if (savedData) {
        try {
          const parsedSavedData = JSON.parse(savedData);
          // Show toast informing user about recovered data
          toast.success("Recovered your unsaved changes", { duration: 3000 });
          setFormData(parsedSavedData);
        } catch (e) {
          console.error("Error parsing saved data:", e);
          setFormData(data);
        }
      } else {
        setFormData(data);
      }

      // Set release date type based on data
      if (data.releaseDate && data.releaseDate.trim() === "Coming Soon") {
        setReleaseDateType('coming-soon');
      } else {
        setReleaseDateType('date');
      }

    } catch (error) {
      toast.error('Error fetching mobile data');
      console.error('Error:', error);
    } finally {
      setIsLoading(false);
      // Initially, there are no unsaved changes when we just loaded the data
      setUnsavedChanges(false);
    }
  };

  const fetchMobileSpecs = async () => {
    try {
      const response = await fetch('/api/userapi/mobiles/getmobilespecs', {
        credentials: 'include'
      });

      if (!response.ok) throw new Error('Failed to fetch mobile specifications');

      const data = await response.json();
      setMobileSpecs(data);
    } catch (error) {
      toast.error('Error fetching mobile specifications');
      console.error('Error:', error);
    }
  };

  const fetchBrands = async () => {
    try {
      const response = await fetch('/api/userapi/mobiles/getmobilebrands');

      if (response.ok) {
        const data = await response.json();
        // Since data is directly an array of brand objects
        const brandNames = data.map(brand => brand.name);
        setBrands(brandNames);
      } else {
        console.error("Failed to fetch brands, Status:", response.status);
        setBrands([]);
        toast.error("Failed to load brands");
      }
    } catch (error) {
      console.error("Error fetching brands:", error);
      setBrands([]);
      toast.error("Error loading brands");
    }
  };

  // Function to clear local storage after successful submission
  const clearSavedFormData = () => {
    if (typeof window !== 'undefined') {
      localStorage.removeItem(LOCAL_STORAGE_KEY);
      setUnsavedChanges(false);
    }
  };

  const addRamStorage = () => {
    setFormData(prevState => ({
      ...prevState,
      ramStorage: [...prevState.ramStorage, { ram: null, storage: null }]
    }));
  };

  const removeRamStorage = (index) => {
    if (formData.ramStorage.length > 1) {
      setFormData(prevState => ({
        ...prevState,
        ramStorage: prevState.ramStorage.filter((_, i) => i !== index)
      }));
    } else {
      toast.error("Cannot remove the last RAM/Storage entry");
    }
  };

  const handleRamStorageChange = (index, field, value) => {
    const newRamStorage = [...formData.ramStorage];
    newRamStorage[index] = {
      ...newRamStorage[index],
      [field]: value
    };

    setFormData(prevState => ({
      ...prevState,
      ramStorage: newRamStorage
    }));

    // Set focus back to the input field
    setTimeout(() => {
      if (inputRefs.current[index]) {
        inputRefs.current[index].focus();
      }
    }, 0);
  };

  const validateForm = () => {
    // Basic fields validation
    if (!formData.brand?.trim()) {
      toast.error("Please select a brand");
      return false;
    }
    if (!formData.model?.trim()) {
      toast.error("Please enter a model");
      return false;
    }
    if (!formData.headerImage) {
      toast.error("Please upload an image");
      return false;
    }
    if (!formData.seoTitle?.trim()) {
      toast.error("Please enter SEO title");
      return false;
    }
    if (!formData.metaDescription?.trim()) {
      toast.error("Please enter meta description");
      return false;
    }

    // Validate RAM/Storage
    for (const rs of formData.ramStorage) {
      if (!rs.ram || !rs.storage) {
        toast.error("Please select both RAM and Storage for all configurations");
        return false;
      }
      // Validate that RAM and Storage are positive numbers
      if (rs.ram <= 0 || rs.storage <= 0) {
        toast.error("RAM and Storage values must be positive numbers");
        return false;
      }
    }

    // Validate Price
    for (const price of formData.Price) {
      if (!price.price || !price.description?.trim()) {
        toast.error("Please fill price and description for all price entries");
        return false;
      }
    }

    // Validate Sections
    for (const [sectionName, specifications] of Object.entries(formData.sections)) {
      for (const spec of specifications) {
        if (!spec.title?.trim() || !spec.description?.trim()) {
          toast.error(`Please fill all fields in ${sectionName} section`);
          return false;
        }
        // Note: link can be empty
      }
    }

    if (formData.releaseDate === 'Coming Soon' && !formData.expectedReleaseDate) {
      toast.error("Please provide an expected release date");
      return false;
    }

    return true;
  };

  const handleAddTag = () => {
    if (!tag.trim()) return;

    const newTags = tag.split(',').map(t => t.trim()).filter(t => t !== '');

    setFormData(prevState => {
      const updatedTags = [...prevState.tags];

      newTags.forEach(newTag => {
        if (newTag && !updatedTags.includes(newTag)) {
          updatedTags.push(newTag);
        } else if (newTag) {
          toast.error(`Tag "${newTag}" already exists`);
        }
      });

      return {
        ...prevState,
        tags: updatedTags
      };
    });

    setTag("");
  };

  const handleRemoveTag = (tagToRemove) => {
    setFormData({
      ...formData,
      tags: formData.tags.filter((t) => t !== tagToRemove),
    });
  };

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      if (file.size > 5000000) {
        // 5MB limit
        toast.error("Image size should be less than 5MB");
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        setFormData({
          ...formData,
          headerImage: reader.result,
        });
      };
      reader.readAsDataURL(file);
    }
  };

  const handleChange = (e, section, index, field) => {
    // Ensure event target is defined before extracting values
    if (!e.target) return;

    const { name, value } = e.target;

    // Handle Price section changes
    if (section === "Price") {
      const newPrice = [...formData.Price];
      newPrice[index][field] = value;
      setFormData({
        ...formData,
        Price: newPrice,
      });
      return;
    }

    // Handle other sections (specifications)
    if (section) {
      const newSections = { ...formData.sections };
      newSections[section][index][field] = value;
      setFormData({
        ...formData,
        sections: newSections,
      });
      return;
    }

    // Handle brand and model changes with slug generation
    if (name === "brand" || name === "model") {
      setFormData(prevState => {
        const newBrand = name === "brand" ? value : prevState.brand;
        const newModel = name === "model" ? value : prevState.model;

        // Only generate slug if both brand and model exist
        const newSlug = newBrand && newModel
          ? `${newBrand}-${newModel}`
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, '-') // Replace special chars with hyphen
            .replace(/-+/g, '-')         // Replace multiple hyphens with single hyphen
            .replace(/^-+|-+$/g, '')     // Remove leading/trailing hyphens
          : prevState.slug;

        return {
          ...prevState,
          [name]: value,
          slug: newSlug
        };
      });
      return;
    }

    // Handle release date validation
    if (name === "releaseDate") {
      if (releaseDateType === 'coming-soon') {
        // When in "Coming Soon" mode, allow setting an expected release date
        setFormData(prevState => ({
          ...prevState,
          releaseDate: "Coming Soon",
          expectedReleaseDate: value
        }));
      } else {
        // For regular date selection
        if (/^\d{4}-\d{2}-\d{2}$/.test(value) || value === "") {
          setFormData(prevState => ({
            ...prevState,
            releaseDate: value,
            expectedReleaseDate: "" // Clear expected release date
          }));
        }
      }
      return;
    }

    // Handle all other field changes
    setFormData(prevState => ({
      ...prevState,
      [name]: value
    }));
  };

  const addPrice = () => {
    setFormData({
      ...formData,
      Price: [...formData.Price, { price: "", description: "", link: "" }],
    });
  };

  const removePrice = (index) => {
    if (formData.Price.length > 1) {
      const newPrice = [...formData.Price];
      newPrice.splice(index, 1);
      setFormData({
        ...formData,
        Price: newPrice,
      });
    } else {
      toast.error("Cannot remove the last price entry");
    }
  };

  const addSpecification = (section) => {
    if (section === "Price") {
      addPrice();
      return;
    }
    const newSections = { ...formData.sections };
    newSections[section].push({ title: "", description: "", link: "" });
    setFormData({
      ...formData,
      sections: newSections,
    });
  };

  const removeSpecification = (section, index) => {
    if (section === "Price") {
      removePrice(index);
      return;
    }
    if (formData.sections[section].length > 1) {
      const newSections = { ...formData.sections };
      newSections[section].splice(index, 1);
      setFormData({
        ...formData,
        sections: newSections,
      });
    } else {
      toast.error("Cannot remove the last specification");
    }
  };

  const handleAddSection = () => {
    if (!selectedSpec) {
      toast.error("Please select a specification section");
      return;
    }

    if (formData.sections[selectedSpec.name]) {
      toast.error("Section already exists");
      return;
    }

    setFormData({
      ...formData,
      sections: {
        ...formData.sections,
        [selectedSpec.name]: [{ title: "", description: "", link: "" }],
      },
    });

    setSelectedSpec(null);
    setShowSectionNameInput(false);
  };

  const removeSection = (sectionName) => {
    const newSections = { ...formData.sections };
    delete newSections[sectionName];
    setFormData({
      ...formData,
      sections: newSections,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validateForm()) {
      return;
    }

    const loadingToast = toast.loading(
      mobileId ? 'Updating mobile details...' : 'Creating new mobile...',
      { duration: Infinity }
    );

    try {
      const response = await fetch(
        mobileId ? `/api/userapi/mobiles/${mobileId}` : '/api/userapi/mobiles/savemobile',
        {
          method: mobileId ? 'PUT' : 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(formData),
          credentials: 'include'
        }
      );

      const data = await response.json();
      toast.dismiss(loadingToast);

      if (data.status === 'success') {
        // Clear saved form data
        clearSavedFormData();
        
        // Show success toast and wait before closing
        await new Promise((resolve) => {
          toast.success(
            mobileId ? 'Mobile updated successfully!' : 'New mobile created successfully!',
            {
              duration: 3000,
              onClose: resolve
            }
          );
          // Delay closing the modal
          setTimeout(() => {
            if (onClose) onClose();
          }, 1000);
        });
      } else {
        toast.error(data.message || 'Failed to save mobile details', {
          duration: 3000
        });
      }
    } catch (error) {
      console.error("Error in handleSubmit:", error);
      toast.dismiss(loadingToast);
      toast.error('Something went wrong while saving', {
        duration: 3000
      });
    }
  };

  // Function to discard changes and restore from server
  const handleDiscardChanges = () => {
    // Show confirmation dialog
    if (window.confirm("Are you sure you want to discard all unsaved changes?")) {
      // Clear local storage
      clearSavedFormData();
      
      // If editing existing mobile, re-fetch data from server
      if (mobileId) {
        fetchMobileData();
      } else {
        // If creating new mobile, reset to initial state
        setFormData(initialFormState);
      }
      
      toast.success("Changes discarded");
    }
  };

  const RAM_OPTIONS = [
    { label: "1 GB", value: 1 },
    { label: "2 GB", value: 2 },
    { label: "3 GB", value: 3 },
    { label: "4 GB", value: 4 },
    { label: "6 GB", value: 6 },
    { label: "8 GB", value: 8 },
    { label: "12 GB", value: 12 },
     { label: "14 GB", value: 14 },
    { label: "16 GB", value: 16 },
    { label: "18 GB", value: 18 },
    { label: "24 GB", value: 24 },

    { label: "32 GB", value: 32 }
  ];

  const STORAGE_OPTIONS = [
    { label: "16 GB", value: 16 },
    { label: "32 GB", value: 32 },
    { label: "64 GB", value: 64 },
    { label: "128 GB", value: 128 },
    { label: "256 GB", value: 256 },
    { label: "512 GB", value: 512 },
    { label: "1 TB", value: 1024 },
    { label: "2 TB", value: 2048 }
  ];

  const RamStorageSection = () => (
    <div className="bg-white rounded-lg p-4 shadow-sm">
      <div className="flex justify-between items-center mb-3">
        <h2 className="text-lg font-medium">RAM and Storage</h2>
        <button
          type="button"
          onClick={addRamStorage}
          className="px-3 py-1 bg-blue-500 text-white text-sm rounded hover:bg-blue-600"
        >
          Add RAM/Storage
        </button>
      </div>

      <div className="space-y-3">
        {formData.ramStorage.map((item, index) => (
          <div key={`ramStorage-${index}`} className="p-3 bg-gray-50 rounded">
            <div className="flex justify-between items-center mb-2">
              <span className="text-sm">Configuration {index + 1}</span>
              <button
                type="button"
                onClick={() => removeRamStorage(index)}
                className="text-red-500 text-sm"
              >
                Remove
              </button>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  RAM
                </label>

                <select
                  value={item.ram || ''}  // Add || '' to handle null or undefined
                  onChange={(e) => handleRamStorageChange(index, "ram", parseInt(e.target.value) || '')}
                  className="w-full p-1.5 text-sm border rounded bg-white"
                >
                  <option value="">Select RAM</option>
                  {RAM_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>

              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Storage
                </label>

                <select
                  value={item.storage || ''}  // Add || '' to handle null or undefined
                  onChange={(e) => handleRamStorageChange(index, "storage", parseInt(e.target.value) || '')}
                  className="w-full p-1.5 text-sm border rounded bg-white"
                >
                  <option value="">Select Storage</option>
                  {STORAGE_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );

  // Display loading state while data is being fetched
  if (isLoading && mobileId) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto p-4">
      {/* Unsaved changes notification */}
      {unsavedChanges && (
        <div className="bg-yellow-50 border-l-4 border-yellow-400 p-4 mb-4">
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <svg className="h-5 w-5 text-yellow-400" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
              </svg>
            </div>
            <div className="ml-3">
              <p className="text-sm text-yellow-700">
                You have unsaved changes that are saved locally.
              </p>
            </div>
            <div className="ml-auto">
              <button
                onClick={handleDiscardChanges}
                className="text-sm text-yellow-700 underline hover:text-yellow-900"
              >
                Discard Changes
              </button>
            </div>
          </div>
        </div>
      )}
      
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="bg-white rounded-lg p-4 shadow-sm">
          <h2 className="text-lg font-medium mb-3">Mobiles info</h2>

          <div className="space-y-3">
            <div>
              <input
                type="file"
                onChange={handleImageChange}
                accept="image/*"
                className="w-full text-sm border rounded p-1.5"
              />
              {formData.headerImage && (
                <img
                  src={formData.headerImage}
                  alt="Preview"
                  className="h-16 w-16 object-cover rounded mt-2"
                />
              )}
            </div>
            <div className="grid grid-cols-2 gap-3">
              <select
                name="brand"
                value={formData.brand || ''}  // Add || '' to handle null or undefined
                onChange={handleChange}
                className="w-full p-1.5 text-sm border rounded"
              >
                {/* Only show "Select Brand" if no brand is selected */}
                {!formData.brand && <option value="">Select Brand</option>}
                {brands && brands.length > 0 ? (
                  brands.map((brand) => (
                    <option key={brand} value={brand}>
                      {brand}
                    </option>
                  ))
                ) : (
                  <option value="" disabled>Loading brands...</option>
                )}
              </select>

              <input
                type="text"
                name="model"
                placeholder="Model"
                value={formData.model}
                onChange={handleChange}
                className="w-full p-1.5 text-sm border rounded"
              />
            </div>

            <input
              type="text"
              name="slug"
              placeholder="Slug"
              value={formData.slug}
              disabled
              className="w-full p-1.5 text-sm border rounded bg-gray-100 mt-3"
            />

            <div className="flex flex-col gap-2">
              <label className="text-sm text-gray-600">Release Date</label>
              <div className="flex gap-4 mb-2">
                <label className="flex items-center">
                  <input
                    type="radio"
                    name="releaseDateType"
                    value="date"
                    checked={releaseDateType === 'date'}
                    onChange={(e) => {
                      setReleaseDateType('date');
                      setFormData(prev => ({
                        ...prev,
                        releaseDate: '',
                        expectedReleaseDate: '' // Clear expected release date
                      }));
                    }}
                    className="mr-2"
                  />
                  <span className="text-sm"> Release Date:</span>
                </label>
                <label className="flex items-center">
                  <input
                    type="radio"
                    name="releaseDateType"
                    value="coming-soon"
                    checked={releaseDateType === 'coming-soon'}
                    onChange={(e) => {
                      setReleaseDateType('coming-soon');
                      setFormData(prev => ({
                        ...prev,
                        releaseDate: 'Coming Soon',
                      }));
                    }}
                    className="mr-2"
                  />
                  <span className="text-sm">Coming Soon</span>
                </label>
              </div>
              {releaseDateType === 'date' ? (
                <input
                  type="date"
                  name="releaseDate"
                  value={formData.releaseDate}
                  onChange={handleChange}
                  className="w-full p-1.5 text-sm border rounded"
                  title="Release Date"
                />
              ) : (
                <div className="space-y-2">
                  <input
                    type="text"
                    value="Coming Soon"
                    disabled
                    className="w-full p-1.5 text-sm border rounded bg-gray-50"
                  />
                  <p>Expected Release Date:</p>
                  <input
                    type="date"
                    name="expectedReleaseDate"
                    value={formData.expectedReleaseDate}
                    onChange={handleChange}
                    className="w-full p-1.5 text-sm border rounded"
                    title="Expected Release Date"
                    placeholder="Expected Release Date"
                  />
                </div>
              )}
            </div>

            <input
              type="text"
              name="seoTitle"
              placeholder="SEO Title"
              value={formData.seoTitle}
              onChange={handleChange}
              className="w-full p-1.5 text-sm border rounded"
            />
            <textarea
              name="metaDescription"
              placeholder="Meta Description"
              value={formData.metaDescription}
              onChange={handleChange}
              className="w-full p-1.5 text-sm border rounded"
              rows="2"
            />

            <div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={tag}
                  onChange={(e) => setTag(e.target.value)}
                  onKeyPress={(e) =>
                    e.key === "Enter" && (e.preventDefault(), handleAddTag())
                  }
                  className="flex-1 p-1.5 text-sm border rounded"
                  placeholder="Add a tag"
                />
                <button
                  type="button"
                  onClick={handleAddTag}
                  className="px-3 py-1.5 bg-blue-500 text-white text-sm rounded hover:bg-blue-600"
                >
                  Add
                </button>
              </div>
              <div className="flex flex-wrap gap-1 mt-2">
                {formData.tags.map((t, index) => (
                  <span
                    key={index}
                    className="bg-gray-100 px-2 py-0.5 text-sm rounded-full flex items-center"
                  >
                    {t}
                    <button
                      type="button"
                      onClick={() => handleRemoveTag(t)}
                      className="ml-1 text-red-500"
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
        <RamStorageSection />
        {/* Price Section */}
        <div className="bg-white rounded-lg p-4 shadow-sm">
          <div className="flex justify-between items-center mb-3">
            <h2 className="text-lg font-medium">Price</h2>
            <button
              type="button"
              onClick={() => addPrice()}
              className="px-3 py-1 bg-blue-500 text-white text-sm rounded hover:bg-blue-600"
            >
              Add Price
            </button>
          </div>

          <div className="space-y-3">
            {formData.Price.map((price, index) => (
              <div key={index} className="p-3 bg-gray-50 rounded">
                <div className="flex justify-between items-center mb-2">
                  <span className="text-sm">Price Entry {index + 1}</span>
                  <button
                    type="button"
                    onClick={() => removePrice(index)}
                    className="text-red-500 text-sm"
                  >
                    Remove
                  </button>
                </div>
                <div className="space-y-2">
                  <input
                    type="number"
                    placeholder="Price"
                    value={price.price}
                    onChange={(e) => handleChange(e, "Price", index, "price")}
                    className="w-full p-1.5 text-sm border rounded"
                  />
                  <input
                    type="text"
                    placeholder="Description"
                    value={price.description}
                    onChange={(e) =>
                      handleChange(e, "Price", index, "description")
                    }
                    className="w-full p-1.5 text-sm border rounded"
                  />
                  <input
                    type="url"
                    placeholder="Link"
                    value={price.link}
                    onChange={(e) => handleChange(e, "Price", index, "link")}
                    className="w-full p-1.5 text-sm border rounded"
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Specifications */}
        <div className="bg-white rounded-lg p-4 shadow-sm">
          <h2 className="text-lg font-medium mb-4">Specifications</h2>

          <div className="space-y-4">
          {Object.entries(formData.sections).map(([section, specifications]) => {
              // Find the matching spec from mobileSpecs to get subnames
              const sectionSpec = mobileSpecs.find(spec => spec.name === section);
              
              return (
                <div key={section} className="p-3 border rounded">
                  <div className="flex justify-between items-center mb-2">
                    <h3 className="font-medium text-sm">{section}</h3>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => addSpecification(section)}
                        className="px-2 py-1 bg-blue-500 text-white text-xs rounded hover:bg-blue-600"
                      >
                        Add Spec
                      </button>
                      <button
                        type="button"
                        onClick={() => removeSection(section)}
                        className="px-2 py-1 bg-red-500 text-white text-xs rounded hover:bg-red-600"
                      >
                        Remove
                      </button>
                    </div>
                  </div>

                  <div className="space-y-3">
                    {specifications.map((spec, index) => (
                      <div key={index} className="p-3 bg-gray-50 rounded">
                        <div className="flex justify-between items-center mb-2">
                          <span className="text-xs">Specification {index + 1}</span>
                          <button
                            type="button"
                            onClick={() => removeSpecification(section, index)}
                            className="text-red-500 text-xs"
                          >
                            Remove
                          </button>
                        </div>
                        <div className="space-y-2">
                          <select
                            value={spec.title}
                            onChange={(e) => handleChange(e, section, index, "title")}
                            className="w-full p-1.5 text-sm border rounded"
                          >
                            <option value="">Select Title</option>
                            {sectionSpec?.subnames.map((subname, i) => (
                              <option key={i} value={subname}>
                                {subname}
                              </option>
                            ))}
                          </select>
                          <input
                            type="text"
                            placeholder="Description"
                            value={spec.description}
                            onChange={(e) => handleChange(e, section, index, "description")}
                            className="w-full p-1.5 text-sm border rounded"
                          />
                          <input
                            type="url"
                            placeholder="Link"
                            value={spec.link}
                            onChange={(e) => handleChange(e, section, index, "link")}
                            className="w-full p-1.5 text-sm border rounded"
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Add Section Input - Moved to bottom */}
          {showSectionNameInput ? (
          <div className="mt-4 space-y-3">
            <div className="flex flex-col gap-2">
              <select
                value={selectedSpec ? selectedSpec.name : ""}
                onChange={(e) => {
                  const spec = mobileSpecs.find(s => s.name === e.target.value);
                  setSelectedSpec(spec);
                }}
                className="w-full p-1.5 text-sm border rounded"
              >
                <option value="">Select Specification Section</option>
                {mobileSpecs.map((spec) => (
                  <option key={spec._id} value={spec.name}>
                    {spec.name}
                  </option>
                ))}
              </select>
              
              {selectedSpec && (
                <div className="text-sm text-gray-600">
                  <p>Available specifications:</p>
                  <ul className="list-disc ml-4 mt-1">
                    {selectedSpec.subnames.map((subname, index) => (
                      <li key={index}>{subname}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
            
            <div className="flex gap-2">
              <button
                type="button"
                onClick={handleAddSection}
                className="px-3 py-1 bg-blue-500 text-white text-sm rounded hover:bg-blue-600"
              >
                Add
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowSectionNameInput(false);
                  setSelectedSpec(null);
                }}
                className="px-3 py-1 bg-gray-500 text-white text-sm rounded hover:bg-gray-600"
              >
                Cancel
              </button>
            </div>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setShowSectionNameInput(true)}
            className="mt-4 w-full px-3 py-2 bg-green-500 text-white text-sm rounded hover:bg-green-600 flex items-center justify-center gap-2"
          >
            <span>Add New Section</span>
          </button>
        )}
        </div>

        {/* Submit and Action Buttons */}
        <div className="flex gap-4">
          <button
            type="submit"
            className="flex-1 py-2 bg-blue-500 text-white text-sm rounded hover:bg-blue-600"
          >
            Save Mobile Details
          </button>
          
          {unsavedChanges && (
            <button
              type="button"
              onClick={handleDiscardChanges}
              className="flex-1 py-2 bg-gray-300 text-gray-800 text-sm rounded hover:bg-gray-400"
            >
              Discard Changes
            </button>
          )}
        </div>
      </form>
    </div>
  );
};

export default Mobiles;































// import React, { useState, useEffect, useRef } from "react";
// import { toast } from "react-hot-toast";

// const Mobiles = ({ mobileId, onClose }) => {
//   // Initial form state
//   const initialFormState = {
//     brand: "",
//     model: "",
//     headerImage: "",
//     seoTitle: "",
//     metaDescription: "",
//     releaseDate: "",
//     isActive: true,
//     slug: "",
//     tags: [],
//     expectedReleaseDate: "",
//     ramStorage: [{ ram: null, storage: null }],
//     sections: {},
//     Price: [{ price: "", description: "", link: "" }],
//     createdBy: "",
//     views: { default: 0 },
//     favorites: { default: 0 },
//   };

//   // Local storage key
//   const LOCAL_STORAGE_KEY = `mobileFormData_${mobileId || 'new'}`;

//   // State initialization with local storage check
//   const [formData, setFormData] = useState(() => {
//     // Try to get data from local storage
//     if (typeof window !== 'undefined') {
//       const savedData = localStorage.getItem(LOCAL_STORAGE_KEY);
//       if (savedData) {
//         try {
//           return JSON.parse(savedData);
//         } catch (e) {
//           console.error("Error parsing saved form data:", e);
//         }
//       }
//     }
//     return initialFormState;
//   });

//   const [releaseDateType, setReleaseDateType] = useState('date');
//   const [brands, setBrands] = useState([]);
//   const [tag, setTag] = useState("");
//   const [showSectionNameInput, setShowSectionNameInput] = useState(false);
//   const inputRefs = useRef([]);
//   const [mobileSpecs, setMobileSpecs] = useState([]);
//   const [selectedSpec, setSelectedSpec] = useState(null);
//   const [isLoading, setIsLoading] = useState(true);
//   const [unsavedChanges, setUnsavedChanges] = useState(false);

//   // Effect to initialize release date type based on formData
//   useEffect(() => {
//     if (formData.releaseDate === "Coming Soon") {
//       setReleaseDateType('coming-soon');
//     } else {
//       setReleaseDateType('date');
//     }
//   }, [formData.releaseDate]);

//   // Save to local storage whenever formData changes
//   useEffect(() => {
//     // Don't save to local storage during initial loading
//     if (!isLoading && typeof window !== 'undefined') {
//       localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(formData));
//       setUnsavedChanges(true);
//     }
//   }, [formData, isLoading, LOCAL_STORAGE_KEY]);

//   // Handle window/tab close with unsaved changes
//   useEffect(() => {
//     const handleBeforeUnload = (e) => {
//       if (unsavedChanges) {
//         // Standard for most browsers
//         e.preventDefault();
//         // For older browsers
//         const message = "You have unsaved changes. Are you sure you want to leave?";
//         e.returnValue = message;
//         return message;
//       }
//     };

//     window.addEventListener('beforeunload', handleBeforeUnload);
    
//     return () => {
//       window.removeEventListener('beforeunload', handleBeforeUnload);
//     };
//   }, [unsavedChanges]);

//   useEffect(() => {
//     fetchBrands();
//     fetchMobileSpecs();
//   }, []);

//   // For mobile data fetching (only when editing)
//   useEffect(() => {
//     if (mobileId) {
//       fetchMobileData();
//     } else {
//       setIsLoading(false);
//     }
//   }, [mobileId]);

//   const fetchMobileData = async () => {
//     try {
//       setIsLoading(true);
//       const response = await fetch(`/api/userapi/mobiles/${mobileId}`, {
//         credentials: 'include'
//       });

//       if (!response.ok) throw new Error('Failed to fetch mobile data');

//       const data = await response.json();

//       // Check if we should use local storage data or fresh data
//       const savedData = localStorage.getItem(LOCAL_STORAGE_KEY);
      
//       if (savedData) {
//         try {
//           const parsedSavedData = JSON.parse(savedData);
//           // Show toast informing user about recovered data
//           toast.success("Recovered your unsaved changes", { duration: 3000 });
//           setFormData(parsedSavedData);
//         } catch (e) {
//           console.error("Error parsing saved data:", e);
//           setFormData(data);
//         }
//       } else {
//         setFormData(data);
//       }

//       // Set release date type based on data
//       if (data.releaseDate && data.releaseDate.trim() === "Coming Soon") {
//         setReleaseDateType('coming-soon');
//       } else {
//         setReleaseDateType('date');
//       }

//     } catch (error) {
//       toast.error('Error fetching mobile data');
//       console.error('Error:', error);
//     } finally {
//       setIsLoading(false);
//       // Initially, there are no unsaved changes when we just loaded the data
//       setUnsavedChanges(false);
//     }
//   };

//   const fetchMobileSpecs = async () => {
//     try {
//       const response = await fetch('/api/userapi/mobiles/getmobilespecs', {
//         credentials: 'include'
//       });

//       if (!response.ok) throw new Error('Failed to fetch mobile specifications');

//       const data = await response.json();
//       setMobileSpecs(data);
//     } catch (error) {
//       toast.error('Error fetching mobile specifications');
//       console.error('Error:', error);
//     }
//   };

//   const fetchBrands = async () => {
//     try {
//       const response = await fetch('/api/userapi/mobiles/getmobilebrands');

//       if (response.ok) {
//         const data = await response.json();
//         // Since data is directly an array of brand objects
//         const brandNames = data.map(brand => brand.name);
//         setBrands(brandNames);
//       } else {
//         console.error("Failed to fetch brands, Status:", response.status);
//         setBrands([]);
//         toast.error("Failed to load brands");
//       }
//     } catch (error) {
//       console.error("Error fetching brands:", error);
//       setBrands([]);
//       toast.error("Error loading brands");
//     }
//   };

//   // Function to clear local storage after successful submission
//   const clearSavedFormData = () => {
//     if (typeof window !== 'undefined') {
//       localStorage.removeItem(LOCAL_STORAGE_KEY);
//       setUnsavedChanges(false);
//     }
//   };

//   const addRamStorage = () => {
//     setFormData(prevState => ({
//       ...prevState,
//       ramStorage: [...prevState.ramStorage, { ram: null, storage: null }]
//     }));
//   };

//   const removeRamStorage = (index) => {
//     if (formData.ramStorage.length > 1) {
//       setFormData(prevState => ({
//         ...prevState,
//         ramStorage: prevState.ramStorage.filter((_, i) => i !== index)
//       }));
//     } else {
//       toast.error("Cannot remove the last RAM/Storage entry");
//     }
//   };

//   const handleRamStorageChange = (index, field, value) => {
//     const newRamStorage = [...formData.ramStorage];
//     newRamStorage[index] = {
//       ...newRamStorage[index],
//       [field]: value
//     };

//     setFormData(prevState => ({
//       ...prevState,
//       ramStorage: newRamStorage
//     }));

//     // Set focus back to the input field
//     setTimeout(() => {
//       if (inputRefs.current[index]) {
//         inputRefs.current[index].focus();
//       }
//     }, 0);
//   };

//   const validateForm = () => {
//     // Basic fields validation
//     if (!formData.brand?.trim()) {
//       toast.error("Please select a brand");
//       return false;
//     }
//     if (!formData.model?.trim()) {
//       toast.error("Please enter a model");
//       return false;
//     }
//     if (!formData.headerImage) {
//       toast.error("Please upload an image");
//       return false;
//     }
//     if (!formData.seoTitle?.trim()) {
//       toast.error("Please enter SEO title");
//       return false;
//     }
//     if (!formData.metaDescription?.trim()) {
//       toast.error("Please enter meta description");
//       return false;
//     }

//     // Validate RAM/Storage
//     for (const rs of formData.ramStorage) {
//       if (!rs.ram || !rs.storage) {
//         toast.error("Please select both RAM and Storage for all configurations");
//         return false;
//       }
//       // Validate that RAM and Storage are positive numbers
//       if (rs.ram <= 0 || rs.storage <= 0) {
//         toast.error("RAM and Storage values must be positive numbers");
//         return false;
//       }
//     }

//     // Validate Price
//     for (const price of formData.Price) {
//       if (!price.price || !price.description?.trim()) {
//         toast.error("Please fill price and description for all price entries");
//         return false;
//       }
//     }

//     // Validate Sections
//     for (const [sectionName, specifications] of Object.entries(formData.sections)) {
//       for (const spec of specifications) {
//         if (!spec.title?.trim() || !spec.description?.trim()) {
//           toast.error(`Please fill all fields in ${sectionName} section`);
//           return false;
//         }
//         // Note: link can be empty
//       }
//     }

//     if (formData.releaseDate === 'Coming Soon' && !formData.expectedReleaseDate) {
//       toast.error("Please provide an expected release date");
//       return false;
//     }

//     return true;
//   };

//   const handleAddTag = () => {
//     if (!tag.trim()) return;

//     const newTags = tag.split(',').map(t => t.trim()).filter(t => t !== '');

//     setFormData(prevState => {
//       const updatedTags = [...prevState.tags];

//       newTags.forEach(newTag => {
//         if (newTag && !updatedTags.includes(newTag)) {
//           updatedTags.push(newTag);
//         } else if (newTag) {
//           toast.error(`Tag "${newTag}" already exists`);
//         }
//       });

//       return {
//         ...prevState,
//         tags: updatedTags
//       };
//     });

//     setTag("");
//   };

//   const handleRemoveTag = (tagToRemove) => {
//     setFormData({
//       ...formData,
//       tags: formData.tags.filter((t) => t !== tagToRemove),
//     });
//   };

//   const handleImageChange = (e) => {
//     const file = e.target.files[0];
//     if (file) {
//       if (file.size > 5000000) {
//         // 5MB limit
//         toast.error("Image size should be less than 5MB");
//         return;
//       }
//       const reader = new FileReader();
//       reader.onloadend = () => {
//         setFormData({
//           ...formData,
//           headerImage: reader.result,
//         });
//       };
//       reader.readAsDataURL(file);
//     }
//   };

//   const handleChange = (e, section, index, field) => {
//     // Ensure event target is defined before extracting values
//     if (!e.target) return;

//     const { name, value } = e.target;

//     // Handle Price section changes
//     if (section === "Price") {
//       const newPrice = [...formData.Price];
//       newPrice[index][field] = value;
//       setFormData({
//         ...formData,
//         Price: newPrice,
//       });
//       return;
//     }

//     // Handle other sections (specifications)
//     if (section) {
//       const newSections = { ...formData.sections };
//       newSections[section][index][field] = value;
//       setFormData({
//         ...formData,
//         sections: newSections,
//       });
//       return;
//     }

//     // Handle brand and model changes with slug generation
//     if (name === "brand" || name === "model") {
//       setFormData(prevState => {
//         const newBrand = name === "brand" ? value : prevState.brand;
//         const newModel = name === "model" ? value : prevState.model;

//         // Only generate slug if both brand and model exist
//         const newSlug = newBrand && newModel
//           ? `${newBrand}-${newModel}`
//             .toLowerCase()
//             .replace(/[^a-z0-9]+/g, '-') // Replace special chars with hyphen
//             .replace(/-+/g, '-')         // Replace multiple hyphens with single hyphen
//             .replace(/^-+|-+$/g, '')     // Remove leading/trailing hyphens
//           : prevState.slug;

//         return {
//           ...prevState,
//           [name]: value,
//           slug: newSlug
//         };
//       });
//       return;
//     }

//     // Handle release date validation
//     if (name === "releaseDate") {
//       if (releaseDateType === 'coming-soon') {
//         // When in "Coming Soon" mode, allow setting an expected release date
//         setFormData(prevState => ({
//           ...prevState,
//           releaseDate: "Coming Soon",
//           expectedReleaseDate: value
//         }));
//       } else {
//         // For regular date selection
//         if (/^\d{4}-\d{2}-\d{2}$/.test(value) || value === "") {
//           setFormData(prevState => ({
//             ...prevState,
//             releaseDate: value,
//             expectedReleaseDate: "" // Clear expected release date
//           }));
//         }
//       }
//       return;
//     }

//     // Handle all other field changes
//     setFormData(prevState => ({
//       ...prevState,
//       [name]: value
//     }));
//   };

//   const addPrice = () => {
//     setFormData({
//       ...formData,
//       Price: [...formData.Price, { price: "", description: "", link: "" }],
//     });
//   };

//   const removePrice = (index) => {
//     if (formData.Price.length > 1) {
//       const newPrice = [...formData.Price];
//       newPrice.splice(index, 1);
//       setFormData({
//         ...formData,
//         Price: newPrice,
//       });
//     } else {
//       toast.error("Cannot remove the last price entry");
//     }
//   };

//   const addSpecification = (section) => {
//     if (section === "Price") {
//       addPrice();
//       return;
//     }
//     const newSections = { ...formData.sections };
//     newSections[section].push({ title: "", description: "", link: "" });
//     setFormData({
//       ...formData,
//       sections: newSections,
//     });
//   };

//   const removeSpecification = (section, index) => {
//     if (section === "Price") {
//       removePrice(index);
//       return;
//     }
//     if (formData.sections[section].length > 1) {
//       const newSections = { ...formData.sections };
//       newSections[section].splice(index, 1);
//       setFormData({
//         ...formData,
//         sections: newSections,
//       });
//     } else {
//       toast.error("Cannot remove the last specification");
//     }
//   };

//   const handleAddSection = () => {
//     if (!selectedSpec) {
//       toast.error("Please select a specification section");
//       return;
//     }

//     if (formData.sections[selectedSpec.name]) {
//       toast.error("Section already exists");
//       return;
//     }

//     setFormData({
//       ...formData,
//       sections: {
//         ...formData.sections,
//         [selectedSpec.name]: [{ title: "", description: "", link: "" }],
//       },
//     });

//     setSelectedSpec(null);
//     setShowSectionNameInput(false);
//   };

//   const removeSection = (sectionName) => {
//     const newSections = { ...formData.sections };
//     delete newSections[sectionName];
//     setFormData({
//       ...formData,
//       sections: newSections,
//     });
//   };

//   const handleSubmit = async (e) => {
//     e.preventDefault();

//     if (!validateForm()) {
//       return;
//     }

//     const loadingToast = toast.loading(
//       mobileId ? 'Updating mobile details...' : 'Creating new mobile...',
//       { duration: Infinity }
//     );

//     try {
//       const response = await fetch(
//         mobileId ? `/api/userapi/mobiles/${mobileId}` : '/api/userapi/mobiles/savemobile',
//         {
//           method: mobileId ? 'PUT' : 'POST',
//           headers: {
//             'Content-Type': 'application/json',
//           },
//           body: JSON.stringify(formData),
//           credentials: 'include'
//         }
//       );

//       const data = await response.json();
//       toast.dismiss(loadingToast);

//       if (data.status === 'success') {
//         // Clear saved form data
//         clearSavedFormData();
        
//         // Show success toast and wait before closing
//         await new Promise((resolve) => {
//           toast.success(
//             mobileId ? 'Mobile updated successfully!' : 'New mobile created successfully!',
//             {
//               duration: 3000,
//               onClose: resolve
//             }
//           );
//           // Delay closing the modal
//           setTimeout(() => {
//             if (onClose) onClose();
//           }, 1000);
//         });
//       } else {
//         toast.error(data.message || 'Failed to save mobile details', {
//           duration: 3000
//         });
//       }
//     } catch (error) {
//       console.error("Error in handleSubmit:", error);
//       toast.dismiss(loadingToast);
//       toast.error('Something went wrong while saving', {
//         duration: 3000
//       });
//     }
//   };

//   // Function to discard changes and restore from server
//   const handleDiscardChanges = () => {
//     // Show confirmation dialog
//     if (window.confirm("Are you sure you want to discard all unsaved changes?")) {
//       // Clear local storage
//       clearSavedFormData();
      
//       // If editing existing mobile, re-fetch data from server
//       if (mobileId) {
//         fetchMobileData();
//       } else {
//         // If creating new mobile, reset to initial state
//         setFormData(initialFormState);
//       }
      
//       toast.success("Changes discarded");
//     }
//   };

//   const RAM_OPTIONS = [
//     { label: "2 GB", value: 2 },
//     { label: "3 GB", value: 3 },
//     { label: "4 GB", value: 4 },
//     { label: "6 GB", value: 6 },
//     { label: "8 GB", value: 8 },
//     { label: "12 GB", value: 12 },
//     { label: "16 GB", value: 16 },
//     { label: "32 GB", value: 32 }
//   ];

//   const STORAGE_OPTIONS = [
//     { label: "16 GB", value: 16 },
//     { label: "32 GB", value: 32 },
//     { label: "64 GB", value: 64 },
//     { label: "128 GB", value: 128 },
//     { label: "256 GB", value: 256 },
//     { label: "512 GB", value: 512 },
//     { label: "1 TB", value: 1024 },
//     { label: "2 TB", value: 2048 }
//   ];

//   const RamStorageSection = () => (
//     <div className="bg-white rounded-lg p-4 shadow-sm">
//       <div className="flex justify-between items-center mb-3">
//         <h2 className="text-lg font-medium">RAM and Storage</h2>
//         <button
//           type="button"
//           onClick={addRamStorage}
//           className="px-3 py-1 bg-blue-500 text-white text-sm rounded hover:bg-blue-600"
//         >
//           Add RAM/Storage
//         </button>
//       </div>

//       <div className="space-y-3">
//         {formData.ramStorage.map((item, index) => (
//           <div key={`ramStorage-${index}`} className="p-3 bg-gray-50 rounded">
//             <div className="flex justify-between items-center mb-2">
//               <span className="text-sm">Configuration {index + 1}</span>
//               <button
//                 type="button"
//                 onClick={() => removeRamStorage(index)}
//                 className="text-red-500 text-sm"
//               >
//                 Remove
//               </button>
//             </div>
//             <div className="grid grid-cols-2 gap-4">
//               <div>
//                 <label className="block text-sm font-medium text-gray-700 mb-1">
//                   RAM
//                 </label>

//                 <select
//                   value={item.ram || ''}  // Add || '' to handle null or undefined
//                   onChange={(e) => handleRamStorageChange(index, "ram", parseInt(e.target.value) || '')}
//                   className="w-full p-1.5 text-sm border rounded bg-white"
//                 >
//                   <option value="">Select RAM</option>
//                   {RAM_OPTIONS.map((option) => (
//                     <option key={option.value} value={option.value}>
//                       {option.label}
//                     </option>
//                   ))}
//                 </select>

//               </div>
//               <div>
//                 <label className="block text-sm font-medium text-gray-700 mb-1">
//                   Storage
//                 </label>

//                 <select
//                   value={item.storage || ''}  // Add || '' to handle null or undefined
//                   onChange={(e) => handleRamStorageChange(index, "storage", parseInt(e.target.value) || '')}
//                   className="w-full p-1.5 text-sm border rounded bg-white"
//                 >
//                   <option value="">Select Storage</option>
//                   {STORAGE_OPTIONS.map((option) => (
//                     <option key={option.value} value={option.value}>
//                       {option.label}
//                     </option>
//                   ))}
//                 </select>
//               </div>
//             </div>
//           </div>
//         ))}
//       </div>
//     </div>
//   );

//   // Display loading state while data is being fetched
//   if (isLoading && mobileId) {
//     return (
//       <div className="flex justify-center items-center h-64">
//         <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
//       </div>
//     );
//   }

//   return (
//     <div className="max-w-3xl mx-auto p-4">
//       {/* Unsaved changes notification */}
//       {unsavedChanges && (
//         <div className="bg-yellow-50 border-l-4 border-yellow-400 p-4 mb-4">
//           <div className="flex items-center">
//             <div className="flex-shrink-0">
//               <svg className="h-5 w-5 text-yellow-400" viewBox="0 0 20 20" fill="currentColor">
//                 <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
//               </svg>
//             </div>
//             <div className="ml-3">
//               <p className="text-sm text-yellow-700">
//                 You have unsaved changes that are saved locally.
//               </p>
//             </div>
//             <div className="ml-auto">
//               <button
//                 onClick={handleDiscardChanges}
//                 className="text-sm text-yellow-700 underline hover:text-yellow-900"
//               >
//                 Discard Changes
//               </button>
//             </div>
       
//             </div>
//           </div>
//         );
//       }