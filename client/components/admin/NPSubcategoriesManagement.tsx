import React, { useEffect, useMemo, useState } from "react";
import { useAuth } from "../../hooks/useAuth";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Switch } from "../ui/switch";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "../ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "../ui/table";
import { Plus, Edit2, Trash2, Save, X } from "lucide-react";
import { NpCategory, NpSubcategory } from "@shared/types";

export default function NPSubcategoriesManagement() {
  const { token } = useAuth();
  const [categories, setCategories] = useState<NpCategory[]>([]);
  const [subcategories, setSubcategories] = useState<NpSubcategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showDialog, setShowDialog] = useState(false);
  const [editing, setEditing] = useState<NpSubcategory | null>(null);
  const [form, setForm] = useState({
    category: "",
    name: "",
    slug: "",
    description: "",
    active: true,
    sortOrder: 999,
  });
  const [filterCategory, setFilterCategory] = useState<string>("");

  useEffect(() => {
    load();
  }, [token]);

  const load = async () => {
    if (!token) return;
    try {
      setLoading(true);
      const [catsRes, subsRes] = await Promise.all([
        fetch("/api/admin/np/categories", {
          headers: { Authorization: `Bearer ${token}` },
        }),
        fetch("/api/admin/np/subcategories", {
          headers: { Authorization: `Bearer ${token}` },
        }),
      ]);
      const catsData = await catsRes.json();
      const subsData = await subsRes.json();
      if (catsData.success) setCategories(catsData.data.categories || []);
      if (subsData.success) setSubcategories(subsData.data.subcategories || []);
    } catch (e) {
      setError("Failed to load data");
    } finally {
      setLoading(false);
    }
  };

  const slugify = (v: string) =>
    v
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)+/g, "");

  const reset = () => {
    setForm({
      category: "",
      name: "",
      slug: "",
      description: "",
      active: true,
      sortOrder: 999,
    });
    setEditing(null);
  };

  const openCreate = () => {
    reset();
    setShowDialog(true);
  };

  const submit = async () => {
    if (!token || !form.name || !form.slug || !form.category) return;
    const method = editing ? "PUT" : "POST";
    const url = editing
      ? `/api/admin/np/subcategories/${editing._id}`
      : "/api/admin/np/subcategories";
    const res = await fetch(url, {
      method,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(form),
    });
    const data = await res.json();
    if (data.success) {
      setShowDialog(false);
      reset();
      load();
    } else setError(data.error || "Failed to save subcategory");
  };

  const remove = async (id?: string) => {
    if (!token || !id) return;
    if (!confirm("Delete this subcategory?")) return;
    const res = await fetch(`/api/admin/np/subcategories/${id}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${token}` },
    });
    const data = await res.json();
    if (data.success) load();
    else setError(data.error || "Failed to delete subcategory");
  };

  const filtered = useMemo(() => {
    return subcategories
      .filter((s) => (filterCategory ? s.category === filterCategory : true))
      .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
  }, [subcategories, filterCategory]);

  if (loading)
    return <div className="py-8 text-center">Loading subcategories...</div>;

  return (
    <div className="space-y-4">
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-3 py-2 rounded">
          {error}
        </div>
      )}

      <div className="flex items-center justify-between">
        <h2 className="text-xl font-semibold">New Projects Subcategories</h2>
        <Dialog open={showDialog} onOpenChange={setShowDialog}>
          <DialogTrigger asChild>
            <Button
              onClick={openCreate}
              className="bg-[#C70000] hover:bg-[#A60000] text-white"
            >
              <Plus className="h-4 w-4 mr-2" /> Add Subcategory
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-xl">
            <DialogHeader>
              <DialogTitle>
                {editing ? "Edit Subcategory" : "Add Subcategory"}
              </DialogTitle>
            </DialogHeader>
            <div className="space-y-3">
              <div>
                <label className="block text-sm mb-1">Parent Category</label>
                <select
                  className="w-full border rounded px-3 py-2"
                  value={form.category}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, category: e.target.value }))
                  }
                >
                  <option value="">Select category</option>
                  {categories.map((c) => (
                    <option value={c.slug} key={c._id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm mb-1">Name</label>
                <Input
                  value={form.name}
                  onChange={(e) =>
                    setForm((p) => ({
                      ...p,
                      name: e.target.value,
                      slug: slugify(e.target.value),
                    }))
                  }
                />
              </div>
              <div>
                <label className="block text-sm mb-1">Slug</label>
                <Input
                  value={form.slug}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, slug: e.target.value }))
                  }
                />
              </div>
              <div>
                <label className="block text-sm mb-1">Description</label>
                <Input
                  value={form.description}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, description: e.target.value }))
                  }
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm mb-1">Sort Order</label>
                  <Input
                    type="number"
                    value={form.sortOrder}
                    onChange={(e) =>
                      setForm((p) => ({
                        ...p,
                        sortOrder: parseInt(e.target.value) || 999,
                      }))
                    }
                  />
                </div>
                <div className="flex items-center space-x-2 mt-6">
                  <Switch
                    checked={form.active}
                    onCheckedChange={(v) =>
                      setForm((p) => ({ ...p, active: v }))
                    }
                  />
                  <span className="text-sm">Active</span>
                </div>
              </div>
              <div className="flex justify-end space-x-2">
                <Button variant="outline" onClick={() => setShowDialog(false)}>
                  <X className="h-4 w-4 mr-2" /> Cancel
                </Button>
                <Button
                  onClick={submit}
                  className="bg-[#C70000] hover:bg-[#A60000] text-white"
                >
                  <Save className="h-4 w-4 mr-2" />{" "}
                  {editing ? "Update" : "Create"}
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <div className="flex items-center space-x-2">
        <label className="text-sm">Filter by category:</label>
        <select
          className="border rounded px-3 py-2"
          value={filterCategory}
          onChange={(e) => setFilterCategory(e.target.value)}
        >
          <option value="">All</option>
          {categories.map((c) => (
            <option value={c.slug} key={c._id}>
              {c.name}
            </option>
          ))}
        </select>
      </div>

      <div className="bg-white rounded-lg shadow border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Category</TableHead>
              <TableHead>Name</TableHead>
              <TableHead>Slug</TableHead>
              <TableHead>Order</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.map((s) => (
              <TableRow key={s._id}>
                <TableCell>
                  {categories.find((c) => c.slug === s.category)?.name ||
                    s.category}
                </TableCell>
                <TableCell className="font-medium">{s.name}</TableCell>
                <TableCell>{s.slug}</TableCell>
                <TableCell>{s.sortOrder}</TableCell>
                <TableCell>{s.active ? "Active" : "Inactive"}</TableCell>
                <TableCell>
                  <div className="flex space-x-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setEditing(s);
                        setForm({
                          category: s.category,
                          name: s.name,
                          slug: s.slug,
                          description: s.description || "",
                          active: !!s.active,
                          sortOrder: s.sortOrder || 999,
                        });
                        setShowDialog(true);
                      }}
                    >
                      <Edit2 className="h-3 w-3" />
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      className="text-red-600"
                      onClick={() => remove(s._id)}
                    >
                      <Trash2 className="h-3 w-3" />
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
