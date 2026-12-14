import React, { useState, useEffect } from 'react';
import {
  FileText,
  UploadCloud,
  Search,
  Download,
  Trash2,
  Lock,
  LayoutGrid,
  List,
  Eye,
  X,
  Plus,
  Calendar,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';
import { Document } from '../../types';
import { formatDate, formatFileSize } from '../../utils/formatters';
import { useHousehold } from '../../context/HouseholdContext';
import { Modal } from '../ui/Modal';
import { Input } from '../ui/Input';
import { Select } from '../ui/Select';
import { Button } from '../ui/Button';

interface DocumentsViewProps {
  documents: Document[];
  onUploadDocument: (formData: FormData) => Promise<void>;
  onDeleteDocument: (id: string) => Promise<void>;
}

const VAULT_CATEGORIES = [
  'All',
  'Agreements & Leases',
  'Insurance Policies',
  'Vehicle Records',
  'Warranty Cards & Invoices',
  'Identity & Tax',
  'Medical Records',
  'Others',
];

const VAULT_PAGE_SIZE = 15;

export const DocumentsView: React.FC<DocumentsViewProps> = ({
  documents,
  onUploadDocument,
  onDeleteDocument,
}) => {
  const { household } = useHousehold();
  const [activeCategory, setActiveCategory] = useState('All');
  const [searchTerm, setSearchTerm] = useState('');
  const [viewMode, setViewMode] = useState<'list' | 'grid'>('list');
  const [currentPage, setCurrentPage] = useState(1);
  const [previewDoc, setPreviewDoc] = useState<Document | null>(null);

  useEffect(() => {
    setCurrentPage(1);
  }, [activeCategory, searchTerm]);
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Agreements & Leases');
  const [expiryDate, setExpiryDate] = useState('');
  const [tags, setTags] = useState('');
  const [notes, setNotes] = useState('');
  const [isPrivate, setIsPrivate] = useState(false);
  const [uploading, setUploading] = useState(false);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedFile(file);
      if (!title) {
        setTitle(file.name.replace(/\.[^/.]+$/, '').replace(/_/g, ' '));
      }
    }
  };

  const handleCategoryChange = (cat: string) => {
    setCategory(cat);
    if (cat === 'Medical Records') {
      setIsPrivate(true);
    }
  };

  const handleUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile || !household?.id) return;
    try {
      setUploading(true);
      const fd = new FormData();
      fd.append('household_id', household.id);
      fd.append('title', title || selectedFile.name);
      fd.append('category', category);
      fd.append('is_shared', String(category === 'Medical Records' ? false : !isPrivate));
      if (expiryDate) fd.append('expiry_date', expiryDate);
      if (tags) fd.append('tags', tags);
      if (notes) fd.append('notes', notes);
      fd.append('file', selectedFile);

      await onUploadDocument(fd);
      setIsUploadModalOpen(false);
      setSelectedFile(null);
      setTitle('');
      setExpiryDate('');
      setTags('');
      setNotes('');
      setIsPrivate(false);
    } finally {
      setUploading(false);
    }
  };

  const matchesCategory = (docCategory: string, filterCat: string) => {
    if (filterCat === 'All') return true;
    const normDoc = docCategory.toLowerCase();
    const normFilter = filterCat.toLowerCase();
    if (normDoc === normFilter) return true;
    if (normFilter.includes('agreement') && normDoc.includes('agreement')) return true;
    if (normFilter.includes('insurance') && normDoc.includes('insurance')) return true;
    if (normFilter.includes('vehicle') && normDoc.includes('vehicle')) return true;
    if (normFilter.includes('warranty') && (normDoc.includes('warranty') || normDoc.includes('appliance'))) return true;
    if (normFilter.includes('identity') && (normDoc.includes('identity') || normDoc.includes('tax'))) return true;
    if (normFilter.includes('medical') && normDoc.includes('medical')) return true;
    if (normFilter === 'others' && !['agreement', 'insurance', 'vehicle', 'warranty', 'appliance', 'identity', 'tax', 'medical'].some(k => normDoc.includes(k))) return true;
    return false;
  };

  const filteredDocs = documents.filter(d => {
    const catOk = matchesCategory(d.category, activeCategory);
    const q = searchTerm.trim().toLowerCase();
    const searchOk = !q ||
      d.title.toLowerCase().includes(q) ||
      d.file_name.toLowerCase().includes(q) ||
      (d.tags && d.tags.toLowerCase().includes(q));
    return catOk && searchOk;
  });

  const totalVaultPages = Math.max(1, Math.ceil(filteredDocs.length / VAULT_PAGE_SIZE));
  const safeVaultPage = Math.min(currentPage, totalVaultPages);
  const vaultStartIdx = (safeVaultPage - 1) * VAULT_PAGE_SIZE;
  const paginatedDocs = filteredDocs.slice(vaultStartIdx, vaultStartIdx + VAULT_PAGE_SIZE);

  const isExpiringSoon = (expiry?: string) => {
    if (!expiry) return false;
    const diff = new Date(expiry).getTime() - Date.now();
    return diff > -86400000 && diff < 60 * 24 * 60 * 60 * 1000;
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Top Toolbar: Search, View Toggle, Upload */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            placeholder="Search documents or tags"
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-4 py-2 rounded-full bg-white dark:bg-white/[0.04] border border-neutral-200 dark:border-white/[0.08] text-xs text-neutral-950 dark:text-white placeholder:text-neutral-400 focus:outline-none focus:border-neutral-400 dark:focus:border-white/25 transition-colors"
          />
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <div className="inline-flex items-center p-0.5 rounded-full border border-neutral-200 dark:border-white/10 bg-white dark:bg-white/[0.03]">
            <button
              type="button"
              onClick={() => setViewMode('list')}
              className={`p-1.5 rounded-full transition-colors ${viewMode === 'list' ? 'bg-neutral-950 text-white dark:bg-white dark:text-neutral-950' : 'text-neutral-400 hover:text-neutral-900 dark:hover:text-white'}`}
              title="List view"
            >
              <List className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              className={`p-1.5 rounded-full transition-colors ${viewMode === 'grid' ? 'bg-neutral-950 text-white dark:bg-white dark:text-neutral-950' : 'text-neutral-400 hover:text-neutral-900 dark:hover:text-white'}`}
              title="Grid view"
            >
              <LayoutGrid className="w-3.5 h-3.5" />
            </button>
          </div>

          <button
            type="button"
            data-glass=""
            onClick={() => setIsUploadModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-white/80 dark:bg-white/[0.08] text-neutral-950 dark:text-white border border-neutral-300/80 dark:border-white/15 text-xs font-semibold transition-all active:scale-95"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Upload</span>
          </button>
        </div>
      </div>

      {/* Apple Files-Inspired Layout: Category Sidebar + File Area */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
        {/* Category List */}
        <aside className="md:col-span-3 flex md:flex-col gap-1 overflow-x-auto pb-1">
          {VAULT_CATEGORIES.map(cat => {
            const active = activeCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setActiveCategory(cat)}
                className={`px-3 py-2 rounded-xl text-left text-xs font-medium whitespace-nowrap transition-colors ${
                  active
                    ? 'bg-neutral-200/80 dark:bg-white/[0.08] text-neutral-950 dark:text-white font-semibold'
                    : 'text-neutral-500 hover:text-neutral-950 dark:hover:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-white/[0.03]'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </aside>

        {/* Document List / Grid */}
        <div className="md:col-span-9">
          {filteredDocs.length === 0 ? (
            <div className="py-16 text-center border-y border-neutral-200 dark:border-white/[0.08] space-y-2">
              <FileText className="w-6 h-6 text-neutral-400 mx-auto" />
              <p className="text-sm font-medium text-neutral-950 dark:text-white">No documents in this folder</p>
              <p className="text-xs text-neutral-500">
                Upload leases, policies, vehicle records, warranties, or tax documents.
              </p>
            </div>
          ) : viewMode === 'list' ? (
            <div className="divide-y divide-neutral-200 dark:divide-white/[0.08] border-t border-b border-neutral-200 dark:border-white/[0.08]">
              {paginatedDocs.map(doc => (
                <div
                  key={doc.id}
                  onClick={() => setPreviewDoc(doc)}
                  className="py-3 px-2 flex items-center justify-between gap-4 hover:bg-neutral-100/60 dark:hover:bg-white/[0.02] cursor-pointer transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <FileText className="w-4 h-4 text-neutral-400 shrink-0" />
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-medium text-neutral-950 dark:text-white truncate">
                          {doc.title}
                        </p>
                        {!doc.is_shared && (
                          <Lock className="w-3 h-3 text-neutral-400 shrink-0" aria-label="Private" />
                        )}
                        {isExpiringSoon(doc.expiry_date) && (
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-500/10 text-amber-600 dark:text-amber-400 font-medium shrink-0">
                            Expiring
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-neutral-500 truncate">
                        {doc.category} · {formatFileSize(doc.file_size)}
                        {doc.expiry_date ? ` · Expires ${formatDate(doc.expiry_date)}` : ''}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0" onClick={e => e.stopPropagation()}>
                    <button
                      type="button"
                      onClick={() => setPreviewDoc(doc)}
                      className="p-1.5 rounded-lg text-neutral-400 hover:text-neutral-950 dark:hover:text-white transition-colors"
                      title="Preview"
                    >
                      <Eye className="w-3.5 h-3.5" />
                    </button>
                    <a
                      href={doc.file_url}
                      download={doc.file_name}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-1.5 rounded-lg text-neutral-400 hover:text-neutral-950 dark:hover:text-white transition-colors"
                      title="Download"
                    >
                      <Download className="w-3.5 h-3.5" />
                    </a>
                    <button
                      type="button"
                      onClick={() => onDeleteDocument(doc.id)}
                      className="p-1.5 rounded-lg text-neutral-400 hover:text-red-500 transition-colors"
                      title="Delete"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {paginatedDocs.map(doc => (
                <div
                  key={doc.id}
                  data-glass=""
                  onClick={() => setPreviewDoc(doc)}
                  className="p-4 rounded-2xl border border-neutral-200 dark:border-white/[0.08] hover:border-neutral-300 dark:hover:border-white/20 cursor-pointer transition-all space-y-3"
                >
                  <div className="flex items-start justify-between">
                    <FileText className="w-5 h-5 text-neutral-400" />
                    {!doc.is_shared && <Lock className="w-3.5 h-3.5 text-neutral-400" />}
                  </div>
                  <div>
                    <p className="text-sm font-medium text-neutral-950 dark:text-white line-clamp-1">{doc.title}</p>
                    <p className="text-xs text-neutral-500 mt-0.5">{doc.category}</p>
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-neutral-400 pt-2 border-t border-neutral-200/60 dark:border-white/[0.06]">
                    <span>{formatFileSize(doc.file_size)}</span>
                    {doc.expiry_date && (
                      <span className={isExpiringSoon(doc.expiry_date) ? 'text-amber-500 font-medium' : ''}>
                        Exp {formatDate(doc.expiry_date)}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Pagination Controls (15 documents per page) */}
          {filteredDocs.length > 0 && (
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-4">
              <span className="text-xs text-neutral-500">
                Showing {vaultStartIdx + 1}–{Math.min(vaultStartIdx + VAULT_PAGE_SIZE, filteredDocs.length)} of {filteredDocs.length} documents
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                  disabled={safeVaultPage === 1}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-medium border border-neutral-200 dark:border-white/[0.1] bg-white dark:bg-white/[0.04] text-neutral-800 dark:text-neutral-200 disabled:opacity-40 disabled:pointer-events-none hover:border-neutral-400 dark:hover:border-white/25 transition-colors"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  <span>Prev</span>
                </button>

                {Array.from({ length: totalVaultPages }, (_, i) => i + 1)
                  .filter(p => p === 1 || p === totalVaultPages || Math.abs(p - safeVaultPage) <= 1)
                  .map((p, idx, arr) => (
                    <React.Fragment key={p}>
                      {idx > 0 && arr[idx - 1] !== p - 1 && (
                        <span className="px-1 text-xs text-neutral-400">…</span>
                      )}
                      <button
                        type="button"
                        onClick={() => setCurrentPage(p)}
                        className={`w-8 h-8 rounded-full text-xs font-semibold transition-colors ${
                          p === safeVaultPage
                            ? 'bg-black text-white dark:bg-white dark:text-black'
                            : 'text-neutral-600 dark:text-neutral-400 hover:bg-neutral-200/60 dark:hover:bg-white/[0.08]'
                        }`}
                      >
                        {p}
                      </button>
                    </React.Fragment>
                  ))}

                <button
                  type="button"
                  onClick={() => setCurrentPage(p => Math.min(totalVaultPages, p + 1))}
                  disabled={safeVaultPage === totalVaultPages}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-medium border border-neutral-200 dark:border-white/[0.1] bg-white dark:bg-white/[0.04] text-neutral-800 dark:text-neutral-200 disabled:opacity-40 disabled:pointer-events-none hover:border-neutral-400 dark:hover:border-white/25 transition-colors"
                >
                  <span>Next</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Document Preview Modal */}
      {previewDoc && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <div className="w-full max-w-2xl rounded-2xl bg-white dark:bg-neutral-950 border border-neutral-200 dark:border-white/10 p-6 shadow-2xl space-y-4">
            <div className="flex items-start justify-between border-b border-neutral-200 dark:border-white/[0.08] pb-3">
              <div>
                <h3 className="text-base font-semibold text-neutral-950 dark:text-white">{previewDoc.title}</h3>
                <p className="text-xs text-neutral-500 mt-0.5">
                  {previewDoc.category} · {previewDoc.file_name} · {formatFileSize(previewDoc.file_size)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewDoc(null)}
                className="p-1.5 rounded-lg text-neutral-400 hover:text-neutral-950 dark:hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="rounded-xl bg-neutral-100 dark:bg-white/[0.03] border border-neutral-200 dark:border-white/[0.06] overflow-hidden min-h-[240px] flex items-center justify-center">
              {previewDoc.file_type?.startsWith('image/') ? (
                <img src={previewDoc.file_url} alt={previewDoc.title} className="max-h-96 object-contain" />
              ) : previewDoc.file_type === 'application/pdf' || previewDoc.file_name.toLowerCase().endsWith('.pdf') ? (
                <iframe src={previewDoc.file_url} title={previewDoc.title} className="w-full h-80 border-0" />
              ) : (
                <div className="p-8 text-center space-y-2">
                  <FileText className="w-8 h-8 text-neutral-400 mx-auto" />
                  <p className="text-xs text-neutral-500">Preview not available for this file format. Download to view.</p>
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-neutral-500 pt-1">
              <div className="flex items-center gap-3">
                {previewDoc.expiry_date && (
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5" /> Expires {formatDate(previewDoc.expiry_date)}
                  </span>
                )}
                {previewDoc.tags && <span>Tags: {previewDoc.tags}</span>}
              </div>

              <a
                href={previewDoc.file_url}
                download={previewDoc.file_name}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-neutral-950 text-white dark:bg-white dark:text-neutral-950 text-xs font-semibold"
              >
                <Download className="w-3.5 h-3.5" /> Download
              </a>
            </div>
          </div>
        </div>
      )}

      {/* Upload Modal */}
      <Modal
        isOpen={isUploadModalOpen}
        onClose={() => setIsUploadModalOpen(false)}
        title="Upload Document"
        description="Store policies, leases, vehicle records, or tax documents"
      >
        <form onSubmit={handleUploadSubmit} className="space-y-4">
          <div className="border border-dashed border-neutral-300 dark:border-white/15 rounded-2xl p-6 text-center hover:border-neutral-500 transition-colors cursor-pointer">
            <input type="file" id="vault-file-upload" className="hidden" onChange={handleFileChange} required />
            <label htmlFor="vault-file-upload" className="cursor-pointer space-y-1.5 block">
              <UploadCloud className="w-7 h-7 text-neutral-400 mx-auto" />
              <p className="text-sm font-medium text-neutral-900 dark:text-white">
                {selectedFile ? selectedFile.name : 'Select a file to upload'}
              </p>
              <p className="text-xs text-neutral-500">PDF, JPG, PNG, DOCX</p>
            </label>
          </div>

          <Input
            label="Title"
            value={title}
            onChange={e => setTitle(e.target.value)}
            required
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Select
              label="Category"
              options={VAULT_CATEGORIES.filter(c => c !== 'All').map(c => ({ value: c, label: c }))}
              value={category}
              onChange={e => handleCategoryChange(e.target.value)}
            />
            <Input
              label="Expiry Date"
              type="date"
              value={expiryDate}
              onChange={e => setExpiryDate(e.target.value)}
            />
          </div>

          <Input
            label="Tags"
            value={tags}
            onChange={e => setTags(e.target.value)}
          />

          <label className="flex items-center justify-between p-3 rounded-xl border border-neutral-200 dark:border-white/10 cursor-pointer">
            <span className="text-xs font-medium text-neutral-900 dark:text-white">
              Keep document strictly private
            </span>
            <input
              type="checkbox"
              checked={category === 'Medical Records' ? true : isPrivate}
              disabled={category === 'Medical Records'}
              onChange={e => setIsPrivate(e.target.checked)}
              className="w-4 h-4 accent-neutral-950 dark:accent-white"
            />
          </label>

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="ghost" type="button" onClick={() => setIsUploadModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" type="submit" loading={uploading}>
              Upload
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
