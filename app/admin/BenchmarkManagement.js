'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import {
  Plus, Trash2, Edit, X, Loader2, RefreshCw, CheckCircle, Search, Play,
  Pause, Settings, Database, Cpu, Monitor, Smartphone, List,
  Zap, AlertTriangle, Check, ChevronLeft, ChevronRight, Sparkles, Copy,
  Download, FileText
} from 'lucide-react';
import toast from 'react-hot-toast';

// Category tabs configuration (removed battery, camera, charger)
const CATEGORY_CONFIG = {
  chipsets: { label: 'Chipsets', icon: Cpu, color: 'blue' },
  cpus: { label: 'CPUs', icon: Cpu, color: 'indigo' },
  gpus: { label: 'GPUs', icon: Zap, color: 'purple' },
  displays: { label: 'Displays', icon: Monitor, color: 'green' },
  ram: { label: 'RAM', icon: Database, color: 'orange' },
  build: { label: 'Build', icon: Smartphone, color: 'gray' }
};

// Score categories for manual entry (removed battery, camera, charger)
const SCORE_CATEGORIES = [
  { key: 'chipset', label: 'Chipset', weight: 0.29 },
  { key: 'cpu', label: 'CPU', weight: 0.11 },
  { key: 'gpu', label: 'GPU', weight: 0.14 },
  { key: 'display', label: 'Display', weight: 0.17 },
  { key: 'build', label: 'Build', weight: 0.14 },
  { key: 'ram', label: 'RAM', weight: 0.15 }
];

// Auto-select tier based on score
function getAutoTier(score) {
  if (score >= 100) return 'ultra-flagship';
  if (score >= 85) return 'flagship';
  if (score >= 70) return 'upper-mid';
  if (score >= 50) return 'mid';
  return 'budget';
}

const DEFAULT_TIER_OPTIONS = ['ultra-flagship', 'flagship', 'upper-mid', 'mid', 'budget'];
const TIER_COLORS = {
  'ultra-flagship': 'bg-purple-100 text-purple-800 border-purple-300',
  'flagship': 'bg-green-100 text-green-800 border-green-300',
  'upper-mid': 'bg-blue-100 text-blue-800 border-blue-300',
  'mid': 'bg-yellow-100 text-yellow-800 border-yellow-300',
  'budget': 'bg-gray-100 text-gray-800 border-gray-300',
  // Dynamic colors for custom tiers
  'gaming': 'bg-red-100 text-red-800 border-red-300',
  'premium': 'bg-indigo-100 text-indigo-800 border-indigo-300',
  'entry': 'bg-slate-100 text-slate-800 border-slate-300',
  'legacy': 'bg-orange-100 text-orange-800 border-orange-300'
};

// Get tier color with fallback
function getTierColor(tier) {
  return TIER_COLORS[tier] || 'bg-cyan-100 text-cyan-800 border-cyan-300';
}

// Format scores (supports both 0-120 scale and large numbers)
function formatScore(score) {
  if (!score && score !== 0) return '-';
  if (score >= 1000000) return (score / 1000000).toFixed(1) + 'M';
  if (score >= 10000) return (score / 1000).toFixed(0) + 'K';
  return score.toString();
}

// Get score color based on tier thresholds
function getScoreColor(score, tier) {
  if (tier === 'ultra-flagship') return 'text-purple-600';
  if (tier === 'flagship') return 'text-green-600';
  if (tier === 'upper-mid') return 'text-blue-600';
  if (tier === 'mid') return 'text-yellow-600';
  if (tier === 'budget') return 'text-gray-600';
  // Fallback based on score ranges (0-120 scale)
  if (score >= 100) return 'text-purple-600';
  if (score >= 85) return 'text-green-600';
  if (score >= 70) return 'text-blue-600';
  if (score >= 50) return 'text-yellow-600';
  return 'text-gray-600';
}

export default function BenchmarkManagement() {
  // Main state
  const [activeTab, setActiveTab] = useState('rules'); // 'rules', 'process', 'scores', 'settings'
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Rules state
  const [currentRules, setCurrentRules] = useState(null);
  const [activeCategory, setActiveCategory] = useState('chipsets');
  const [searchQuery, setSearchQuery] = useState('');
  const [stats, setStats] = useState({});

  // Add/Edit component state
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingComponent, setEditingComponent] = useState(null);
  const [newComponent, setNewComponent] = useState({ name: '', score: 70, tier: 'mid' });

  // Processing state
  const [pendingMobiles, setPendingMobiles] = useState([]);
  const [pendingPage, setPendingPage] = useState(1);
  const [pendingTotal, setPendingTotal] = useState(0);
  const [pendingBrands, setPendingBrands] = useState([]);
  const [selectedBrand, setSelectedBrand] = useState('');
  const [processingStatus, setProcessingStatus] = useState(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [processResults, setProcessResults] = useState([]);
  const [processSearch, setProcessSearch] = useState('');

  // Mismatches state
  const [mismatches, setMismatches] = useState([]);

  // Processed mobiles state
  const [processedMobiles, setProcessedMobiles] = useState([]);
  const [processedPage, setProcessedPage] = useState(1);
  const [processedTotal, setProcessedTotal] = useState(0);
  const [processedSearch, setProcessedSearch] = useState('');

  // Settings state
  const [geminiApiKey, setGeminiApiKey] = useState('');
  const [useAI, setUseAI] = useState(false);
  const [recalculateStatus, setRecalculateStatus] = useState(null);

  // Custom tiers state
  const [customTiers, setCustomTiers] = useState([]);
  const [newTierName, setNewTierName] = useState('');

  // Combined tier options (default + custom)
  const tierOptions = [...DEFAULT_TIER_OPTIONS, ...customTiers];

  // Manual entry state
  const [manualSearch, setManualSearch] = useState('');
  const [manualSearchResults, setManualSearchResults] = useState([]);
  const [selectedMobile, setSelectedMobile] = useState(null);
  const [manualScores, setManualScores] = useState({});
  const [manualSpecs, setManualSpecs] = useState({});
  const [manualNotes, setManualNotes] = useState('');
  const [searchingMobile, setSearchingMobile] = useState(false);

  // AI Generator state
  const [aiPrompt, setAiPrompt] = useState('');
  const [aiCategory, setAiCategory] = useState('chipsets');
  const [aiGenerating, setAiGenerating] = useState(false);
  const [aiGeneratedItems, setAiGeneratedItems] = useState(null);
  const [presetPrompts, setPresetPrompts] = useState([]);
  const [aiOverwrite, setAiOverwrite] = useState(false);

  const processingRef = useRef(false);

  // Fetch rules and stats
  const fetchRules = useCallback(async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/dashboard/benchmark/rules');
      const data = await res.json();
      if (data.success) {
        setCurrentRules(data.data.currentRules);
        setStats(data.data.stats || {});
      }
    } catch (error) {
      toast.error('Failed to fetch rules');
    } finally {
      setLoading(false);
    }
  }, []);

  // Fetch pending mobiles
  const fetchPendingMobiles = useCallback(async () => {
    try {
      const params = new URLSearchParams({
        action: 'pending',
        page: pendingPage.toString(),
        limit: '20',
        brand: selectedBrand,
        search: processSearch
      });
      const res = await fetch(`/api/dashboard/benchmark/process?${params}`);
      const data = await res.json();
      if (data.success) {
        setPendingMobiles(data.data.mobiles || []);
        setPendingTotal(data.data.pagination.total);
        setPendingBrands(data.data.brands || []);
      }
    } catch (error) {
      console.error('Failed to fetch pending mobiles:', error);
    }
  }, [pendingPage, selectedBrand, processSearch]);

  // Fetch mismatches
  const fetchMismatches = useCallback(async () => {
    try {
      const res = await fetch('/api/dashboard/benchmark/process?action=mismatches');
      const data = await res.json();
      if (data.success) {
        setMismatches(data.data.benchmarks || []);
      }
    } catch (error) {
      console.error('Failed to fetch mismatches:', error);
    }
  }, []);

  // Fetch processed mobiles
  const fetchProcessedMobiles = useCallback(async () => {
    try {
      const params = new URLSearchParams({
        action: 'processed',
        page: processedPage.toString(),
        limit: '20',
        search: processedSearch
      });
      const res = await fetch(`/api/dashboard/benchmark/process?${params}`);
      const data = await res.json();
      if (data.success) {
        setProcessedMobiles(data.data.benchmarks || []);
        setProcessedTotal(data.data.pagination?.total || 0);
      }
    } catch (error) {
      console.error('Failed to fetch processed mobiles:', error);
    }
  }, [processedPage, processedSearch]);

  // Fetch recalculation status
  const fetchRecalculateStatus = useCallback(async () => {
    try {
      const res = await fetch('/api/dashboard/benchmark/recalculate');
      const data = await res.json();
      if (data.success) {
        setRecalculateStatus(data.data);
      }
    } catch (error) {
      console.error('Failed to fetch recalculate status:', error);
    }
  }, []);

  // Fetch preset prompts for AI generator
  const fetchPresetPrompts = useCallback(async () => {
    try {
      const res = await fetch('/api/dashboard/benchmark/generate-rules');
      const data = await res.json();
      if (data.success) {
        setPresetPrompts(data.data.presetPrompts || []);
      }
    } catch (error) {
      console.error('Failed to fetch preset prompts:', error);
    }
  }, []);

  useEffect(() => {
    fetchRules();
    fetchRecalculateStatus();
    // Load custom tiers from localStorage
    const savedTiers = localStorage.getItem('customBenchmarkTiers');
    if (savedTiers) {
      try {
        setCustomTiers(JSON.parse(savedTiers));
      } catch (e) {
        console.error('Failed to load custom tiers:', e);
      }
    }
  }, [fetchRules, fetchRecalculateStatus]);

  // Save custom tiers to localStorage
  useEffect(() => {
    if (customTiers.length > 0) {
      localStorage.setItem('customBenchmarkTiers', JSON.stringify(customTiers));
    }
  }, [customTiers]);

  useEffect(() => {
    if (activeTab === 'process') {
      fetchPendingMobiles();
    } else if (activeTab === 'scores') {
      fetchMismatches();
    } else if (activeTab === 'settings') {
      fetchRecalculateStatus();
    } else if (activeTab === 'ai-generator') {
      fetchPresetPrompts();
    } else if (activeTab === 'processed') {
      fetchProcessedMobiles();
    }
  }, [activeTab, fetchPendingMobiles, fetchMismatches, fetchRecalculateStatus, fetchPresetPrompts, fetchProcessedMobiles]);

  // Debounced search for process tab
  useEffect(() => {
    if (activeTab === 'process') {
      const timer = setTimeout(() => {
        fetchPendingMobiles();
      }, 300);
      return () => clearTimeout(timer);
    }
  }, [processSearch, activeTab, fetchPendingMobiles]);

  // Initialize default rules
  const initDefaultRules = async () => {
    try {
      setSaving(true);
      const res = await fetch('/api/dashboard/benchmark/rules', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'init_default' })
      });
      const data = await res.json();
      if (data.success) {
        toast.success('Default rules initialized');
        fetchRules();
      } else {
        toast.error(data.error || 'Failed to initialize');
      }
    } catch (error) {
      toast.error('Failed to initialize rules');
    } finally {
      setSaving(false);
    }
  };

  // Add component to rules
  const handleAddComponent = async () => {
    if (!newComponent.name.trim()) {
      toast.error('Enter component name');
      return;
    }

    try {
      setSaving(true);
      const res = await fetch('/api/dashboard/benchmark/rules', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'add_component',
          category: activeCategory,
          componentName: newComponent.name,
          score: newComponent.score,
          tier: newComponent.tier
        })
      });
      const data = await res.json();
      if (data.success) {
        toast.success(data.message);
        if (data.needsRecalculation) {
          toast('Scores may need recalculation. Check Settings tab.', { icon: '⚠️' });
          fetchRecalculateStatus();
        }
        setShowAddForm(false);
        setNewComponent({ name: '', score: 70, tier: 'mid' });
        fetchRules();
      } else {
        toast.error(data.error || 'Failed to add');
      }
    } catch (error) {
      toast.error('Failed to add component');
    } finally {
      setSaving(false);
    }
  };

  // Update component score
  const handleUpdateComponent = async (componentName, score, tier) => {
    try {
      const res = await fetch('/api/dashboard/benchmark/rules', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'update_component',
          category: activeCategory,
          componentName,
          score,
          tier
        })
      });
      const data = await res.json();
      if (data.success) {
        toast.success('Updated');
        if (data.needsRecalculation) {
          // IMPORTANT: Existing benchmarks are NOT automatically updated
          // They are marked as "outdated" - must click "Recalculate Now" to update them
          toast('⚠️ Existing benchmarks marked OUTDATED - use "Recalculate Now" to update', { icon: '⚠️' });
          fetchRecalculateStatus();
        }
        setEditingComponent(null);
        fetchRules();
      }
    } catch (error) {
      toast.error('Failed to update');
    }
  };

  // Delete component
  const handleDeleteComponent = async (componentName) => {
    if (!confirm(`Delete "${componentName}"?`)) return;

    try {
      const res = await fetch(
        `/api/dashboard/benchmark/rules?category=${activeCategory}&componentName=${encodeURIComponent(componentName)}`,
        { method: 'DELETE' }
      );
      const data = await res.json();
      if (data.success) {
        toast.success('Deleted');
        fetchRules();
      }
    } catch (error) {
      toast.error('Failed to delete');
    }
  };

  // Add nested component (for build category - ipRatings, materials)
  const handleAddNestedComponent = async (subCategory, name, score) => {
    if (!name || score === undefined) return;

    try {
      setSaving(true);
      const res = await fetch('/api/dashboard/benchmark/rules', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'add_nested',
          category: 'build',
          subCategory,
          componentName: name,
          score
        })
      });
      const data = await res.json();
      if (data.success) {
        toast.success(`Added "${name}" to ${subCategory}`);
        fetchRules();
      } else {
        toast.error(data.error || 'Failed to add');
      }
    } catch (error) {
      toast.error('Failed to add');
    } finally {
      setSaving(false);
    }
  };

  // Update nested component
  const handleUpdateNestedComponent = async (subCategory, name, score) => {
    try {
      setSaving(true);
      const res = await fetch('/api/dashboard/benchmark/rules', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'update_nested',
          category: 'build',
          subCategory,
          componentName: name,
          score
        })
      });
      const data = await res.json();
      if (data.success) {
        toast.success(`Updated "${name}"`);
        setEditingComponent(null);
        fetchRules();
      }
    } catch (error) {
      toast.error('Failed to update');
    } finally {
      setSaving(false);
    }
  };

  // Delete nested component
  const handleDeleteNestedComponent = async (subCategory, name) => {
    if (!confirm(`Delete "${name}" from ${subCategory}?`)) return;

    try {
      const res = await fetch(
        `/api/dashboard/benchmark/rules?category=build&subCategory=${subCategory}&componentName=${encodeURIComponent(name)}`,
        { method: 'DELETE' }
      );
      const data = await res.json();
      if (data.success) {
        toast.success('Deleted');
        fetchRules();
      }
    } catch (error) {
      toast.error('Failed to delete');
    }
  };

  // Process single mobile
  const processSingleMobile = async (mobileId) => {
    try {
      setIsProcessing(true);
      const res = await fetch('/api/dashboard/benchmark/process', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'process_single',
          mobileId
        })
      });
      const data = await res.json();
      if (data.success) {
        toast.success(`Processed ${data.data.mobile.brand} ${data.data.mobile.model}`);
        setProcessResults(prev => [data.data, ...prev.slice(0, 9)]);
        fetchPendingMobiles();
        fetchRules();
      } else {
        toast.error(data.error || 'Processing failed');
      }
    } catch (error) {
      toast.error('Processing failed');
    } finally {
      setIsProcessing(false);
    }
  };

  // Process all pending (batch)
  const processAllPending = async () => {
    if (processingRef.current) return;

    processingRef.current = true;
    setIsProcessing(true);
    setProcessingStatus({ processing: true, current: 0, total: pendingTotal });

    try {
      let offset = 0;
      let totalProcessed = 0;
      let hasMore = true;

      while (processingRef.current && hasMore) {
        const res = await fetch('/api/dashboard/benchmark/process', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'process_all_pending',
            limit: 1, // One mobile per Function invocation
            offset: offset
          })
        });
        const data = await res.json();

        if (data.success && data.data) {
          const batchSuccess = data.data.success || 0;
          totalProcessed += batchSuccess;
          
          setProcessingStatus(prev => ({
            ...prev,
            current: totalProcessed,
            total: data.data.pagination?.totalPending || pendingTotal
          }));

          // Add results
          if (data.data.processed?.length > 0) {
            setProcessResults(prev => [
              ...data.data.processed.filter(p => p.status === 'success').slice(0, 5), 
              ...prev.slice(0, 5)
            ]);
          }

          // Log any errors for debugging
          if (data.data.errors?.length > 0) {
            console.warn('Processing errors in batch:', data.data.errors);
          }

          // Check if there are more to process
          hasMore = data.data.pagination?.hasMore || false;
          offset = data.data.pagination?.nextOffset || offset;

          // A failed item remains pending; stop instead of retrying it indefinitely.
          if (batchSuccess === 0) {
            toast.error('Processing stopped after an item failed. Check the reported error and retry it individually.');
            break;
          }
        } else {
          console.error('API error:', data.error);
          toast.error(data.error || 'Processing failed');
          break;
        }

        // Delay between batches
        await new Promise(resolve => setTimeout(resolve, 500));
      }

      toast.success(`✅ Processed ${totalProcessed} mobiles`);
      fetchPendingMobiles();
      fetchRules();
    } catch (error) {
      console.error('Processing error:', error);
      toast.error('Processing failed: ' + error.message);
    } finally {
      processingRef.current = false;
      setIsProcessing(false);
      setProcessingStatus(null);
    }
  };

  // Stop processing
  const stopProcessing = () => {
    processingRef.current = false;
  };

  // Resolve mismatch
  const resolveMismatch = async (benchmarkId, mismatch, score, tier, addToRules) => {
    try {
      const res = await fetch('/api/dashboard/benchmark/process', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          benchmarkId,
          resolveMismatch: {
            category: mismatch.category,
            componentName: mismatch.normalized || mismatch.original,
            original: mismatch.original,
            score,
            tier,
            addToRules
          }
        })
      });
      const data = await res.json();
      if (data.success) {
        toast.success(data.message || 'Mismatch resolved');
        fetchMismatches();
        if (addToRules) fetchRules();
      } else {
        toast.error(data.error || 'Failed to resolve');
      }
    } catch (error) {
      toast.error('Failed to resolve');
    }
  };

  // Search mobiles for manual entry
  const searchMobilesForManual = async (query) => {
    if (query.length < 2) {
      setManualSearchResults([]);
      return;
    }

    try {
      setSearchingMobile(true);
      const res = await fetch(`/api/dashboard/benchmark/manual?search=${encodeURIComponent(query)}`);
      const data = await res.json();
      if (data.success) {
        setManualSearchResults(data.data.mobiles || []);
      }
    } catch (error) {
      console.error('Search error:', error);
    } finally {
      setSearchingMobile(false);
    }
  };

  // Select mobile for manual entry
  const selectMobileForManual = async (mobile) => {
    try {
      const res = await fetch(`/api/dashboard/benchmark/manual?mobileId=${mobile._id}`);
      const data = await res.json();
      if (data.success) {
        setSelectedMobile(data.data.mobile);
        // Pre-fill scores if benchmark exists
        if (data.data.benchmark?.scores) {
          setManualScores(data.data.benchmark.scores);
        } else {
          // Initialize with empty scores
          const initialScores = {};
          SCORE_CATEGORIES.forEach(cat => {
            initialScores[cat.key] = '';
          });
          setManualScores(initialScores);
        }
        setManualSpecs(data.data.benchmark?.manualSpecs || {});
        setManualNotes(data.data.benchmark?.notes || '');
        setManualSearchResults([]);
        setManualSearch('');
      }
    } catch (error) {
      toast.error('Failed to load mobile');
    }
  };

  // Save manual benchmark
  const saveManualBenchmark = async () => {
    if (!selectedMobile) {
      toast.error('Select a mobile first');
      return;
    }

    // Validate at least some scores
    const hasScores = Object.values(manualScores).some(v => v !== '' && v !== null);
    if (!hasScores) {
      toast.error('Enter at least one score');
      return;
    }

    try {
      setSaving(true);
      const scores = {};
      SCORE_CATEGORIES.forEach(cat => {
        if (manualScores[cat.key] !== '' && manualScores[cat.key] !== null) {
          scores[cat.key] = parseInt(manualScores[cat.key]) || 0;
        }
      });

      const res = await fetch('/api/dashboard/benchmark/manual', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mobileId: selectedMobile._id,
          scores,
          specs: manualSpecs,
          notes: manualNotes
        })
      });
      const data = await res.json();
      if (data.success) {
        toast.success(data.message);
        setSelectedMobile(null);
        setManualScores({});
        setManualSpecs({});
        setManualNotes('');
        fetchRules();
      } else {
        toast.error(data.error || 'Failed to save');
      }
    } catch (error) {
      toast.error('Failed to save benchmark');
    } finally {
      setSaving(false);
    }
  };

  // Calculate overall score preview
  const calculateOverallPreview = () => {
    let total = 0;
    let weightSum = 0;
    SCORE_CATEGORIES.forEach(cat => {
      const score = parseInt(manualScores[cat.key]);
      if (!isNaN(score)) {
        total += score * cat.weight;
        weightSum += cat.weight;
      }
    });
    return weightSum > 0 ? Math.round(total / weightSum) : 0;
  };

  // Recalculate outdated
  const recalculateOutdated = async () => {
    try {
      setSaving(true);
      const res = await fetch('/api/dashboard/benchmark/recalculate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'recalculate_outdated', batchSize: 100 })
      });
      const data = await res.json();
      if (data.success) {
        toast.success(`Updated ${data.data.updated} scores`);
        fetchRecalculateStatus();
        fetchRules();
      }
    } catch (error) {
      toast.error('Recalculation failed');
    } finally {
      setSaving(false);
    }
  };

  // Export / import of scores (scores are produced externally, e.g. in an AI chat)
  const [transferBusy, setTransferBusy] = useState(false);
  const [transferInfo, setTransferInfo] = useState(null);

  const MASTER_PROMPT = `You are a mobile hardware benchmarking expert. I attached a JSON file listing every chipset, CPU, GPU, display, RAM size and build (IP rating / material) used by my phone database. Each item has "name" and "usedBy" (number of phones).

TASK: Give EVERY item a performance score from 0 to 120 (integers), using ONE consistent scale across all items:
- 105-120 ultra-flagship (newest top chips, e.g. Snapdragon 8 Elite, A18 Pro, Cortex-X925, Adreno 830, LTPO OLED 120Hz+)
- 85-104 flagship, 70-84 upper-mid, 50-69 mid, below 50 budget
- Judge by REAL performance: for CPUs read the full core layout (core count, clocks, core generations such as Oryon, C1-Ultra, Cortex-X925/X4/A720/A520). Two different CPU strings must get different scores when their real performance differs.
- Newer generation > older generation. Keep related items properly ordered (e.g. 8 Elite > 8 Gen 3 > 8 Gen 2).
- Displays: consider panel type (LTPO AMOLED > AMOLED > OLED > IPS LCD > TFT), refresh rate and brightness if mentioned.
- RAM keys are GB sizes. Build: score ipRatings (ip68 high, none low) and materials (titanium > ceramic > aluminum > glass > plastic).
- Score every item from scratch on the same scale.

OUTPUT: return ONLY valid JSON (no explanation, no markdown), using each item's name EXACTLY as given (same spelling), in this format:
{
  "chipsets": { "name": 95 },
  "cpus": { "name": 98 },
  "gpus": { "name": 96 },
  "displays": { "name": 90 },
  "ram": { "8": 70, "12": 85 },
  "build": { "ipRatings": { "ip68": 90, "none": 30 }, "materials": { "titanium": 100, "glass": 80 } }
}
If the answer is too long for one reply, split it by category (chipsets first, then cpus, etc.) and give one JSON block per reply.`;

  const copyMasterPrompt = async () => {
    try {
      await navigator.clipboard.writeText(MASTER_PROMPT);
      toast.success('Prompt copied');
    } catch {
      toast.error('Copy failed');
    }
  };

  const downloadExport = async () => {
    try {
      setTransferBusy(true);
      const res = await fetch('/api/dashboard/benchmark/export');
      const data = await res.json();
      if (!data.success) throw new Error(data.error || 'Export failed');
      const items = Object.fromEntries(
        Object.entries(data.data.items).map(([k, v]) => [k, v.map(({ name, usedBy }) => ({ name, usedBy }))])
      );
      const file = {
        prompt: MASTER_PROMPT,
        totalMobiles: data.data.totalMobiles,
        counts: data.data.counts,
        items
      };
      const blob = new Blob([JSON.stringify(file, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `benchmark-items-${new Date().toISOString().split('T')[0]}.json`;
      a.click();
      URL.revokeObjectURL(url);
      setTransferInfo({ counts: data.data.counts, totalMobiles: data.data.totalMobiles });
      toast.success('File downloaded');
    } catch (error) {
      toast.error(error.message || 'Export failed');
    } finally {
      setTransferBusy(false);
    }
  };

  const importScoresFile = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    try {
      setTransferBusy(true);
      const text = await file.text();
      const blocks = [...text.matchAll(/```(?:json)?\s*([\s\S]*?)```/gi)].map(m => m[1]);
      const sources = blocks.length ? blocks : [text];
      let parsed = {};
      for (const src of sources) {
        let part = JSON.parse(src.trim());
        if (part.items && !part.chipsets) part = part.items;
        for (const [key, value] of Object.entries(part)) {
          parsed[key] = key === 'build'
            ? { ipRatings: { ...(parsed.build?.ipRatings || {}), ...(value.ipRatings || {}) }, materials: { ...(parsed.build?.materials || {}), ...(value.materials || {}) } }
            : { ...(parsed[key] || {}), ...value };
        }
      }
      const res = await fetch('/api/dashboard/benchmark/import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ data: parsed })
      });
      const result = await res.json();
      if (!result.success) throw new Error(result.error || 'Import failed');
      toast.success(`Imported ${result.data.imported} scores${result.data.skipped.length ? `, skipped ${result.data.skipped.length}` : ''}. Recalculating...`);

      let guard = 0;
      let hasMore = true;
      while (hasMore && guard++ < 50) {
        const r = await fetch('/api/dashboard/benchmark/recalculate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'recalculate_outdated', batchSize: 100 })
        });
        const d = await r.json();
        if (!d.success) throw new Error(d.error || 'Recalculation failed');
        hasMore = d.data.hasMore;
        toast.loading(d.data.remaining > 0 ? `Recalculating... ${d.data.remaining} remaining` : 'Finishing...', { id: 'recalc-progress' });
      }
      toast.dismiss('recalc-progress');
      toast.success('All scores recalculated');
      fetchRecalculateStatus();
      fetchRules();
    } catch (error) {
      toast.error(error.message || 'Import failed');
    } finally {
      setTransferBusy(false);
    }
  };

  // Generate rules with AI from custom prompt
  const generateFromPrompt = async () => {
    if (!aiPrompt.trim()) {
      toast.error('Enter a prompt');
      return;
    }
    if (!geminiApiKey) {
      toast.error('Enter Gemini API key in Settings tab first');
      return;
    }

    try {
      setAiGenerating(true);
      setAiGeneratedItems(null);
      const res = await fetch('/api/dashboard/benchmark/generate-rules', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'generate_from_prompt',
          prompt: aiPrompt,
          geminiApiKey
        })
      });
      const data = await res.json();
      if (data.success) {
        setAiGeneratedItems(data.data);
        setAiCategory(data.data.category || 'chipsets');
        toast.success(`Generated ${Object.keys(data.data.items || {}).length} items`);
      } else {
        toast.error(data.error || 'Generation failed');
      }
    } catch (error) {
      toast.error('AI generation failed');
    } finally {
      setAiGenerating(false);
    }
  };

  // Generate comprehensive category data
  const generateCategory = async (category) => {
    if (!geminiApiKey) {
      toast.error('Enter Gemini API key in Settings tab first');
      return;
    }

    try {
      setAiGenerating(true);
      setAiGeneratedItems(null);
      setAiCategory(category);
      const res = await fetch('/api/dashboard/benchmark/generate-rules', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'generate_category',
          category,
          count: 100,
          geminiApiKey
        })
      });
      const data = await res.json();
      if (data.success) {
        setAiGeneratedItems(data.data);
        toast.success(`Generated ${data.data.count} ${category}`);
      } else {
        toast.error(data.error || 'Generation failed');
      }
    } catch (error) {
      toast.error('AI generation failed');
    } finally {
      setAiGenerating(false);
    }
  };

  // Merge AI-generated items into rules
  const mergeGeneratedItems = async () => {
    if (!aiGeneratedItems?.items) {
      toast.error('No items to merge');
      return;
    }

    try {
      setSaving(true);
      const res = await fetch('/api/dashboard/benchmark/generate-rules', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'merge_rules',
          category: aiCategory,
          items: aiGeneratedItems.items,
          overwrite: aiOverwrite,
          geminiApiKey
        })
      });
      const data = await res.json();
      if (data.success) {
        toast.success(data.message);
        setAiGeneratedItems(null);
        setAiPrompt('');
        fetchRules();
      } else {
        toast.error(data.error || 'Merge failed');
      }
    } catch (error) {
      toast.error('Merge failed');
    } finally {
      setSaving(false);
    }
  };

  // Copy generated items to clipboard
  const copyGeneratedItems = () => {
    if (!aiGeneratedItems?.items) return;
    navigator.clipboard.writeText(JSON.stringify(aiGeneratedItems.items, null, 2));
    toast.success('Copied to clipboard');
  };

  // Download generated items as JSON
  const downloadGeneratedItems = () => {
    if (!aiGeneratedItems?.items) return;
    const blob = new Blob([JSON.stringify(aiGeneratedItems.items, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${aiCategory}-rules.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Check if category is range-based
  const isRangeCategory = (category) => {
    return ['battery', 'camera', 'charging'].includes(category);
  };

  // Check if category has nested structure
  const isNestedCategory = (category) => {
    return category === 'build';
  };

  // Get ranges for range-based categories
  const getCategoryRanges = () => {
    if (!currentRules?.rules?.[activeCategory]?.ranges) return [];
    return currentRules.rules[activeCategory].ranges;
  };

  // Get nested items for build category
  const getNestedItems = (subCategory) => {
    if (!currentRules?.rules?.build?.[subCategory]) return [];
    const items = currentRules.rules.build[subCategory];
    let entries = Object.entries(items);

    if (searchQuery) {
      entries = entries.filter(([key]) =>
        key.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    return entries.sort((a, b) => {
      const scoreA = typeof a[1] === 'object' ? a[1].score : a[1];
      const scoreB = typeof b[1] === 'object' ? b[1].score : b[1];
      return scoreB - scoreA;
    });
  };

  // Get filtered components
  const getFilteredComponents = () => {
    const rules = currentRules?.rules;
    if (!rules) return [];

    let components = rules[activeCategory];
    if (!components || typeof components !== 'object') components = {};
    if (activeCategory === 'cpus' && rules.cpu) components = { ...components, ...rules.cpu };
    if (activeCategory === 'gpus' && rules.gpu) components = { ...components, ...rules.gpu };
    if (activeCategory === 'displays' && rules.display) components = { ...components, ...rules.display };

    for (const device of ['android', 'ios', 'tablet']) {
      const deviceRules = rules[device];
      if (!deviceRules) continue;
      const categoryAliases = activeCategory === 'cpus'
        ? ['cpus', 'cpu']
        : activeCategory === 'gpus'
          ? ['gpus', 'gpu']
          : activeCategory === 'displays'
            ? ['displays', 'display']
            : [activeCategory];

      for (const alias of categoryAliases) {
        if (deviceRules[alias] && typeof deviceRules[alias] === 'object') {
          components = { ...components, ...deviceRules[alias] };
        }
      }
    }

    // Handle range-based categories differently
    if (components.ranges) return [];

    // Handle nested categories
    if (isNestedCategory(activeCategory)) return [];

    let entries = Object.entries(components);

    if (searchQuery) {
      entries = entries.filter(([key]) =>
        key.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    return entries.sort((a, b) => {
      const scoreA = typeof a[1] === 'object' ? a[1].score : a[1];
      const scoreB = typeof b[1] === 'object' ? b[1].score : b[1];
      return scoreB - scoreA;
    });
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-blue-500" />
        <span className="ml-2 text-gray-600">Loading benchmark data...</span>
      </div>
    );
  }

  return (
    <div className="p-4 max-w-7xl mx-auto">
      {/* Header with Stats */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900 mb-2">Benchmark Management</h1>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
            <div className="text-xs text-blue-600 font-medium">Total Mobiles</div>
            <div className="text-xl font-bold text-blue-700">{stats.totalMobiles || 0}</div>
          </div>
          <div className="bg-green-50 border border-green-200 rounded-lg p-3">
            <div className="text-xs text-green-600 font-medium">Benchmarked</div>
            <div className="text-xl font-bold text-green-700">{stats.totalBenchmarks || 0}</div>
          </div>
          <div className="bg-orange-50 border border-orange-200 rounded-lg p-3">
            <div className="text-xs text-orange-600 font-medium">Pending</div>
            <div className="text-xl font-bold text-orange-700">{stats.pendingCount || 0}</div>
          </div>
          <div className="bg-purple-50 border border-purple-200 rounded-lg p-3">
            <div className="text-xs text-purple-600 font-medium">Avg Score</div>
            <div className="text-xl font-bold text-purple-700">{(stats.avgScore || 0).toFixed(1)}</div>
          </div>
        </div>

        {/* Recalculation Alert */}
        {recalculateStatus?.outdatedBenchmarks > 0 && (
          <div className="mt-3 p-3 bg-yellow-50 border border-yellow-300 rounded-lg flex items-center justify-between">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-yellow-600" />
              <span className="text-yellow-800 font-medium">
                {recalculateStatus.outdatedBenchmarks} benchmark scores are outdated
              </span>
              <span className="text-yellow-600 text-sm">
                Rules were updated - scores need recalculation
              </span>
            </div>
            <button
              onClick={recalculateOutdated}
              disabled={saving}
              className="flex items-center gap-2 px-3 py-1.5 bg-yellow-600 text-white rounded-lg hover:bg-yellow-700 text-sm disabled:opacity-50"
            >
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
              Recalculate Now
            </button>
          </div>
        )}
      </div>

      {/* Main Tabs */}
      <div className="flex gap-1 mb-4 border-b overflow-x-auto">
        {[
          { id: 'rules', label: 'Benchmark Rules', icon: Settings },
          { id: 'transfer', label: 'Export / Import', icon: Download },
          { id: 'process', label: 'Process Mobiles', icon: Play },
          { id: 'processed', label: 'Processed List', icon: List },
          { id: 'manual', label: 'Manual Entry', icon: Edit },
          { id: 'scores', label: 'Mismatches', icon: AlertTriangle },
          { id: 'settings', label: 'Settings', icon: Database }
        ].map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-t-lg transition ${
              activeTab === tab.id
                ? 'bg-white border border-b-white text-blue-600 -mb-px'
                : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            <tab.icon className="w-4 h-4" />
            {tab.label}
          </button>
        ))}
      </div>

      {/* Rules Tab */}
      {activeTab === 'rules' && (
        <div className="bg-white rounded-lg border p-4">
          {!currentRules ? (
            <div className="text-center py-12">
              <Database className="w-12 h-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">No Benchmark Rules</h3>
              <p className="text-gray-500 mb-4">Initialize default rules to get started</p>
              <button
                onClick={initDefaultRules}
                disabled={saving}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
              >
                {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Initialize Default Rules'}
              </button>
            </div>
          ) : (
            <>
              {/* Category Tabs */}
              <div className="flex flex-wrap gap-2 mb-4 pb-4 border-b">
                {Object.entries(CATEGORY_CONFIG).map(([key, config]) => (
                  <button
                    key={key}
                    onClick={() => setActiveCategory(key)}
                    className={`flex items-center gap-2 px-3 py-1.5 text-sm rounded-lg transition ${
                      activeCategory === key
                        ? `bg-${config.color}-100 text-${config.color}-700 border border-${config.color}-300`
                        : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                    }`}
                  >
                    <config.icon className="w-4 h-4" />
                    {config.label}
                  </button>
                ))}
              </div>

              {/* Search & Add */}
              <div className="flex gap-3 mb-4">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <input
                    type="text"
                    placeholder={`Search ${CATEGORY_CONFIG[activeCategory]?.label}...`}
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full pl-10 pr-4 py-2 border rounded-lg text-sm"
                  />
                </div>
                <button
                  onClick={() => setShowAddForm(true)}
                  className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 text-sm"
                >
                  <Plus className="w-4 h-4" />
                  Add
                </button>
              </div>

              {/* Add Form */}
              {showAddForm && (
                <div className="mb-4 p-4 bg-green-50 border border-green-200 rounded-lg">
                  <h4 className="font-medium text-green-900 mb-3">Add New {CATEGORY_CONFIG[activeCategory]?.label.slice(0, -1)}</h4>
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                    <input
                      type="text"
                      placeholder="Component name (e.g. Snapdragon 8 Gen 3)"
                      value={newComponent.name}
                      onChange={(e) => setNewComponent(prev => ({ ...prev, name: e.target.value }))}
                      className="px-3 py-2 border rounded-lg text-sm md:col-span-2"
                    />
                    <input
                      type="number"
                      placeholder="Score (e.g. 95)"
                      value={newComponent.score}
                      onChange={(e) => {
                        const score = parseInt(e.target.value) || 0;
                        setNewComponent(prev => ({ ...prev, score, tier: getAutoTier(score) }));
                      }}
                      className="px-3 py-2 border rounded-lg text-sm"
                      min="0"
                    />
                    <select
                      value={newComponent.tier}
                      onChange={(e) => setNewComponent(prev => ({ ...prev, tier: e.target.value }))}
                      className="px-3 py-2 border rounded-lg text-sm"
                    >
                      {tierOptions.map(tier => (
                        <option key={tier} value={tier}>{tier.charAt(0).toUpperCase() + tier.slice(1)}</option>
                      ))}
                    </select>
                  </div>
                  <div className="flex items-center gap-3 mt-3">
                    <button
                      onClick={handleAddComponent}
                      disabled={saving}
                      className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 text-sm disabled:opacity-50"
                    >
                      {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
                      Add Component
                    </button>
                    <button
                      onClick={() => setShowAddForm(false)}
                      className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg text-sm"
                    >
                      Cancel
                    </button>
                    {newComponent.score > 0 && (
                      <span className="text-sm text-gray-500">
                        Score: <span className="font-bold">{formatScore(newComponent.score)}</span>
                      </span>
                    )}
                  </div>
                </div>
              )}

              {/* Components List - Regular Categories */}
              {!isRangeCategory(activeCategory) && !isNestedCategory(activeCategory) && (
                <div className="max-h-[500px] overflow-y-auto">
                  <table className="w-full text-sm">
                    <thead className="bg-gray-50 sticky top-0">
                      <tr>
                        <th className="text-left px-3 py-2 font-medium text-gray-600">Name</th>
                        <th className="text-center px-3 py-2 font-medium text-gray-600 w-24">Score</th>
                        <th className="text-center px-3 py-2 font-medium text-gray-600 w-28">Tier</th>
                        <th className="text-center px-3 py-2 font-medium text-gray-600 w-24">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {getFilteredComponents().map(([key, value]) => {
                        const score = typeof value === 'object' ? value.score : value;
                        const tier = typeof value === 'object' ? value.tier : 'mid';
                        const isEditing = editingComponent === key;

                        return (
                          <tr key={key} className="border-b hover:bg-gray-50">
                            <td className="px-3 py-2 font-medium text-gray-900">{key}</td>
                            <td className="px-3 py-2 text-center">
                              {isEditing ? (
                                <input
                                  type="number"
                                  defaultValue={score}
                                  id={`score-${key}`}
                                  className="w-20 px-2 py-1 border rounded text-center text-sm"
                                  min="0"
                                  placeholder="Score"
                                />
                              ) : (
                                <span className={`font-bold ${getScoreColor(score, tier)}`} title={score?.toLocaleString()}>
                                  {formatScore(score)}
                                </span>
                              )}
                            </td>
                            <td className="px-3 py-2 text-center">
                              {isEditing ? (
                                <select
                                  defaultValue={tier}
                                  id={`tier-${key}`}
                                  className="px-2 py-1 border rounded text-xs"
                                >
                                  {tierOptions.map(t => (
                                    <option key={t} value={t}>{t.charAt(0).toUpperCase() + t.slice(1)}</option>
                                  ))}
                                </select>
                              ) : (
                                <span className={`px-2 py-0.5 text-xs rounded border ${TIER_COLORS[tier] || TIER_COLORS['mid']}`}>
                                  {tier}
                                </span>
                              )}
                            </td>
                            <td className="px-3 py-2 text-center">
                              {isEditing ? (
                                <div className="flex justify-center gap-1">
                                  <button
                                    onClick={() => {
                                      const newScore = document.getElementById(`score-${key}`)?.value;
                                      const newTier = document.getElementById(`tier-${key}`)?.value;
                                      handleUpdateComponent(key, parseInt(newScore), newTier);
                                    }}
                                    className="p-1.5 text-green-600 hover:bg-green-50 rounded"
                                    title="Save"
                                  >
                                    <Check className="w-4 h-4" />
                                  </button>
                                  <button
                                    onClick={() => setEditingComponent(null)}
                                    className="p-1.5 text-gray-600 hover:bg-gray-100 rounded"
                                    title="Cancel"
                                  >
                                    <X className="w-4 h-4" />
                                  </button>
                                </div>
                              ) : (
                                <div className="flex justify-center gap-1">
                                  <button
                                    onClick={() => setEditingComponent(key)}
                                    className="p-1.5 text-blue-600 hover:bg-blue-50 rounded"
                                    title="Edit"
                                  >
                                    <Edit className="w-4 h-4" />
                                  </button>
                                  <button
                                    onClick={() => handleDeleteComponent(key)}
                                    className="p-1.5 text-red-600 hover:bg-red-50 rounded"
                                    title="Delete"
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </button>
                                </div>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>

                  {getFilteredComponents().length === 0 && (
                    <div className="text-center py-8 text-gray-500">
                      No {CATEGORY_CONFIG[activeCategory]?.label.toLowerCase()} found
                    </div>
                  )}
                </div>
              )}

              {/* Range-based Categories (Battery, Camera) */}
              {isRangeCategory(activeCategory) && (
                <div className="space-y-4">
                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                    <h4 className="font-medium text-blue-900 mb-2">Score Ranges</h4>
                    <p className="text-sm text-blue-700 mb-4">
                      {activeCategory === 'battery' && 'Battery capacity ranges (mAh)'}
                      {activeCategory === 'camera' && 'Camera megapixel ranges (MP)'}
                      {activeCategory === 'charging' && 'Charging speed ranges (Watts)'}
                    </p>
                    <table className="w-full text-sm">
                      <thead className="bg-blue-100">
                        <tr>
                          <th className="text-left px-3 py-2 font-medium text-blue-800">Range</th>
                          <th className="text-center px-3 py-2 font-medium text-blue-800 w-24">Score</th>
                        </tr>
                      </thead>
                      <tbody>
                        {getCategoryRanges().map((range, idx) => (
                          <tr key={idx} className="border-b border-blue-200">
                            <td className="px-3 py-2 text-blue-900">
                              {range.min} - {range.max}
                              {activeCategory === 'battery' && ' mAh'}
                              {activeCategory === 'camera' && ' MP'}
                              {activeCategory === 'charging' && ' W'}
                            </td>
                            <td className="px-3 py-2 text-center">
                              <span className={`font-bold ${getScoreColor(range.score, null)}`} title={range.score?.toLocaleString()}>
                                {formatScore(range.score)}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* Build Category (IP Ratings + Materials) */}
              {isNestedCategory(activeCategory) && (
                <div className="space-y-6">
                  {/* IP Ratings */}
                  <div>
                    <h4 className="font-medium text-gray-900 mb-3 flex items-center gap-2">
                      <span className="px-2 py-1 bg-blue-100 text-blue-700 text-xs rounded">IP Ratings</span>
                      Water & Dust Resistance
                      <button
                        onClick={() => {
                          const name = prompt('Enter IP rating (e.g., ip68, ipx7):');
                          const score = prompt('Enter score (0-120):');
                          if (name && score) {
                            handleAddNestedComponent('ipRatings', name.toLowerCase(), parseInt(score));
                          }
                        }}
                        className="ml-auto px-2 py-1 bg-blue-600 text-white text-xs rounded hover:bg-blue-700"
                      >
                        <Plus className="w-3 h-3 inline" /> Add
                      </button>
                    </h4>
                    <div className="max-h-48 overflow-y-auto border rounded-lg">
                      <table className="w-full text-sm">
                        <thead className="bg-gray-50 sticky top-0">
                          <tr>
                            <th className="text-left px-3 py-2 font-medium text-gray-600">Rating</th>
                            <th className="text-center px-3 py-2 font-medium text-gray-600 w-24">Score</th>
                            <th className="text-center px-3 py-2 font-medium text-gray-600 w-24">Actions</th>
                          </tr>
                        </thead>
                        <tbody>
                          {getNestedItems('ipRatings').map(([key, value]) => {
                            const score = typeof value === 'object' ? value.score : value;
                            const isEditing = editingComponent === `ipRatings-${key}`;
                            return (
                              <tr key={key} className="border-b hover:bg-gray-50">
                                <td className="px-3 py-2 font-medium text-gray-900 uppercase">{key}</td>
                                <td className="px-3 py-2 text-center">
                                  {isEditing ? (
                                    <input
                                      type="number"
                                      defaultValue={score}
                                      id={`nested-score-ipRatings-${key}`}
                                      className="w-20 px-2 py-1 border rounded text-center text-sm"
                                      min="0"
                                    />
                                  ) : (
                                    <span className={`font-bold ${getScoreColor(score, null)}`} title={score?.toLocaleString()}>
                                      {formatScore(score)}
                                    </span>
                                  )}
                                </td>
                                <td className="px-3 py-2 text-center">
                                  {isEditing ? (
                                    <div className="flex justify-center gap-1">
                                      <button
                                        onClick={() => {
                                          const newScore = document.getElementById(`nested-score-ipRatings-${key}`)?.value;
                                          handleUpdateNestedComponent('ipRatings', key, parseInt(newScore));
                                        }}
                                        className="p-1 text-green-600 hover:bg-green-50 rounded"
                                      >
                                        <Check className="w-4 h-4" />
                                      </button>
                                      <button
                                        onClick={() => setEditingComponent(null)}
                                        className="p-1 text-gray-600 hover:bg-gray-100 rounded"
                                      >
                                        <X className="w-4 h-4" />
                                      </button>
                                    </div>
                                  ) : (
                                    <div className="flex justify-center gap-1">
                                      <button
                                        onClick={() => setEditingComponent(`ipRatings-${key}`)}
                                        className="p-1 text-blue-600 hover:bg-blue-50 rounded"
                                      >
                                        <Edit className="w-4 h-4" />
                                      </button>
                                      <button
                                        onClick={() => handleDeleteNestedComponent('ipRatings', key)}
                                        className="p-1 text-red-600 hover:bg-red-50 rounded"
                                      >
                                        <Trash2 className="w-4 h-4" />
                                      </button>
                                    </div>
                                  )}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* Materials */}
                  <div>
                    <h4 className="font-medium text-gray-900 mb-3 flex items-center gap-2">
                      <span className="px-2 py-1 bg-purple-100 text-purple-700 text-xs rounded">Materials</span>
                      Build Materials
                      <button
                        onClick={() => {
                          const name = prompt('Enter material name (e.g., titanium, glass):');
                          const score = prompt('Enter score (0-120):');
                          if (name && score) {
                            handleAddNestedComponent('materials', name.toLowerCase(), parseInt(score));
                          }
                        }}
                        className="ml-auto px-2 py-1 bg-purple-600 text-white text-xs rounded hover:bg-purple-700"
                      >
                        <Plus className="w-3 h-3 inline" /> Add
                      </button>
                    </h4>
                    <div className="max-h-48 overflow-y-auto border rounded-lg">
                      <table className="w-full text-sm">
                        <thead className="bg-gray-50 sticky top-0">
                          <tr>
                            <th className="text-left px-3 py-2 font-medium text-gray-600">Material</th>
                            <th className="text-center px-3 py-2 font-medium text-gray-600 w-24">Score</th>
                            <th className="text-center px-3 py-2 font-medium text-gray-600 w-24">Actions</th>
                          </tr>
                        </thead>
                        <tbody>
                          {getNestedItems('materials').map(([key, value]) => {
                            const score = typeof value === 'object' ? value.score : value;
                            const isEditing = editingComponent === `materials-${key}`;
                            return (
                              <tr key={key} className="border-b hover:bg-gray-50">
                                <td className="px-3 py-2 font-medium text-gray-900 capitalize">{key}</td>
                                <td className="px-3 py-2 text-center">
                                  {isEditing ? (
                                    <input
                                      type="number"
                                      defaultValue={score}
                                      id={`nested-score-materials-${key}`}
                                      className="w-20 px-2 py-1 border rounded text-center text-sm"
                                      min="0"
                                    />
                                  ) : (
                                    <span className={`font-bold ${getScoreColor(score, null)}`} title={score?.toLocaleString()}>
                                      {formatScore(score)}
                                    </span>
                                  )}
                                </td>
                                <td className="px-3 py-2 text-center">
                                  {isEditing ? (
                                    <div className="flex justify-center gap-1">
                                      <button
                                        onClick={() => {
                                          const newScore = document.getElementById(`nested-score-materials-${key}`)?.value;
                                          handleUpdateNestedComponent('materials', key, parseInt(newScore));
                                        }}
                                        className="p-1 text-green-600 hover:bg-green-50 rounded"
                                      >
                                        <Check className="w-4 h-4" />
                                      </button>
                                      <button
                                        onClick={() => setEditingComponent(null)}
                                        className="p-1 text-gray-600 hover:bg-gray-100 rounded"
                                      >
                                        <X className="w-4 h-4" />
                                      </button>
                                    </div>
                                  ) : (
                                    <div className="flex justify-center gap-1">
                                      <button
                                        onClick={() => setEditingComponent(`materials-${key}`)}
                                        className="p-1 text-blue-600 hover:bg-blue-50 rounded"
                                      >
                                        <Edit className="w-4 h-4" />
                                      </button>
                                      <button
                                        onClick={() => handleDeleteNestedComponent('materials', key)}
                                        className="p-1 text-red-600 hover:bg-red-50 rounded"
                                      >
                                        <Trash2 className="w-4 h-4" />
                                      </button>
                                    </div>
                                  )}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* Process Tab */}
      {activeTab === 'transfer' && (
        <div className="bg-white rounded-lg border p-4 space-y-5">
          <div>
            <h3 className="font-semibold text-gray-900 mb-1">1. Download data file</h3>
            <p className="text-sm text-gray-500 mb-3">
              Active mobiles (mobiles collection) se unique Chipsets, CPUs, GPUs, Displays, RAM aur Build. File mein purane scores nahi hote, sirf naam aur kitne phones use karte hain.
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                onClick={downloadExport}
                disabled={transferBusy}
                className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm hover:bg-blue-700 disabled:opacity-50"
              >
                {transferBusy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
                Download Mobile Data
              </button>
            </div>
            {transferInfo && (
              <p className="text-xs text-gray-500 mt-2">
                {transferInfo.totalMobiles} mobiles — {Object.entries(transferInfo.counts).map(([k, v]) => `${k} ${v}`).join(', ')}
              </p>
            )}
          </div>

          <div>
            <h3 className="font-semibold text-gray-900 mb-1">2. Copy prompt</h3>
            <p className="text-sm text-gray-500 mb-2">Yeh prompt aur downloaded file AI chat mein dein. AI JSON wapis dega.</p>
            <textarea readOnly value={MASTER_PROMPT} rows={10} className="w-full border rounded-lg p-3 text-xs font-mono bg-gray-50" />
            <button
              onClick={copyMasterPrompt}
              className="mt-2 flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg text-sm hover:bg-green-700"
            >
              <Copy className="w-4 h-4" /> Copy Prompt
            </button>
          </div>

          <div>
            <h3 className="font-semibold text-gray-900 mb-1">3. Upload AI scores file</h3>
            <p className="text-sm text-gray-500 mb-2">
              AI ka JSON output .json file mein save karke upload karein. Rules update honge aur sab mobiles ke scores khud recalculate honge.
            </p>
            <label className={`inline-flex items-center gap-2 px-4 py-2 bg-purple-600 text-white rounded-lg text-sm cursor-pointer hover:bg-purple-700 ${transferBusy ? 'opacity-50 pointer-events-none' : ''}`}>
              {transferBusy ? <Loader2 className="w-4 h-4 animate-spin" /> : <FileText className="w-4 h-4" />}
              Upload Scores File
              <input type="file" accept=".json,application/json" className="hidden" onChange={importScoresFile} />
            </label>
          </div>
        </div>
      )}

      {activeTab === 'process' && (
        <div className="bg-white rounded-lg border p-4">

          {/* Controls */}
          <div className="flex flex-wrap items-center gap-3 mb-4">
            {/* Search Input */}
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                type="text"
                placeholder="Search by brand or model..."
                value={processSearch}
                onChange={(e) => {
                  setProcessSearch(e.target.value);
                  setPendingPage(1);
                }}
                onKeyDown={(e) => e.key === 'Enter' && fetchPendingMobiles()}
                className="pl-10 pr-4 py-2 border rounded-lg text-sm w-64"
              />
            </div>

            <select
              value={selectedBrand}
              onChange={(e) => { setSelectedBrand(e.target.value); setPendingPage(1); }}
              className="px-3 py-2 border rounded-lg text-sm"
            >
              <option value="">All Brands</option>
              {pendingBrands.map(brand => (
                <option key={brand} value={brand}>{brand}</option>
              ))}
            </select>

            <button
              onClick={fetchPendingMobiles}
              className="flex items-center gap-2 px-3 py-2 text-gray-600 hover:bg-gray-100 rounded-lg text-sm"
            >
              <RefreshCw className="w-4 h-4" />
              Refresh
            </button>

            <div className="flex-1" />

            {isProcessing ? (
              <button
                onClick={stopProcessing}
                className="flex items-center gap-2 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 text-sm"
              >
                <Pause className="w-4 h-4" />
                Stop
              </button>
            ) : (
              <button
                onClick={processAllPending}
                disabled={pendingMobiles.length === 0}
                className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 text-sm disabled:opacity-50"
              >
                <Play className="w-4 h-4" />
                Process All ({pendingTotal})
              </button>
            )}
          </div>

          {/* Processing Status */}
          {processingStatus && (
            <div className="mb-4 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
              <div className="flex items-center gap-3">
                <Loader2 className="w-5 h-5 animate-spin text-yellow-600" />
                <div className="flex-1">
                  <div className="text-sm font-medium text-yellow-900">
                    Processing... {processingStatus.current} / {processingStatus.total}
                  </div>
                  <div className="w-full bg-yellow-200 rounded-full h-2 mt-2">
                    <div
                      className="bg-yellow-600 h-2 rounded-full transition-all"
                      style={{ width: `${(processingStatus.current / processingStatus.total) * 100}%` }}
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Pending Mobiles List */}
          <div className="border rounded-lg overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-gray-50">
                <tr>
                  <th className="text-left px-3 py-2 font-medium text-gray-600">Mobile</th>
                  <th className="text-left px-3 py-2 font-medium text-gray-600">Chipset</th>
                  <th className="text-center px-3 py-2 font-medium text-gray-600 w-24">Action</th>
                </tr>
              </thead>
              <tbody>
                {pendingMobiles.map(mobile => {
                  const chipset = mobile.sections?.PLATFORM?.find(p =>
                    p.title?.toLowerCase().includes('chipset')
                  )?.description || '-';

                  return (
                    <tr key={mobile._id} className="border-b hover:bg-gray-50">
                      <td className="px-3 py-2">
                        <div className="font-medium text-gray-900">{mobile.brand} {mobile.model}</div>
                        <div className="text-xs text-gray-500">{mobile.slug}</div>
                      </td>
                      <td className="px-3 py-2 text-gray-600 text-xs max-w-xs truncate">{chipset}</td>
                      <td className="px-3 py-2 text-center">
                        <button
                          onClick={() => processSingleMobile(mobile._id)}
                          disabled={isProcessing}
                          className="px-3 py-1 bg-blue-600 text-white rounded text-xs hover:bg-blue-700 disabled:opacity-50"
                        >
                          Process
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>

            {pendingMobiles.length === 0 && (
              <div className="text-center py-8 text-gray-500">
                <CheckCircle className="w-12 h-12 mx-auto mb-2 text-green-400" />
                All mobiles processed!
              </div>
            )}
          </div>

          {/* Pagination */}
          {pendingTotal > 20 && (
            <div className="flex items-center justify-between mt-4">
              <div className="text-sm text-gray-500">
                Showing {((pendingPage - 1) * 20) + 1} - {Math.min(pendingPage * 20, pendingTotal)} of {pendingTotal}
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => setPendingPage(p => Math.max(1, p - 1))}
                  disabled={pendingPage === 1}
                  className="p-2 border rounded hover:bg-gray-50 disabled:opacity-50"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setPendingPage(p => p + 1)}
                  disabled={pendingPage * 20 >= pendingTotal}
                  className="p-2 border rounded hover:bg-gray-50 disabled:opacity-50"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* Recent Results */}
          {processResults.length > 0 && (
            <div className="mt-4 p-4 bg-green-50 border border-green-200 rounded-lg">
              <h4 className="font-medium text-green-900 mb-2">Recent Results</h4>
              <div className="space-y-2 max-h-40 overflow-y-auto">
                {processResults.map((result, idx) => (
                  <div key={idx} className="flex items-center justify-between text-sm">
                    <span className="text-green-800">
                      {result.mobile?.brand || result.brand} {result.mobile?.model || result.model}
                    </span>
                    <span className="font-bold text-green-700">
                      Score: {result.scores?.overall || '-'}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Processed Mobiles Tab */}
      {activeTab === 'processed' && (
        <div className="bg-white rounded-lg border p-4">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-medium text-gray-900">Processed Mobiles ({processedTotal})</h3>
              <p className="text-xs text-gray-500 mt-1">List of all mobiles with benchmark scores</p>
            </div>
            <div className="flex items-center gap-3">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search by brand or model..."
                  value={processedSearch}
                  onChange={(e) => {
                    setProcessedSearch(e.target.value);
                    setProcessedPage(1);
                  }}
                  className="pl-10 pr-4 py-2 border rounded-lg text-sm w-64"
                />
              </div>
              <button
                onClick={fetchProcessedMobiles}
                className="flex items-center gap-2 px-3 py-2 text-gray-600 hover:bg-gray-100 rounded-lg text-sm"
              >
                <RefreshCw className="w-4 h-4" />
                Refresh
              </button>
            </div>
          </div>

          {/* Processed Mobiles List */}
          <div className="border rounded-lg overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-gray-50">
                <tr>
                  <th className="text-left px-3 py-2 font-medium text-gray-600">Mobile</th>
                  <th className="text-left px-3 py-2 font-medium text-gray-600">Chipset</th>
                  <th className="text-center px-3 py-2 font-medium text-gray-600 w-16">RAM</th>
                  <th className="text-center px-3 py-2 font-medium text-gray-600 w-16">Chip</th>
                  <th className="text-center px-3 py-2 font-medium text-gray-600 w-16">CPU</th>
                  <th className="text-center px-3 py-2 font-medium text-gray-600 w-16">GPU</th>
                  <th className="text-center px-3 py-2 font-medium text-gray-600 w-16">Display</th>
                  <th className="text-center px-3 py-2 font-medium text-gray-600 w-16">Build</th>
                  <th className="text-center px-3 py-2 font-medium text-gray-600 w-16">RAM</th>
                  <th className="text-center px-3 py-2 font-medium text-gray-600 w-20">Overall</th>
                  <th className="text-center px-3 py-2 font-medium text-gray-600 w-20">Tier</th>
                </tr>
              </thead>
              <tbody>
                {processedMobiles.map(benchmark => {
                  const scores = benchmark.scores || {};
                  const specs = benchmark.extractedSpecs || {};
                  const ramVariant = specs.maxRam ? `${specs.maxRam}GB` : '-';
                  const tier = getAutoTier(scores.overall || 0);

                  return (
                    <tr key={benchmark._id} className="border-b hover:bg-gray-50">
                      <td className="px-3 py-2">
                        <div className="font-medium text-gray-900">{benchmark.mobile?.brand} {benchmark.mobile?.model}</div>
                        <div className="text-xs text-gray-500">{benchmark.mobileSlug}</div>
                      </td>
                      <td className="px-3 py-2 text-gray-600 text-xs max-w-[150px] truncate" title={specs.chipset}>
                        {specs.chipset || '-'}
                      </td>
                      <td className="px-3 py-2 text-center">
                        <span className="text-xs font-medium text-cyan-700 bg-cyan-50 px-1.5 py-0.5 rounded">{ramVariant}</span>
                      </td>
                      <td className="px-3 py-2 text-center">
                        <span className={`font-bold ${getScoreColor(scores.chipset, null)}`}>{formatScore(scores.chipset)}</span>
                      </td>
                      <td className="px-3 py-2 text-center">
                        <span className={`font-bold ${getScoreColor(scores.cpu, null)}`}>{formatScore(scores.cpu)}</span>
                      </td>
                      <td className="px-3 py-2 text-center">
                        <span className={`font-bold ${getScoreColor(scores.gpu, null)}`}>{formatScore(scores.gpu)}</span>
                      </td>
                      <td className="px-3 py-2 text-center">
                        <span className={`font-bold ${getScoreColor(scores.display, null)}`}>{formatScore(scores.display)}</span>
                      </td>
                      <td className="px-3 py-2 text-center">
                        <span className={`font-bold ${getScoreColor(scores.build, null)}`}>{formatScore(scores.build)}</span>
                      </td>
                      <td className="px-3 py-2 text-center">
                        <span className={`font-bold ${getScoreColor(scores.ram, null)}`}>{formatScore(scores.ram)}</span>
                      </td>
                      <td className="px-3 py-2 text-center">
                        <span className={`font-bold text-lg ${getScoreColor(scores.overall, tier)}`}>{formatScore(scores.overall)}</span>
                      </td>
                      <td className="px-3 py-2 text-center">
                        <span className={`px-2 py-0.5 text-xs rounded border ${getTierColor(tier)}`}>
                          {tier}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>

            {processedMobiles.length === 0 && (
              <div className="text-center py-8 text-gray-500">
                <Database className="w-12 h-12 mx-auto mb-2 text-gray-400" />
                No processed mobiles found
              </div>
            )}
          </div>

          {/* Pagination */}
          {processedTotal > 20 && (
            <div className="flex items-center justify-between mt-4">
              <div className="text-sm text-gray-500">
                Showing {((processedPage - 1) * 20) + 1} - {Math.min(processedPage * 20, processedTotal)} of {processedTotal}
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => setProcessedPage(p => Math.max(1, p - 1))}
                  disabled={processedPage === 1}
                  className="p-2 border rounded hover:bg-gray-50 disabled:opacity-50"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setProcessedPage(p => p + 1)}
                  disabled={processedPage * 20 >= processedTotal}
                  className="p-2 border rounded hover:bg-gray-50 disabled:opacity-50"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Manual Entry Tab */}
      {activeTab === 'manual' && (
        <div className="bg-white rounded-lg border p-4">
          <h3 className="font-medium text-gray-900 mb-4">Manual Benchmark Entry</h3>

          {/* Search Mobile */}
          {!selectedMobile && (
            <div className="mb-4">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search mobile by brand, model, or slug..."
                  value={manualSearch}
                  onChange={(e) => {
                    setManualSearch(e.target.value);
                    searchMobilesForManual(e.target.value);
                  }}
                  className="w-full pl-10 pr-4 py-2 border rounded-lg text-sm"
                />
                {searchingMobile && (
                  <Loader2 className="absolute right-3 top-1/2 transform -translate-y-1/2 w-4 h-4 animate-spin text-blue-500" />
                )}
              </div>

              {/* Search Results */}
              {manualSearchResults.length > 0 && (
                <div className="mt-2 border rounded-lg max-h-64 overflow-y-auto">
                  {manualSearchResults.map(mobile => (
                    <button
                      key={mobile._id}
                      onClick={() => selectMobileForManual(mobile)}
                      className="w-full flex items-center gap-3 p-3 hover:bg-gray-50 border-b last:border-b-0 text-left"
                    >
                      {mobile.headerImage && (
                        <img
                          src={mobile.headerImage}
                          alt=""
                          className="w-10 h-10 object-cover rounded"
                        />
                      )}
                      <div className="flex-1">
                        <div className="font-medium text-gray-900">{mobile.brand} {mobile.model}</div>
                        <div className="text-xs text-gray-500">{mobile.slug}</div>
                      </div>
                      {mobile.currentScore && (
                        <span className="px-2 py-1 bg-green-100 text-green-700 text-xs rounded font-medium">
                          Score: {mobile.currentScore}
                        </span>
                      )}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Selected Mobile Form */}
          {selectedMobile && (
            <div>
              {/* Mobile Info */}
              <div className="flex items-center gap-4 p-4 bg-blue-50 border border-blue-200 rounded-lg mb-4">
                {selectedMobile.headerImage && (
                  <img
                    src={selectedMobile.headerImage}
                    alt=""
                    className="w-16 h-16 object-cover rounded"
                  />
                )}
                <div className="flex-1">
                  <div className="font-bold text-blue-900">{selectedMobile.brand} {selectedMobile.model}</div>
                  <div className="text-sm text-blue-700">{selectedMobile.slug}</div>
                </div>
                <button
                  onClick={() => {
                    setSelectedMobile(null);
                    setManualScores({});
                    setManualSpecs({});
                    setManualNotes('');
                  }}
                  className="p-2 text-blue-600 hover:bg-blue-100 rounded"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Overall Score Preview */}
              <div className="mb-4 p-4 bg-gradient-to-r from-purple-50 to-indigo-50 border border-purple-200 rounded-lg">
                <div className="text-sm text-purple-600 font-medium">Overall Score (Auto-calculated)</div>
                <div className="text-3xl font-bold text-purple-700">{calculateOverallPreview()}</div>
              </div>

              {/* Score Inputs */}
              <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mb-4">
                {SCORE_CATEGORIES.map(cat => (
                  <div key={cat.key} className="p-3 border rounded-lg">
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      {cat.label}
                      <span className="text-xs text-gray-400 ml-1">({(cat.weight * 100).toFixed(0)}%)</span>
                    </label>
                    <input
                      type="number"
                      min="0"
                      max="100"
                      placeholder="0-100"
                      value={manualScores[cat.key] || ''}
                      onChange={(e) => setManualScores(prev => ({
                        ...prev,
                        [cat.key]: e.target.value
                      }))}
                      className="w-full px-3 py-2 border rounded text-sm"
                    />
                  </div>
                ))}
              </div>

              {/* Spec Notes */}
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-1">Manual Specs (Optional)</label>
                <div className="grid grid-cols-2 gap-3">
                  <input
                    type="text"
                    placeholder="Chipset name"
                    value={manualSpecs.chipset || ''}
                    onChange={(e) => setManualSpecs(prev => ({ ...prev, chipset: e.target.value }))}
                    className="px-3 py-2 border rounded text-sm"
                  />
                  <input
                    type="text"
                    placeholder="CPU name"
                    value={manualSpecs.cpu || ''}
                    onChange={(e) => setManualSpecs(prev => ({ ...prev, cpu: e.target.value }))}
                    className="px-3 py-2 border rounded text-sm"
                  />
                  <input
                    type="text"
                    placeholder="GPU name"
                    value={manualSpecs.gpu || ''}
                    onChange={(e) => setManualSpecs(prev => ({ ...prev, gpu: e.target.value }))}
                    className="px-3 py-2 border rounded text-sm"
                  />
                  <input
                    type="text"
                    placeholder="Charger (e.g., 65W)"
                    value={manualSpecs.charger || ''}
                    onChange={(e) => setManualSpecs(prev => ({ ...prev, charger: e.target.value }))}
                    className="px-3 py-2 border rounded text-sm"
                  />
                </div>
              </div>

              {/* Notes */}
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-1">Notes (Optional)</label>
                <textarea
                  placeholder="Any additional notes about this benchmark..."
                  value={manualNotes}
                  onChange={(e) => setManualNotes(e.target.value)}
                  className="w-full px-3 py-2 border rounded text-sm"
                  rows={2}
                />
              </div>

              {/* Save Button */}
              <div className="flex gap-3">
                <button
                  onClick={saveManualBenchmark}
                  disabled={saving}
                  className="flex items-center gap-2 px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50"
                >
                  {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                  Save Benchmark
                </button>
                <button
                  onClick={() => {
                    setSelectedMobile(null);
                    setManualScores({});
                    setManualSpecs({});
                    setManualNotes('');
                  }}
                  className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}

          {/* Info when nothing selected */}
          {!selectedMobile && manualSearchResults.length === 0 && !manualSearch && (
            <div className="text-center py-8 text-gray-500">
              <Database className="w-12 h-12 mx-auto mb-2 text-gray-400" />
              <p>Search for a mobile to manually enter benchmark scores</p>
              <p className="text-xs mt-2">You can set individual scores for chipset, CPU, GPU, display, camera, battery, charger, build, and RAM</p>
            </div>
          )}
        </div>
      )}

      {/* Mismatches Tab */}
      {activeTab === 'scores' && (
        <div className="bg-white rounded-lg border p-4">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-medium text-gray-900">
                Unresolved Mismatches ({mismatches.reduce((acc, b) => acc + (b.mismatches?.length || 0), 0)})
              </h3>
              <p className="text-xs text-gray-500 mt-1">
                Add score (0-120) & tier - auto-updates all devices with same component
              </p>
            </div>
            <button
              onClick={fetchMismatches}
              className="flex items-center gap-2 px-3 py-2 text-gray-600 hover:bg-gray-100 rounded-lg text-sm"
            >
              <RefreshCw className="w-4 h-4" />
              Refresh
            </button>
          </div>

          {mismatches.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              <CheckCircle className="w-12 h-12 mx-auto mb-2 text-green-400" />
              No mismatches found!
            </div>
          ) : (
            <div className="space-y-4 max-h-[600px] overflow-y-auto">
              {mismatches.map(benchmark => (
                <div key={benchmark._id} className="border rounded-lg p-4">
                  <div className="flex items-center justify-between mb-3">
                    <div>
                      <span className="font-medium text-gray-900">
                        {benchmark.mobile?.brand} {benchmark.mobile?.model}
                      </span>
                      <span className="ml-2 text-sm text-gray-500">
                        Score: {formatScore(benchmark.scores?.overall)}
                      </span>
                    </div>
                  </div>

                  <div className="space-y-2">
                    {benchmark.mismatches?.map((mismatch, idx) => (
                      <div key={idx} className="flex flex-wrap items-center gap-3 p-3 bg-yellow-50 rounded-lg border border-yellow-200">
                        <AlertTriangle className="w-4 h-4 text-yellow-600 flex-shrink-0" />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-medium px-2 py-0.5 bg-yellow-200 text-yellow-800 rounded">
                              {mismatch.category}
                            </span>
                          </div>
                          <div className="text-sm text-yellow-900 font-medium mt-1 truncate" title={mismatch.original}>
                            {mismatch.original}
                          </div>
                          <div className="text-xs text-yellow-600">
                            Normalized: <span className="font-mono">{mismatch.normalized}</span>
                          </div>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          <div className="flex flex-col">
                            <label className="text-[10px] text-gray-500 mb-0.5">Score (0-120)</label>
                            <input
                              type="number"
                              placeholder="e.g. 95"
                              defaultValue=""
                              id={`mismatch-score-${benchmark._id}-${idx}`}
                              className="w-24 px-2 py-1.5 border rounded text-sm"
                              min="0"
                            />
                          </div>
                          <div className="flex flex-col">
                            <label className="text-[10px] text-gray-500 mb-0.5">Tier</label>
                            <select
                              defaultValue="mid"
                              id={`mismatch-tier-${benchmark._id}-${idx}`}
                              className="px-2 py-1.5 border rounded text-sm"
                            >
                              {tierOptions.map(t => (
                                <option key={t} value={t}>{t.charAt(0).toUpperCase() + t.slice(1)}</option>
                              ))}
                            </select>
                          </div>
                          <div className="flex gap-1 mt-4">
                            <button
                              onClick={() => {
                                const score = document.getElementById(`mismatch-score-${benchmark._id}-${idx}`)?.value;
                                const tier = document.getElementById(`mismatch-tier-${benchmark._id}-${idx}`)?.value;
                                if (!score || parseInt(score) < 0 || parseInt(score) > 150) {
                                  toast.error('Enter a valid score (0-150)');
                                  return;
                                }
                                resolveMismatch(benchmark._id, mismatch, parseInt(score), tier, true);
                              }}
                              className="flex items-center gap-1 px-3 py-1.5 bg-green-600 text-white rounded text-xs hover:bg-green-700"
                              title="Add to rules & auto-update all devices"
                            >
                              <Plus className="w-3 h-3" />
                              Add
                            </button>
                            <button
                              onClick={() => resolveMismatch(benchmark._id, mismatch, null, null, false)}
                              className="px-3 py-1.5 bg-gray-400 text-white rounded text-xs hover:bg-gray-500"
                              title="Skip this mismatch"
                            >
                              Skip
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Settings Tab */}
      {activeTab === 'settings' && (
        <div className="bg-white rounded-lg border p-4 space-y-6">
          {/* Custom Tier Management */}
          <div className="border-t pt-6">
            <h3 className="font-medium text-gray-900 mb-3">Custom Tiers</h3>
            <p className="text-sm text-gray-600 mb-3">
              Add custom tiers for categorizing components. Default tiers: {DEFAULT_TIER_OPTIONS.join(', ')}
            </p>

            {/* Add new tier */}
            <div className="flex gap-2 mb-4">
              <input
                type="text"
                placeholder="Enter new tier name (e.g., gaming, premium)"
                value={newTierName}
                onChange={(e) => setNewTierName(e.target.value.toLowerCase().replace(/\s+/g, '-'))}
                className="flex-1 max-w-xs px-3 py-2 border rounded-lg text-sm"
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && newTierName.trim()) {
                    if (tierOptions.includes(newTierName.trim())) {
                      toast.error('Tier already exists');
                      return;
                    }
                    setCustomTiers(prev => [...prev, newTierName.trim()]);
                    setNewTierName('');
                    toast.success(`Tier "${newTierName.trim()}" added`);
                  }
                }}
              />
              <button
                onClick={() => {
                  if (!newTierName.trim()) {
                    toast.error('Enter a tier name');
                    return;
                  }
                  if (tierOptions.includes(newTierName.trim())) {
                    toast.error('Tier already exists');
                    return;
                  }
                  setCustomTiers(prev => [...prev, newTierName.trim()]);
                  setNewTierName('');
                  toast.success(`Tier "${newTierName.trim()}" added`);
                }}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>

            {/* Display all tiers */}
            <div className="flex flex-wrap gap-2">
              {DEFAULT_TIER_OPTIONS.map(tier => (
                <span
                  key={tier}
                  className={`px-3 py-1.5 text-xs rounded-full border ${getTierColor(tier)}`}
                >
                  {tier}
                  <span className="ml-1 text-gray-400">(default)</span>
                </span>
              ))}
              {customTiers.map(tier => (
                <span
                  key={tier}
                  className={`px-3 py-1.5 text-xs rounded-full border ${getTierColor(tier)} flex items-center gap-1`}
                >
                  {tier}
                  <button
                    onClick={() => {
                      setCustomTiers(prev => prev.filter(t => t !== tier));
                      toast.success(`Tier "${tier}" removed`);
                    }}
                    className="ml-1 text-red-500 hover:text-red-700"
                    title="Remove tier"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              ))}
            </div>

            {customTiers.length > 0 && (
              <p className="text-xs text-gray-500 mt-2">
                Custom tiers are saved to your browser and will persist across sessions.
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
