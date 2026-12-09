import React, { useState, useEffect, useRef } from "react";
import { toast } from "react-hot-toast";
import { parseMobileImport, mergeImportedSections, mobileTextFromClipboardHtml, RAM_OPTIONS, STORAGE_OPTIONS } from "./mobileImport.mjs";

const Mobiles = ({ mobileId, onClose, onDataSaved }) => {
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
  const [importText, setImportText] = useState(() =>
    typeof window !== 'undefined' ? localStorage.getItem(`${LOCAL_STORAGE_KEY}_import`) || "" : ""
  );
  const [importWarnings, setImportWarnings] = useState([]);
  const [importing, setImporting] = useState(false);
  
  // NEW: Duplicate check states
  const [duplicateError, setDuplicateError] = useState("");
  const [isCheckingDuplicate, setIsCheckingDuplicate] = useState(false);
  const duplicateCheckTimeoutRef = useRef(null);

  // Effect to initialize release date type based on formData
  useEffect(() => {
    if (formData.releaseDate === "Coming Soon") {
      setReleaseDateType('coming-soon');
    } else {
      setReleaseDateType('date');
    }
  }, [formData.releaseDate]);

  useEffect(() => {
    localStorage.setItem(`${LOCAL_STORAGE_KEY}_import`, importText);
  }, [importText, LOCAL_STORAGE_KEY]);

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

  // NEW: Effect to check for duplicates when brand or model changes
  useEffect(() => {
    // Only check for duplicates in create mode or when brand/model actually changes
    if (formData.brand && formData.model) {
      // Clear any existing timeout
      if (duplicateCheckTimeoutRef.current) {
        clearTimeout(duplicateCheckTimeoutRef.current);
      }

      // Set a new timeout to avoid too many API calls
      duplicateCheckTimeoutRef.current = setTimeout(() => {
        checkForDuplicate(formData.brand, formData.model);
      }, 500); // Wait 500ms after user stops typing
    } else {
      // Clear error if brand or model is empty
      setDuplicateError("");
    }

    // Cleanup timeout on unmount
    return () => {
      if (duplicateCheckTimeoutRef.current) {
        clearTimeout(duplicateCheckTimeoutRef.current);
      }
    };
  }, [formData.brand, formData.model, mobileId]);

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

  // NEW: Function to check for duplicate mobile
  const checkForDuplicate = async (brand, model) => {
    if (!brand.trim() || !model.trim()) {
      setDuplicateError("");
      return;
    }

    setIsCheckingDuplicate(true);
    setDuplicateError("");

    try {
      const response = await fetch('/api/dashboard/mobiles/check-duplicate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          brand: brand.trim(),
          model: model.trim(),
          excludeId: mobileId // Exclude current mobile in edit mode
        }),
        credentials: 'include'
      });

      if (!response.ok) {
        throw new Error('Failed to check for duplicates');
      }

      const result = await response.json();
      
      if (result.success && result.exists) {
        setDuplicateError(result.message);
      } else {
        setDuplicateError("");
      }
    } catch (error) {
      console.error('Error checking duplicate:', error);
      // Don't show error toast for background duplicate checks
    } finally {
      setIsCheckingDuplicate(false);
    }
  };

  const fetchMobileData = async () => {
    try {
      setIsLoading(true);
      const response = await fetch(`/api/dashboard/mobiles/${mobileId}`, {
        credentials: 'include'
      });

      if (!response.ok) throw new Error('Failed to fetch mobile data');

      const result = await response.json();
      
      // Handle updated API response format
      if (!result.success) {
        throw new Error(result.error || 'Failed to fetch mobile data');
      }
      
      const data = result.mobile;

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
      const response = await fetch('/api/dashboard/mobiles/getmobilespecs', {
        credentials: 'include'
      });

      if (!response.ok) throw new Error('Failed to fetch mobile specifications');

      const result = await response.json();
      
      // Handle updated API response format
      if (!result.success) {
        throw new Error(result.error || 'Failed to fetch mobile specifications');
      }
      
      if (!Array.isArray(result.data)) throw new Error('Expected array of mobile specifications');
      setMobileSpecs(result.data);
      return result.data;
    } catch (error) {
      console.error('Error fetching mobile specifications:', error);
      toast.error('Unable to load mobile specifications');
      return null;
    }
  };

const fetchBrands = async () => {
    try {
      const response = await fetch('/api/dashboard/mobiles/getmobilebrands', {
        credentials: 'include'
      });

      if (response.ok) {
        const result = await response.json();
        
        // Handle updated API response format
        if (!result.success) {
          throw new Error(result.error || 'Failed to fetch brands');
        }
        
        // Extract brands from the new format
        const brands = result.data;
        
        // Ensure data is an array before mapping
        if (Array.isArray(brands)) {
          const brandNames = brands.map(brand => brand.name);
          setBrands(brandNames);
          return brandNames;
        } else {
          throw new Error('Expected array of brands');
        }
      } else {
        throw new Error(`Failed to fetch brands: ${response.status}`);
      }
    } catch (error) {
      console.error("Error fetching brands:", error);
      setBrands([]);
      toast.error("Unable to load brands");
      return null;
    }
  };

  const handleImport = async () => {
    if (!importText.trim()) {
      toast.error("Paste mobile details first");
      return;
    }
    setImporting(true);
    try {
      const currentSpecs = await fetchMobileSpecs();
      if (!currentSpecs) {
        setImportWarnings(["Could not load specifications. Please retry; no import was applied."]);
        return;
      }
      const result = parseMobileImport(importText, currentSpecs);
      setImportWarnings(result.warnings);
      setFormData(prev => ({
        ...prev,
        ...result.fields,
        sections: mergeImportedSections(prev.sections, result.sections),
      }));
      if (result.warnings.length) toast("Import completed with items to review");
      else toast.success("Mobile details imported. Review before saving.");
    } catch (error) {
      console.error("Error importing mobile details:", error);
      setImportWarnings(["Import failed. Check the pasted format and try again."]);
      toast.error("Unable to import mobile details");
    } finally {
      setImporting(false);
    }
  };

  // Function to clear local storage after successful submission
  const clearSavedFormData = () => {
    if (typeof window !== 'undefined') {
      localStorage.removeItem(LOCAL_STORAGE_KEY);
      localStorage.removeItem(`${LOCAL_STORAGE_KEY}_import`);
      setImportText("");
      setImportWarnings([]);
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
    // Check for duplicate mobile first
    if (duplicateError) {
      toast.error("Please resolve the duplicate mobile issue before saving");
      return false;
    }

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
        mobileId ? `/api/dashboard/mobiles/${mobileId}` : '/api/dashboard/mobiles/savemobile',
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

      // Handle updated API response format
      if (data.success) {
        // Clear saved form data
        clearSavedFormData();
        
        // Notify parent component that data was saved
        if (onDataSaved) {
          onDataSaved();
        }
        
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
        toast.error(data.error || data.message || 'Failed to save mobile details', {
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

  // New update function using the new API endpoint
  const handleUpdate = async (e) => {
    e.preventDefault();

    if (!mobileId) {
      toast.error("No mobile ID found for update");
      return;
    }

    if (!validateForm()) {
      return;
    }

    const loadingToast = toast.loading('Updating mobile details...', { duration: Infinity });

    try {
      const response = await fetch('/api/dashboard/mobiles/updatemobile', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ mobileId, ...formData }),
        credentials: 'include'
      });

      const data = await response.json();
      toast.dismiss(loadingToast);

      if (data.success) {
        // Clear saved form data
        clearSavedFormData();
        
        // Notify parent component that data was saved
        if (onDataSaved) {
          onDataSaved();
        }
        
        // Show success toast
        if (data.warning) {
          toast(data.message, {
            icon: '⚠️',
            duration: 3000
          });
        } else {
          toast.success(data.message, { duration: 3000 });
        }
        
        // Delay closing the modal
        setTimeout(() => {
          if (onClose) onClose();
        }, 1000);
      } else {
        toast.error(data.error || 'Failed to update mobile details', {
          duration: 3000
        });
      }
    } catch (error) {
      console.error("Error in handleUpdate:", error);
      toast.dismiss(loadingToast);
      toast.error('Something went wrong while updating', {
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

  const RamStorageSection = () => (
    <div className="bg-white admin-surface rounded-lg p-4 shadow-sm">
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
          <div key={`ramStorage-${index}`} className="p-3 bg-gray-50 admin-surface-2 rounded">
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
                  className="w-full p-1.5 text-sm border rounded bg-white admin-surface-2"
                >
                  <option value="">Select RAM</option>
                  {Array.from(new Set([...RAM_OPTIONS, ...(item.ram ? [item.ram] : [])])).sort((a, b) => a - b).map((option) => (
                    <option key={option} value={option}>
                      {option} GB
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
                  {Array.from(new Set([...STORAGE_OPTIONS, ...(item.storage ? [item.storage] : [])])).sort((a, b) => a - b).map((option) => (
                    <option key={option} value={option}>
                      {option >= 1024 && option % 1024 === 0 ? `${option / 1024} TB` : `${option} GB`}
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
    <div className="max-w-3xl mx-auto p-4 bg-gray-50">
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

      {/* NEW: Duplicate error notification */}
      {duplicateError && (
        <div className="bg-red-50 border-l-4 border-red-400 p-4 mb-4">
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <svg className="h-5 w-5 text-red-400" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
              </svg>
            </div>
            <div className="ml-3">
              <p className="text-sm text-red-700 font-medium">
                {duplicateError}
              </p>
              <p className="text-xs text-red-600 mt-1">
                Please choose a different brand and model combination.
              </p>
            </div>
            {isCheckingDuplicate && (
              <div className="ml-auto">
                <div className="animate-spin rounded-full h-4 w-4 border-t-2 border-b-2 border-red-500"></div>
              </div>
            )}
          </div>
        </div>
      )}
      
      <form id="mobile-info-form" onSubmit={handleSubmit} className="space-y-4">
        <div className="bg-white admin-surface rounded-lg p-4 shadow-sm">
          <label htmlFor="mobile-import" className="block text-lg font-medium mb-2">Paste mobile details</label>
          <p className="text-sm text-gray-600 mb-2">
            Paste the mobile details and specifications table to fill SEO details, tags and matching specifications. Enter brand, model, release date, RAM/storage, price and image manually.
          </p>
          <textarea
            id="mobile-import"
            value={importText}
            onChange={(e) => setImportText(e.target.value)}
            onPaste={(e) => {
              const text = mobileTextFromClipboardHtml(e.clipboardData.getData('text/html'));
              if (text) {
                e.preventDefault();
                e.currentTarget.setRangeText(text, e.currentTarget.selectionStart, e.currentTarget.selectionEnd, 'end');
                setImportText(e.currentTarget.value);
              }
            }}
            rows={5}
            className="w-full p-2 text-sm border rounded"
            placeholder="Paste mobile details here"
          />
          <button type="button" onClick={handleImport} disabled={importing} className="mt-2 px-3 py-1.5 bg-blue-500 text-white text-sm rounded disabled:opacity-50">
            {importing ? "Importing..." : "Fill fields"}
          </button>
          {importWarnings.length > 0 && (
            <div role="alert" className="mt-3 p-3 border border-amber-400 bg-amber-50 rounded text-sm text-amber-900">
              <p className="font-medium">Review these items, then import again if needed:</p>
              <ul className="list-disc ml-5 mt-1">
                {importWarnings.map((warning, index) => <li key={index}>{warning}</li>)}
              </ul>
            </div>
          )}
        </div>
        <div className="bg-white admin-surface rounded-lg p-4 shadow-sm">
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
              <div className="relative">
                <select
                  name="brand"
                  value={formData.brand || ''}  // Add || '' to handle null or undefined
                  onChange={handleChange}
                  className={`w-full p-1.5 text-sm border rounded ${duplicateError ? 'border-red-300 bg-red-50' : ''}`}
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
                {isCheckingDuplicate && formData.brand && (
                  <div className="absolute right-2 top-1/2 transform -translate-y-1/2">
                    <div className="animate-spin rounded-full h-4 w-4 border-t-2 border-b-2 border-blue-500"></div>
                  </div>
                )}
              </div>

              <div className="relative">
                <input
                  type="text"
                  name="model"
                  placeholder="Model"
                  value={formData.model}
                  onChange={handleChange}
                  className={`w-full p-1.5 text-sm border rounded ${duplicateError ? 'border-red-300 bg-red-50' : ''}`}
                />
                {isCheckingDuplicate && formData.model && (
                  <div className="absolute right-2 top-1/2 transform -translate-y-1/2">
                    <div className="animate-spin rounded-full h-4 w-4 border-t-2 border-b-2 border-blue-500"></div>
                  </div>
                )}
              </div>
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
                  className="flex-1 p-1.5 text-sm border rounded bg-white admin-surface-2 text-gray-900"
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
                    className="bg-gray-100 admin-surface-2 px-2 py-0.5 text-sm rounded-full flex items-center"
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
        <div className="bg-white admin-surface rounded-lg p-4 shadow-sm">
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
              <div key={index} className="p-3 bg-gray-50 admin-surface-2 rounded">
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
        <div className="bg-white admin-surface rounded-lg p-4 shadow-sm">
          <h2 className="text-lg font-medium mb-4">Specifications</h2>

          <div className="space-y-4">
          {Object.entries(formData.sections).map(([section, specifications]) => {
              // Find the matching spec from mobileSpecs to get subnames
              const sectionSpec = mobileSpecs.find(spec => spec.name === section);
              
              return (
                <div key={section} className="p-3 border rounded admin-surface-2">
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
          {!mobileId ? (
            // Create mode - only show Save button
            <button
              type="submit"
              disabled={duplicateError || isCheckingDuplicate}
              className={`flex-1 py-2 text-white text-sm rounded ${
                duplicateError || isCheckingDuplicate 
                  ? 'bg-gray-400 cursor-not-allowed' 
                  : 'bg-blue-500 hover:bg-blue-600'
              }`}
            >
              {isCheckingDuplicate ? 'Checking...' : 'Save Mobile Details'}
            </button>
          ) : (
            // Edit mode - show both Save and Update buttons
            <>
              <button
                type="submit"
                disabled={duplicateError || isCheckingDuplicate}
                className={`flex-1 py-2 text-white text-sm rounded ${
                  duplicateError || isCheckingDuplicate 
                    ? 'bg-gray-400 cursor-not-allowed' 
                    : 'bg-blue-500 hover:bg-blue-600'
                }`}
              >
                {isCheckingDuplicate ? 'Checking...' : 'Save Mobile Details'}
              </button>
              <button
                type="button"
                onClick={handleUpdate}
                disabled={duplicateError || isCheckingDuplicate}
                className={`flex-1 py-2 text-white text-sm rounded ${
                  duplicateError || isCheckingDuplicate 
                    ? 'bg-gray-400 cursor-not-allowed' 
                    : 'bg-green-500 hover:bg-green-600'
                }`}
              >
                {isCheckingDuplicate ? 'Checking...' : 'Update Mobile Details'}
              </button>
            </>
          )}
          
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