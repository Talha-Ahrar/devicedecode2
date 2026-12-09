import { useState, useEffect, useRef } from 'react';
import toast, { Toaster } from 'react-hot-toast';
import { X, Save } from 'lucide-react';
import ImageGallery from '../common/ImageGallery';
import RichTextEditor from '../common/RichTextEditor';

const NEWS_FORM_DATA_KEY = 'news_form_data';
const NEWS_EDITING_KEY = 'news_editing_data';

export default function NewsForm({ NewsToEdit, onFormSubmitSuccess }) {
  const defaultFormData = {
    title: '',
    slug: '',
    content: '',
    NewsType: '',
    headerImage: '',
    seoTitle: '',
    metaDescription: '',
    isActive: true,
    tags: [],
  };

  const [formData, setFormData] = useState(defaultFormData);
  const [Newscategories, setNewscategories] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [tagInput, setTagInput] = useState('');
  const isMounted = useRef(true);
  const [isGalleryOpen, setIsGalleryOpen] = useState(false);
  const imageCallbackRef = useRef(null);
  const [isEditing, setIsEditing] = useState(false);

  const handleTitleChange = (title) => {
    setFormData((previous) => {
      const seoTitleWasAutomatic =
        !previous.seoTitle || previous.seoTitle === previous.title;

      return {
        ...previous,
        title,
        seoTitle: seoTitleWasAutomatic ? title : previous.seoTitle,
      };
    });
  };

  // Load form data from localStorage (For Drafts)
  useEffect(() => {
    if (NewsToEdit) {
        setIsEditing(true);
        // If editing an existing item, DO NOT load from local storage
        return; 
    }

    const savedFormData = localStorage.getItem(NEWS_FORM_DATA_KEY);
    
    if (savedFormData) {
      try {
        const parsedData = JSON.parse(savedFormData);
        setFormData({ ...defaultFormData, ...parsedData });
      } catch (error) {
        console.error('Error loading saved form data:', error);
        localStorage.removeItem(NEWS_FORM_DATA_KEY);
      }
    }
  }, [NewsToEdit]);

  // Save form data to localStorage (Auto-save)
  useEffect(() => {
    const dataToSave = { ...formData, headerImage: '' }; // Strip heavy image
    const key = isEditing ? NEWS_EDITING_KEY : NEWS_FORM_DATA_KEY;
    
    // Only save if there is content and we are not just loading the edit data
    const hasContent = formData.title || formData.content || formData.seoTitle;

    if (hasContent) {
        try {
           localStorage.setItem(key, JSON.stringify(dataToSave));
        } catch (e) {
           // Silent fail for quota
        }
    }
  }, [formData, isEditing]);

  const saveDraft = () => {
    const key = isEditing ? NEWS_EDITING_KEY : NEWS_FORM_DATA_KEY;
    const dataToSave = { ...formData, headerImage: '' };
    try {
        localStorage.setItem(key, JSON.stringify(dataToSave));
        toast.success('Draft saved!');
    } catch(e) {
        toast.error('Storage full, draft not saved.');
    }
  };

  // Load Edit Data from Props (The fix for "Edit data not loading")
  useEffect(() => {
    if (NewsToEdit) {
      setIsEditing(true);
      const editData = {
        _id: NewsToEdit._id,
        title: NewsToEdit.title || '',
        slug: NewsToEdit.slug || '',
        content: NewsToEdit.content || '',
        // Handle object vs string for ID
        NewsType: NewsToEdit.NewsType?._id || NewsToEdit.NewsType || '',
        headerImage: NewsToEdit.headerImage || '',
        seoTitle: NewsToEdit.seoTitle || '',
        metaDescription: NewsToEdit.metaDescription || '',
        isActive: NewsToEdit.isActive ?? true,
        tags: Array.isArray(NewsToEdit.tags) ? [...NewsToEdit.tags] : [],
      };
      setFormData(editData);
    } else {
      setIsEditing(false);
    }
  }, [NewsToEdit]);

  useEffect(() => {
    isMounted.current = true;
    fetchNewscategories();
    return () => {
      isMounted.current = false;
    };
  }, []);

  useEffect(() => {
    if (!isEditing && formData.seoTitle) {
      const slug = formData.seoTitle
        .toLowerCase()
        .replace(/[^a-z0-9\s-]/g, '')
        .replace(/\s+/g, '-')
        .replace(/-+/g, '-')
        .trim();
      setFormData(prev => ({ ...prev, slug }));
    }
  }, [formData.seoTitle, isEditing]);

  const handleGallerySelect = (image) => {
    if (imageCallbackRef.current) {
      imageCallbackRef.current(image.url, { 
        alt: image.name,
        width: image.width || '800',
        height: image.height || '600'
      });
      imageCallbackRef.current = null;
    }
    setIsGalleryOpen(false);
  };

  const fetchNewscategories = async () => {
    try {
      const response = await fetch('/api/userapi/News-types');
      if (!response.ok) throw new Error('Failed to fetch News Types');
      const data = await response.json();
      if (isMounted.current) {
        setNewscategories(data);
      }
    } catch (error) {
      console.error('Error fetching News Types:', error);
    }
  };

  const handleImageUpload = (e) => {
    const file = e.target.files[0];
    if (file && isMounted.current) {
      const reader = new FileReader();
      reader.onloadend = () => {
        if (isMounted.current) {
          setFormData(prev => ({ ...prev, headerImage: reader.result }));
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleTagInputKeyDown = (e) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      addTag(tagInput);
    }
  };

  const addTag = (input) => {
    const trimmedInput = input.trim();
    if (!trimmedInput) return;

    const newTags = trimmedInput
      .split(',')
      .map(tag => tag.trim())
      .filter(tag => tag && !formData.tags.includes(tag));

    if (newTags.length > 0) {
      setFormData(prev => ({
        ...prev,
        tags: [...prev.tags, ...newTags]
      }));
      setTagInput('');
    }
  };

  const removeTag = (tagToRemove) => {
    setFormData(prev => ({
      ...prev,
      tags: prev.tags.filter(tag => tag !== tagToRemove)
    }));
  };

  const handlePasteTag = (e) => {
    e.preventDefault();
    const pastedText = e.clipboardData.getData('text');
    addTag(pastedText);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    
    const toastId = toast.loading(isEditing ? 'Updating...' : 'Saving...');
    
    // Validate form
    if (!formData.title.trim()) {
      toast.error('Title required', { id: toastId });
      setLoading(false);
      return;
    }
    
    if (!formData.slug.trim()) {
      toast.error('Slug required', { id: toastId });
      setLoading(false);
      return;
    }
    
    if (!formData.content.trim()) {
      toast.error('Content required', { id: toastId });
      setLoading(false);
      return;
    }
    
    if (!formData.NewsType) {
      toast.error('News Type required', { id: toastId });
      setLoading(false);
      return;
    }
    
    try {
      let response;
      
      if (isEditing) {
        response = await fetch(`/api/userapi/news/${formData._id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(formData),
        });
      } else {
        response = await fetch('/api/userapi/news', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(formData),
        });
      }
      
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || (isEditing ? 'Update failed' : 'Save failed'));
      }
      
      if (isMounted.current) {
        toast.success(isEditing ? 'Updated!' : 'Saved!', { id: toastId });
        
        localStorage.removeItem(NEWS_FORM_DATA_KEY);
        localStorage.removeItem(NEWS_EDITING_KEY);
        
        if (!isEditing) {
          setFormData(defaultFormData);
        }
        
        if (onFormSubmitSuccess) {
          onFormSubmitSuccess();
        }
      }
    } catch (err) {
      if (isMounted.current) {
        toast.error(err.message, { id: toastId });
        setError(err.message);
      }
    } finally {
      if (isMounted.current) {
        setLoading(false);
      }
    }
  };

  return (
    <div className="mx-auto max-w-5xl">
      <Toaster position="top-center" />

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-600 px-3 py-2 rounded mb-3 text-xs">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="flex flex-col gap-3 rounded-xl border border-gray-200 bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between sm:p-5">
          <div>
            <h2 className="text-base font-semibold text-gray-900">Content</h2>
            <p className="mt-0.5 text-sm text-gray-500">Add the headline and complete news story.</p>
          </div>
          <button
            type="button"
            onClick={saveDraft}
            className="inline-flex w-fit items-center gap-2 rounded-lg border border-gray-300 bg-white px-3.5 py-2 text-sm font-semibold text-gray-700 shadow-sm transition hover:bg-gray-50"
          >
            <Save size={12} />
            Save Draft
          </button>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm sm:p-5">
          <label className="mb-2 block text-sm font-semibold text-gray-800">Title <span className="text-red-500">*</span></label>
          <input
            type="text"
            required
            placeholder="Enter a concise, newsworthy headline"
            className="w-full rounded-lg border border-gray-300 px-3.5 py-3 text-sm text-gray-900 shadow-sm outline-none transition placeholder:text-gray-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
            value={formData.title}
            onChange={(e) => handleTitleChange(e.target.value)}
          />
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm sm:p-5">
          <div className="mb-3">
            <label className="block text-sm font-semibold text-gray-800">News body <span className="text-red-500">*</span></label>
            <p className="mt-1 text-xs text-gray-500">Lead with the key facts, then use headings, lists and tables where helpful.</p>
          </div>
          <div className="w-full">
            <RichTextEditor 
              value={formData.content}
              onChange={(content) => setFormData((prev) => ({ ...prev, content }))}
              placeholder="Write your full news content here..."
            />
          </div>

          <ImageGallery 
            isOpen={isGalleryOpen}
            onClose={() => {
              setIsGalleryOpen(false);
              imageCallbackRef.current = null;
            }}
            onSelect={handleGallerySelect}
          />
        </div>

        <div className="grid grid-cols-1 gap-4 rounded-xl border border-gray-200 bg-white p-4 shadow-sm sm:p-5 md:grid-cols-2">
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">Header Image</label>
            <input
              type="file"
              onChange={handleImageUpload}
              className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm text-gray-700 shadow-sm file:mr-3 file:rounded-md file:border-0 file:bg-indigo-50 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-indigo-700 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
              accept="image/jpeg,image/png,image/gif"
            />
            {formData.headerImage && (
              // eslint-disable-next-line @next/next/no-img-element
              <img 
                src={formData.headerImage} 
                alt="Header" 
                className="mt-1 h-16 w-auto object-cover rounded"
              />
            )}
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">News Type</label>
            <select
              required
              value={formData.NewsType}
              onChange={(e) => setFormData(prev => ({ ...prev, NewsType: e.target.value }))}
              className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm text-gray-900 shadow-sm outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
            >
              <option value="">Select Type</option>
              {Newscategories.map((type) => (
                <option key={type._id} value={type._id}>
                  {type.name || type.title}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 rounded-xl border border-gray-200 bg-white p-4 shadow-sm sm:p-5 md:grid-cols-2">
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">SEO Title</label>
            <input
              type="text"
              value={formData.seoTitle}
              onChange={(e) => setFormData(prev => ({ ...prev, seoTitle: e.target.value }))}
              className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm text-gray-900 shadow-sm outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">Slug (Auto)</label>
            <input
              type="text"
              value={formData.slug}
              readOnly
              className="w-full cursor-not-allowed rounded-lg border border-gray-300 bg-gray-100 px-3 py-2.5 text-sm text-gray-600 shadow-sm"
            />
          </div>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm sm:p-5">
          <label className="block text-xs font-medium text-gray-700 mb-1">Tags</label>
          <div className="space-y-2">
            <div className="flex min-h-11 flex-wrap gap-1.5 rounded-lg border border-gray-300 bg-white p-2.5 shadow-sm">
              {formData.tags.map((tag, index) => (
                <span
                  key={index}
                  className="inline-flex items-center px-2 py-1 rounded text-xs bg-indigo-100 text-indigo-700"
                >
                  {tag}
                  <button
                    type="button"
                    onClick={() => removeTag(tag)}
                    className="ml-1 hover:text-indigo-900"
                  >
                    <X size={12} />
                  </button>
                </span>
              ))}
            </div>
            <input
              type="text"
              value={tagInput}
              onChange={(e) => setTagInput(e.target.value)}
              onKeyDown={handleTagInputKeyDown}
              onPaste={handlePasteTag}
              onBlur={() => addTag(tagInput)}
              placeholder="Add tags (Enter or comma)"
              className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm text-gray-900 shadow-sm outline-none transition placeholder:text-gray-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
            />
          </div>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm sm:p-5">
          <div className="mb-2 flex items-center justify-between gap-3">
            <label className="block text-sm font-semibold text-gray-800">Meta description</label>
            <span className="text-xs text-gray-500">{formData.metaDescription.length}/160</span>
          </div>
          <textarea
            value={formData.metaDescription}
            onChange={(e) => setFormData(prev => ({ ...prev, metaDescription: e.target.value }))}
            maxLength={160}
            placeholder="Summarize the news story for search results in 140–160 characters."
            className="min-h-28 w-full resize-y rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm leading-6 text-gray-900 shadow-sm outline-none transition placeholder:text-gray-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
            rows={4}
          />
          <p className="mt-2 text-xs text-gray-500">This may appear below the page title in search results.</p>
        </div>

        <div className="flex flex-col gap-4 rounded-xl border border-gray-200 bg-gray-50 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
          <label className="flex items-center text-xs">
            <input
              type="checkbox"
              id="isActive"
              checked={formData.isActive}
              onChange={(e) => setFormData(prev => ({ ...prev, isActive: e.target.checked }))}
              className="mr-2 h-4 w-4 rounded border border-gray-300 text-indigo-600 focus:ring-indigo-500"
            />
            Activate News
          </label>

          <button
            type="submit"
            disabled={loading}
            className="inline-flex min-h-11 items-center justify-center rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? (isEditing ? 'Updating...' : 'Saving...') : (isEditing ? 'Update News' : 'Save News')}
          </button>
        </div>
      </form>
    </div>
  );
}
