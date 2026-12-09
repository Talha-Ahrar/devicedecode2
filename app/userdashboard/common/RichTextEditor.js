'use client';

import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from 'react';
import dynamic from 'next/dynamic';
import { Eye, EyeOff, Image as ImageIcon, Table2, X } from 'lucide-react';

import 'react-quill-new/dist/quill.snow.css';
import 'quill-table-better/dist/quill-table-better.css';

/*
Install once:

npm install quill-table-better

Why the old table failed:
The previous table was created as a Quill BlockEmbed. An embed is one atomic
value, so text typed directly inside nested <td> elements was not stored in
Quill's document. The buttons were ordinary HTML inside the embed, so their
labels were published while the cell values were lost.
*/

let QuillApi = null;
let quillRegistered = false;
const TABLE_KEYBOARD_BINDINGS = {};

const ReactQuill = dynamic(
  async () => {
    const [
      { default: Quill },
      { default: ReactQuillComponent },
      { default: BlotFormatter },
      { default: QuillTableBetter },
    ] = await Promise.all([
      import('quill'),
      import('react-quill-new'),
      import('quill-blot-formatter'),
      import('quill-table-better'),
    ]);

    QuillApi = Quill;
    Object.assign(
      TABLE_KEYBOARD_BINDINGS,
      QuillTableBetter.keyboardBindings || {},
    );

    if (!quillRegistered) {
      if (!Quill.imports['modules/blotFormatter']) {
        Quill.register('modules/blotFormatter', BlotFormatter);
      }

      if (!Quill.imports['modules/table-better']) {
        Quill.register(
          { 'modules/table-better': QuillTableBetter },
          true,
        );
      }

      const BaseImage = Quill.import('formats/image');

      class ResponsiveImage extends BaseImage {
        static create(value) {
          const image = typeof value === 'object' && value !== null
            ? value
            : { url: value };

          const node = super.create(image.url || '');

          if (image.width) {
            node.style.width = image.width;
            node.setAttribute('width', image.width);
          }

          if (image.alt) {
            node.setAttribute('alt', image.alt);
          }

          node.style.maxWidth = '100%';
          node.style.height = 'auto';
          node.style.display = 'block';

          return node;
        }

        static value(node) {
          return {
            url: node.getAttribute('src') || '',
            width: node.style.width || node.getAttribute('width') || '100%',
            alt: node.getAttribute('alt') || '',
          };
        }
      }

      ResponsiveImage.blotName = 'image';
      ResponsiveImage.tagName = 'IMG';
      Quill.register(ResponsiveImage, true);

      quillRegistered = true;
    }

    return ReactQuillComponent;
  },
  {
    ssr: false,
    loading: () => (
      <div className="h-[460px] animate-pulse rounded-lg bg-gray-100" />
    ),
  },
);

function Modal({ title, children, onClose }) {
  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-lg rounded-xl bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b px-5 py-4">
          <h3 className="text-lg font-semibold text-gray-900">{title}</h3>
          <button
            type="button"
            onClick={onClose}
            className="rounded p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-700"
            aria-label={`Close ${title}`}
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

function ImageDialog({ open, onClose, onInsert }) {
  const [url, setUrl] = useState('');
  const [width, setWidth] = useState('100%');
  const [alt, setAlt] = useState('');

  const close = useCallback(() => {
    setUrl('');
    setWidth('100%');
    setAlt('');
    onClose();
  }, [onClose]);

  if (!open) return null;

  const submit = () => {
    if (!url.trim()) return;
    onInsert({
      url: url.trim(),
      width,
      alt: alt.trim(),
    });
    close();
  };

  return (
    <Modal title="Insert Image" onClose={close}>
      <div className="space-y-4 p-5">
        <div>
          <label className="mb-1.5 block text-sm font-medium text-gray-700">
            Image URL
          </label>
          <div className="relative">
            <ImageIcon className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <input
              type="url"
              value={url}
              onChange={(event) => setUrl(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter') {
                  event.preventDefault();
                  submit();
                }
              }}
              placeholder="https://example.com/image.jpg"
              className="w-full rounded-lg border border-gray-300 py-2.5 pl-9 pr-3 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200"
              autoFocus
            />
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-sm font-medium text-gray-700">
            Width: <span className="text-indigo-600">{width}</span>
          </label>
          <input
            type="range"
            min="10"
            max="100"
            value={Number.parseInt(width, 10)}
            onChange={(event) => setWidth(`${event.target.value}%`)}
            className="w-full accent-indigo-600"
          />
        </div>

        <div>
          <label className="mb-1.5 block text-sm font-medium text-gray-700">
            Alt text
          </label>
          <input
            type="text"
            value={alt}
            onChange={(event) => setAlt(event.target.value)}
            placeholder="Describe this image"
            className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200"
          />
        </div>

        {url.trim() && (
          <div className="flex max-h-64 justify-center overflow-hidden rounded-lg border bg-gray-50 p-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={url.trim()}
              alt={alt || 'Preview'}
              style={{ width, maxWidth: '100%', height: 'auto' }}
              className="object-contain"
            />
          </div>
        )}

        <div className="flex gap-2 pt-1">
          <button
            type="button"
            onClick={close}
            className="flex-1 rounded-lg border border-gray-300 px-4 py-2.5 text-sm font-medium hover:bg-gray-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={submit}
            disabled={!url.trim()}
            className="flex-1 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Insert Image
          </button>
        </div>
      </div>
    </Modal>
  );
}

function TableDialog({ open, onClose, onInsert }) {
  const [rows, setRows] = useState(3);
  const [columns, setColumns] = useState(3);

  const close = useCallback(() => {
    setRows(3);
    setColumns(3);
    onClose();
  }, [onClose]);

  if (!open) return null;

  const submit = () => {
    onInsert(rows, columns);
    close();
  };

  return (
    <Modal title="Insert Table" onClose={close}>
      <div className="space-y-5 p-5">
        <div>
          <label className="mb-1.5 block text-sm font-medium text-gray-700">
            Rows: <span className="text-indigo-600">{rows}</span>
          </label>
          <input
            type="range"
            min="1"
            max="12"
            value={rows}
            onChange={(event) => setRows(Number(event.target.value))}
            className="w-full accent-indigo-600"
          />
        </div>

        <div>
          <label className="mb-1.5 block text-sm font-medium text-gray-700">
            Columns: <span className="text-indigo-600">{columns}</span>
          </label>
          <input
            type="range"
            min="1"
            max="10"
            value={columns}
            onChange={(event) => setColumns(Number(event.target.value))}
            className="w-full accent-indigo-600"
          />
        </div>

        <div className="overflow-hidden rounded-lg border bg-gray-50 p-3">
          <div
            className="grid gap-1"
            style={{
              gridTemplateColumns: `repeat(${Math.min(columns, 6)}, minmax(0, 1fr))`,
            }}
          >
            {Array.from({
              length: Math.min(rows, 6) * Math.min(columns, 6),
            }).map((_, index) => (
              <div
                key={index}
                className="h-7 rounded-sm border border-gray-300 bg-white"
              />
            ))}
          </div>
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={close}
            className="flex-1 rounded-lg border border-gray-300 px-4 py-2.5 text-sm font-medium hover:bg-gray-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={submit}
            className="flex-1 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-indigo-700"
          >
            Insert {rows} × {columns}
          </button>
        </div>
      </div>
    </Modal>
  );
}

function preparePublishHtml(html) {
  if (typeof document === 'undefined' || !html) return html || '';

  const wrapper = document.createElement('div');
  wrapper.innerHTML = html;

  /*
   * quill-table-better can create temporary editor helpers. These selectors
   * are removed defensively. The real table, rows, cells and text remain.
   */
  wrapper
    .querySelectorAll(
      [
        '.qlbt-operation-menu',
        '.qlbt-selection',
        '.qlbt-col-tool',
        '.ql-table-temporary',
        '[data-table-temporary="true"]',
      ].join(','),
    )
    .forEach((element) => element.remove());

  wrapper.querySelectorAll('table').forEach((table) => {
    table.classList.add('article-table');
    table.removeAttribute('contenteditable');
  });

  wrapper
    .querySelectorAll('table, thead, tbody, tfoot, tr, th, td')
    .forEach((element) => {
      element.removeAttribute('contenteditable');
    });

  return wrapper.innerHTML;
}

const RichTextEditor = forwardRef(function RichTextEditor(
  {
    value = '',
    onChange,
    placeholder = 'Start writing...',
  },
  forwardedRef,
) {
  const quillRef = useRef(null);
  const hydratingRef = useRef(false);
  const initialValueLoadedRef = useRef(false);
  const lastEditorValueRef = useRef('');
  const hydrationFrameRef = useRef(null);
  const hydrationTimerRef = useRef(null);

  const [readyCounter, setReadyCounter] = useState(0);
  const [preview, setPreview] = useState(false);
  const [previewHtml, setPreviewHtml] = useState('');
  const [imageDialogOpen, setImageDialogOpen] = useState(false);
  const [tableDialogOpen, setTableDialogOpen] = useState(false);

  const assignQuillRef = useCallback((instance) => {
    quillRef.current = instance;
    if (instance) {
      setReadyCounter((current) => current + 1);
    }
  }, []);

  const getEditor = useCallback(() => {
    return quillRef.current?.getEditor?.() || null;
  }, []);

  const getCleanHtml = useCallback(() => {
    const editor = getEditor();

    if (!editor) {
      return preparePublishHtml(value);
    }

    const tableModule = editor.getModule('table-better');

    if (tableModule?.deleteTableTemporary) {
      tableModule.deleteTableTemporary(
        QuillApi?.sources?.SILENT || 'silent',
      );
    }

    const html = typeof editor.getSemanticHTML === 'function'
      ? editor.getSemanticHTML()
      : editor.root.innerHTML;

    return preparePublishHtml(html);
  }, [getEditor, value]);

  const loadHtml = useCallback(
    (html) => {
      const editor = getEditor();
      if (!editor || !QuillApi) return;

      const silent = QuillApi.sources.SILENT;
      const user = QuillApi.sources.USER;
      const incomingHtml = html || '<p><br></p>';

      hydratingRef.current = true;

      try {
        /*
         * Important: do not call setContents() for saved table HTML.
         * quill-table-better requires updateContents() when restoring HTML.
         */
        editor.deleteText(0, editor.getLength(), silent);

        const delta = editor.clipboard.convert({ html: incomingHtml });
        editor.updateContents(delta, user);

        const end = Math.max(0, editor.getLength() - 1);
        editor.setSelection(end, 0, silent);
      } finally {
        window.setTimeout(() => {
          hydratingRef.current = false;
        }, 0);
      }
    },
    [getEditor],
  );

  useImperativeHandle(
    forwardedRef,
    () => ({
      getEditor,
      getHTML: getCleanHtml,
      setContent: (html) => {
        initialValueLoadedRef.current = true;
        lastEditorValueRef.current = html || '';
        loadHtml(html || '');
      },
      focus: () => getEditor()?.focus(),
    }),
    [getCleanHtml, getEditor, loadHtml],
  );

  /*
   * ReactQuill is intentionally uncontrolled here. Passing value={value}
   * makes react-quill-new call setContents internally when state changes,
   * which can break restored tables. External values are loaded manually.
   */
  useEffect(() => {
    if (!readyCounter) return;

    const incoming = value || '';

    if (
      initialValueLoadedRef.current
      && incoming === lastEditorValueRef.current
    ) return;

    initialValueLoadedRef.current = true;
    lastEditorValueRef.current = incoming;

    /*
     * The modal can receive its fetched HTML at the same time ReactQuill is
     * completing its own initialization. Loading synchronously here allows
     * ReactQuill's default-value pass to clear the restored document.
     * Hydrate on the next paint, then verify once after Quill settles.
     */
    if (hydrationFrameRef.current) {
      window.cancelAnimationFrame(hydrationFrameRef.current);
    }
    if (hydrationTimerRef.current) {
      window.clearTimeout(hydrationTimerRef.current);
    }

    hydrationFrameRef.current = window.requestAnimationFrame(() => {
      if (lastEditorValueRef.current !== incoming) return;
      loadHtml(incoming);

      hydrationTimerRef.current = window.setTimeout(() => {
        if (lastEditorValueRef.current !== incoming) return;

        const editor = getEditor();
        const expectedText = preparePublishHtml(incoming)
          .replace(/<[^>]*>/g, '')
          .replace(/&nbsp;/g, ' ')
          .trim();
        const actualText = editor?.getText?.().trim() || '';

        if (expectedText && !actualText) {
          loadHtml(incoming);
        }
      }, 80);
    });

    return () => {
      if (hydrationFrameRef.current) {
        window.cancelAnimationFrame(hydrationFrameRef.current);
      }
      if (hydrationTimerRef.current) {
        window.clearTimeout(hydrationTimerRef.current);
      }
    };
  }, [getEditor, loadHtml, readyCounter, value]);

  const insertImage = useCallback(
    ({ url, width, alt }) => {
      const editor = getEditor();
      if (!editor) return;

      const range = editor.getSelection(true);
      const index = range?.index ?? Math.max(0, editor.getLength() - 1);
      const user = QuillApi?.sources?.USER || 'user';
      const silent = QuillApi?.sources?.SILENT || 'silent';

      editor.insertEmbed(index, 'image', { url, width, alt }, user);
      editor.insertText(index + 1, '\n', user);
      editor.setSelection(index + 2, 0, silent);
    },
    [getEditor],
  );

  const insertTable = useCallback(
    (rows, columns) => {
      const editor = getEditor();
      if (!editor) return;

      editor.focus();

      const tableModule = editor.getModule('table-better');

      if (!tableModule?.insertTable) {
        console.error('quill-table-better was not registered.');
        return;
      }

      tableModule.insertTable(rows, columns);
    },
    [getEditor],
  );

  const editorModules = useMemo(
    () => ({
      table: false,
      toolbar: {
        container: [
          [{ header: [1, 2, 3, 4, 5, 6, false] }],
          [{ font: [] }],
          ['bold', 'italic', 'underline', 'strike'],
          [{ color: [] }, { background: [] }],
          [{ align: [] }],
          [{ list: 'ordered' }, { list: 'bullet' }],
          ['blockquote', 'code-block'],
          ['link', 'image', 'video'],
          ['clean'],
          ['insertTable'],
        ],
        handlers: {
          image: () => setImageDialogOpen(true),
          insertTable: () => setTableDialogOpen(true),
        },
      },
      'table-better': {
        language: 'en_US',
        menus: [
          'column',
          'row',
          'merge',
          'table',
          'cell',
          'wrap',
          'copy',
          'delete',
        ],
        toolbarTable: false,
      },
      keyboard: {
        bindings: TABLE_KEYBOARD_BINDINGS,
      },
      blotFormatter: {
        overlay: {
          style: {
            border: '2px solid #4f46e5',
          },
        },
      },
      clipboard: {
        matchVisual: false,
      },
      history: {
        delay: 700,
        maxStack: 100,
        userOnly: true,
      },
    }),
    [],
  );

  const handleEditorChange = useCallback(
    (html) => {
      if (hydratingRef.current) return;

      const nextValue = html || '';
      lastEditorValueRef.current = nextValue;
      onChange?.(nextValue);
    },
    [onChange],
  );

  const togglePreview = useCallback(() => {
    if (!preview) {
      const html = getCleanHtml();
      setPreviewHtml(html);
      lastEditorValueRef.current = html;
      onChange?.(html);
    }

    setPreview((current) => !current);
  }, [getCleanHtml, onChange, preview]);

  /*
   * Quill toolbar buttons are inside ArticleForm's <form>. They must have
   * type="button", otherwise the browser treats them as submit buttons.
   */
  useEffect(() => {
    if (!readyCounter) return;

    const editor = getEditor();
    const toolbar = editor?.getModule('toolbar');
    const toolbarElement = toolbar?.container;

    if (!toolbarElement) return;

    toolbarElement.querySelectorAll('button').forEach((button) => {
      button.setAttribute('type', 'button');
    });

    const tableButton = toolbarElement.querySelector('.ql-insertTable');

    if (tableButton) {
      tableButton.setAttribute('type', 'button');
      tableButton.setAttribute('title', 'Insert table');
      tableButton.setAttribute('aria-label', 'Insert table');
      tableButton.innerHTML = `
        <svg viewBox="0 0 24 24" width="18" height="18"
             fill="none" stroke="currentColor" stroke-width="2"
             stroke-linecap="round" stroke-linejoin="round">
          <rect x="3" y="3" width="18" height="18" rx="2"></rect>
          <path d="M3 9h18M3 15h18M9 3v18M15 3v18"></path>
        </svg>
      `;
    }
  }, [getEditor, readyCounter]);

  return (
    <div className="w-full">
      <ImageDialog
        open={imageDialogOpen}
        onClose={() => setImageDialogOpen(false)}
        onInsert={insertImage}
      />

      <TableDialog
        open={tableDialogOpen}
        onClose={() => setTableDialogOpen(false)}
        onInsert={insertTable}
      />

      <div className="overflow-visible rounded-xl border border-gray-200 bg-white shadow-sm">
        <div className="flex flex-col gap-2 rounded-t-xl border-b border-gray-200 bg-gray-50 px-3 py-2.5 sm:flex-row sm:items-center sm:justify-between sm:px-4">
          <div className="flex min-w-0 items-center gap-2">
            <span className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg bg-indigo-100 text-indigo-700">
              <Table2 className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-gray-800">Rich-text editor</p>
              <p className="hidden text-[11px] text-gray-500 sm:block">Select a table cell to reveal row, column and cell controls.</p>
            </div>
          </div>

          <button
            type="button"
            onClick={togglePreview}
            className="inline-flex w-fit items-center gap-2 rounded-lg border border-indigo-200 bg-white px-3 py-2 text-xs font-semibold text-indigo-700 shadow-sm transition hover:bg-indigo-50"
          >
            {preview ? (
              <>
                <EyeOff className="h-4 w-4" />
                Edit
              </>
            ) : (
              <>
                <Eye className="h-4 w-4" />
                Preview
              </>
            )}
          </button>
        </div>

        {preview && (
          <div
            className="article-content prose min-h-[420px] max-w-none overflow-x-auto rounded-b-xl bg-white p-4 sm:p-6"
            dangerouslySetInnerHTML={{
              __html: previewHtml || '<p>Nothing to preview.</p>',
            }}
          />
        )}

        <div
          className={`rich-text-editor-container ${preview ? 'hidden' : ''}`}
          aria-hidden={preview}
        >
          <ReactQuill
            ref={assignQuillRef}
            theme="snow"
            defaultValue={value || ''}
            onChange={handleEditorChange}
            modules={editorModules}
            placeholder={placeholder}
          />
        </div>
      </div>

      <style jsx global>{`
        .rich-text-editor-container .ql-toolbar {
          position: sticky;
          top: 100px;
          z-index: 30;
          border: 0;
          border-bottom: 1px solid #e5e7eb;
          background: rgba(255, 255, 255, 0.97);
          backdrop-filter: blur(8px);
          padding: 10px 12px;
        }

        .rich-text-editor-container .ql-container {
          min-height: 420px;
          border-right: 0;
          border-bottom: 0;
          border-left: 0;
          font-size: 16px;
          border-radius: 0 0 0.75rem 0.75rem;
        }

        .rich-text-editor-container .ql-editor {
          min-height: 420px;
          padding: 20px;
          line-height: 1.65;
        }

        .rich-text-editor-container .ql-formats {
          margin-right: 10px;
        }

        .rich-text-editor-container .ql-toolbar button,
        .rich-text-editor-container .ql-toolbar .ql-picker-label {
          border-radius: 6px;
        }

        .rich-text-editor-container .ql-toolbar button:hover,
        .rich-text-editor-container .ql-toolbar button.ql-active,
        .rich-text-editor-container .ql-toolbar .ql-picker-label:hover {
          background: #eef2ff;
        }

        .rich-text-editor-container .ql-editor img,
        .article-content img {
          display: block;
          max-width: 100%;
          height: auto;
          margin: 1rem 0;
          border-radius: 0.5rem;
        }

        .rich-text-editor-container .blot-formatter__overlay {
          border: 2px solid #4f46e5 !important;
        }

        .ql-snow .ql-insertTable {
          width: 30px !important;
        }

        .ql-snow .ql-insertTable svg {
          width: 18px;
          height: 18px;
        }

        /*
         * Use the same .article-content class around the published article:
         *
         * <div
         *   className="article-content"
         *   dangerouslySetInnerHTML={{ __html: article.content }}
         * />
         */
        .article-content {
          overflow-x: auto;
        }

        .rich-text-editor-container .ql-editor .ql-table-wrapper,
        .article-content .ql-table-wrapper {
          width: 100%;
          margin: 1.5rem 0;
          overflow-x: auto;
          -webkit-overflow-scrolling: touch;
        }

        .rich-text-editor-container .ql-editor table,
        .article-content table,
        table.article-table {
          width: 100% !important;
          min-width: 520px;
          margin: 1.5rem 0;
          border: 1px solid #d1d5db;
          border-collapse: collapse;
          background: #fff;
          table-layout: auto;
        }

        .rich-text-editor-container .ql-editor th,
        .rich-text-editor-container .ql-editor td,
        .article-content th,
        .article-content td,
        table.article-table th,
        table.article-table td {
          min-width: 90px;
          border: 1px solid #d1d5db;
          padding: 10px 12px;
          color: #111827;
          text-align: left;
          vertical-align: top;
          word-break: break-word;
        }

        .rich-text-editor-container .ql-editor th,
        .article-content th,
        table.article-table th {
          background: #f3f4f6;
          font-weight: 700;
        }

        .rich-text-editor-container .ql-editor tr:nth-child(even) td,
        .article-content tr:nth-child(even) td,
        table.article-table tr:nth-child(even) td {
          background: #f9fafb;
        }

        .rich-text-editor-container .ql-editor td p,
        .rich-text-editor-container .ql-editor th p,
        .article-content td p,
        .article-content th p {
          margin: 0;
        }

        @media (max-width: 640px) {
          .rich-text-editor-container .ql-toolbar {
            position: relative;
            top: auto;
            padding: 8px;
          }

          .rich-text-editor-container .ql-formats {
            margin-right: 4px;
          }

          .rich-text-editor-container .ql-editor {
            padding: 14px;
            min-height: 360px;
          }

          .rich-text-editor-container .ql-editor table,
          .article-content table,
          table.article-table {
            min-width: 480px;
          }

          .rich-text-editor-container .ql-editor th,
          .rich-text-editor-container .ql-editor td,
          .article-content th,
          .article-content td {
            padding: 8px;
            font-size: 14px;
          }
        }
      `}</style>
    </div>
  );
});

export default RichTextEditor;
