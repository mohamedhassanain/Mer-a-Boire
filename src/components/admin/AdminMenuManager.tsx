import { ChangeEvent, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { ImagePlus, Plus, Trash2, Edit2, Save, X, FolderPlus, LayoutGrid, UtensilsCrossed } from "lucide-react";

type Category = { id: string; name: string; sort_order: number };
type MenuItem = {
  id: string;
  category_id: string;
  name: string;
  description: string | null;
  price: string;
  sort_order: number;
  image_url?: string | null;
};

type ItemForm = {
  name: string;
  description: string;
  price: string;
  image: File | null;
  image_url?: string | null;
};

const defaultItemForm: ItemForm = {
  name: "",
  description: "",
  price: "",
  image: null,
  image_url: null,
};

const resolveMenuItemImageUrl = (imageUrl?: string | null) => {
  if (!imageUrl) return null;
  return imageUrl.includes("/storage/v1/object/menu-items/")
    ? imageUrl.replace("/storage/v1/object/menu-items/", "/storage/v1/object/public/menu-items/")
    : imageUrl;
};

const getMenuItemStoragePath = (imageUrl?: string | null) => {
  if (!imageUrl) return null;
  try {
    const url = new URL(imageUrl);
    const marker = "/storage/v1/object/public/menu-items/";
    const index = url.pathname.indexOf(marker);
    if (index === -1) return null;
    return url.pathname.slice(index + marker.length);
  } catch {
    return null;
  }
};

const AdminMenuManager = () => {
  const [categories, setCategories] = useState<Category[]>([]);
  const [items, setItems] = useState<MenuItem[]>([]);
  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const [newCatName, setNewCatName] = useState("");
  const [editingCategory, setEditingCategory] = useState<string | null>(null);
  const [editingCategoryName, setEditingCategoryName] = useState("");
  const [editingItem, setEditingItem] = useState<string | null>(null);
  const [itemForm, setItemForm] = useState<ItemForm>(defaultItemForm);
  const [showAddItem, setShowAddItem] = useState(false);

  const fetchData = async () => {
    const { data: cats } = await supabase.from("menu_categories").select("*").order("sort_order");
    if (cats) {
      setCategories(cats);
      if (!activeCategory && cats.length > 0) setActiveCategory(cats[0].id);
    }
    const { data: menuItems } = await supabase.from("menu_items").select("*").order("sort_order");
    if (menuItems) setItems(menuItems);
  };

  useEffect(() => {
    fetchData();
  }, []);

  const uploadMenuItemImage = async (file: File) => {
    const fileExt = file.name.split(".").pop();
    const fileName = `${Date.now()}-${Math.random().toString(36).slice(2)}.${fileExt}`;

    const { error: uploadError } = await supabase.storage.from("menu-items").upload(fileName, file);

    if (uploadError) {
      throw uploadError;
    }

    const { data: urlData } = supabase.storage.from("menu-items").getPublicUrl(fileName);
    return resolveMenuItemImageUrl(urlData.publicUrl) ?? urlData.publicUrl;
  };

  const handleItemImageChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] || null;
    setItemForm((currentForm) => ({ ...currentForm, image: file }));
  };

  const addCategory = async () => {
    if (!newCatName.trim()) return;
    const { error } = await supabase.from("menu_categories").insert({ name: newCatName.trim(), sort_order: categories.length });
    if (error) {
      toast.error("Erreur");
      return;
    }
    toast.success("Catégorie ajoutée");
    setNewCatName("");
    fetchData();
  };

  const updateCategory = async (id: string) => {
    if (!editingCategoryName.trim()) return;
    const { error } = await supabase
      .from("menu_categories")
      .update({ name: editingCategoryName.trim() })
      .eq("id", id);

    if (error) {
      toast.error("Erreur");
      return;
    }

    toast.success("Catégorie mise à jour");
    setEditingCategory(null);
    setEditingCategoryName("");
    fetchData();
  };

  const deleteCategory = async (id: string) => {
    const { error } = await supabase.from("menu_categories").delete().eq("id", id);
    if (error) {
      toast.error("Erreur");
      return;
    }
    toast.success("Catégorie supprimée");
    if (activeCategory === id) setActiveCategory(null);
    fetchData();
  };

  const addItem = async () => {
    if (!activeCategory || !itemForm.name.trim() || !itemForm.price.trim()) return;

    let imageUrl: string | null = null;

    if (itemForm.image) {
      try {
        imageUrl = await uploadMenuItemImage(itemForm.image);
      } catch {
        toast.error("Erreur lors du téléchargement de l'image");
        return;
      }
    }

    const catItems = items.filter((i) => i.category_id === activeCategory);
    const { error } = await supabase.from("menu_items").insert({
      category_id: activeCategory,
      name: itemForm.name.trim(),
      description: itemForm.description.trim() || null,
      price: itemForm.price.trim(),
      sort_order: catItems.length,
      image_url: imageUrl,
    });

    if (error) {
      toast.error("Erreur");
      return;
    }

    toast.success("Plat ajouté");
    setItemForm(defaultItemForm);
    setShowAddItem(false);
    fetchData();
  };

  const updateItem = async (id: string) => {
    if (!itemForm.name.trim() || !itemForm.price.trim()) return;

    const previousImageUrl = itemForm.image_url ?? null;
    let imageUrl = itemForm.image_url ?? null;

    if (itemForm.image) {
      try {
        imageUrl = await uploadMenuItemImage(itemForm.image);
      } catch {
        toast.error("Erreur lors du téléchargement de l'image");
        return;
      }
    }

    const { error } = await supabase.from("menu_items").update({
      name: itemForm.name.trim(),
      description: itemForm.description.trim() || null,
      price: itemForm.price.trim(),
      image_url: imageUrl,
    }).eq("id", id);

    if (error) {
      toast.error("Erreur");
      return;
    }

    if (itemForm.image && previousImageUrl && previousImageUrl !== imageUrl) {
      const previousPath = getMenuItemStoragePath(previousImageUrl);
      if (previousPath) {
        await supabase.storage.from("menu-items").remove([previousPath]);
      }
    }

    toast.success("Plat mis à jour");
    setEditingItem(null);
    setItemForm(defaultItemForm);
    fetchData();
  };

  const deleteItem = async (id: string) => {
    const itemToDelete = items.find((item) => item.id === id);
    const { error } = await supabase.from("menu_items").delete().eq("id", id);
    if (error) {
      toast.error("Erreur");
      return;
    }

    const storagePath = getMenuItemStoragePath(itemToDelete?.image_url ?? null);
    if (storagePath) {
      await supabase.storage.from("menu-items").remove([storagePath]);
    }

    toast.success("Plat supprimé");
    fetchData();
  };

  const filteredItems = items.filter((i) => i.category_id === activeCategory);
  const activeCategoryName = categories.find((c) => c.id === activeCategory)?.name;
  const totalItems = items.length;

  return (
    <div className="space-y-8">
      <div className="grid gap-6 xl:grid-cols-[360px_minmax(0,1fr)]">
        <aside className="rounded-[28px] border border-white/10 bg-white/[0.03] p-6 shadow-[0_24px_80px_rgba(0,0,0,0.28)] backdrop-blur-sm">
          <div className="mb-6 flex items-start justify-between gap-4">
            <div>
              <p className="mb-2 font-body text-[11px] uppercase tracking-[0.28em] text-foreground/45">Organisation</p>
              <h2 className="font-display text-2xl text-foreground">Gérer la carte</h2>
              <p className="mt-2 font-body text-sm leading-6 text-foreground/55">
                Structurez les catégories et gardez chaque plat bien rangé pour une gestion plus fluide.
              </p>
            </div>
            <div className="rounded-2xl border border-primary/20 bg-primary/10 p-3 text-primary">
              <LayoutGrid size={18} />
            </div>
          </div>

          <div className="mb-6 grid grid-cols-2 gap-3">
            <div className="rounded-2xl border border-white/10 bg-black/20 p-4">
              <p className="font-body text-[11px] uppercase tracking-[0.18em] text-foreground/40">Catégories</p>
              <p className="mt-2 font-display text-2xl text-foreground">{categories.length}</p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-black/20 p-4">
              <p className="font-body text-[11px] uppercase tracking-[0.18em] text-foreground/40">Plats</p>
              <p className="mt-2 font-display text-2xl text-foreground">{totalItems}</p>
            </div>
          </div>

          <div className="rounded-[24px] border border-white/10 bg-black/20 p-4">
            <div className="mb-4 flex items-center gap-2">
              <FolderPlus size={16} className="text-primary" />
              <p className="font-body text-xs uppercase tracking-[0.18em] text-foreground/55">Nouvelle catégorie</p>
            </div>

            <div className="space-y-3">
              <input
                value={newCatName}
                onChange={(e) => setNewCatName(e.target.value)}
                placeholder="Nom de la catégorie..."
                className="w-full rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3 font-body text-sm text-foreground outline-none transition-all placeholder:text-foreground/30 focus:border-primary/40 focus:bg-white/[0.05]"
                onKeyDown={(e) => e.key === "Enter" && addCategory()}
              />
              <button
                onClick={addCategory}
                className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-primary px-4 py-3 font-body text-xs uppercase tracking-[0.14em] text-primary-foreground transition-all hover:bg-primary/90"
              >
                <Plus size={14} /> Ajouter la catégorie
              </button>
            </div>
          </div>

          <div className="mt-6">
            <p className="mb-3 font-body text-xs uppercase tracking-[0.18em] text-foreground/45">Catégories existantes</p>

            {categories.length === 0 ? (
              <div className="rounded-[24px] border border-dashed border-white/10 bg-black/20 px-5 py-8 text-center">
                <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full border border-primary/20 bg-primary/10 text-primary">
                  <FolderPlus size={18} />
                </div>
                <p className="font-body text-sm text-foreground/55">Aucune catégorie pour le moment.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {categories.map((cat) => {
                  const categoryCount = items.filter((item) => item.category_id === cat.id).length;
                  const isActive = activeCategory === cat.id;

                  return (
                    <div
                      key={cat.id}
                      className={`rounded-2xl border px-4 py-3 transition-all ${
                        isActive
                          ? "border-primary/40 bg-primary/10 shadow-[0_12px_40px_rgba(0,0,0,0.18)]"
                          : "border-white/10 bg-white/[0.03] hover:border-primary/20 hover:bg-white/[0.05]"
                      }`}
                    >
                      {editingCategory === cat.id ? (
                        <div className="space-y-3">
                          <input
                            value={editingCategoryName}
                            onChange={(e) => setEditingCategoryName(e.target.value)}
                            className="w-full rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3 font-body text-sm text-foreground outline-none transition-all focus:border-primary/40"
                            onKeyDown={(e) => e.key === "Enter" && updateCategory(cat.id)}
                          />
                          <div className="flex flex-wrap gap-2">
                            <button
                              onClick={() => updateCategory(cat.id)}
                              className="inline-flex items-center gap-2 rounded-2xl bg-primary px-4 py-3 font-body text-xs uppercase tracking-[0.14em] text-primary-foreground transition-all hover:bg-primary/90"
                            >
                              <Save size={14} /> Enregistrer
                            </button>
                            <button
                              onClick={() => {
                                setEditingCategory(null);
                                setEditingCategoryName("");
                              }}
                              className="inline-flex items-center gap-2 rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3 font-body text-xs uppercase tracking-[0.14em] text-foreground/65 transition-all hover:bg-white/[0.05] hover:text-foreground"
                            >
                              <X size={14} /> Annuler
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="flex items-center justify-between gap-3">
                          <button onClick={() => setActiveCategory(cat.id)} className="min-w-0 flex-1 text-left">
                            <p className={`truncate font-body text-sm ${isActive ? "text-foreground" : "text-foreground/80"}`}>{cat.name}</p>
                            <p className="mt-1 font-body text-[11px] uppercase tracking-[0.16em] text-foreground/40">
                              {categoryCount} plat{categoryCount > 1 ? "s" : ""}
                            </p>
                          </button>
                          <div className="flex items-center gap-1">
                            <button
                              onClick={() => {
                                setEditingCategory(cat.id);
                                setEditingCategoryName(cat.name);
                              }}
                              className="rounded-xl border border-transparent p-2 text-foreground/30 transition-colors hover:border-primary/20 hover:bg-primary/10 hover:text-primary"
                            >
                              <Edit2 size={14} />
                            </button>
                            <button
                              onClick={() => deleteCategory(cat.id)}
                              className="rounded-xl border border-transparent p-2 text-foreground/30 transition-colors hover:border-destructive/20 hover:bg-destructive/10 hover:text-destructive"
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </aside>

        <section className="rounded-[28px] border border-white/10 bg-white/[0.03] p-6 shadow-[0_24px_80px_rgba(0,0,0,0.28)] backdrop-blur-sm">
          {activeCategory ? (
            <>
              <div className="mb-6 flex flex-col gap-4 border-b border-white/10 pb-6 lg:flex-row lg:items-end lg:justify-between">
                <div>
                  <p className="font-body text-[11px] uppercase tracking-[0.28em] text-foreground/45">Plats</p>
                  <h3 className="mt-2 font-display text-2xl text-foreground">{activeCategoryName}</h3>
                  <p className="mt-2 font-body text-sm text-foreground/55">
                    Consultez, modifiez ou ajoutez des plats dans cette catégorie.
                  </p>
                </div>
                <button
                  onClick={() => {
                    setShowAddItem(true);
                    setItemForm(defaultItemForm);
                  }}
                  className="inline-flex items-center justify-center gap-2 rounded-2xl bg-primary px-5 py-3 font-body text-xs uppercase tracking-[0.14em] text-primary-foreground transition-all hover:bg-primary/90"
                >
                  <Plus size={14} /> Ajouter un plat
                </button>
              </div>

              {showAddItem && (
                <div className="mb-6 rounded-[24px] border border-primary/20 bg-primary/5 p-5">
                  <div className="mb-4 flex items-center gap-2">
                    <UtensilsCrossed size={16} className="text-primary" />
                    <p className="font-body text-xs uppercase tracking-[0.18em] text-foreground/55">Nouveau plat</p>
                  </div>

                  <div className="grid gap-3">
                    <input
                      value={itemForm.name}
                      onChange={(e) => setItemForm({ ...itemForm, name: e.target.value })}
                      placeholder="Nom du plat"
                      className="w-full rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3 font-body text-sm text-foreground outline-none transition-all placeholder:text-foreground/30 focus:border-primary/40"
                    />
                    <input
                      value={itemForm.description}
                      onChange={(e) => setItemForm({ ...itemForm, description: e.target.value })}
                      placeholder="Description"
                      className="w-full rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3 font-body text-sm text-foreground outline-none transition-all placeholder:text-foreground/30 focus:border-primary/40"
                    />
                    <input
                      value={itemForm.price}
                      onChange={(e) => setItemForm({ ...itemForm, price: e.target.value })}
                      placeholder="Prix (ex: 120)"
                      className="w-full max-w-[220px] rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3 font-body text-sm text-foreground outline-none transition-all placeholder:text-foreground/30 focus:border-primary/40"
                    />
                    <div className="rounded-2xl border border-dashed border-white/10 bg-black/20 p-4">
                      <label className="mb-3 block font-body text-xs uppercase tracking-[0.18em] text-foreground/50">
                        Image du plat
                      </label>
                      <label className="flex cursor-pointer items-center justify-between gap-3 rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3 transition-all hover:border-primary/30 hover:bg-white/[0.05]">
                        <div className="min-w-0">
                          <p className="font-body text-sm text-foreground">
                            {itemForm.image ? itemForm.image.name : "Choisir une image"}
                          </p>
                          <p className="mt-1 font-body text-xs text-foreground/45">
                            JPG, PNG ou WEBP recommandé
                          </p>
                        </div>
                        <span className="inline-flex shrink-0 items-center gap-2 rounded-full bg-primary px-4 py-2 font-body text-[11px] uppercase tracking-[0.14em] text-primary-foreground">
                          <ImagePlus size={14} />
                          Parcourir
                        </span>
                        <input type="file" accept="image/*" onChange={handleItemImageChange} className="hidden" />
                      </label>
                    </div>
                    <div className="flex flex-wrap gap-2 pt-2">
                      <button
                        onClick={addItem}
                        className="inline-flex items-center gap-2 rounded-2xl bg-primary px-4 py-3 font-body text-xs uppercase tracking-[0.14em] text-primary-foreground transition-all hover:bg-primary/90"
                      >
                        <Save size={14} /> Enregistrer
                      </button>
                      <button
                        onClick={() => {
                          setShowAddItem(false);
                          setItemForm(defaultItemForm);
                        }}
                        className="inline-flex items-center gap-2 rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3 font-body text-xs uppercase tracking-[0.14em] text-foreground/65 transition-all hover:bg-white/[0.05] hover:text-foreground"
                      >
                        <X size={14} /> Annuler
                      </button>
                    </div>
                  </div>
                </div>
              )}

              <div className="space-y-4">
                {filteredItems.length === 0 ? (
                  <div className="rounded-[24px] border border-dashed border-white/10 bg-black/20 px-6 py-12 text-center">
                    <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full border border-primary/20 bg-primary/10 text-primary">
                      <UtensilsCrossed size={20} />
                    </div>
                    <h4 className="font-display text-lg text-foreground">Aucun plat dans cette catégorie</h4>
                    <p className="mt-2 font-body text-sm text-foreground/50">
                      Ajoutez un premier plat pour remplir cette section de la carte.
                    </p>
                  </div>
                ) : (
                  filteredItems.map((item) => (
                    <div key={item.id} className="rounded-[24px] border border-white/10 bg-black/20 p-5 transition-all hover:border-white/15 hover:bg-black/25">
                      {editingItem === item.id ? (
                        <div className="space-y-4">
                          <div className="grid gap-3">
                            <input
                              value={itemForm.name}
                              onChange={(e) => setItemForm({ ...itemForm, name: e.target.value })}
                              className="w-full rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3 font-body text-sm text-foreground outline-none transition-all focus:border-primary/40"
                            />
                            <input
                              value={itemForm.description}
                              onChange={(e) => setItemForm({ ...itemForm, description: e.target.value })}
                              className="w-full rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3 font-body text-sm text-foreground outline-none transition-all focus:border-primary/40"
                            />
                            <input
                              value={itemForm.price}
                              onChange={(e) => setItemForm({ ...itemForm, price: e.target.value })}
                              className="w-full max-w-[220px] rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3 font-body text-sm text-foreground outline-none transition-all focus:border-primary/40"
                            />
                            <div className="grid gap-3 lg:grid-cols-[180px_minmax(0,1fr)]">
                              <div className="overflow-hidden rounded-2xl border border-white/10 bg-white/[0.03]">
                                {itemForm.image ? (
                                  <img
                                    src={URL.createObjectURL(itemForm.image)}
                                    alt="Aperçu du nouveau plat"
                                    className="h-36 w-full object-cover"
                                  />
                                ) : itemForm.image_url ? (
                                  <img
                                    src={resolveMenuItemImageUrl(itemForm.image_url) ?? itemForm.image_url}
                                    alt={itemForm.name}
                                    className="h-36 w-full object-cover"
                                  />
                                ) : (
                                  <div className="flex h-36 items-center justify-center bg-black/20 text-foreground/35">
                                    <ImagePlus size={24} />
                                  </div>
                                )}
                              </div>

                              <div className="rounded-2xl border border-dashed border-white/10 bg-white/[0.02] p-4">
                                <label className="mb-3 block font-body text-xs uppercase tracking-[0.18em] text-foreground/50">
                                  Modifier l'image
                                </label>
                                <label className="flex cursor-pointer items-center justify-between gap-3 rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3 transition-all hover:border-primary/30 hover:bg-white/[0.05]">
                                  <div className="min-w-0">
                                    <p className="truncate font-body text-sm text-foreground">
                                      {itemForm.image ? itemForm.image.name : itemForm.image_url ? "Conserver l'image actuelle" : "Choisir une image"}
                                    </p>
                                    <p className="mt-1 font-body text-xs text-foreground/45">
                                      Laissez vide pour garder l'image existante
                                    </p>
                                  </div>
                                  <span className="inline-flex shrink-0 items-center gap-2 rounded-full bg-primary px-4 py-2 font-body text-[11px] uppercase tracking-[0.14em] text-primary-foreground">
                                    <ImagePlus size={14} />
                                    Parcourir
                                  </span>
                                  <input type="file" accept="image/*" onChange={handleItemImageChange} className="hidden" />
                                </label>
                              </div>
                            </div>
                          </div>
                          <div className="flex flex-wrap gap-2 pt-2">
                            <button
                              onClick={() => updateItem(item.id)}
                              className="inline-flex items-center gap-2 rounded-2xl bg-primary px-4 py-3 font-body text-xs uppercase tracking-[0.14em] text-primary-foreground transition-all hover:bg-primary/90"
                            >
                              <Save size={14} /> Sauvegarder
                            </button>
                            <button
                              onClick={() => {
                                setEditingItem(null);
                                setItemForm(defaultItemForm);
                              }}
                              className="inline-flex items-center gap-2 rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3 font-body text-xs uppercase tracking-[0.14em] text-foreground/65 transition-all hover:bg-white/[0.05] hover:text-foreground"
                            >
                              <X size={14} /> Annuler
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                          <div className="flex min-w-0 flex-1 gap-4">
                            {item.image_url ? (
                              <div className="h-24 w-24 shrink-0 overflow-hidden rounded-2xl border border-white/10 bg-white/[0.03]">
                                <img
                                  src={resolveMenuItemImageUrl(item.image_url) ?? item.image_url}
                                  alt={item.name}
                                  className="h-full w-full object-cover"
                                />
                              </div>
                            ) : null}

                            <div className="min-w-0 flex-1">
                              <div className="mb-2 flex flex-wrap items-center gap-3">
                                <h4 className="font-display text-lg text-foreground">{item.name}</h4>
                                <span className="rounded-full border border-primary/20 bg-primary/10 px-3 py-1 font-body text-[11px] uppercase tracking-[0.14em] text-primary">
                                  {item.price} MAD
                                </span>
                              </div>
                              <p className="font-body text-sm leading-6 text-foreground/50">
                                {item.description || "Aucune description pour ce plat."}
                              </p>
                            </div>
                          </div>

                          <div className="flex shrink-0 gap-2">
                            <button
                              onClick={() => {
                                setEditingItem(item.id);
                                setItemForm({
                                  name: item.name,
                                  description: item.description || "",
                                  price: item.price,
                                  image: null,
                                  image_url: item.image_url || null,
                                });
                              }}
                              className="inline-flex items-center gap-2 rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3 font-body text-xs uppercase tracking-[0.14em] text-foreground/70 transition-all hover:bg-white/[0.05] hover:text-primary"
                            >
                              <Edit2 size={14} /> Modifier
                            </button>
                            <button
                              onClick={() => deleteItem(item.id)}
                              className="inline-flex items-center gap-2 rounded-2xl border border-destructive/20 bg-destructive/10 px-4 py-3 font-body text-xs uppercase tracking-[0.14em] text-destructive transition-all hover:bg-destructive/15"
                            >
                              <Trash2 size={14} /> Supprimer
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>
            </>
          ) : (
            <div className="flex min-h-[420px] flex-col items-center justify-center rounded-[24px] border border-dashed border-white/10 bg-black/20 px-6 text-center">
              <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full border border-primary/20 bg-primary/10 text-primary">
                <LayoutGrid size={22} />
              </div>
              <h3 className="font-display text-xl text-foreground">Sélectionnez une catégorie</h3>
              <p className="mt-2 max-w-md font-body text-sm leading-6 text-foreground/50">
                Choisissez une catégorie à gauche pour afficher ses plats, ou créez-en une nouvelle pour commencer.
              </p>
            </div>
          )}
        </section>
      </div>
    </div>
  );
};

export default AdminMenuManager;

