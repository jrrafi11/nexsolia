"use client";

import React, { useState, useEffect } from "react";
import Image from "next/image";
import {
  FolderTree,
  Plus,
  Search,
  Edit2,
  Trash2,
  Layers,
  Check,
  X,
  Loader2,
  AlertCircle,
  RefreshCw,
  Folder,
  FolderOpen,
  ArrowRight,
  Upload,
  Image as ImageIcon,
  ExternalLink,
  ChevronRight,
  ChevronDown,
  Tag,
  Package,
} from "lucide-react";
import type { DbCategory } from "@/lib/db";

export default function CategoriesClient() {
  const [categories, setCategories] = useState<DbCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [tierFilter, setTierFilter] = useState<"all" | "primary" | "secondary">("all");
  const [viewMode, setViewMode] = useState<"tree" | "table">("tree");
  const [collapsedParents, setCollapsedParents] = useState<Record<number, boolean>>({});

  // Modals
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);

  // Form State
  const [formData, setFormData] = useState({
    name: "",
    slug: "",
    isSecondary: false,
    parent_id: 0,
    description: "",
    image: "",
  });
  const [editingCategory, setEditingCategory] = useState<DbCategory | null>(null);
  const [deletingCategory, setDeletingCategory] = useState<DbCategory | null>(null);

  const [uploadingImage, setUploadingImage] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  };

  const loadCategories = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/categories");
      const data = await res.json();
      if (!res.ok || !data.success) {
        setError(data.error || "Failed to load categories.");
      } else {
        setCategories(data.categories || []);
      }
    } catch {
      setError("Network error while connecting to database.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCategories();
  }, []);

  const primaryCategories = categories.filter(
    (c) => !c.parent_id || c.parent_id === 0
  );

  const getSubcategories = (parentId: number, parentOriginalId?: number | null) => {
    return categories.filter(
      (c) =>
        (c.parent_id > 0 && c.parent_id === parentId) ||
        (parentOriginalId && c.parent_id === parentOriginalId)
    );
  };

  const toggleParentCollapse = (id: number) => {
    setCollapsedParents((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  // Image Upload helper
  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingImage(true);
    try {
      const fData = new FormData();
      fData.append("file", file);
      const res = await fetch("/api/upload", {
        method: "POST",
        body: fData,
      });
      const data = await res.json();
      if (res.ok && data.url) {
        setFormData((prev) => ({ ...prev, image: data.url }));
        showToast("Category image uploaded!");
      } else {
        setFormError(data.error || "Image upload failed");
      }
    } catch {
      setFormError("Failed to upload image.");
    } finally {
      setUploadingImage(false);
    }
  };

  // Open Create Modal
  const handleOpenCreate = (defaultParentId: number = 0) => {
    setFormData({
      name: "",
      slug: "",
      isSecondary: defaultParentId > 0,
      parent_id: defaultParentId,
      description: "",
      image: "",
    });
    setFormError(null);
    setIsCreateOpen(true);
  };

  const handleNameChange = (val: string) => {
    setFormData((prev) => ({
      ...prev,
      name: val,
      slug: prev.slug === "" || prev.slug === prev.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "")
        ? val.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "")
        : prev.slug,
    }));
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!formData.name.trim()) {
      setFormError("Category name is required.");
      return;
    }

    const parentId = formData.isSecondary ? Number(formData.parent_id) : 0;
    if (formData.isSecondary && !parentId) {
      setFormError("Please select a Primary Parent Category for this Secondary Category.");
      return;
    }

    setActionLoading(true);
    try {
      const res = await fetch("/api/admin/categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: formData.name.trim(),
          slug: formData.slug.trim(),
          parent_id: parentId,
          description: formData.description.trim(),
          image: formData.image,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        setFormError(data.error || "Failed to create category.");
        setActionLoading(false);
        return;
      }

      setIsCreateOpen(false);
      showToast(`Category "${formData.name}" created successfully!`);
      loadCategories();
    } catch {
      setFormError("Unable to create category.");
    } finally {
      setActionLoading(false);
    }
  };

  // Open Edit Modal
  const handleOpenEdit = (cat: DbCategory) => {
    setEditingCategory(cat);
    const isSec = Number(cat.parent_id) > 0;
    setFormData({
      name: cat.name,
      slug: cat.slug,
      isSecondary: isSec,
      parent_id: cat.parent_id || 0,
      description: cat.description || "",
      image: cat.image || "",
    });
    setFormError(null);
    setIsEditOpen(true);
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCategory) return;
    setFormError(null);

    const parentId = formData.isSecondary ? Number(formData.parent_id) : 0;
    if (formData.isSecondary && !parentId) {
      setFormError("Please select a Primary Parent Category for this Secondary Category.");
      return;
    }

    setActionLoading(true);
    try {
      const res = await fetch(`/api/admin/categories/${editingCategory.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: formData.name.trim(),
          slug: formData.slug.trim(),
          parent_id: parentId,
          description: formData.description.trim(),
          image: formData.image,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        setFormError(data.error || "Failed to update category.");
        setActionLoading(false);
        return;
      }

      setIsEditOpen(false);
      showToast(`Category "${editingCategory.name}" updated!`);
      loadCategories();
    } catch {
      setFormError("Unable to update category.");
    } finally {
      setActionLoading(false);
    }
  };

  // Open Delete Modal
  const handleOpenDelete = (cat: DbCategory) => {
    setDeletingCategory(cat);
    setFormError(null);
    setIsDeleteOpen(true);
  };

  const handleDeleteSubmit = async () => {
    if (!deletingCategory) return;
    setActionLoading(true);
    setFormError(null);

    try {
      const res = await fetch(`/api/admin/categories/${deletingCategory.id}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setFormError(data.error || "Failed to delete category.");
        setActionLoading(false);
        return;
      }

      setIsDeleteOpen(false);
      showToast(`Category "${deletingCategory.name}" deleted.`);
      loadCategories();
    } catch {
      setFormError("Unable to delete category.");
    } finally {
      setActionLoading(false);
    }
  };

  // Filter Categories
  const filteredCategories = categories.filter((c) => {
    const matchesSearch =
      c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.slug.toLowerCase().includes(searchQuery.toLowerCase());

    const isPrimary = !c.parent_id || c.parent_id === 0;
    let matchesTier = true;
    if (tierFilter === "primary") matchesTier = isPrimary;
    if (tierFilter === "secondary") matchesTier = !isPrimary;

    return matchesSearch && matchesTier;
  });

  const totalPrimary = categories.filter((c) => !c.parent_id || c.parent_id === 0).length;
  const totalSecondary = categories.length - totalPrimary;
  const totalAttachedProducts = categories.reduce(
    (sum, c) => sum + (c.product_count || 0),
    0
  );

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Toast Alert */}
      {toast && (
        <div className="fixed bottom-6 right-6 z-50 p-4 rounded-2xl bg-emerald-500/20 border border-emerald-500/30 text-emerald-200 text-sm shadow-2xl backdrop-blur-md flex items-center gap-2.5 animate-bounce">
          <Check className="w-5 h-5 text-emerald-400" />
          <span className="font-medium">{toast}</span>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-black text-white tracking-tight">
              Category Management
            </h1>
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#0067E0]/20 text-[#02A5F2] border border-[#02A5F2]/30">
              Primary & Secondary
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1 font-medium">
            Manage catalog taxonomy in PostgreSQL with Primary Keys & Secondary Subcategories
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={loadCategories}
            disabled={loading}
            className="p-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 transition-all"
            title="Refresh Categories"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
          </button>
          <button
            type="button"
            onClick={() => handleOpenCreate(0)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#0067E0] to-[#02A5F2] hover:opacity-95 text-white font-bold text-xs shadow-lg shadow-[#0067E0]/30 transition-all"
          >
            <Plus className="w-4 h-4" />
            <span>Add Category</span>
          </button>
        </div>
      </div>

      {/* Metrics Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 rounded-2xl bg-[#0a192f] border border-slate-800">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
              Total Categories
            </span>
            <FolderTree className="w-4 h-4 text-[#02A5F2]" />
          </div>
          <div className="mt-2 text-2xl font-black text-white">
            {categories.length}
          </div>
          <p className="text-[11px] text-slate-400 mt-1">Live database categories</p>
        </div>

        <div className="p-5 rounded-2xl bg-[#0a192f] border border-slate-800">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
              Primary Categories
            </span>
            <Folder className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="mt-2 text-2xl font-black text-white">{totalPrimary}</div>
          <p className="text-[11px] text-slate-400 mt-1">Root parent taxonomies</p>
        </div>

        <div className="p-5 rounded-2xl bg-[#0a192f] border border-slate-800">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
              Secondary Categories
            </span>
            <Tag className="w-4 h-4 text-purple-400" />
          </div>
          <div className="mt-2 text-2xl font-black text-white">
            {totalSecondary}
          </div>
          <p className="text-[11px] text-slate-400 mt-1">
            Key-linked subcategories
          </p>
        </div>

        <div className="p-5 rounded-2xl bg-[#0a192f] border border-slate-800">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
              Product Links
            </span>
            <Package className="w-4 h-4 text-amber-400" />
          </div>
          <div className="mt-2 text-2xl font-black text-white">
            {totalAttachedProducts}
          </div>
          <p className="text-[11px] text-slate-400 mt-1">Tagged product assignments</p>
        </div>
      </div>

      {/* Controls: Search, View Mode, Filters */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-[#0a192f]/60 p-3 rounded-2xl border border-slate-800">
        <div className="relative w-full sm:w-80">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search categories by name or key..."
            className="w-full pl-10 pr-4 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-[#02A5F2]"
          />
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto justify-between sm:justify-end">
          {/* Tier filter */}
          <div className="flex items-center p-1 rounded-xl bg-slate-900 border border-slate-800 text-xs">
            <button
              type="button"
              onClick={() => setTierFilter("all")}
              className={`px-3 py-1 rounded-lg font-semibold transition-colors ${
                tierFilter === "all"
                  ? "bg-[#0067E0] text-white"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              All ({categories.length})
            </button>
            <button
              type="button"
              onClick={() => setTierFilter("primary")}
              className={`px-3 py-1 rounded-lg font-semibold transition-colors ${
                tierFilter === "primary"
                  ? "bg-[#0067E0] text-white"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              Primary ({totalPrimary})
            </button>
            <button
              type="button"
              onClick={() => setTierFilter("secondary")}
              className={`px-3 py-1 rounded-lg font-semibold transition-colors ${
                tierFilter === "secondary"
                  ? "bg-[#0067E0] text-white"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              Secondary ({totalSecondary})
            </button>
          </div>

          {/* View Mode */}
          <div className="flex items-center p-1 rounded-xl bg-slate-900 border border-slate-800 text-xs">
            <button
              type="button"
              onClick={() => setViewMode("tree")}
              className={`px-3 py-1 rounded-lg font-semibold transition-colors ${
                viewMode === "tree"
                  ? "bg-slate-800 text-[#02A5F2]"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              Hierarchy Tree
            </button>
            <button
              type="button"
              onClick={() => setViewMode("table")}
              className={`px-3 py-1 rounded-lg font-semibold transition-colors ${
                viewMode === "table"
                  ? "bg-slate-800 text-[#02A5F2]"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              Flat Table
            </button>
          </div>
        </div>
      </div>

      {/* Main Content */}
      {loading ? (
        <div className="p-16 rounded-2xl bg-[#0a192f] border border-slate-800 flex flex-col items-center justify-center gap-3 text-slate-400">
          <Loader2 className="w-7 h-7 animate-spin text-[#02A5F2]" />
          <span className="text-xs">Loading database categories...</span>
        </div>
      ) : error ? (
        <div className="p-8 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-center text-rose-300 space-y-2">
          <AlertCircle className="w-8 h-8 mx-auto" />
          <p className="text-sm font-semibold">{error}</p>
        </div>
      ) : filteredCategories.length === 0 ? (
        <div className="p-16 rounded-2xl bg-[#0a192f] border border-slate-800 text-center text-slate-400 space-y-2">
          <FolderTree className="w-8 h-8 mx-auto text-slate-500" />
          <p className="text-sm font-semibold text-white">No categories found</p>
          <p className="text-xs text-slate-500">
            Create your first category or adjust your search filter.
          </p>
        </div>
      ) : viewMode === "tree" && tierFilter !== "secondary" ? (
        /* HIERARCHICAL TREE VIEW */
        <div className="space-y-4">
          {primaryCategories
            .filter((p) =>
              searchQuery
                ? p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                  getSubcategories(p.id, p.original_id).some((s) =>
                    s.name.toLowerCase().includes(searchQuery.toLowerCase())
                  )
                : true
            )
            .map((parent) => {
              const subs = getSubcategories(parent.id, parent.original_id);
              const isCollapsed = !!collapsedParents[parent.id];

              return (
                <div
                  key={parent.id}
                  className="rounded-2xl bg-[#0a192f] border border-slate-800 overflow-hidden shadow-lg transition-all"
                >
                  {/* Primary Category Header Bar */}
                  <div className="p-4 bg-slate-900/80 flex items-center justify-between gap-4 border-b border-slate-800/80">
                    <div className="flex items-center gap-3 min-w-0">
                      <button
                        type="button"
                        onClick={() => toggleParentCollapse(parent.id)}
                        className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
                        title={isCollapsed ? "Expand subcategories" : "Collapse subcategories"}
                      >
                        {isCollapsed ? (
                          <ChevronRight className="w-4 h-4" />
                        ) : (
                          <ChevronDown className="w-4 h-4 text-[#02A5F2]" />
                        )}
                      </button>

                      {/* Image Thumbnail */}
                      <div className="w-10 h-10 rounded-xl bg-slate-800 border border-slate-700 overflow-hidden shrink-0 relative flex items-center justify-center">
                        {parent.image ? (
                          <Image
                            src={parent.image}
                            alt={parent.name}
                            fill
                            className="object-cover"
                            unoptimized
                          />
                        ) : (
                          <Folder className="w-5 h-5 text-emerald-400" />
                        )}
                      </div>

                      {/* Title & Key */}
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="font-bold text-sm text-white truncate">
                            {parent.name}
                          </h3>
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                            Primary Key
                          </span>
                        </div>
                        <div className="flex items-center gap-2 text-[11px] text-slate-400 font-mono mt-0.5">
                          <span>key: {parent.slug}</span>
                          <span>•</span>
                          <span className="text-[#02A5F2] font-semibold">
                            {parent.product_count || 0} Products
                          </span>
                          <span>•</span>
                          <span className="text-purple-300">
                            {subs.length} Subcategories
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleOpenCreate(parent.id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-[#02A5F2] hover:bg-[#0067E0]/20 border border-[#02A5F2]/20 transition-colors"
                        title="Add Secondary Category under this Primary"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span className="hidden sm:inline">Add Subcategory</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleOpenEdit(parent)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
                        title="Edit Category"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleOpenDelete(parent)}
                        className="p-1.5 rounded-lg text-rose-400 hover:text-white hover:bg-rose-600/20 transition-colors"
                        title="Delete Category"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Secondary Subcategories List */}
                  {!isCollapsed && (
                    <div className="p-3 pl-8 sm:pl-12 space-y-2 bg-[#071324]/50">
                      {subs.length === 0 ? (
                        <div className="py-3 px-4 text-xs text-slate-400 italic flex items-center justify-between">
                          <span>No secondary subcategories assigned yet.</span>
                          <button
                            type="button"
                            onClick={() => handleOpenCreate(parent.id)}
                            className="text-[#02A5F2] hover:underline font-semibold"
                          >
                            + Add First Subcategory
                          </button>
                        </div>
                      ) : (
                        subs.map((sub) => (
                          <div
                            key={sub.id}
                            className="flex items-center justify-between p-3 rounded-xl bg-slate-900/60 hover:bg-slate-900 border border-slate-800/80 transition-all group"
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <span className="text-slate-600 font-mono text-xs">↳</span>
                              <div className="w-8 h-8 rounded-lg bg-slate-800 border border-slate-700/80 overflow-hidden shrink-0 relative flex items-center justify-center">
                                {sub.image ? (
                                  <Image
                                    src={sub.image}
                                    alt={sub.name}
                                    fill
                                    className="object-cover"
                                    unoptimized
                                  />
                                ) : (
                                  <Tag className="w-3.5 h-3.5 text-purple-400" />
                                )}
                              </div>
                              <div className="min-w-0">
                                <div className="flex items-center gap-2">
                                  <span className="font-semibold text-xs text-white group-hover:text-[#02A5F2] transition-colors truncate">
                                    {sub.name}
                                  </span>
                                  <span className="px-2 py-0.2 rounded-full text-[9px] font-bold bg-purple-500/20 text-purple-300 border border-purple-500/30">
                                    Secondary Key
                                  </span>
                                </div>
                                <div className="text-[10px] text-slate-400 font-mono flex items-center gap-2 mt-0.5">
                                  <span>key: {sub.slug}</span>
                                  <span>•</span>
                                  <span className="text-emerald-400 font-semibold">
                                    {sub.product_count || 0} Products
                                  </span>
                                </div>
                              </div>
                            </div>

                            <div className="flex items-center gap-1.5 shrink-0">
                              <button
                                type="button"
                                onClick={() => handleOpenEdit(sub)}
                                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
                                title="Edit Subcategory"
                              >
                                <Edit2 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleOpenDelete(sub)}
                                className="p-1.5 rounded-lg text-rose-400 hover:text-white hover:bg-rose-600/20 transition-colors"
                                title="Delete Subcategory"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  )}
                </div>
              );
            })}
        </div>
      ) : (
        /* FLAT TABLE VIEW */
        <div className="rounded-2xl bg-[#0a192f] border border-slate-800 overflow-hidden shadow-xl">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-800 bg-slate-900/60 text-slate-400 font-bold uppercase tracking-wider text-[10px]">
                  <th className="py-3.5 px-4">Image</th>
                  <th className="py-3.5 px-4">Category Name</th>
                  <th className="py-3.5 px-4">Tier / Level</th>
                  <th className="py-3.5 px-4">Parent Category</th>
                  <th className="py-3.5 px-4">Key / Slug</th>
                  <th className="py-3.5 px-4 text-center">Products</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {filteredCategories.map((c) => {
                  const isPrimary = !c.parent_id || c.parent_id === 0;
                  const parentObj = categories.find(
                    (p) =>
                      p.id === c.parent_id ||
                      (p.original_id && p.original_id === c.parent_id)
                  );

                  return (
                    <tr
                      key={c.id}
                      className="hover:bg-slate-800/40 transition-colors"
                    >
                      <td className="py-3 px-4">
                        <div className="w-9 h-9 rounded-xl bg-slate-800 border border-slate-700 overflow-hidden relative flex items-center justify-center">
                          {c.image ? (
                            <Image
                              src={c.image}
                              alt={c.name}
                              fill
                              className="object-cover"
                              unoptimized
                            />
                          ) : (
                            <Folder className="w-4 h-4 text-slate-500" />
                          )}
                        </div>
                      </td>

                      <td className="py-3 px-4 font-semibold text-white">
                        <span>{c.name}</span>
                      </td>

                      <td className="py-3 px-4">
                        {isPrimary ? (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                            <span>Primary</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold bg-purple-500/20 text-purple-300 border border-purple-500/30">
                            <span className="w-1.5 h-1.5 rounded-full bg-purple-400" />
                            <span>Secondary</span>
                          </span>
                        )}
                      </td>

                      <td className="py-3 px-4 text-slate-400">
                        {isPrimary ? (
                          <span className="text-slate-400 italic">None (Root)</span>
                        ) : (
                          <span className="text-[#02A5F2] font-medium">
                            {parentObj ? parentObj.name : c.parent_slug || `Parent #${c.parent_id}`}
                          </span>
                        )}
                      </td>

                      <td className="py-3 px-4 font-mono text-[11px] text-slate-400">
                        {c.slug}
                      </td>

                      <td className="py-3 px-4 text-center">
                        <span className="inline-block px-2 py-0.5 rounded-full text-[11px] font-bold bg-slate-800 text-slate-200 border border-slate-700">
                          {c.product_count || 0}
                        </span>
                      </td>

                      <td className="py-3 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleOpenEdit(c)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
                            title="Edit Category"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleOpenDelete(c)}
                            className="p-1.5 rounded-lg text-rose-400 hover:text-white hover:bg-rose-600/20 transition-colors"
                            title="Delete Category"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* CREATE CATEGORY MODAL */}
      {isCreateOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-lg rounded-3xl bg-[#0a192f] border border-slate-800 shadow-2xl p-6 space-y-5">
            <div className="flex items-center justify-between border-b border-slate-800 pb-4">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-[#0067E0]/20 text-[#02A5F2]">
                  <FolderTree className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-white">
                    Add Catalog Category
                  </h2>
                  <p className="text-xs text-slate-400">
                    Create a Primary Root Category or Secondary Subcategory
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsCreateOpen(false)}
                className="p-1 text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {formError && (
              <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            <form onSubmit={handleCreateSubmit} className="space-y-4">
              {/* Category Tier Selector */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-2">
                  Category Tier
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setFormData({ ...formData, isSecondary: false, parent_id: 0 })}
                    className={`p-3 rounded-xl border text-left transition-all ${
                      !formData.isSecondary
                        ? "bg-emerald-500/15 border-emerald-500/40 text-emerald-300"
                        : "bg-slate-900 border-slate-800 text-slate-400 hover:border-slate-700"
                    }`}
                  >
                    <div className="font-bold text-xs flex items-center gap-1.5 mb-1">
                      <Folder className="w-3.5 h-3.5" />
                      <span>Primary Category</span>
                    </div>
                    <p className="text-[10px] text-slate-400">
                      Top-level main catalog domain
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      setFormData({
                        ...formData,
                        isSecondary: true,
                        parent_id: formData.parent_id || primaryCategories[0]?.id || 0,
                      })
                    }
                    className={`p-3 rounded-xl border text-left transition-all ${
                      formData.isSecondary
                        ? "bg-purple-500/15 border-purple-500/40 text-purple-300"
                        : "bg-slate-900 border-slate-800 text-slate-400 hover:border-slate-700"
                    }`}
                  >
                    <div className="font-bold text-xs flex items-center gap-1.5 mb-1">
                      <Tag className="w-3.5 h-3.5" />
                      <span>Secondary Category</span>
                    </div>
                    <p className="text-[10px] text-slate-400">
                      Subcategory nested under a Primary
                    </p>
                  </button>
                </div>
              </div>

              {/* Parent Category Dropdown if Secondary */}
              {formData.isSecondary && (
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-1.5">
                    Select Primary Parent Category
                  </label>
                  <select
                    value={formData.parent_id}
                    onChange={(e) =>
                      setFormData({ ...formData, parent_id: Number(e.target.value) })
                    }
                    className="w-full px-4 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-white text-xs focus:outline-none focus:border-[#02A5F2]"
                  >
                    <option value={0}>-- Select Primary Parent --</option>
                    {primaryCategories.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} ({p.slug})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* Name */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-1.5">
                  Category Name
                </label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => handleNameChange(e.target.value)}
                  placeholder="e.g. Smart Video Doorbells"
                  className="w-full px-4 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-white text-xs focus:outline-none focus:border-[#02A5F2]"
                />
              </div>

              {/* Slug / Key */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-1.5">
                  Category Key (URL Slug)
                </label>
                <input
                  type="text"
                  required
                  value={formData.slug}
                  onChange={(e) =>
                    setFormData({ ...formData, slug: e.target.value })
                  }
                  placeholder="e.g. smart-video-doorbells"
                  className="w-full px-4 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-white text-xs font-mono focus:outline-none focus:border-[#02A5F2]"
                />
              </div>

              {/* Image Upload or URL */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-1.5">
                  Category Image
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={formData.image}
                    onChange={(e) =>
                      setFormData({ ...formData, image: e.target.value })
                    }
                    placeholder="https://... or upload below"
                    className="flex-1 px-4 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white text-xs focus:outline-none focus:border-[#02A5F2]"
                  />
                  <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold cursor-pointer border border-slate-700">
                    {uploadingImage ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Upload className="w-3.5 h-3.5" />
                    )}
                    <span>Upload</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleImageUpload}
                      className="hidden"
                      disabled={uploadingImage}
                    />
                  </label>
                </div>
              </div>

              {/* Description */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-1.5">
                  Description (Optional)
                </label>
                <textarea
                  rows={2}
                  value={formData.description}
                  onChange={(e) =>
                    setFormData({ ...formData, description: e.target.value })
                  }
                  placeholder="Short description of this category..."
                  className="w-full px-4 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white text-xs focus:outline-none focus:border-[#02A5F2]"
                />
              </div>

              {/* Submit Buttons */}
              <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsCreateOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-400 hover:text-white bg-slate-800/60 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={actionLoading}
                  className="px-5 py-2 rounded-xl text-xs font-bold text-white bg-gradient-to-r from-[#0067E0] to-[#02A5F2] hover:opacity-95 shadow-lg shadow-[#0067E0]/20 flex items-center gap-1.5 disabled:opacity-50"
                >
                  {actionLoading ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Check className="w-3.5 h-3.5" />
                  )}
                  <span>Create Category</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* EDIT CATEGORY MODAL */}
      {isEditOpen && editingCategory && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-lg rounded-3xl bg-[#0a192f] border border-slate-800 shadow-2xl p-6 space-y-5">
            <div className="flex items-center justify-between border-b border-slate-800 pb-4">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-[#02A5F2]/20 text-[#02A5F2]">
                  <Edit2 className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-white">
                    Edit Category: {editingCategory.name}
                  </h2>
                  <p className="text-xs text-slate-400">
                    Update taxonomy, tier, or primary parent linkage
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsEditOpen(false)}
                className="p-1 text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {formError && (
              <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            <form onSubmit={handleEditSubmit} className="space-y-4">
              {/* Category Tier Selector */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-2">
                  Category Tier
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setFormData({ ...formData, isSecondary: false, parent_id: 0 })}
                    className={`p-3 rounded-xl border text-left transition-all ${
                      !formData.isSecondary
                        ? "bg-emerald-500/15 border-emerald-500/40 text-emerald-300"
                        : "bg-slate-900 border-slate-800 text-slate-400 hover:border-slate-700"
                    }`}
                  >
                    <div className="font-bold text-xs flex items-center gap-1.5 mb-1">
                      <Folder className="w-3.5 h-3.5" />
                      <span>Primary Category</span>
                    </div>
                    <p className="text-[10px] text-slate-400">Root level parent</p>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      setFormData({
                        ...formData,
                        isSecondary: true,
                        parent_id:
                          formData.parent_id ||
                          primaryCategories.find((p) => p.id !== editingCategory.id)?.id ||
                          0,
                      })
                    }
                    className={`p-3 rounded-xl border text-left transition-all ${
                      formData.isSecondary
                        ? "bg-purple-500/15 border-purple-500/40 text-purple-300"
                        : "bg-slate-900 border-slate-800 text-slate-400 hover:border-slate-700"
                    }`}
                  >
                    <div className="font-bold text-xs flex items-center gap-1.5 mb-1">
                      <Tag className="w-3.5 h-3.5" />
                      <span>Secondary Category</span>
                    </div>
                    <p className="text-[10px] text-slate-400">Subcategory</p>
                  </button>
                </div>
              </div>

              {/* Parent Category Dropdown if Secondary */}
              {formData.isSecondary && (
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-1.5">
                    Select Primary Parent Category
                  </label>
                  <select
                    value={formData.parent_id}
                    onChange={(e) =>
                      setFormData({ ...formData, parent_id: Number(e.target.value) })
                    }
                    className="w-full px-4 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-white text-xs focus:outline-none focus:border-[#02A5F2]"
                  >
                    <option value={0}>-- Select Primary Parent --</option>
                    {primaryCategories
                      .filter((p) => p.id !== editingCategory.id)
                      .map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name} ({p.slug})
                        </option>
                      ))}
                  </select>
                </div>
              )}

              {/* Name */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-1.5">
                  Category Name
                </label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-4 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-white text-xs focus:outline-none focus:border-[#02A5F2]"
                />
              </div>

              {/* Slug / Key */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-1.5">
                  Category Key (URL Slug)
                </label>
                <input
                  type="text"
                  required
                  value={formData.slug}
                  onChange={(e) => setFormData({ ...formData, slug: e.target.value })}
                  className="w-full px-4 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-white text-xs font-mono focus:outline-none focus:border-[#02A5F2]"
                />
              </div>

              {/* Image Upload or URL */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-1.5">
                  Category Image
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={formData.image}
                    onChange={(e) =>
                      setFormData({ ...formData, image: e.target.value })
                    }
                    placeholder="https://... or upload below"
                    className="flex-1 px-4 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white text-xs focus:outline-none focus:border-[#02A5F2]"
                  />
                  <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold cursor-pointer border border-slate-700">
                    {uploadingImage ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Upload className="w-3.5 h-3.5" />
                    )}
                    <span>Upload</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleImageUpload}
                      className="hidden"
                      disabled={uploadingImage}
                    />
                  </label>
                </div>
              </div>

              {/* Description */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-1.5">
                  Description
                </label>
                <textarea
                  rows={2}
                  value={formData.description}
                  onChange={(e) =>
                    setFormData({ ...formData, description: e.target.value })
                  }
                  className="w-full px-4 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white text-xs focus:outline-none focus:border-[#02A5F2]"
                />
              </div>

              {/* Submit Buttons */}
              <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsEditOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-400 hover:text-white bg-slate-800/60 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={actionLoading}
                  className="px-5 py-2 rounded-xl text-xs font-bold text-white bg-gradient-to-r from-[#0067E0] to-[#02A5F2] hover:opacity-95 shadow-lg shadow-[#0067E0]/20 flex items-center gap-1.5 disabled:opacity-50"
                >
                  {actionLoading ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Check className="w-3.5 h-3.5" />
                  )}
                  <span>Save Changes</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DELETE CATEGORY MODAL */}
      {isDeleteOpen && deletingCategory && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-3xl bg-[#0a192f] border border-slate-800 shadow-2xl p-6 space-y-5">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-2xl bg-rose-500/20 text-rose-400">
                <Trash2 className="w-6 h-6" />
              </div>
              <div>
                <h2 className="text-base font-bold text-white">Delete Category</h2>
                <p className="text-xs text-slate-400">
                  This action cannot be undone.
                </p>
              </div>
            </div>

            {formError && (
              <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            <p className="text-xs text-slate-300 leading-relaxed">
              Are you sure you want to delete{" "}
              <strong className="text-white">{deletingCategory.name}</strong> (key:{" "}
              <span className="font-mono text-[#02A5F2]">{deletingCategory.slug}</span>)?
              {deletingCategory.product_count && deletingCategory.product_count > 0 ? (
                <span className="block mt-2 text-amber-300 font-medium">
                  Warning: {deletingCategory.product_count} product(s) are currently
                  tagged with this category.
                </span>
              ) : null}
            </p>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setIsDeleteOpen(false)}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-400 hover:text-white bg-slate-800/60 transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDeleteSubmit}
                disabled={actionLoading}
                className="px-5 py-2 rounded-xl text-xs font-bold text-white bg-rose-600 hover:bg-rose-500 shadow-lg shadow-rose-600/30 flex items-center gap-1.5 disabled:opacity-50"
              >
                {actionLoading ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Trash2 className="w-3.5 h-3.5" />
                )}
                <span>Delete Category</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

