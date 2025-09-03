import React, { useEffect, useState } from "react";
import { useAuth } from "../../hooks/useAuth";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Switch } from "../ui/switch";
import { Textarea } from "../ui/textarea";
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
import { NpCategory } from "@shared/types";

export default function NPCategoriesManagement() {
  const { token } = useAuth();
  const [categories, setCategories] = useState<NpCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showDialog, setShowDialog] = useState(false);
  const [editing, setEditing] = useState<NpCategory | null>(null);
  const [form, setForm] = useState({
    name: "",
    slug: "",
    description: "",
    active: true,
    sortOrder: 999,
  });

  useEffect(() => {
    fetchCategories();
  }, [token]);

  const fetchCategories = async () => {
    if (!token) return;
    try {
      setLoading(true);
      const res = await fetch("/api/admin/np/categories", {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (data.success) {
        const list: NpCategory[] = Array.isArray(data.data?.categories)
          ? data.data.categories
          : [];
        setCategories(
          list.sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0)),
        );
      } else setError(data.error || "Failed to load categories");
    } catch (e) {
      setError("Failed to load categories");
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
    if (!token || !form.name || !form.slug) return;
    const method = editing ? "PUT" : "POST";
    const url = editing
      ? `/api/admin/np/categories/${editing._id}`
      : "/api/admin/np/categories";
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
      fetchCategories();
    } else {
      setError(data.error || "Failed to save category");
    }
  };

  const remove = async (id?: string) => {
    if (!token || !id) return;
    if (!confirm("Delete this category?")) return;
    const res = await fetch(`/api/admin/np/categories/${id}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${token}` },
    });
    const data = await res.json();
    if (data.success) fetchCategories();
    else setError(data.error || "Failed to delete category");
  };

  if (loading)
    return <div className="py-8 text-center">Loading categories...</div>;

  return (
    <div className="space-y-4">
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-3 py-2 rounded">
          {error}
        </div>
      )}
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-semibold">New Projects Categories</h2>
        <Dialog open={showDialog} onOpenChange={setShowDialog}>
          <DialogTrigger asChild>
            <Button
              onClick={openCreate}
              className="bg-[#C70000] hover:bg-[#A60000] text-white"
            >
              <Plus className="h-4 w-4 mr-2" /> Add Category
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-xl">
            <DialogHeader>
              <DialogTitle>
                {editing ? "Edit Category" : "Add Category"}
              </DialogTitle>
            </DialogHeader>
            <div className="space-y-3">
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
                <Textarea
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

      <div className="bg-white rounded-lg shadow border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Slug</TableHead>
              <TableHead>Description</TableHead>
              <TableHead>Order</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {categories.map((c) => (
              <TableRow key={c._id}>
                <TableCell className="font-medium">{c.name}</TableCell>
                <TableCell>{c.slug}</TableCell>
                <TableCell className="max-w-md truncate">
                  {c.description}
                </TableCell>
                <TableCell>{c.sortOrder}</TableCell>
                <TableCell>{c.active ? "Active" : "Inactive"}</TableCell>
                <TableCell>
                  <div className="flex space-x-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setEditing(c);
                        setForm({
                          name: c.name,
                          slug: c.slug,
                          description: c.description || "",
                          active: !!c.active,
                          sortOrder: c.sortOrder || 999,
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
                      onClick={() => remove(c._id)}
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
