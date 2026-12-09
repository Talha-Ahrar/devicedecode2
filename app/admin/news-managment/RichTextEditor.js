'use client';

import { useMemo, useState, useRef, useCallback } from 'react';
import dynamic from 'next/dynamic';
import { Eye, EyeOff, X, Image as ImageIcon, Table2 } from 'lucide-react';
import 'react-quill-new/dist/quill.snow.css';
import 'quill-better-table/dist/quill-better-table.css';

const ReactQuill = dynamic(
  async () => {
    const QuillModule = await import('quill');
    const Quill = QuillModule.default;
    const { default: RQ } = await import('react-quill-new');
    const { default: BlotFormatter } = await import('quill-blot-formatter');
    const { default: QuillBetterTable } = await import('quill-better-table');
    
    if (!Quill.imports['modules/blotFormatter']) {
        Quill.register('modules/blotFormatter', BlotFormatter);
    }

    if (!Quill.imports['modules/better-table']) {
      Quill.register({ 'modules/better-table': QuillBetterTable }, true);
    }

    const ImageBlot = Quill.import('formats/image');
    class CustomImage extends ImageBlot {
      static create(value) {
        const node = super.create(typeof value === 'object' ? value.url : value);
        if (typeof value === 'object') {
          if (value.width) node.setAttribute('width', value.width);
          if (value.alt) node.setAttribute('alt', value.alt);
          node.style.width = value.width || '100%';
        }
        node.style.maxWidth = '100%';
        node.style.height = 'auto';
        node.style.display = 'block';
        return node;
      }
      static value(node) {
        return {
          url: node.getAttribute('src'),
          width: node.getAttribute('width') || node.style.width,
          alt: node.getAttribute('alt')
        };
      }
    }
    Quill.register(CustomImage, true);
    return RQ;
  },
  { ssr: false, loading: () => <div className="animate-pulse bg-gray-100 h-64 rounded-lg" /> }
);

const ImageInsertDialog = ({ isOpen, onClose, onInsert }) => {
  const [url, setUrl] = useState('');
  const [width, setWidth] = useState('100%');
  const [imageLoading, setImageLoading] = useState(false);
  const [imagePreview, setImagePreview] = useState(null);

  const loadImagePreview = useCallback(() => {
    if (!url) return;
    setImageLoading(true);
    const img = new Image();
    img.onload = () => { setImagePreview(url); setImageLoading(false); };
    img.onerror = () => { setImageLoading(false); setImagePreview(null); };
    img.src = url;
  }, [url]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[200] p-4" onClick={(e) => e.stopPropagation()}>
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-md overflow-hidden">
        <div className="p-4 border-b flex justify-between items-center bg-gray-50">
          <h3 className="font-bold text-gray-800">Insert Editor Image</h3>
          <button onClick={onClose}><X className="w-5 h-5 text-gray-400" /></button>
        </div>
        <div className="p-4 space-y-4">
          <input 
            type="url" placeholder="Paste Image URL..." 
            className="w-full p-2 border rounded text-sm outline-none focus:ring-2 focus:ring-blue-500"
            value={url} onChange={e => setUrl(e.target.value)}
          />
          {imagePreview && <img src={imagePreview} className="max-h-32 mx-auto rounded border" alt="preview" />}
          <div className="flex gap-2">
            <button type="button" onClick={loadImagePreview} className="flex-1 py-2 bg-gray-100 text-xs font-bold rounded">Preview</button>
            <button 
              onClick={() => { onInsert({ url, width }); onClose(); }}
              className="flex-1 py-2 bg-blue-600 text-white font-bold rounded"
            >Insert</button>
          </div>
        </div>
      </div>
    </div>
  );
};

const TableInsertDialog = ({ isOpen, onClose, onInsert }) => {
  const [rows, setRows] = useState(3);
  const [cols, setCols] = useState(3);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[200] p-4" onClick={(e) => e.stopPropagation()}>
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-md overflow-hidden">
        <div className="p-4 border-b flex justify-between items-center bg-gray-50">
          <h3 className="font-bold text-gray-800">Insert Table</h3>
          <button onClick={onClose}><X className="w-5 h-5 text-gray-400" /></button>
        </div>
        <div className="p-4 space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <label className="text-xs font-semibold text-gray-600">
              Rows
              <input
                type="number"
                min={1}
                max={20}
                value={rows}
                onChange={(e) => setRows(Number(e.target.value) || 1)}
                className="mt-1 w-full p-2 border rounded text-sm outline-none focus:ring-2 focus:ring-blue-500"
              />
            </label>
            <label className="text-xs font-semibold text-gray-600">
              Columns
              <input
                type="number"
                min={1}
                max={12}
                value={cols}
                onChange={(e) => setCols(Number(e.target.value) || 1)}
                className="mt-1 w-full p-2 border rounded text-sm outline-none focus:ring-2 focus:ring-blue-500"
              />
            </label>
          </div>
          <button
            onClick={() => { onInsert(rows, cols); onClose(); }}
            className="w-full py-2 bg-blue-600 text-white font-bold rounded"
          >
            Insert Table
          </button>
        </div>
      </div>
    </div>
  );
};

const RichTextEditor = ({ value, onChange, placeholder }) => {
  const [isPreview, setIsPreview] = useState(false);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isTableDialogOpen, setIsTableDialogOpen] = useState(false);
  const quillRef = useRef(null);

  const modules = useMemo(() => ({
    toolbar: {
      container: [
        [{ 'header': [1, 2, 3, false] }],
        ['bold', 'italic', 'underline', 'strike'],
        [{ 'list': 'ordered'}, { 'list': 'bullet' }],
        ['link', 'image', 'video'],
        ['clean']
      ],
      handlers: { image: () => setIsDialogOpen(true) }
    },
    blotFormatter: {},
    'better-table': {
      operationMenu: {
        items: {
          unmergeCells: { text: 'Unmerge Cells' }
        }
      }
    }
  }), []);

  return (
    <div className="w-full relative editor-main-container">
      <ImageInsertDialog 
        isOpen={isDialogOpen} 
        onClose={() => setIsDialogOpen(false)} 
        onInsert={(data) => {
          const quill = quillRef.current.getEditor();
          const range = quill.getSelection(true);
          quill.insertEmbed(range.index, 'image', data);
        }} 
      />

      <TableInsertDialog
        isOpen={isTableDialogOpen}
        onClose={() => setIsTableDialogOpen(false)}
        onInsert={(rows, cols) => {
          const quill = quillRef.current.getEditor();
          const table = quill.getModule('better-table');
          if (table) table.insertTable(rows, cols);
        }}
      />

      <div className="bg-white border rounded-xl flex flex-col">
        {/* Editor Header Bar */}
        <div className="bg-slate-50 border-b p-2 flex justify-between items-center z-[45]">
          <span className="text-[10px] font-bold text-slate-400 uppercase px-2 tracking-widest">Main Content Editor</span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setIsTableDialogOpen(true)}
              className="text-[10px] font-bold bg-white border border-slate-200 px-3 py-1 rounded-lg flex items-center gap-1 hover:bg-slate-50 transition-colors shadow-sm"
            >
              <Table2 size={12}/> Table
            </button>
            <button
              type="button" onClick={() => setIsPreview(!isPreview)}
              className="text-[10px] font-bold bg-white border border-slate-200 px-3 py-1 rounded-lg flex items-center gap-1 hover:bg-slate-50 transition-colors shadow-sm"
            >
              {isPreview ? <><EyeOff size={12}/> Edit</> : <><Eye size={12}/> Preview</>}
            </button>
          </div>
        </div>

        {isPreview ? (
          <div className="p-8 min-h-[500px] prose prose-slate max-w-none bg-white" dangerouslySetInnerHTML={{ __html: value }} />
        ) : (
          <div className="quill-sticky-container">
            <ReactQuill
              ref={quillRef}
              theme="snow"
              value={value}
              onChange={onChange}
              modules={modules}
              placeholder={placeholder}
            />
          </div>
        )}
      </div>

      <style jsx global>{`
        /* THE FIX: Sticky Toolbar logic */
        .quill-sticky-container {
            position: relative;
        }

        .quill-sticky-container .ql-toolbar.ql-snow {
          position: sticky !important;
          top: 0;
          z-index: 40 !important;
          background: #ffffff !important;
          border-top: none !important;
          border-left: none !important;
          border-right: none !important;
          border-bottom: 1px solid #e2e8f0 !important;
          box-shadow: 0 2px 4px rgba(0,0,0,0.02);
        }

        /* Ensure the container doesn't clip the sticky toolbar */
        .quill-sticky-container .ql-container.ql-snow {
          border: none !important;
          min-height: 500px;
        }

        .quill-sticky-container .ql-editor {
          min-height: 500px;
          font-size: 16px;
          line-height: 1.7;
          padding: 30px !important;
        }

        .quill-sticky-container .ql-editor table {
          width: 100%;
          border-collapse: collapse;
        }

        .quill-sticky-container .ql-editor th,
        .quill-sticky-container .ql-editor td {
          min-width: 100px;
          padding: 8px;
          border: 1px solid #e2e8f0;
        }

        .blot-formatter__overlay {
          z-index: 30 !important;
        }
      `}</style>
    </div>
  );
};

export default RichTextEditor;