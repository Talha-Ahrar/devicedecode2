/* eslint-disable @typescript-eslint/no-require-imports */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const ts = require('typescript');

function findElement(node, predicate) {
  if (!node || typeof node !== 'object') return undefined;
  if (Array.isArray(node)) {
    for (const child of node) {
      const found = findElement(child, predicate);
      if (found) return found;
    }
    return undefined;
  }
  if (predicate(node)) return node;
  return findElement(node.props?.children, predicate);
}

test('category selection closes the sidebar only at mobile widths, including after resizing', () => {
  const items = [
    { id: 1, name: 'Current', slug: 'current', type: 'news' },
    { id: 2, name: 'Other', slug: 'other', type: 'news' },
  ];
  let closed = 0;
  const viewport = { innerWidth: 767 };
  const Link = () => null;
  const jsx = (type, props) => ({ type, props });
  const react = {
    default: { memo: component => component },
    useState: initial => [initial.items ? { ...initial, items, loading: false } : initial, () => {}],
    useEffect: () => {},
    useMemo: fn => fn(),
    useRef: value => ({ current: value }),
    useCallback: fn => fn,
  };
  const imports = {
    react,
    'react/jsx-runtime': { jsx, jsxs: jsx, Fragment: Symbol('Fragment') },
    'next/navigation': { useSearchParams: () => new URLSearchParams('category=current') },
    'next/link': { default: Link },
    'lucide-react': {},
    './SidebarContext': { useSidebar: () => ({ isOpen: true, sidebarType: 'news', closeSidebar: () => closed++ }) },
  };
  const source = ts.transpileModule(fs.readFileSync('components/Sidebar.js', 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX },
  }).outputText;
  const exports = {};
  vm.runInNewContext(source, {
    exports, window: viewport,
    require(name) {
      if (name in imports) return imports[name];
      throw new Error(`Unexpected import: ${name}`);
    },
  });

  const sidebar = exports.default();
  const list = findElement(sidebar, element => typeof element.type === 'function' && element.props?.items);
  assert.ok(list);
  const renderedList = list.type(list.props);
  const current = findElement(renderedList, element => element.type === Link && element.props.href === '/news?category=current');
  const other = findElement(renderedList, element => element.type === Link && element.props.href === '/news?category=other');
  assert.ok(current);
  assert.ok(other);

  current.props.onClick();
  other.props.onClick();
  assert.equal(closed, 2);
  viewport.innerWidth = 768;
  other.props.onClick();
  assert.equal(closed, 2);
  viewport.innerWidth = 500;
  other.props.onClick();
  assert.equal(closed, 3);
});
