import React, { useEffect, useState } from "react";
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
import {
  Plus,
  Edit2,
  Trash2,
  Save,
  X,
  Upload,
  Link as LinkIcon,
  Image as ImageIcon,
} from "lucide-react";
import { NpBanner } from "@shared/types";

export default function NPBannersManagement() {
  const { token } = useAuth();
  const [banners, setBanners] = useState<NpBanner[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showDialog, setShowDialog] = useState(false);
  const [editing, setEditing] = useState<NpBanner | null>(null);
  const [form, setForm] = useState({
    title: "",
    imageUrl: "",
    link: "",
    isActive: true,
    sortOrder: 1,
  });

  useEffect(() => {
    fetchBanners();
  }, [token]);

  const fetchBanners = async () => {
    if (!token) return;
    try {
      setLoading(true);
      const res = await fetch("/api/admin/np/banners", {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (data.success)
        setBanners(
          (data.data?.banners || []).sort(
            (a: NpBanner, b: NpBanner) =>
              (a.sortOrder ?? 0) - (b.sortOrder ?? 0),
          ),
        );
      else setError(data.error || "Failed to load banners");
    } catch (e) {
      setError("Failed to load banners");
    } finally {
      setLoading(false);
    }
  };

  const reset = () => {
    setForm({
      title: "",
      imageUrl: "",
      link: "",
      isActive: true,
      sortOrder: 1,
    });
    setEditing(null);
  };

  const submit = async () => {
    if (!token || !form.title || !form.imageUrl || !form.link) return;
    const method = editing ? "PUT" : "POST";
    const url = editing
      ? `/api/admin/np/banners/${editing._id}`
      : "/api/admin/np/banners";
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
      fetchBanners();
    } else setError(data.error || "Failed to save banner");
  };

  const remove = async (id?: string) => {
    if (!token || !id) return;
    if (!confirm("Delete this banner?")) return;
    const res = await fetch(`/api/admin/np/banners/${id}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${token}` },
    });
    const data = await res.json();
    if (data.success) fetchBanners();
    else setError(data.error || "Failed to delete banner");
  };

  if (loading && banners.length === 0)
    return <div className="py-8 text-center">Loading banners...</div>;

  return (
    <div className="space-y-4">
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-3 py-2 rounded">
          {error}
        </div>
      )}

      <div className="flex items-center justify-between">
        <h2 className="text-xl font-semibold">New Projects Banners</h2>
        <Dialog open={showDialog} onOpenChange={setShowDialog}>
          <DialogTrigger asChild>
            <Button
              onClick={() => {
                reset();
                setShowDialog(true);
              }}
              className="bg-[#C70000] hover:bg-[#A60000] text-white"
            >
              <Plus className="h-4 w-4 mr-2" /> Add Banner
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-xl">
            <DialogHeader>
              <DialogTitle>
                {editing ? "Edit Banner" : "Add Banner"}
              </DialogTitle>
            </DialogHeader>
            <div className="space-y-3">
              <div>
                <label className="block text-sm mb-1">Title</label>
                <Input
                  value={form.title}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, title: e.target.value }))
                  }
                />
              </div>
              <div>
                <label className="block text-sm mb-1">Image URL</label>
                <div className="flex space-x-2">
                  <Input
                    value={form.imageUrl}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, imageUrl: e.target.value }))
                    }
                    placeholder="https://..."
                  />
                  <label className="px-3 py-2 border rounded cursor-pointer flex items-center">
                    <Upload className="h-4 w-4" />
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        const url = URL.createObjectURL(file);
                        setForm((p) => ({ ...p, imageUrl: url }));
                      }}
                    />
                  </label>
                </div>
              </div>
              <div>
                <label className="block text-sm mb-1">Link</label>
                <Input
                  value={form.link}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, link: e.target.value }))
                  }
                  placeholder="/new-projects"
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
                        sortOrder: parseInt(e.target.value) || 1,
                      }))
                    }
                  />
                </div>
                <div className="flex items-center space-x-2 mt-6">
                  <Switch
                    checked={form.isActive}
                    onCheckedChange={(v) =>
                      setForm((p) => ({ ...p, isActive: v }))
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
              <TableHead className="w-24">Image</TableHead>
              <TableHead>Title</TableHead>
              <TableHead>Link</TableHead>
              <TableHead>Order</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {banners.map((b) => (
              <TableRow key={b._id}>
                <TableCell>
                  <div className="w-20 h-12 bg-gray-100 rounded overflow-hidden">
                    <img
                      src={b.imageUrl}
                      alt={b.title}
                      className="w-full h-full object-cover"
                      onError={(e) => {
                        (e.target as HTMLImageElement).src = "/placeholder.svg";
                      }}
                    />
                  </div>
                </TableCell>
                <TableCell className="font-medium">{b.title}</TableCell>
                <TableCell>
                  <a
                    href={b.link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-blue-600 hover:underline flex items-center"
                  >
                    <LinkIcon className="h-3 w-3 mr-1" />
                    <span className="truncate max-w-40">{b.link}</span>
                  </a>
                </TableCell>
                <TableCell>{b.sortOrder}</TableCell>
                <TableCell>{b.isActive ? "Active" : "Inactive"}</TableCell>
                <TableCell>
                  <div className="flex space-x-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setEditing(b);
                        setForm({
                          title: b.title,
                          imageUrl: b.imageUrl,
                          link: b.link,
                          isActive: b.isActive,
                          sortOrder: b.sortOrder,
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
                      onClick={() => remove(b._id)}
                    >
                      <Trash2 className="h-3 w-3" />
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>

        {banners.length === 0 && !loading && (
          <div className="text-center py-12">
            <ImageIcon className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">
              No Banners Found
            </h3>
            <p className="text-gray-600 mb-4">
              Create your first banner to get started
            </p>
            <Button
              onClick={() => {
                reset();
                setShowDialog(true);
              }}
              className="bg-[#C70000] hover:bg-[#A60000] text-white"
            >
              Create Banner
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
