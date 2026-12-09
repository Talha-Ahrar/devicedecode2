'use client';
import { useState, useEffect, useRef } from 'react';
// import { Editor } from '@tinymce/tinymce-react'; // Uncomment if using direct import
import toast, { Toaster } from 'react-hot-toast';
import { X, Save } from 'lucide-react';
import ImageGallery from '../common/ImageGallery';
import RichTextEditor from '../common/RichTextEditor';

const ARTICLE_FORM_DATA_KEY = 'article_form_data'; // Only for NEW drafts
const ARTICLE_EDITING_KEY = 'article_editing_data'; // Only for EDIT drafts

export default function ArticleForm({ articleToEdit, onFormSubmitSuccess }) {
  const defaultFormData = {
    title: '',
    slug: '',
    content: '',
    contentType: '',
    headerImage: '',
    seoTitle: '',
    metaDescription: '',
    isActive: true,
    tags: [],
  };

  const [formData, setFormData] = useState(defaultFormData);
  const [contentTypes, setContentTypes] = useState([]);
  const [newContentType, setNewContentType] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [tagInput, setTagInput] = useState('');
  const editorRef = useRef(null);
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

  // Load form data from localStorage on component mount
  useEffect(() => {
    // Priority: 
    // 1. articleToEdit (Prop passed from parent)
    // 2. Saved Draft (LocalStorage)
    
    if (articleToEdit) {
        // If we are editing a real article passed from parent, ignore local storage drafts
        setIsEditing(true);
        // The data population happens in the [articleToEdit] useEffect below
        return; 
    }

    // Only load from LocalStorage if creating NEW or if articleToEdit is null
    const savedFormData = localStorage.getItem(ARTICLE_FORM_DATA_KEY);
    
    if (savedFormData) {
      try {
        const parsedData = JSON.parse(savedFormData);
        setFormData({ ...defaultFormData, ...parsedData });
        if (editorRef.current && parsedData.content) {
          editorRef.current.setContent(parsedData.content);
        }
      } catch (error) {
        console.error('Error loading saved form data:', error);
        localStorage.removeItem(ARTICLE_FORM_DATA_KEY);
      }
    }
  }, [articleToEdit]); // Added dependency

  // Save form data to localStorage whenever it changes
  useEffect(() => {
    // Only auto-save to localStorage if we are NOT editing an existing huge article
    // OR if you really want to save edits, strip heavy fields.
    
    const dataToSave = { ...formData, headerImage: '' }; // Strip Image
    
    // We only save draft for NEW articles to avoid overwriting "Edit" state complexity
    // or you can enable it for edits too if you manage keys carefully.
    const key = isEditing ? ARTICLE_EDITING_KEY : ARTICLE_FORM_DATA_KEY;

    const hasContent = formData.title || 
                       formData.content || 
                       formData.seoTitle;
        
    if (hasContent) {
        try {
            // Attempt save
            localStorage.setItem(key, JSON.stringify(dataToSave));
        } catch (e) {
            // SILENTLY FAIL if quota full - prevents crashing
            if (e.name === 'QuotaExceededError' || e.name === 'NS_ERROR_DOM_QUOTA_REACHED') {
                 // console.warn('Auto-save skipped: Storage full');
            }
        }
    }
  }, [formData, isEditing]);

  // Manual save draft function
  const saveDraft = () => {
    const key = isEditing ? ARTICLE_EDITING_KEY : ARTICLE_FORM_DATA_KEY;
    const editorContent = editorRef.current?.getHTML?.() || formData.content;
    const dataToSave = {
      ...formData,
      content: editorContent,
      headerImage: '',
    };
    
    try {
      localStorage.setItem(key, JSON.stringify(dataToSave));
      toast.success('Draft saved! (Images excluded from draft)');
    } catch (e) {
      console.error(e);
      if (e.name === 'QuotaExceededError' || e.name === 'NS_ERROR_DOM_QUOTA_REACHED') {
        toast.error('Storage full! Draft could not be saved.');
      } else {
        toast.error('Failed to save draft.');
      }
    }
  };

  // Load article data when articleToEdit changes
  useEffect(() => {
    if (articleToEdit) {
      setIsEditing(true);
      
      const editData = {
        _id: articleToEdit._id,
        title: articleToEdit.title || '',
        slug: articleToEdit.slug || '',
        content: articleToEdit.content || '',
        // Handle contentType being object or string
        contentType: articleToEdit.contentTypeId || articleToEdit.contentType?._id || articleToEdit.contentType || '',
        headerImage: articleToEdit.headerImage || '',
        seoTitle: articleToEdit.seoTitle || '',
        metaDescription: articleToEdit.metaDescription || '',
        isActive: articleToEdit.isActive ?? true,
        tags: Array.isArray(articleToEdit.tags) ? [...articleToEdit.tags] : [],
      };
      setFormData(editData);
      
      if (editorRef.current) {
        editorRef.current.setContent(articleToEdit.content || '');
      }
    } else {
      setIsEditing(false);
      // Reset logic for "Create New" is handled by the first useEffect loading from LS
    }
  }, [articleToEdit]);

  useEffect(() => {
    isMounted.current = true;
    fetchContentTypes();

    return () => {
      isMounted.current = false;
    };
  }, []);

  useEffect(() => {
    // Only auto-generate slug for NEW articles, not when editing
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

  const fetchContentTypes = async () => {
    try {
      const response = await fetch('/api/userapi/content-types');
      if (!response.ok) throw new Error('Failed to fetch content types');
      const data = await response.json();
      if (isMounted.current) {
        setContentTypes(data);
      }
    } catch (error) {
      // toast.error('Failed to load content types');
      console.error('Error fetching content types:', error);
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

    // Get clean HTML directly from RichTextEditor before saving.
    // This removes temporary table tools and keeps all table cell content.
    const editorContent = editorRef.current?.getHTML?.() || formData.content;
    const submissionData = {
      ...formData,
      content: editorContent,
    };

    setFormData((previous) => ({
      ...previous,
      content: editorContent,
    }));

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
    
    const plainContent = submissionData.content
      .replace(/<style[\s\S]*?<\/style>/gi, '')
      .replace(/<script[\s\S]*?<\/script>/gi, '')
      .replace(/<[^>]+>/g, '')
      .replace(/&nbsp;/g, ' ')
      .trim();

    const hasTable = /<table[\s>]/i.test(submissionData.content);
    const hasImage = /<img[\s>]/i.test(submissionData.content);

    if (!plainContent && !hasTable && !hasImage) {
      toast.error('Content required', { id: toastId });
      setLoading(false);
      return;
    }
    
    if (!formData.contentType) {
      toast.error('Content Type required', { id: toastId });
      setLoading(false);
      return;
    }
    
    try {
      let response;
      
      if (isEditing) {
        // UPDATE existing article
        response = await fetch(`/api/userapi/articles/${formData._id}`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(submissionData),
        });
      } else {
        // CREATE new article
        response = await fetch('/api/userapi/articles', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(submissionData),
        });
      }
      
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || (isEditing ? 'Update failed' : 'Save failed'));
      }
      
      if (isMounted.current) {
        toast.success(isEditing ? 'Updated!' : 'Saved!', { id: toastId });
        
        // Clear localStorage after successful submission
        localStorage.removeItem(ARTICLE_FORM_DATA_KEY);
        localStorage.removeItem(ARTICLE_EDITING_KEY);
        
        // Reset form if not editing or if edit was successful
        if (!isEditing) {
          setFormData(defaultFormData);
          if (editorRef.current) {
            editorRef.current.setContent('');
          }
        }
        
        // Call callback if provided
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

  const handleAddContentType = async () => {
    if (!newContentType.trim()) {
      toast.error('Enter content type');
      return;
    }

    const toastId = toast.loading('Adding...');
    
    try {
      const response = await fetch('/api/userapi/content-types', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ type: newContentType }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to add content type');
      }

      const data = await response.json();
      
      if (isMounted.current) {
        toast.success('Type added!', { id: toastId });
        setContentTypes(prevTypes => [
          ...prevTypes,
          {
            _id: data.contentType._id,
            title: data.contentType.title,
          }
        ]);
        setNewContentType('');
      }
    } catch (error) {
      if (isMounted.current) {
        toast.error('Add failed: ' + error.message, { id: toastId });
        console.error('Error adding content type:', error);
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
        {/* Header with Save Draft button */}
        <div className="flex flex-col gap-3 rounded-xl border border-gray-200 bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between sm:p-5">
          <div>
            <h2 className="text-base font-semibold text-gray-900">Content</h2>
            <p className="mt-0.5 text-sm text-gray-500">Add the headline and complete article body.</p>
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
            placeholder="Enter a clear, descriptive article title"
            className="w-full rounded-lg border border-gray-300 px-3.5 py-3 text-sm text-gray-900 shadow-sm outline-none transition placeholder:text-gray-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
            value={formData.title}
            onChange={(e) => handleTitleChange(e.target.value)}
          />
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm sm:p-5">
          <div className="mb-3">
            <label className="block text-sm font-semibold text-gray-800">Article body <span className="text-red-500">*</span></label>
            <p className="mt-1 text-xs text-gray-500">Use headings, lists and tables to keep the article easy to scan.</p>
          </div>
          <div className="w-full">
             <RichTextEditor
                ref={editorRef}
                value={formData.content}
                onChange={(content) => setFormData((prev) => ({ ...prev, content }))}
                placeholder="Write your full detailed article here..."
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
            <label className="block text-xs font-medium text-gray-700 mb-1">Content Type</label>
            <select
              required
              value={formData.contentType}
              onChange={(e) => setFormData(prev => ({ ...prev, contentType: e.target.value }))}
              className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm text-gray-900 shadow-sm outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
            >
              <option value="">Select Type</option>
              {contentTypes.map((type) => (
                <option key={type._id} value={type._id}>
                  {type.name || type.title || type.type}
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
            placeholder="Summarize the article for search results in 140–160 characters."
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
            Activate Article
          </label>

          <button
            type="submit"
            disabled={loading}
            className="inline-flex min-h-11 items-center justify-center rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? (isEditing ? 'Updating...' : 'Saving...') : (isEditing ? 'Update Article' : 'Save Article')}
          </button>
        </div>
      </form>
    </div>
  );
}
