'use client';

import { useState, useEffect } from 'react';
import { toast } from 'react-hot-toast';
import { X, Save, Image as ImageIcon, Hash, RefreshCw } from 'lucide-react'; 
import RichTextEditor from '../../userdashboard/common/RichTextEditor';

export default function GadgetEditModal({ gadget, isOpen, onClose, onRefresh }) {
  const [formData, setFormData] = useState(null);
  const [categories, setCategories] = useState([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [tagInput, setTagInput] = useState('');

  useEffect(() => {
    if (isOpen) {
      fetch('/api/userapi/Gadget-types').then(res => res.json()).then(setCategories);
    }
  }, [isOpen]);

  useEffect(() => {
    if (gadget) {
      const contentTypeId =
        gadget.contentType?._id ||
        gadget.contentType ||
        gadget.gadgetType?._id ||
        gadget.gadgetType ||
        gadget.categoryId?._id ||
        gadget.categoryId ||
        '';

      setFormData({
        id: gadget._id,
        title: gadget.title || '',
        content: gadget.content || '',
        seoTitle: gadget.seoTitle || '',
        metaDescription: gadget.metaDescription || '',
        tags: Array.isArray(gadget.tags) ? gadget.tags : [],
        headerImage: gadget.headerImage || '',
        contentType: contentTypeId ? contentTypeId.toString() : ''
      });
    }
  }, [gadget]);

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setFormData({ ...formData, headerImage: reader.result });
      };
      reader.readAsDataURL(file);
    }
  };

  const processTags = (input) => {
    // Split by comma, trim whitespace, filter out empty strings
    const newTags = input.split(',')
      .map(tag => tag.trim())
      .filter(tag => tag !== "");

    if (newTags.length === 0) return;

    // Get current tags
    const currentTags = [...formData.tags];
    let updated = false;

    newTags.forEach(tag => {
      // Check for duplicates (case insensitive check optional, here strict)
      if (!currentTags.includes(tag)) {
        currentTags.push(tag);
        updated = true;
      }
    });

    if (updated) {
      setFormData({ ...formData, tags: currentTags });
    }
    setTagInput('');
  };

  const addTag = (e) => {
    // Trigger on Enter or if the last character typed was a comma
    if (e.key === 'Enter') {
      e.preventDefault();
      processTags(tagInput);
    }
  };

  const handleTagInputChange = (e) => {
    const value = e.target.value;
    // If user types a comma, process the tags immediately
    if (value.endsWith(',')) {
      processTags(value);
    } else {
      setTagInput(value);
    }
  };

  const removeTag = (index) => {
    const newTags = [...formData.tags];
    newTags.splice(index, 1);
    setFormData({ ...formData, tags: newTags });
  };

  if (!isOpen || !formData) return null;

  const handleSave = async () => {
    setIsSubmitting(true);
    try {
      const res = await fetch('/api/dashboard/gadgets-management', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'update_full_gadget', ...formData })
      });
      const data = await res.json();
      if (data.success) {
        toast.success('Updated Successfully');
        onRefresh();
        onClose();
      }
    } catch (err) { toast.error('Save failed'); }
    finally { setIsSubmitting(false); }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 p-0 text-xs backdrop-blur-sm admin-theme sm:p-4" data-theme={typeof window !== 'undefined' ? localStorage.getItem('adminTheme') || 'dark' : 'dark'}>
      <div className="flex h-[100dvh] w-full max-w-6xl flex-col overflow-hidden bg-white shadow-2xl admin-surface sm:h-[95dvh] sm:rounded-2xl">
        
        {/* Header - Fixed */}
        <div className="p-4 border-b bg-white admin-surface flex justify-between items-center shrink-0 z-[110]">
          <div className="flex items-center gap-2">
            <div className="p-2 bg-blue-50 text-blue-600 rounded-lg"><ImageIcon size={18}/></div>
            <h2 className="font-bold text-gray-900 text-sm">Full Gadget Editor</h2>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-red-50 hover:text-red-500 rounded-full transition-all"><X size={20}/></button>
        </div>

        {/* Scrollable Body */}
        <div className="relative flex-1 space-y-6 overflow-y-auto bg-gray-50 p-3 admin-surface sm:p-6">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            <div className="space-y-4 lg:col-span-2">
              <div className="bg-white admin-surface p-4 rounded-xl border border-gray-100 shadow-sm">
                <label className="text-[10px] font-bold text-gray-500 uppercase mb-2 block">Gadget Title</label>
                <input 
                  className="w-full p-2.5 border rounded-lg text-sm font-medium focus:ring-2 focus:ring-blue-500 outline-none" 
                  value={formData.title} 
                  onChange={e => setFormData({...formData, title: e.target.value})} 
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="bg-white p-4 rounded-xl border border-gray-100 shadow-sm">
                   <label className="text-[10px] font-bold text-gray-400 uppercase mb-2 block">SEO Title</label>
                   <input className="w-full p-2.5 border rounded-lg text-xs" value={formData.seoTitle} onChange={e => setFormData({...formData, seoTitle: e.target.value})} />
                </div>
                <div className="bg-white p-4 rounded-xl border border-gray-100 shadow-sm">
                   <label className="text-[10px] font-bold text-gray-400 uppercase mb-2 block">Category</label>
                   <select className="w-full p-2.5 border rounded-lg text-xs bg-white" value={formData.contentType} onChange={e => setFormData({...formData, contentType: e.target.value})}>
                      <option value="">Select Category</option>
                      {categories.map(c => <option key={c._id} value={c._id}>{c.name || c.title}</option>)}
                   </select>
                </div>
              </div>
            </div>

            <div className="space-y-4">
               <div className="bg-white p-4 rounded-xl border border-gray-100 shadow-sm">
                 <label className="text-[10px] font-bold text-gray-400 uppercase mb-2 block">Header Image</label>
                 <div className="relative group cursor-pointer border-2 border-dashed rounded-lg overflow-hidden h-32 bg-gray-50 flex items-center justify-center">
                    {formData.headerImage ? (
                      <>
                        <img src={formData.headerImage} className="w-full h-full object-cover" alt="header" />
                        <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity text-white font-bold text-[10px]">Change Image</div>
                      </>
                    ) : (
                      <div className="text-center text-gray-400 font-bold uppercase tracking-tighter">
                        <ImageIcon className="mx-auto mb-1" size={20}/>
                        <p>Upload</p>
                      </div>
                    )}
                    <input type="file" className="absolute inset-0 opacity-0 cursor-pointer" onChange={handleImageChange} accept="image/*" />
                 </div>
               </div>

               <div className="bg-white p-4 rounded-xl border border-gray-100 shadow-sm">
                 <label className="text-[10px] font-bold text-gray-400 uppercase mb-2 block">Tags (Comma or Enter)</label>
                 <div className="flex flex-wrap gap-1.5 mb-2 max-h-32 overflow-y-auto">
                    {formData.tags.map((tag, i) => (
                      <span key={i} className="flex items-center gap-1 px-2 py-1 bg-blue-50 text-blue-600 border border-blue-100 rounded-md text-[10px] font-bold">
                        <Hash size={10}/> {tag}
                        <X size={10} className="cursor-pointer hover:text-red-500" onClick={() => removeTag(i)}/>
                      </span>
                    ))}
                 </div>
                 <input 
                   placeholder="Type tag and press comma..." 
                   className="w-full p-2 border rounded-lg text-xs outline-none"
                   value={tagInput}
                   onChange={handleTagInputChange}
                   onKeyDown={addTag}
                 />
               </div>
            </div>
          </div>

          {/* Main Editor Section */}
          <div className="bg-white rounded-2xl border shadow-sm">
             <RichTextEditor key={formData.id} value={formData.content} onChange={val => setFormData({...formData, content: val})} />
          </div>

          <div className="bg-white p-4 rounded-xl border border-gray-100 shadow-sm">
            <label className="text-[10px] font-bold text-gray-400 uppercase mb-2 block">Meta Description</label>
            <textarea 
              rows="3" 
              className="w-full p-2.5 border rounded-lg text-xs focus:ring-2 focus:ring-blue-500 outline-none" 
              value={formData.metaDescription} 
              onChange={e => setFormData({...formData, metaDescription: e.target.value})} 
            />
          </div>
        </div>

        {/* Footer - Fixed */}
        <div className="p-4 border-t bg-white admin-surface flex justify-end gap-3 shrink-0 z-[110]">
          <button onClick={onClose} className="px-6 py-2 font-bold text-gray-500 hover:text-gray-700 transition-colors">Cancel</button>
          <button onClick={handleSave} disabled={isSubmitting} className="px-10 py-2.5 bg-blue-600 text-white rounded-xl font-bold shadow-lg flex items-center gap-2 hover:bg-blue-700 disabled:opacity-50">
            {isSubmitting ? <RefreshCw className="animate-spin" size={16}/> : <Save size={16}/>}
            Save Everything
          </button>
        </div>
      </div>
    </div>
  );
}
