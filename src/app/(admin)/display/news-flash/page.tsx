"use client";

import { useState, useEffect } from "react";
import { Megaphone, Info, Plus, Trash2, ToggleLeft, ToggleRight, Loader2, Pencil } from "lucide-react";
import { toast } from "react-hot-toast";

import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface NewsItem {
  id: number;
  message: string;
  active: boolean;
  createdAt: string;
}

export default function NewsFlashPage() {
  const [loading, setLoading] = useState(false);
  const [items, setItems] = useState<NewsItem[]>([]);
  const [globalEnabled, setGlobalEnabled] = useState(true);
  const [newItemText, setNewItemText] = useState("");

  // Modal States
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [editingItem, setEditingItem] = useState<NewsItem | null>(null);
  const [editMessage, setEditMessage] = useState("");

  useEffect(() => {
    fetchData();
  }, []);

  const notifyQueueDisplays = () => {
    try {
      if ("BroadcastChannel" in window) {
        const bc = new BroadcastChannel("optiqueue-newsflash");
        bc.postMessage({ t: Date.now() });
        bc.close();
      }
    } catch {
      return;
    }

    try {
      localStorage.setItem("optiqueue:newsflash:updated", String(Date.now()));
    } catch {
      return;
    }
  };

  const fetchData = async () => {
    try {
      const res = await fetch("/api/display/news-flash");
      if (res.ok) {
        const data = await res.json();
        setItems(data.items || []);
        setGlobalEnabled(data.enabled ?? true);
      }
    } catch (error) {
      console.error("Failed to fetch news flash settings", error);
      toast.error("Failed to load settings");
    }
  };

  const handleGlobalToggle = async (enabled: boolean) => {
    setGlobalEnabled(enabled); // Optimistic update
    try {
      const res = await fetch("/api/display/news-flash", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ global: true, enabled }),
      });
      if (!res.ok) throw new Error("Failed to update");
      toast.success(enabled ? "Ticker enabled" : "Ticker disabled");
      notifyQueueDisplays();
    } catch (error) {
      setGlobalEnabled(!enabled); // Revert
      toast.error("Failed to update status");
    }
  };

  const handleAddItem = async () => {
    if (!newItemText.trim()) return;
    setLoading(true);
    try {
      const res = await fetch("/api/display/news-flash", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: newItemText }),
      });
      if (res.ok) {
        const newItem = await res.json();
        setItems([newItem, ...items]);
        setNewItemText("");
        toast.success("News item added");
        notifyQueueDisplays();
      } else {
        toast.error("Failed to add item");
      }
    } catch (error) {
      toast.error("Error adding item");
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateItem = async (id: number, updates: Partial<NewsItem>) => {
    // Optimistic update
    const oldItems = [...items];
    setItems(items.map(i => i.id === id ? { ...i, ...updates } : i));

    try {
      const res = await fetch("/api/display/news-flash", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, ...updates }),
      });
      if (!res.ok) throw new Error("Failed");
      // If we just updated the message via the dialog, show success toast
      if (updates.message) {
        toast.success("News item updated");
      }
      notifyQueueDisplays();
    } catch (error) {
      setItems(oldItems); // Revert
      toast.error("Failed to update item");
    }
  };

  // Edit Handlers
  const openEditModal = (item: NewsItem) => {
    setEditingItem(item);
    setEditMessage(item.message);
  };

  const saveEdit = async () => {
    if (!editingItem || !editMessage.trim()) return;
    
    await handleUpdateItem(editingItem.id, { message: editMessage });
    setEditingItem(null);
  };

  // Delete Handlers
  const confirmDelete = async () => {
    if (deletingId === null) return;
    
    const oldItems = [...items];
    setItems(items.filter(i => i.id !== deletingId));
    setDeletingId(null); // Close modal immediately

    try {
      const res = await fetch(`/api/display/news-flash?id=${deletingId}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error("Failed");
      toast.success("Item deleted");
      notifyQueueDisplays();
    } catch (error) {
      setItems(oldItems);
      toast.error("Failed to delete item");
    }
  };

  return (
    <div className="w-full">
      <div className="mx-auto w-full max-w-7xl px-3 sm:px-4 lg:px-0 py-4 sm:py-6 space-y-4 sm:space-y-6">
        {/* Header */}
        <div className="mb-2 sm:mb-4">
          <h1 className="text-2xl sm:text-3xl font-bold text-foreground">
            News Flash
          </h1>
          <p className="text-xs sm:text-sm text-muted-foreground mt-1">
            Manage the scrolling news ticker list on the queue display
          </p>
        </div>

        <div className="bg-card border rounded-lg shadow-md p-4 sm:p-6">
          <div className="flex items-center justify-between border-b pb-4 mb-4">
            <h2 className="text-base sm:text-lg font-semibold flex items-center gap-2">
              <Megaphone className="w-4 h-4 sm:w-5 sm:h-5" />
              Ticker Settings
            </h2>
            <div className="flex items-center gap-3">
              <span className="text-sm font-medium text-muted-foreground">
                {globalEnabled ? "Ticker Active" : "Ticker Disabled"}
              </span>
              <button
                onClick={() => handleGlobalToggle(!globalEnabled)}
                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 ${
                  globalEnabled ? "bg-primary" : "bg-input"
                }`}
              >
                <span
                  className={`${
                    globalEnabled ? "translate-x-6" : "translate-x-1"
                  } inline-block h-4 w-4 transform rounded-full bg-white transition-transform`}
                />
              </button>
            </div>
          </div>

          <div className="space-y-6">
            {/* Add New Item */}
            <div className="space-y-2">
              <label className="text-sm font-medium">Add New Announcement</label>
              <div className="flex gap-2">
                <Input
                  type="text"
                  placeholder="Enter message..."
                  value={newItemText}
                  onChange={(e) => setNewItemText(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handleAddItem()}
                  className="flex-1"
                />
                <Button
                  onClick={handleAddItem}
                  disabled={loading || !newItemText.trim()}
                >
                  {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4 mr-2" />}
                  Add
                </Button>
              </div>
            </div>

            {/* List */}
            <div className="space-y-3">
              <div className="flex items-center justify-between text-sm text-muted-foreground pb-2">
                <span>Active Announcements ({items.length})</span>
                <Info className="w-4 h-4" />
              </div>
              
              {items.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground bg-muted/20 rounded-lg border border-dashed">
                  No news items yet. Add one above!
                </div>
              ) : (
                <div className="space-y-3">
                  {items.map((item) => (
                    <div 
                      key={item.id} 
                      className={`group flex items-center gap-3 p-3 rounded-lg border transition-colors ${
                        item.active ? "bg-card" : "bg-muted/30 opacity-75"
                      }`}
                    >
                      <button
                        onClick={() => handleUpdateItem(item.id, { active: !item.active })}
                        className={`p-1.5 rounded-full transition-colors ${
                          item.active 
                            ? "text-green-600 bg-green-100 hover:bg-green-200" 
                            : "text-gray-400 bg-gray-100 hover:bg-gray-200"
                        }`}
                        title={item.active ? "Deactivate" : "Activate"}
                      >
                        {item.active ? <ToggleRight className="w-5 h-5" /> : <ToggleLeft className="w-5 h-5" />}
                      </button>

                      <span className="flex-1 text-sm font-medium px-2">
                        {item.message}
                      </span>

                      <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => openEditModal(item)}
                          className="h-8 w-8 text-muted-foreground hover:text-primary"
                          title="Edit"
                        >
                          <Pencil className="w-4 h-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => setDeletingId(item.id)}
                          className="h-8 w-8 text-muted-foreground hover:text-destructive"
                          title="Delete"
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Edit Dialog */}
      <Dialog open={editingItem !== null} onOpenChange={(open) => !open && setEditingItem(null)}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Edit Announcement</DialogTitle>
            <DialogDescription>
              Make changes to the news announcement here. Click save when you're done.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="message">Message</Label>
              <Input
                id="message"
                value={editMessage}
                onChange={(e) => setEditMessage(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && saveEdit()}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditingItem(null)}>
              Cancel
            </Button>
            <Button onClick={saveEdit}>Save changes</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Alert Dialog */}
      <AlertDialog open={deletingId !== null} onOpenChange={(open) => !open && setDeletingId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. This will permanently delete this news announcement.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
